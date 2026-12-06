// Applicant Detail Modal: 6-Status Stepper, Interview Date/Notes, Documents & Convert to Active Student
import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, UserCheck, X } from 'lucide-react';
import { toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import { getTodayJalali } from '../../../lib/jalali';
import type { Applicant, ApplicantStatus, ClassRoom } from '../../../types/domain';
import { validateJalaliDate } from '../../../core/validation/validators';
import {
  APPLICANT_STATUS_META,
  APPLICANT_STATUS_ORDER,
  getGradeLabelFa,
} from '../admissionsHelpers';
import { ApplicantOverviewSection } from './ApplicantOverviewSection';

interface ApplicantDetailModalProps {
  applicant: Applicant | null;
  onClose: () => void;
  classes: ClassRoom[];
  classMap: Map<string, ClassRoom>;
  isViewingArchivedYear: boolean;
  canConvertToStudent: boolean;
  onSaveStatusAndInterview: (
    applicantId: string,
    status: ApplicantStatus,
    patch: { interviewDateJalali?: string; interviewNotes?: string }
  ) => Promise<boolean>;
  onConvertToStudent: (applicant: Applicant, targetClassId: string) => Promise<boolean>;
}

export const ApplicantDetailModal: React.FC<ApplicantDetailModalProps> = ({
  applicant,
  onClose,
  classes,
  classMap,
  isViewingArchivedYear,
  canConvertToStudent,
  onSaveStatusAndInterview,
  onConvertToStudent,
}) => {
  const [status, setStatus] = useState<ApplicantStatus>('pending_review');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [targetClassId, setTargetClassId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!applicant) return;
    setStatus(applicant.status);
    setInterviewDate(applicant.interviewDateJalali ?? '');
    setInterviewNotes(applicant.interviewNotes ?? '');
    const matchingClass = classes.find((c) => c.gradeLevel === applicant.requestedGradeLevel);
    setTargetClassId(matchingClass?.id ?? classes[0]?.id ?? '');
    setErrorMsg(null);
  }, [applicant, classes]);

  if (!applicant) return null;

  const isEnrolled = applicant.status === 'enrolled';
  const canShowConvertBox =
    canConvertToStudent &&
    !isViewingArchivedYear &&
    (applicant.status === 'accepted' || applicant.status === 'awaiting_tuition');

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDate = toAsciiDigits(interviewDate).trim();
    if (cleanDate && !validateJalaliDate(cleanDate)) {
      setErrorMsg('تاریخ مصاحبه شمسی معتبر نیست (قالب صحیح: ۱۴۰۵/۰۴/۲۰).');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    await onSaveStatusAndInterview(applicant.id, status, {
      interviewDateJalali: cleanDate || undefined,
      interviewNotes: interviewNotes.trim() || undefined,
    });
    setBusy(false);
  };

  const handleConvert = async () => {
    if (!targetClassId) {
      setErrorMsg('لطفاً کلاس مقصد را برای ثبت دانش‌آموز انتخاب کنید.');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    await onConvertToStudent(applicant, targetClassId);
    setBusy(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`جزئیات پرونده ${applicant.fullName}`}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {applicant.fullName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              کد ملی: {toPersianDigits(applicant.nationalId)} ·{' '}
              {getGradeLabelFa(applicant.requestedGradeLevel)} · تاریخ ثبت‌نام:{' '}
              {toPersianDigits(applicant.registeredAtJalali)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ApplicantOverviewSection applicant={applicant} />

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        {/* Convert to Active Student Panel */}
        {canShowConvertBox && (
          <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
              <UserCheck className="w-4 h-4 shrink-0" />
              تبدیل به دانش‌آموز فعال مدرسه
            </div>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              با انتخاب کلاس مقصد، رکورد دانش‌آموز جدید همراه با دو حساب ورود مجزای دانش‌آموز و ولی
              در فهرست رسمی مدرسه ایجاد و وضعیت این پرونده به «تبدیل به دانش‌آموز» تغییر می‌یابد.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                aria-label="انتخاب کلاس مقصد برای تبدیل به دانش‌آموز"
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-3 text-sm"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (اتاق {toPersianDigits(cls.roomCode)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || classes.length === 0}
                onClick={() => void handleConvert()}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                تبدیل به دانش‌آموز فعال
              </button>
            </div>
          </div>
        )}

        {isEnrolled && (
          <div className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-3.5 flex items-center gap-2.5 text-xs text-indigo-900 dark:text-indigo-200">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              این متقاضی با موفقیت به دانش‌آموز فعال تبدیل شده است
              {applicant.enrolledClassId && classMap.get(applicant.enrolledClassId)
                ? ` — کلاس: ${classMap.get(applicant.enrolledClassId)?.name}`
                : '.'}
            </span>
          </div>
        )}

        {/* Workflow Status & Interview Form */}
        {!isEnrolled && !isViewingArchivedYear && (
          <form
            onSubmit={(e) => void handleSaveWorkflow(e)}
            className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="detail-status" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  تغییر وضعیت مرحله‌ای پرونده
                </label>
                <select
                  id="detail-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ApplicantStatus)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
                >
                  {APPLICANT_STATUS_ORDER.filter((s) => s !== 'enrolled').map((st) => (
                    <option key={st} value={st}>
                      {APPLICANT_STATUS_META[st].labelFa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="detail-interview-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  تاریخ مصاحبه (شمسی)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="detail-interview-date"
                    type="text"
                    dir="ltr"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    placeholder="1405/04/20"
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setInterviewDate(getTodayJalali())}
                    title="ثبت تاریخ امروز"
                    className="min-h-[42px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    امروز
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="detail-interview-notes" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                نتیجه و یادداشت مصاحبه
              </label>
              <textarea
                id="detail-interview-notes"
                rows={3}
                value={interviewNotes}
                onChange={(e) => setInterviewNotes(e.target.value)}
                placeholder="ارزیابی علمی، مصاحبه با اولیا، مدارک کسری یا تصمیم نهایی شورای پذیرش..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
              >
                بستن
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                ذخیره وضعیت و مصاحبه
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
