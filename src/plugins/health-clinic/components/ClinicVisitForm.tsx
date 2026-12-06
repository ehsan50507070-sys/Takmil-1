// Quick Clinic Visit Registration Form with Common Reason Presets
import React, { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { getCurrentTimeHm } from '../../../core/security/DataIntegrityGuard';
import { validateJalaliDate } from '../../../core/validation/validators';
import { toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import type { ClinicVisitRecord, Student } from '../../../types/domain';
import { COMMON_CLINIC_REASONS } from '../healthClinicHelpers';

interface ClinicVisitFormProps {
  schoolId: string;
  todayJalali: string;
  students: Student[];
  onSave: (visit: ClinicVisitRecord) => Promise<{ ok: boolean; errorFa?: string }>;
}

const INPUT_CLS =
  'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100';

export const ClinicVisitForm: React.FC<ClinicVisitFormProps> = ({
  schoolId,
  todayJalali,
  students,
  onSave,
}) => {
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [jalaliDate, setJalaliDate] = useState(todayJalali);
  const [visitTime, setVisitTime] = useState(getCurrentTimeHm());
  const [reason, setReason] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [description, setDescription] = useState('');
  const [parentNotified, setParentNotified] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const effectiveStudentId = students.some((s) => s.id === studentId)
    ? studentId
    : (students[0]?.id ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId) {
      setErrorMsg('لطفاً دانش‌آموز مراجعه‌کننده را انتخاب کنید.');
      return;
    }
    const cleanDate = toAsciiDigits(jalaliDate).trim();
    if (!validateJalaliDate(cleanDate)) {
      setErrorMsg('تاریخ مراجعه شمسی معتبر نیست.');
      return;
    }
    const cleanTime = toAsciiDigits(visitTime).trim();
    if (!/^\d{1,2}:\d{2}$/.test(cleanTime)) {
      setErrorMsg('ساعت مراجعه باید در قالب HH:MM باشد (مثال: ۱۰:۳۰).');
      return;
    }
    if (!reason.trim()) {
      setErrorMsg('لطفاً علت مراجعه را وارد یا از گزینه‌های سریع انتخاب کنید.');
      return;
    }
    if (!actionTaken.trim()) {
      setErrorMsg('لطفاً اقدام انجام‌شده در اتاق بهداشت را ثبت کنید.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    const nowIso = new Date().toISOString();
    const res = await onSave({
      id: `${schoolId}-cv-${Date.now()}`,
      schoolId,
      studentId: effectiveStudentId,
      jalaliDate: cleanDate,
      visitTime: cleanTime.padStart(5, '0'),
      reason: reason.trim(),
      actionTaken: actionTaken.trim(),
      parentNotified,
      parentNotifiedAtJalali: parentNotified ? cleanDate : undefined,
      description: description.trim() || undefined,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    });
    setSaving(false);
    if (res.ok) {
      setReason('');
      setActionTaken('');
      setDescription('');
      setParentNotified(false);
      setVisitTime(getCurrentTimeHm());
    } else {
      setErrorMsg(res.errorFa ?? 'ثبت مراجعه ناموفق بود.');
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
          ثبت سریع مراجعه جدید به اتاق بهداشت
        </h2>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="lg:col-span-2">
          <label htmlFor="cv-student" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            دانش‌آموز مراجعه‌کننده *
          </label>
          <select
            id="cv-student"
            value={effectiveStudentId}
            onChange={(e) => setStudentId(e.target.value)}
            className={INPUT_CLS}
          >
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.fullName} ({toPersianDigits(st.nationalId)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cv-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            تاریخ (شمسی) *
          </label>
          <input
            id="cv-date"
            type="text"
            dir="ltr"
            value={jalaliDate}
            onChange={(e) => setJalaliDate(e.target.value)}
            className={`${INPUT_CLS} text-left tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="cv-time" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            ساعت مراجعه *
          </label>
          <input
            id="cv-time"
            type="text"
            dir="ltr"
            value={visitTime}
            onChange={(e) => setVisitTime(e.target.value)}
            placeholder="10:30"
            className={`${INPUT_CLS} text-left tabular-nums`}
          />
        </div>
      </div>

      {/* Common Reason Quick Selector Buttons */}
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          انتخاب سریع علت مراجعه:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_CLINIC_REASONS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setReason(preset)}
              className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                reason === preset
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="cv-reason" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            علت مراجعه *
          </label>
          <input
            id="cv-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثلاً سردرد، تب، آسیب ورزشی..."
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="cv-action" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            اقدام انجام‌شده *
          </label>
          <input
            id="cv-action"
            type="text"
            value={actionTaken}
            onChange={(e) => setActionTaken(e.target.value)}
            placeholder="مثلاً اندازه‌گیری تب، پانسمان، استراحت ۱۵ دقیقه‌ای"
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1">
          <input
            type="text"
            aria-label="توضیحات تکمیلی مراجعه"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="توضیحات تکمیلی (اختیاری)..."
            className={INPUT_CLS}
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={parentNotified}
            onChange={(e) => setParentNotified(e.target.checked)}
            className="w-4 h-4 rounded accent-emerald-600"
          />
          <span>به ولی اطلاع داده شد</span>
        </label>

        <button
          type="submit"
          disabled={saving || students.length === 0}
          className="min-h-[42px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4 shrink-0" />
          <span>ثبت مراجعه</span>
        </button>
      </div>
    </form>
  );
};
