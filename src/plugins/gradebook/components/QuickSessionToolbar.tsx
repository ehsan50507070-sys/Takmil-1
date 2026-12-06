// Toolbar for QuickClassSessionModal: Class, Period, Jalali Date, Subject, Reference Homework & Search
import React from 'react';
import { CheckCheck, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { addDaysToJalali } from '../../../lib/jalali';
import type { ClassRoom, HomeworkAssignment, PeriodNumber } from '../../../types/domain';

interface QuickSessionToolbarProps {
  classes: ClassRoom[];
  classId: string;
  onClassChange: (id: string) => void;
  period: PeriodNumber;
  onPeriodChange: (p: PeriodNumber) => void;
  jalaliDate: string;
  onDateChange: (d: string) => void;
  subject: string;
  availableSubjects: string[];
  onSubjectChange: (s: string) => void;
  classAssignments: HomeworkAssignment[];
  selectedAssignmentId: string;
  onAssignmentChange: (id: string) => void;
  searchTerm: string;
  onSearchChange: (q: string) => void;
  disabled: boolean;
  onMarkAllPresent: () => void;
}

const CTRL_CLS =
  'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100';

export const QuickSessionToolbar: React.FC<QuickSessionToolbarProps> = ({
  classes,
  classId,
  onClassChange,
  period,
  onPeriodChange,
  jalaliDate,
  onDateChange,
  subject,
  availableSubjects,
  onSubjectChange,
  classAssignments,
  selectedAssignmentId,
  onAssignmentChange,
  searchTerm,
  onSearchChange,
  disabled,
  onMarkAllPresent,
}) => {
  return (
    <div className="p-3.5 sm:p-4 bg-slate-50/70 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div>
          <label htmlFor="qs-class" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            کلاس
          </label>
          <select id="qs-class" value={classId} onChange={(e) => onClassChange(e.target.value)} className={CTRL_CLS}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            زنگ درسی
          </span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            {([1, 2, 3, 4] as PeriodNumber[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPeriodChange(p)}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  period === p
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                زنگ {toPersianDigits(p)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="qs-date" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            تاریخ شمسی جلسه
          </label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDateChange(addDaysToJalali(jalaliDate, -1))}
              aria-label="روز قبل"
              className="min-h-[42px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <input
              id="qs-date"
              type="text"
              dir="ltr"
              value={jalaliDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-center text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => onDateChange(addDaysToJalali(jalaliDate, 1))}
              aria-label="روز بعد"
              className="min-h-[42px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="qs-subject" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            درس جلسه
          </label>
          <select id="qs-subject" value={subject} onChange={(e) => onSubjectChange(e.target.value)} className={CTRL_CLS}>
            {availableSubjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجوی سریع نام یا کد دانش‌آموز..."
            aria-label="جستجوی دانش‌آموز در جلسه"
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            aria-label="انتخاب تکلیف جلسه قبل"
            value={selectedAssignmentId}
            onChange={(e) => onAssignmentChange(e.target.value)}
            className="min-h-[40px] sm:max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs text-slate-800 dark:text-slate-200"
          >
            {classAssignments.length === 0 ? (
              <option value="">تکلیف مرجع: ایجاد خودکار تکلیف کلاسی</option>
            ) : (
              classAssignments.map((hw) => (
                <option key={hw.id} value={hw.id}>تکلیف: {hw.title}</option>
              ))
            )}
          </select>

          <button
            type="button"
            disabled={disabled}
            onClick={onMarkAllPresent}
            className="min-h-[40px] px-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 shrink-0" />
            <span>حاضر کردن همه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
