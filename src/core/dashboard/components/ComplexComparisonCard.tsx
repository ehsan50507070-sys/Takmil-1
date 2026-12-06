// Complex-Admin Exclusive 3-School Comparison Widget («مقایسه ۳ مدرسه»)
import React from 'react';
import { Building2, Users } from 'lucide-react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import type { SchoolComparisonRow } from '../../data/slices/types';

interface ComplexComparisonCardProps {
  complexComparison: SchoolComparisonRow[];
  activeSchoolId: string;
  totalImplementedAddons: number;
  setActiveSchoolId: (schoolId: string) => void;
}

export const ComplexComparisonCard: React.FC<ComplexComparisonCardProps> = ({
  complexComparison,
  activeSchoolId,
  totalImplementedAddons,
  setActiveSchoolId,
}) => {
  if (complexComparison.length === 0) return null;

  return (
    <section
      aria-label="مقایسه ۳ مدرسه مجموعه"
      className="no-print rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مقایسه ۳ مدرسه مجموعه
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              نمای تجمیعی ویژه مدیر کل مجموعه — داده‌های هر واحد کاملاً ایزوله نگهداری می‌شوند.
            </p>
          </div>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums">
          <Users className="w-3.5 h-3.5" />
          مجموع دانش‌آموزان:{' '}
          {toPersianDigits(complexComparison.reduce((acc, row) => acc + row.studentCount, 0))} نفر
        </span>
      </div>

      <div className="w-full max-w-full overflow-x-auto">
        <table className="w-full text-right text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-2.5 px-3">واحد آموزشی</th>
              <th className="py-2.5 px-3 text-center">دانش‌آموز / کلاس</th>
              <th className="py-2.5 px-3 text-center">نرخ حضور امروز</th>
              <th className="py-2.5 px-3 text-center">نیاز جایگزین</th>
              <th className="py-2.5 px-3 text-center">بسته‌های فعال</th>
              <th className="py-2.5 px-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
            {complexComparison.map((row) => {
              const isCurrent = row.school.id === activeSchoolId;
              return (
                <tr
                  key={row.school.id}
                  className={isCurrent ? 'bg-slate-50/90 dark:bg-slate-800/40' : ''}
                >
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {row.school.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      مدیر: {row.school.principalName}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {toPersianDigits(row.studentCount)} نفر · {toPersianDigits(row.classCount)} کلاس
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-700 dark:text-emerald-400">
                    {formatPersianPercent(row.presentRatePercent)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={
                        row.pendingSubstitutionsToday > 0
                          ? 'font-bold text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {toPersianDigits(row.pendingSubstitutionsToday)} مورد
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {toPersianDigits(row.enabledAddonsCount)} از{' '}
                    {toPersianDigits(totalImplementedAddons)}
                  </td>
                  <td className="py-3 px-3 text-left">
                    {isCurrent ? (
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        واحد فعال
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveSchoolId(row.school.id)}
                        className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        ورود به پنل
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
