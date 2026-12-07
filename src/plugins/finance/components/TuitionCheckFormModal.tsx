// Modal Form for Adding / Editing a Sayad Tuition Check («ثبت چک صیادی شهریه»)
import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, X } from 'lucide-react';
import { formatToman, toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import { validateJalaliDate } from '../../../core/validation/validators';
import type {
  ClassRoom,
  Student,
  TuitionCheck,
  TuitionCheckStatus,
} from '../../../types/domain';
import {
  formatRialEquivalent,
  generateOfficialReceiptSerial,
  generateTrackingCode,
  IRANIAN_BANKS,
  normalizeSayadId,
  TUITION_CHECK_STATUS_LABELS,
  validateSayadId,
} from '../financeHelpers';

interface TuitionCheckFormModalProps {
  open: boolean;
  schoolId: string;
  activeUserName: string;
  todayJalali: string;
  existingChecksCount: number;
  students: Student[];
  classes: ClassRoom[];
  onClose: () => void;
  onSave: (check: TuitionCheck) => { ok: boolean; errorFa?: string };
}

export const TuitionCheckFormModal: React.FC<TuitionCheckFormModalProps> = ({
  open,
  schoolId,
  activeUserName,
  todayJalali,
  existingChecksCount,
  students,
  classes,
  onClose,
  onSave,
}) => {
  const activeStudents = students.filter((s) => s.active);
  const firstStudent = activeStudents[0];

  const [studentId, setStudentId] = useState(firstStudent?.id ?? '');
  const [checkNumber, setCheckNumber] = useState('');
  const [sayadId, setSayadId] = useState('');
  const [bankName, setBankName] = useState(IRANIAN_BANKS[1] ?? 'بانک ملت');
  const [amountInput, setAmountInput] = useState('4500000');
  const [dueDateJalali, setDueDateJalali] = useState(todayJalali);
  const [issuerName, setIssuerName] = useState(firstStudent?.parentName ?? '');
  const [status, setStatus] = useState<TuitionCheckStatus>('in_safe');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const normalizedSayad = normalizeSayadId(sayadId);
  const amountNum = Math.max(0, Number(toAsciiDigits(amountInput).replace(/,/g, '')) || 0);

  const handleStudentChange = (nextId: string) => {
    setStudentId(nextId);
    const st = activeStudents.find((s) => s.id === nextId);
    if (st?.parentName) setIssuerName(st.parentName);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const student = activeStudents.find((s) => s.id === studentId);
    if (!student) {
      setError('لطفاً دانش‌آموز مربوطه را انتخاب کنید.');
      return;
    }
    if (!checkNumber.trim()) {
      setError('وارد کردن شماره چک الزامی است.');
      return;
    }
    if (!validateSayadId(normalizedSayad)) {
      setError('شناسه صیاد باید دقیقاً ۱۶ رقم عددی باشد.');
      return;
    }
    if (amountNum <= 0) {
      setError('مبلغ چک باید بزرگ‌تر از صفر باشد.');
      return;
    }
    const cleanDue = toAsciiDigits(dueDateJalali).trim();
    if (!validateJalaliDate(cleanDue)) {
      setError('تاریخ سررسید جلالی معتبر نیست (فرمت صحیح: 1405/10/15).');
      return;
    }
    if (!issuerName.trim()) {
      setError('نام صادرکننده چک را وارد کنید.');
      return;
    }

    const nowIso = new Date().toISOString();
    const record: TuitionCheck = {
      id: `${schoolId}:chk:${Date.now().toString(36)}`,
      schoolId,
      studentId: student.id,
      classId: student.classId,
      checkNumber: toAsciiDigits(checkNumber).trim(),
      sayadId: normalizedSayad,
      bankName: bankName.trim() || 'بانک ملت',
      amountToman: Math.round(amountNum),
      dueDateJalali: cleanDue,
      issuerName: issuerName.trim(),
      status,
      receiptSerial: generateOfficialReceiptSerial('SR', existingChecksCount),
      trackingCode: generateTrackingCode('CHK'),
      receivedDateJalali: todayJalali,
      notes: notes.trim() || undefined,
      recordedBy: activeUserName,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const res = onSave(record);
    if (!res.ok) {
      setError(res.errorFa ?? 'خطا در ثبت چک صیادی.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ثبت چک صیادی جدید"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
              ثبت چک صیادی جدید شهریه
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن فرم چک"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && (
            <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-rose-800 dark:text-rose-200 font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                دانش‌آموز
              </label>
              <select
                value={studentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-slate-900 dark:text-slate-100"
              >
                {activeStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName} — {classMap.get(st.classId) ?? ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                نام صادرکننده چک
              </label>
              <input
                type="text"
                required
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
                placeholder="نام و نام خانوادگی صاحب حساب"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  شناسه ۱۶ رقمی صیاد
                </label>
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    normalizedSayad.length === 16
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400'
                  }`}
                >
                  {toPersianDigits(normalizedSayad.length)} / ۱۶ رقم
                </span>
              </div>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                maxLength={16}
                required
                value={normalizedSayad}
                onChange={(e) => setSayadId(normalizeSayadId(e.target.value))}
                placeholder="4050091284100234"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-left font-bold tracking-wider tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                شماره چک (سری و سریال)
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
                placeholder="842319"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-left font-semibold tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                نام بانک
              </label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-slate-900 dark:text-slate-100"
              >
                {IRANIAN_BANKS.map((bank) => (
                  <option key={bank} value={bank}>
                    {bank}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                تاریخ سررسید جلالی
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={dueDateJalali}
                onChange={(e) => setDueDateJalali(e.target.value)}
                placeholder="1405/11/15"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-center font-semibold tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                مبلغ چک (تومان)
              </label>
              <input
                type="number"
                min={10000}
                step={50000}
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
              />
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {formatToman(amountNum)} · معادل {formatRialEquivalent(amountNum)}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                وضعیت چک
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TuitionCheckStatus)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(TUITION_CHECK_STATUS_LABELS) as TuitionCheckStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {TUITION_CHECK_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              توضیحات (بابت کدام قسط / شعبه / ثبت در سامانه صیاد)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثلاً بابت قسط پنجم شهریه — تایید ثبت در سامانه صیاد انجام شد"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>ثبت چک و صدور کد رهگیری</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
