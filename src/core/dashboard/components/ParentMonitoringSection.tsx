// Parent Dashboard 4-Period Strip, 6 Read-Only Monitoring Cards & A4/A5 Print Summary Table
import React from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  PlayCircle,
} from 'lucide-react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import { formatJalaliDisplay } from '../../../lib/jalali';
import type { PeriodNumber, Student } from '../../../types/domain';
import { PARENT_STATUS_BADGE, type ParentDashboardMetrics } from '../dashboardHelpers';
import { ParentPrintReport } from './ParentPrintReport';

interface ParentMonitoringSectionProps {
  linkedStudent: Student;
  defaultWorkdayJalali: string;
  gradebookCount: number;
  onlineExamSubmissionsCount: number;
  parentMetrics: ParentDashboardMetrics;
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const ParentMonitoringSection: React.FC<ParentMonitoringSectionProps> = ({
  linkedStudent,
  defaultWorkdayJalali,
  gradebookCount,
  onlineExamSubmissionsCount,
  parentMetrics,
  isPluginEnabled,
  navigate,
}) => {
  const {
    childClass,
    todayByPeriod,
    linkedVirtualSessionsCount,
    onlinePresentCount,
    hwSubmittedCount,
    hwTotalCount,
    flippedCompletedCount,
    avgFlippedWatchPct,
    studentRewards,
  } = parentMetrics;

  return (
    <>
      {/* Today's 4-Period Read-Only Strip */}
      <section className="no-print rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                وضعیت ۴ زنگ امروز ({formatJalaliDisplay(defaultWorkdayJalali, true)})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                حضور در کلاس‌های مجازی: {toPersianDigits(onlinePresentCount)} جلسه از{' '}
                {toPersianDigits(linkedVirtualSessionsCount)} جلسه کلاس.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isPluginEnabled('student-attendance') && (
              <button
                type="button"
                onClick={() => navigate('/student-attendance')}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
              >
                <span>گزارش حضور حضوری</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            {isPluginEnabled('virtual-classes') && (
              <button
                type="button"
                onClick={() => navigate('/virtual-classes')}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
              >
                <span>کلاس‌های مجازی</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([1, 2, 3, 4] as PeriodNumber[]).map((p) => {
            const st = todayByPeriod.get(p) ?? 'present';
            const badge = PARENT_STATUS_BADGE[st];
            return (
              <div
                key={p}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                  زنگ {toPersianDigits(p)}
                </span>
                <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${badge.badgeClass}`}>
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Read-Only Parent Monitoring Cards */}
      <section
        aria-label="بخش‌های نظارت تحصیلی فرزند"
        className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
      >
        {isPluginEnabled('gradebook') && (
          <button
            type="button"
            onClick={() => navigate('/gradebook')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نمرات و کارنامه توصیفی فرزند
              </span>
              <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(gradebookCount)} رکورد ثبت‌شده · مشاهده روند ماهانه و چاپ کارنامه
              (فقط مشاهده)
            </p>
          </button>
        )}

        {isPluginEnabled('online-exams') && (
          <button
            type="button"
            onClick={() => navigate('/online-exams')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نتایج و کارنامه آزمون‌های آنلاین
              </span>
              <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(onlineExamSubmissionsCount)} کارنامه آماده مشاهده · بدون امکان شرکت
              به‌جای دانش‌آموز
            </p>
          </button>
        )}

        {isPluginEnabled('homework') && (
          <button
            type="button"
            onClick={() => navigate('/homework')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                گزارش انجام تکالیف فرزند
              </span>
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(hwSubmittedCount)} ارسال‌شده از {toPersianDigits(hwTotalCount)} تکلیف
              · مشاهده بازخورد معلم (فقط مشاهده)
            </p>
          </button>
        )}

        {isPluginEnabled('flipped-video') && (
          <button
            type="button"
            onClick={() => navigate('/flipped-video')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                گزارش تماشای کلاس وارونه
              </span>
              <PlayCircle className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              میانگین تماشا {formatPersianPercent(avgFlippedWatchPct)} ·{' '}
              {toPersianDigits(flippedCompletedCount)} میکروآزمون انجام‌شده (فقط مشاهده)
            </p>
          </button>
        )}

        {isPluginEnabled('rewards') && (
          <button
            type="button"
            onClick={() => navigate('/rewards')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                تشویق‌ها و لوح‌های تقدیر فرزند
              </span>
              <Award className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(studentRewards.length)} نشان و لوح تقدیر · قابل چاپ در قطع A4 و A5
            </p>
          </button>
        )}

        {isPluginEnabled('timetable') && (
          <button
            type="button"
            onClick={() => navigate('/timetable')}
            className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 p-4 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                برنامه هفتگی کلاس فرزند
              </span>
              <CalendarDays className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مشاهده و چاپ برنامه هفتگی {childClass?.name ?? 'کلاس'}
            </p>
          </button>
        )}
      </section>

      <ParentPrintReport
        linkedStudent={linkedStudent}
        gradebookCount={gradebookCount}
        onlineExamSubmissionsCount={onlineExamSubmissionsCount}
        parentMetrics={parentMetrics}
      />
    </>
  );
};
