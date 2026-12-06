// Search, Grade Filter & 6-Status Workflow Filter Bar for AdmissionsPage
import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { ApplicantStatus } from '../../../types/domain';
import {
  ALL_GRADE_LEVELS,
  APPLICANT_STATUS_META,
  APPLICANT_STATUS_ORDER,
  getGradeLabelFa,
} from '../admissionsHelpers';

interface AdmissionsFilterBarProps {
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  gradeFilter: 'all' | number;
  onChangeGradeFilter: (g: 'all' | number) => void;
  statusFilter: 'all' | ApplicantStatus;
  onChangeStatusFilter: (s: 'all' | ApplicantStatus) => void;
  availableGrades: number[];
  totalCount: number;
  filteredCount: number;
}

export const AdmissionsFilterBar: React.FC<AdmissionsFilterBarProps> = ({
  searchQuery,
  onChangeSearch,
  gradeFilter,
  onChangeGradeFilter,
  statusFilter,
  onChangeStatusFilter,
  availableGrades,
  totalCount,
  filteredCount,
}) => {
  const hasFilters = Boolean(searchQuery.trim()) || gradeFilter !== 'all' || statusFilter !== 'all';
  const gradeOptions = availableGrades.length > 0 ? availableGrades : [...ALL_GRADE_LEVELS];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="جستجوی نام متقاضی، کد ملی، ولی یا مدرسه قبلی..."
            aria-label="جستجو در فهرست متقاضیان"
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <select
          aria-label="فیلتر بر اساس پایه مورد تقاضا"
          value={gradeFilter === 'all' ? 'all' : String(gradeFilter)}
          onChange={(e) =>
            onChangeGradeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
        >
          <option value="all">همه پایه‌های تحصیلی</option>
          {gradeOptions.map((g) => (
            <option key={g} value={g}>
              {getGradeLabelFa(g)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <select
            aria-label="فیلتر بر اساس وضعیت پرونده"
            value={statusFilter}
            onChange={(e) => onChangeStatusFilter(e.target.value as 'all' | ApplicantStatus)}
            className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
          >
            <option value="all">همه وضعیت‌های پرونده</option>
            {APPLICANT_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {APPLICANT_STATUS_META[st].labelFa}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onChangeSearch('');
                onChangeGradeFilter('all');
                onChangeStatusFilter('all');
              }}
              aria-label="پاک کردن فیلترها"
              title="حذف فیلترها"
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Interactive Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="فیلتر سریع وضعیت">
          <button
            type="button"
            onClick={() => onChangeStatusFilter('all')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            همه
          </button>
          {APPLICANT_STATUS_ORDER.map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => onChangeStatusFilter(st)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {APPLICANT_STATUS_META[st].labelFa}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          نمایش {toPersianDigits(filteredCount)} از {toPersianDigits(totalCount)} پرونده
        </span>
      </div>
    </div>
  );
};
