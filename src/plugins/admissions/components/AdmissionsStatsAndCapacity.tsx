// Top KPI Stats Strip & Per-Grade Capacity Progress Bars with Inline Capacity Editor
import React, { useState } from 'react';
import { Check, Edit3, X } from 'lucide-react';
import { toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import type { AdmissionsStats, GradeCapacitySummaryRow } from '../admissionsHelpers';

interface AdmissionsStatsAndCapacityProps {
  stats: AdmissionsStats;
  capacityRows: GradeCapacitySummaryRow[];
  canManageCapacity: boolean;
  onSaveGradeCapacity: (gradeLevel: number, totalCapacity: number) => Promise<boolean>;
}

export const AdmissionsStatsAndCapacity: React.FC<AdmissionsStatsAndCapacityProps> = ({
  stats,
  capacityRows,
  canManageCapacity,
  onSaveGradeCapacity,
}) => {
  const [editingGrade, setEditingGrade] = useState<number | null>(null);
  const [draftCapacity, setDraftCapacity] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const startEdit = (row: GradeCapacitySummaryRow) => {
    setEditingGrade(row.gradeLevel);
    setDraftCapacity(String(row.totalCapacity));
  };

  const commitEdit = async (gradeLevel: number) => {
    const num = Number(toAsciiDigits(draftCapacity).trim());
    if (!Number.isFinite(num) || num < 1 || num > 500) return;
    setSaving(true);
    const ok = await onSaveGradeCapacity(gradeLevel, Math.round(num));
    setSaving(false);
    if (ok) setEditingGrade(null);
  };

  return (
    <div className="space-y-4">
      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            کل پرونده‌های ثبت‌نام
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {toPersianDigits(stats.total)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            رد شده: {toPersianDigits(stats.rejected)} مورد
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            در انتظار بررسی اولیه
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {toPersianDigits(stats.pendingReview)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            نیازمند بررسی مدارک
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            دعوت به مصاحبه
          </div>
          <div className="mt-1.5 text-2xl font-bold text-sky-700 dark:text-sky-400">
            {toPersianDigits(stats.interviewScheduled)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            در صف ارزیابی و مصاحبه
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            آماده ثبت‌نام / تبدیل‌شده
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {toPersianDigits(stats.readyToEnroll)} / {toPersianDigits(stats.enrolled)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            پذیرفته‌شده · تبدیل‌شده به دانش‌آموز
          </div>
        </div>
      </div>

      {/* Per-Grade Capacity Bars */}
      <section
        aria-label="ظرفیت پذیرش هر پایه"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ظرفیت پذیرش به تفکیک پایه تحصیلی
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مجموع دانش‌آموزان فعال و پرونده‌های پذیرفته‌شده یا در انتظار شهریه نسبت به سقف هر پایه
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 tabular-nums">
          {capacityRows.map((row) => {
            const barColor = row.isFull
              ? 'bg-rose-600'
              : row.isNearFull
                ? 'bg-amber-500'
                : 'bg-indigo-600';
            const statusTextColor = row.isFull
              ? 'text-rose-700 dark:text-rose-400'
              : row.isNearFull
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-600 dark:text-slate-300';
            const isEditing = editingGrade === row.gradeLevel;

            return (
              <div
                key={row.gradeLevel}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {row.gradeTitleFa}
                  </span>

                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`ظرفیت جدید ${row.gradeTitleFa}`}
                        value={draftCapacity}
                        onChange={(e) => setDraftCapacity(e.target.value)}
                        className="w-16 h-7 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 px-2 text-xs text-center"
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void commitEdit(row.gradeLevel)}
                        aria-label="ذخیره ظرفیت"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingGrade(null)}
                        aria-label="انصراف"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-semibold ${statusTextColor}`}>
                        {toPersianDigits(row.occupiedCount)} از {toPersianDigits(row.totalCapacity)}{' '}
                        نفر
                      </span>
                      {canManageCapacity && (
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          aria-label={`ویرایش ظرفیت ${row.gradeTitleFa}`}
                          title="ویرایش سقف ظرفیت"
                          className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={row.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`تکمیل ظرفیت ${row.gradeTitleFa}`}
                  className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"
                >
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    فعال: {toPersianDigits(row.activeStudentsCount)} · در جریان پذیرش:{' '}
                    {toPersianDigits(row.acceptedPipelineCount)}
                  </span>
                  <span className={row.isFull ? 'font-bold text-rose-600 dark:text-rose-400' : ''}>
                    {row.isFull ? 'تکمیل ظرفیت' : `${toPersianDigits(row.percent)}٪`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
