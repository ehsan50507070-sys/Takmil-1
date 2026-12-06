// Modal 2: Smart 3-Category Excel/CSV Import Preview (Students & Teachers)
import React from 'react';
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { PrintIconButton } from '../../print/PrintIconButton';
import type {
  SmartImportRowStatus,
  SmartImportSummary,
  SmartStudentImportRow,
  SmartTeacherImportRow,
} from '../smartCsvImport';

interface SmartCsvImportModalProps {
  csvModalMode: null | 'students' | 'teachers';
  onClose: () => void;
  schoolName: string;
  isViewingArchivedYear: boolean;
  studentImportSummary: SmartImportSummary<SmartStudentImportRow> | null;
  teacherImportSummary: SmartImportSummary<SmartTeacherImportRow> | null;
  csvFilterStatus: 'all' | SmartImportRowStatus;
  onChangeCsvFilterStatus: (status: 'all' | SmartImportRowStatus) => void;
  csvPasteText: string;
  onChangeCsvPasteText: (text: string) => void;
  smartImportReportPrintHtml: string;
  onReparseStudents: (raw: string) => void;
  onReparseTeachers: (raw: string) => void;
  onConfirmImport: () => void;
}

export const SmartCsvImportModal: React.FC<SmartCsvImportModalProps> = ({
  csvModalMode,
  onClose,
  schoolName,
  isViewingArchivedYear,
  studentImportSummary,
  teacherImportSummary,
  csvFilterStatus,
  onChangeCsvFilterStatus,
  csvPasteText,
  onChangeCsvPasteText,
  smartImportReportPrintHtml,
  onReparseStudents,
  onReparseTeachers,
  onConfirmImport,
}) => {
  if (!csvModalMode || (!studentImportSummary && !teacherImportSummary)) return null;

  const isStudents = csvModalMode === 'students';
  const validCount = isStudents
    ? (studentImportSummary?.validCount ?? 0)
    : (teacherImportSummary?.validCount ?? 0);
  const incompleteCount = isStudents
    ? (studentImportSummary?.incompleteCount ?? 0)
    : (teacherImportSummary?.incompleteCount ?? 0);
  const duplicateCount = isStudents
    ? (studentImportSummary?.duplicateCount ?? 0)
    : (teacherImportSummary?.duplicateCount ?? 0);
  const visibleRows = isStudents
    ? (studentImportSummary?.rows ?? []).filter(
        (r) => csvFilterStatus === 'all' || r.status === csvFilterStatus
      )
    : (teacherImportSummary?.rows ?? []).filter(
        (r) => csvFilterStatus === 'all' || r.status === csvFilterStatus
      );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="پیش‌نمایش ورود هوشمند اکسل"
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isStudents
                ? `پیش‌نمایش هوشمند ورود دانش‌آموزان (${schoolName})`
                : `پیش‌نمایش هوشمند ورود معلمان و کادر (${schoolName})`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ستون‌های فارسی به‌صورت خودکار تشخیص داده شدند. صرفاً ردیف‌های سبز (سالم) ثبت و ردیف‌های
              ناقص و تکراری مسدود می‌شوند.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PrintIconButton
              compact
              landscape
              documentLabel="گزارش بررسی اکسل ورود گروهی"
              html={smartImportReportPrintHtml}
            />
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Color-Coded Category Summary Cards */}
        <div className="px-5 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 tabular-nums">
          <button
            type="button"
            onClick={() => onChangeCsvFilterStatus(csvFilterStatus === 'valid' ? 'all' : 'valid')}
            className={`rounded-xl border p-3 text-right transition-colors ${
              csvFilterStatus === 'valid'
                ? 'bg-emerald-100 dark:bg-emerald-950 border-emerald-500'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <span>سالم و آماده ثبت</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-900 dark:text-emerald-200">
              {toPersianDigits(validCount)} ردیف
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeCsvFilterStatus(csvFilterStatus === 'incomplete' ? 'all' : 'incomplete')
            }
            className={`rounded-xl border p-3 text-right transition-colors ${
              csvFilterStatus === 'incomplete'
                ? 'bg-amber-100 dark:bg-amber-950 border-amber-500'
                : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
              <span>ناقص (مسدود — نیازمند اصلاح)</span>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="mt-1 text-xl font-extrabold text-amber-900 dark:text-amber-200">
              {toPersianDigits(incompleteCount)} ردیف
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeCsvFilterStatus(csvFilterStatus === 'duplicate' ? 'all' : 'duplicate')
            }
            className={`rounded-xl border p-3 text-right transition-colors ${
              csvFilterStatus === 'duplicate'
                ? 'bg-rose-100 dark:bg-rose-950 border-rose-500'
                : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-rose-800 dark:text-rose-300">
              <span>تکراری (مسدود)</span>
              <XCircle className="w-4 h-4" />
            </div>
            <div className="mt-1 text-xl font-extrabold text-rose-900 dark:text-rose-200">
              {toPersianDigits(duplicateCount)} ردیف
            </div>
          </button>
        </div>

        {/* Preview Table */}
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full text-right text-xs border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 px-2">ردیف</th>
                <th className="py-2 px-2">نام و نام خانوادگی</th>
                <th className="py-2 px-2">کد ملی</th>
                <th className="py-2 px-2">{isStudents ? 'کلاس / ولی' : 'تخصص / موبایل'}</th>
                <th className="py-2 px-2">وضعیت و دلیل اعتبارسنجی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleRows.map((row) => {
                const rowBg =
                  row.status === 'valid'
                    ? 'bg-emerald-50/30 dark:bg-emerald-950/15'
                    : row.status === 'incomplete'
                      ? 'bg-amber-50/40 dark:bg-amber-950/20'
                      : 'bg-rose-50/40 dark:bg-rose-950/20';
                return (
                  <tr key={row.rowNumber} className={rowBg}>
                    <td className="py-2 px-2 font-bold">{toPersianDigits(row.rowNumber)}</td>
                    <td className="py-2 px-2 font-semibold">{row.fullName || '—'}</td>
                    <td className="py-2 px-2">{toPersianDigits(row.nationalId || '—')}</td>
                    <td className="py-2 px-2">
                      {'parentName' in row
                        ? `${row.className} · ${row.parentName} (${toPersianDigits(row.parentMobile || '—')})`
                        : `${row.specialty} · ${toPersianDigits(row.mobile || '—')}`}
                    </td>
                    <td className="py-2 px-2">
                      {row.status === 'valid' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          سالم و آماده ثبت
                        </span>
                      ) : row.status === 'incomplete' ? (
                        <span className="text-amber-800 dark:text-amber-300 font-semibold">
                          ناقص: {row.reasons.join(' | ')}
                        </span>
                      ) : (
                        <span className="text-rose-700 dark:text-rose-400 font-bold">
                          {row.reasons.join(' | ')}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Optional quick paste re-parse box */}
          <details className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <summary className="text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
              ویرایش یا جای‌گذاری مستقیم متن اکسل / CSV
            </summary>
            <div className="mt-2 space-y-2">
              <textarea
                rows={4}
                value={csvPasteText}
                onChange={(e) => onChangeCsvPasteText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  isStudents ? onReparseStudents(csvPasteText) : onReparseTeachers(csvPasteText)
                }
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                بررسی مجدد ردیف‌ها
              </button>
            </div>
          </details>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ردیف‌های ناقص و تکراری به‌صورت خودکار نادیده گرفته می‌شوند.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={validCount === 0 || isViewingArchivedYear}
              onClick={onConfirmImport}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold"
            >
              ثبت نهایی {toPersianDigits(validCount)} ردیف سالم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
