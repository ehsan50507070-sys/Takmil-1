// Annual Growth Screening Entry Form with Live Automatic BMI Calculation
import React, { useMemo, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { validateJalaliDate } from '../../../core/validation/validators';
import { toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import type {
  HealthScreeningRecord,
  ScreeningCheckStatus,
  Student,
} from '../../../types/domain';
import {
  BMI_STATUS_META,
  calculateBmi,
  SCREENING_STATUS_META,
} from '../healthClinicHelpers';

interface GrowthScreeningFormProps {
  schoolId: string;
  defaultAcademicYear: string;
  todayJalali: string;
  students: Student[];
  onSave: (record: HealthScreeningRecord) => Promise<{ ok: boolean; errorFa?: string }>;
}

const INPUT_CLS =
  'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100';

const CHECK_OPTIONS: ScreeningCheckStatus[] = ['normal', 'followup', 'referred'];

export const GrowthScreeningForm: React.FC<GrowthScreeningFormProps> = ({
  schoolId,
  defaultAcademicYear,
  todayJalali,
  students,
  onSave,
}) => {
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear || '1404-1405');
  const [jalaliDate, setJalaliDate] = useState(todayJalali);
  const [heightStr, setHeightStr] = useState('155');
  const [weightStr, setWeightStr] = useState('48');
  const [visionStatus, setVisionStatus] = useState<ScreeningCheckStatus>('normal');
  const [hearingStatus, setHearingStatus] = useState<ScreeningCheckStatus>('normal');
  const [dentalStatus, setDentalStatus] = useState<ScreeningCheckStatus>('normal');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const effectiveStudentId = students.some((s) => s.id === studentId)
    ? studentId
    : (students[0]?.id ?? '');

  const liveBmi = useMemo(() => {
    const h = Number(toAsciiDigits(heightStr).replace(',', '.').trim());
    const w = Number(toAsciiDigits(weightStr).replace(',', '.').trim());
    return calculateBmi(h, w);
  }, [heightStr, weightStr]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStudentId) {
      setErrorMsg('دانش‌آموزی برای ثبت پایش انتخاب نشده است.');
      return;
    }
    const cleanDate = toAsciiDigits(jalaliDate).trim();
    if (!validateJalaliDate(cleanDate)) {
      setErrorMsg('تاریخ شمسی سنجش معتبر نیست (نمونه: ۱۴۰۵/۰۷/۱۵).');
      return;
    }
    const h = Number(toAsciiDigits(heightStr).replace(',', '.').trim());
    const w = Number(toAsciiDigits(weightStr).replace(',', '.').trim());
    const bmiResult = calculateBmi(h, w);
    if (!bmiResult) {
      setErrorMsg('مقدار قد (۶۰ تا ۲۳۰ سانتی‌متر) یا وزن (۱۰ تا ۲۰۰ کیلوگرم) نامعتبر است.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    const nowIso = new Date().toISOString();
    const res = await onSave({
      id: `${schoolId}-scr-${Date.now()}`,
      schoolId,
      studentId: effectiveStudentId,
      academicYear: toAsciiDigits(academicYear).trim() || defaultAcademicYear,
      jalaliDate: cleanDate,
      heightCm: Math.round(h * 10) / 10,
      weightKg: Math.round(w * 10) / 10,
      bmi: bmiResult.bmi,
      bmiStatus: bmiResult.bmiStatus,
      visionStatus,
      hearingStatus,
      dentalStatus,
      notes: notes.trim() || undefined,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    });
    setSaving(false);
    if (res.ok) {
      setNotes('');
    } else {
      setErrorMsg(res.errorFa ?? 'ذخیره پایش رشد با خطا مواجه شد.');
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            ثبت پایش رشد و سنجش سالانه
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            با ورود قد و وزن، شاخص توده بدنی (BMI) و وضعیت سلامت به‌صورت خودکار محاسبه می‌شود.
          </p>
        </div>

        {liveBmi && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold tabular-nums whitespace-nowrap ${BMI_STATUS_META[liveBmi.bmiStatus].surfaceClass}`}
          >
            BMI محاسبه‌شده: {toPersianDigits(liveBmi.bmi.toFixed(1))} ·{' '}
            {BMI_STATUS_META[liveBmi.bmiStatus].labelFa}
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2">
          <label htmlFor="scr-student" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            دانش‌آموز *
          </label>
          <select
            id="scr-student"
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
          <label htmlFor="scr-year" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            سال تحصیلی
          </label>
          <input
            id="scr-year"
            type="text"
            dir="ltr"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="1404-1405"
            className={`${INPUT_CLS} text-left tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="scr-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            تاریخ سنجش (شمسی)
          </label>
          <input
            id="scr-date"
            type="text"
            dir="ltr"
            value={jalaliDate}
            onChange={(e) => setJalaliDate(e.target.value)}
            placeholder="1405/07/15"
            className={`${INPUT_CLS} text-left tabular-nums`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="scr-height" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              قد (cm) *
            </label>
            <input
              id="scr-height"
              type="text"
              dir="ltr"
              value={heightStr}
              onChange={(e) => setHeightStr(e.target.value)}
              className={`${INPUT_CLS} text-left tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="scr-weight" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              وزن (kg) *
            </label>
            <input
              id="scr-weight"
              type="text"
              dir="ltr"
              value={weightStr}
              onChange={(e) => setWeightStr(e.target.value)}
              className={`${INPUT_CLS} text-left tabular-nums`}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label htmlFor="scr-vision" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            وضعیت بینایی
          </label>
          <select id="scr-vision" value={visionStatus} onChange={(e) => setVisionStatus(e.target.value as ScreeningCheckStatus)} className={INPUT_CLS}>
            {CHECK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{SCREENING_STATUS_META[opt].labelFa}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="scr-hearing" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            وضعیت شنوایی
          </label>
          <select id="scr-hearing" value={hearingStatus} onChange={(e) => setHearingStatus(e.target.value as ScreeningCheckStatus)} className={INPUT_CLS}>
            {CHECK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{SCREENING_STATUS_META[opt].labelFa}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="scr-dental" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            دهان و دندان
          </label>
          <select id="scr-dental" value={dentalStatus} onChange={(e) => setDentalStatus(e.target.value as ScreeningCheckStatus)} className={INPUT_CLS}>
            {CHECK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{SCREENING_STATUS_META[opt].labelFa}</option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={saving || students.length === 0}
          className="min-h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4 shrink-0" />
          <span>ثبت سنجش رشد</span>
        </button>
      </div>

      <div>
        <label htmlFor="scr-notes" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
          یادداشت ارزیابی یا ارجاع (اختیاری)
        </label>
        <input
          id="scr-notes"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="توصیه به تغذیه، ارجاع بینایی‌سنجی یا معاینه دندانپزشکی..."
          className={INPUT_CLS}
        />
      </div>
    </form>
  );
};
