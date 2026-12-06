// Modal to View / Edit a Student's Medical Health Profile
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import { getTodayJalali } from '../../../lib/jalali';
import type {
  BloodType,
  HealthAlertLevel,
  Student,
  StudentHealthProfile,
} from '../../../types/domain';
import {
  ALERT_LEVEL_META,
  BLOOD_TYPE_LABELS_FA,
  BLOOD_TYPES,
  createDefaultHealthProfile,
} from '../healthClinicHelpers';

interface HealthProfileEditModalProps {
  student: Student | null;
  schoolId: string;
  existingProfile?: StudentHealthProfile;
  canManage: boolean;
  onClose: () => void;
  onSave: (profile: StudentHealthProfile) => Promise<{ ok: boolean; errorFa?: string }>;
}

const INPUT_CLS =
  'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60';
const LABEL_CLS = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

export const HealthProfileEditModal: React.FC<HealthProfileEditModalProps> = ({
  student,
  schoolId,
  existingProfile,
  canManage,
  onClose,
  onSave,
}) => {
  const [bloodType, setBloodType] = useState<BloodType>('unknown');
  const [alertLevel, setAlertLevel] = useState<HealthAlertLevel>('normal');
  const [allergies, setAllergies] = useState('');
  const [chronicConditions, setChronicConditions] = useState('');
  const [medications, setMedications] = useState('');
  const [exemptFromHeavySports, setExemptFromHeavySports] = useState(false);
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!student) return;
    const base =
      existingProfile ??
      createDefaultHealthProfile(
        schoolId,
        student.id,
        student.parentName,
        student.parentMobile,
        getTodayJalali()
      );
    setBloodType(base.bloodType);
    setAlertLevel(base.alertLevel);
    setAllergies(base.allergies);
    setChronicConditions(base.chronicConditions);
    setMedications(base.medications);
    setExemptFromHeavySports(base.exemptFromHeavySports);
    setEmergencyContactName(base.emergencyContactName);
    setEmergencyContactPhone(base.emergencyContactPhone);
    setNotes(base.notes ?? '');
    setErrorMsg(null);
  }, [student, existingProfile, schoolId]);

  if (!student) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    const cleanPhone = toAsciiDigits(emergencyContactPhone).replace(/\s+/g, '');
    if (cleanPhone && !/^0\d{9,10}$/.test(cleanPhone)) {
      setErrorMsg('شماره تماس اضطراری معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹ یا ۰۲۱۸۸۷۷۶۶۵۵).');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    const res = await onSave({
      id: existingProfile?.id ?? `${schoolId}:health:${student.id}`,
      schoolId,
      studentId: student.id,
      bloodType,
      allergies: allergies.trim(),
      chronicConditions: chronicConditions.trim(),
      medications: medications.trim(),
      exemptFromHeavySports,
      emergencyContactName: emergencyContactName.trim() || student.parentName,
      emergencyContactPhone: cleanPhone || student.parentMobile,
      alertLevel,
      notes: notes.trim() || undefined,
      updatedAtJalali: getTodayJalali(),
      updatedAtIso: new Date().toISOString(),
    });
    setSaving(false);
    if (!res.ok) setErrorMsg(res.errorFa ?? 'ذخیره پرونده سلامت با خطا مواجه شد.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`پرونده سلامت ${student.fullName}`}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              پرونده سلامت: {student.fullName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              کد ملی: {toPersianDigits(student.nationalId)} · ولی: {student.parentName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="hp-blood" className={LABEL_CLS}>گروه خونی</label>
              <select id="hp-blood" disabled={!canManage} value={bloodType} onChange={(e) => setBloodType(e.target.value as BloodType)} className={INPUT_CLS}>
                {BLOOD_TYPES.map((bt) => (
                  <option key={bt} value={bt}>{BLOOD_TYPE_LABELS_FA[bt]}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hp-alert" className={LABEL_CLS}>سطح هشدار پزشکی</label>
              <select id="hp-alert" disabled={!canManage} value={alertLevel} onChange={(e) => setAlertLevel(e.target.value as HealthAlertLevel)} className={INPUT_CLS}>
                {(['normal', 'warning', 'critical'] as HealthAlertLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>{ALERT_LEVEL_META[lvl].labelFa}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hp-em-name" className={LABEL_CLS}>نام مخاطب اضطراری</label>
              <input id="hp-em-name" type="text" disabled={!canManage} value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} placeholder="نام پدر، مادر یا سرپرست" className={INPUT_CLS} />
            </div>

            <div>
              <label htmlFor="hp-em-phone" className={LABEL_CLS}>شماره تماس اضطراری</label>
              <input id="hp-em-phone" type="text" dir="ltr" disabled={!canManage} value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} placeholder="09123456789" className={`${INPUT_CLS} text-left tabular-nums`} />
            </div>
          </div>

          <div>
            <label htmlFor="hp-allergies" className={LABEL_CLS}>حساسیت‌های دارویی / غذایی</label>
            <input id="hp-allergies" type="text" disabled={!canManage} value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="مثلاً حساسیت به پنی‌سیلین، بادام‌زمینی یا گرده گیاهان" className={INPUT_CLS} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="hp-chronic" className={LABEL_CLS}>بیماری‌های زمینه‌ای (آسم، دیابت، صرع و...)</label>
              <input id="hp-chronic" type="text" disabled={!canManage} value={chronicConditions} onChange={(e) => setChronicConditions(e.target.value)} placeholder="مثلاً آسم خفیف، دیابت نوع ۱" className={INPUT_CLS} />
            </div>

            <div>
              <label htmlFor="hp-meds" className={LABEL_CLS}>داروهای مصرفی</label>
              <input id="hp-meds" type="text" disabled={!canManage} value={medications} onChange={(e) => setMedications(e.target.value)} placeholder="مثلاً اسپری سالبوتامول، انسولین" className={INPUT_CLS} />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 px-3.5 py-3">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={exemptFromHeavySports}
              onChange={(e) => setExemptFromHeavySports(e.target.checked)}
              className="w-4 h-4 rounded accent-rose-600"
            />
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              معافیت از فعالیت و ورزش سنگین (نمایش در هشدار کلاس و زنگ تربیت‌بدنی)
            </span>
          </label>

          <div>
            <label htmlFor="hp-notes" className={LABEL_CLS}>توضیحات تکمیلی مربی بهداشت (اختیاری)</label>
            <textarea
              id="hp-notes"
              rows={2}
              disabled={!canManage}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اقدامات لازم هنگام بروز علائم یا توصیه‌های پزشکی..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300">
              بستن
            </button>
            {canManage && (
              <button type="submit" disabled={saving} className="min-h-[42px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold">
                ذخیره پرونده سلامت
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
