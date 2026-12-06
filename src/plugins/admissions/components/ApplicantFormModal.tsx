// Add / Edit Applicant Modal with Iranian National ID validation and 3-Slot Document Upload
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toAsciiDigits } from '../../../lib/digits';
import { getTodayJalali } from '../../../lib/jalali';
import type { Applicant, ApplicantDocument } from '../../../types/domain';
import { validateApplicantFormInput } from '../../../core/validation/validators';
import { ALL_GRADE_LEVELS, getGradeLabelFa } from '../admissionsHelpers';
import { ApplicantDocumentsUploader } from './ApplicantDocumentsUploader';

interface ApplicantFormModalProps {
  open: boolean;
  onClose: () => void;
  schoolId: string;
  schoolName: string;
  defaultGradeLevel: number;
  editingApplicant: Applicant | null;
  existingNationalIds: string[];
  onSave: (record: Applicant) => Promise<{ ok: boolean; errorFa?: string }>;
}

const INPUT_CLS =
  'w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm';

export const ApplicantFormModal: React.FC<ApplicantFormModalProps> = ({
  open,
  onClose,
  schoolId,
  schoolName,
  defaultGradeLevel,
  editingApplicant,
  existingNationalIds,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [requestedGradeLevel, setRequestedGradeLevel] = useState<number>(defaultGradeLevel);
  const [parentName, setParentName] = useState('');
  const [parentMobile, setParentMobile] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [previousGpa, setPreviousGpa] = useState('19.5');
  const [registeredAtJalali, setRegisteredAtJalali] = useState(getTodayJalali());
  const [interviewNotes, setInterviewNotes] = useState('');
  const [documents, setDocuments] = useState<ApplicantDocument[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingApplicant) {
      setFullName(editingApplicant.fullName);
      setNationalId(editingApplicant.nationalId);
      setRequestedGradeLevel(editingApplicant.requestedGradeLevel);
      setParentName(editingApplicant.parentName);
      setParentMobile(editingApplicant.parentMobile);
      setPreviousSchool(editingApplicant.previousSchool);
      setPreviousGpa(String(editingApplicant.previousGpa));
      setRegisteredAtJalali(editingApplicant.registeredAtJalali);
      setInterviewNotes(editingApplicant.interviewNotes ?? '');
      setDocuments([...editingApplicant.documents]);
    } else {
      setFullName('');
      setNationalId('');
      setRequestedGradeLevel(defaultGradeLevel);
      setParentName('');
      setParentMobile('');
      setPreviousSchool('');
      setPreviousGpa('19.5');
      setRegisteredAtJalali(getTodayJalali());
      setInterviewNotes('');
      setDocuments([]);
    }
    setErrors([]);
  }, [open, editingApplicant, defaultGradeLevel]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const gpaNum = Number(toAsciiDigits(previousGpa).replace(',', '.').trim());
    const validation = validateApplicantFormInput(
      {
        fullName,
        nationalId,
        requestedGradeLevel,
        parentName,
        parentMobile,
        previousSchool,
        previousGpa: gpaNum,
        registeredAtJalali,
      },
      existingNationalIds
    );
    if (!validation.valid || !validation.data) {
      setErrors(validation.errors);
      return;
    }

    setSaving(true);
    const nowIso = new Date().toISOString();
    const record: Applicant = {
      id: editingApplicant?.id ?? `${schoolId}-app-${Date.now()}`,
      schoolId,
      fullName: validation.data.fullName,
      nationalId: validation.data.nationalId,
      requestedGradeLevel: validation.data.requestedGradeLevel,
      parentName: validation.data.parentName,
      parentMobile: validation.data.parentMobile,
      previousSchool: validation.data.previousSchool,
      previousGpa: Math.round(validation.data.previousGpa * 100) / 100,
      documents,
      registeredAtJalali: validation.data.registeredAtJalali,
      interviewDateJalali: editingApplicant?.interviewDateJalali,
      interviewNotes: interviewNotes.trim() || undefined,
      status: editingApplicant?.status ?? 'pending_review',
      enrolledStudentId: editingApplicant?.enrolledStudentId,
      enrolledClassId: editingApplicant?.enrolledClassId,
      createdAtIso: editingApplicant?.createdAtIso ?? nowIso,
      updatedAtIso: nowIso,
    };

    const res = await onSave(record);
    setSaving(false);
    if (!res.ok) {
      setErrors([res.errorFa ?? 'خطا در ذخیره پرونده متقاضی.']);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingApplicant ? 'ویرایش پرونده متقاضی' : 'ثبت متقاضی جدید'}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingApplicant ? 'ویرایش پرونده متقاضی' : `ثبت متقاضی جدید (${schoolName})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200 space-y-1"
          >
            {errors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="app-fullname" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                نام و نام خانوادگی متقاضی *
              </label>
              <input id="app-fullname" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثلاً پارسا مرادی" className={INPUT_CLS} />
            </div>

            <div>
              <label htmlFor="app-natid" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                کد ملی ۱۰ رقمی *
              </label>
              <input id="app-natid" type="text" dir="ltr" value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="0012345679" className={`${INPUT_CLS} text-left tabular-nums`} />
            </div>

            <div>
              <label htmlFor="app-grade" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                پایه مورد تقاضا *
              </label>
              <select id="app-grade" value={requestedGradeLevel} onChange={(e) => setRequestedGradeLevel(Number(e.target.value))} className={INPUT_CLS}>
                {ALL_GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>{getGradeLabelFa(g)}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="app-regdate" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                تاریخ ثبت‌نام شمسی *
              </label>
              <input id="app-regdate" type="text" dir="ltr" value={registeredAtJalali} onChange={(e) => setRegisteredAtJalali(e.target.value)} placeholder="1405/04/15" className={`${INPUT_CLS} text-left tabular-nums`} />
            </div>

            <div>
              <label htmlFor="app-parent" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                نام ولی *
              </label>
              <input id="app-parent" type="text" value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="مثلاً علیرضا مرادی" className={INPUT_CLS} />
            </div>

            <div>
              <label htmlFor="app-mobile" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                شماره موبایل ولی *
              </label>
              <input id="app-mobile" type="text" dir="ltr" value={parentMobile} onChange={(e) => setParentMobile(e.target.value)} placeholder="09123456789" className={`${INPUT_CLS} text-left tabular-nums`} />
            </div>

            <div>
              <label htmlFor="app-prevschool" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                مدرسه قبلی *
              </label>
              <input id="app-prevschool" type="text" value={previousSchool} onChange={(e) => setPreviousSchool(e.target.value)} placeholder="مثلاً دبستان شهید مطهری" className={INPUT_CLS} />
            </div>

            <div>
              <label htmlFor="app-gpa" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                معدل سال قبل (از ۲۰) *
              </label>
              <input id="app-gpa" type="text" dir="ltr" value={previousGpa} onChange={(e) => setPreviousGpa(e.target.value)} placeholder="19.50" className={`${INPUT_CLS} text-left tabular-nums`} />
            </div>
          </div>

          <ApplicantDocumentsUploader
            documents={documents}
            onChange={setDocuments}
            onError={setErrors}
          />

          <div>
            <label htmlFor="app-notes" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              یادداشت اولیه / توضیحات پرونده (اختیاری)
            </label>
            <textarea
              id="app-notes"
              rows={2}
              value={interviewNotes}
              onChange={(e) => setInterviewNotes(e.target.value)}
              placeholder="ملاحظات مشاوره‌ای، درخواست سرویس یا اولویت مصاحبه..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold"
            >
              {editingApplicant ? 'ذخیره تغییرات پرونده' : 'ثبت پرونده متقاضی'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
