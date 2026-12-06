// Tab 2: Annual Growth Screening & BMI History Table
import React from 'react';
import { Search, Trash2 } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type {
  BmiCategory,
  ClassRoom,
  HealthScreeningRecord,
  Student,
} from '../../../types/domain';
import { BMI_STATUS_META, SCREENING_STATUS_META } from '../healthClinicHelpers';
import { GrowthScreeningForm } from './GrowthScreeningForm';

interface GrowthScreeningTabProps {
  schoolId: string;
  defaultAcademicYear: string;
  todayJalali: string;
  canManage: boolean;
  students: Student[];
  studentMap: Map<string, Student>;
  classMap: Map<string, ClassRoom>;
  records: HealthScreeningRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  bmiFilter: BmiCategory | 'all';
  onBmiFilterChange: (val: BmiCategory | 'all') => void;
  onSaveScreening: (record: HealthScreeningRecord) => Promise<{ ok: boolean; errorFa?: string }>;
  onDeleteScreening: (recordId: string) => Promise<void>;
}

export const GrowthScreeningTab: React.FC<GrowthScreeningTabProps> = ({
  schoolId,
  defaultAcademicYear,
  todayJalali,
  canManage,
  students,
  studentMap,
  classMap,
  records,
  search,
  onSearchChange,
  bmiFilter,
  onBmiFilterChange,
  onSaveScreening,
  onDeleteScreening,
}) => {
  return (
    <div className="space-y-4">
      {canManage && (
        <GrowthScreeningForm
          schoolId={schoolId}
          defaultAcademicYear={defaultAcademicYear}
          todayJalali={todayJalali}
          students={students}
          onSave={onSaveScreening}
        />
      )}

      {/* Filter Row */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجو بر اساس نام دانش‌آموز، کد ملی یا سال تحصیلی..."
            aria-label="جستجوی سوابق پایش رشد"
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-10 pl-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          aria-label="فیلتر وضعیت BMI"
          value={bmiFilter}
          onChange={(e) => onBmiFilterChange(e.target.value as BmiCategory | 'all')}
          className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">همه وضعیت‌های BMI</option>
          {(['underweight', 'normal', 'overweight', 'obese'] as BmiCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {BMI_STATUS_META[cat].labelFa}
            </option>
          ))}
        </select>
      </div>

      {/* Records Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {records.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            هیچ رکورد پایش رشدی با فیلتر انتخاب‌شده ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">دانش‌آموز</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">سال / تاریخ</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">قد و وزن</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">شاخص BMI</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">بینایی / شنوایی / دندان</th>
                  <th className="py-3 px-3 font-semibold">توضیحات</th>
                  {canManage && <th className="py-3 px-4 font-semibold text-left">حذف</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {records.map((rec) => {
                  const st = studentMap.get(rec.studentId);
                  const cls = st ? classMap.get(st.classId) : undefined;
                  const bmiMeta = BMI_STATUS_META[rec.bmiStatus];
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {st?.fullName ?? 'دانش‌آموز نامشخص'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {cls?.name ?? '—'}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs tabular-nums">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {toPersianDigits(rec.jalaliDate)}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          سال {toPersianDigits(rec.academicYear)}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs tabular-nums text-slate-700 dark:text-slate-200">
                        {toPersianDigits(rec.heightCm)} سم · {toPersianDigits(rec.weightKg)} کگ
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${bmiMeta.surfaceClass}`}
                        >
                          <span>{toPersianDigits(rec.bmi.toFixed(1))}</span>
                          <span>·</span>
                          <span>{bmiMeta.labelFa}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs space-y-0.5">
                        <div>
                          بینایی:{' '}
                          <span className={`font-semibold ${SCREENING_STATUS_META[rec.visionStatus].textClass}`}>
                            {SCREENING_STATUS_META[rec.visionStatus].labelFa}
                          </span>
                        </div>
                        <div>
                          شنوایی:{' '}
                          <span className={`font-semibold ${SCREENING_STATUS_META[rec.hearingStatus].textClass}`}>
                            {SCREENING_STATUS_META[rec.hearingStatus].labelFa}
                          </span>
                        </div>
                        <div>
                          دندان:{' '}
                          <span className={`font-semibold ${SCREENING_STATUS_META[rec.dentalStatus].textClass}`}>
                            {SCREENING_STATUS_META[rec.dentalStatus].labelFa}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                        {rec.notes || '—'}
                      </td>

                      {canManage && (
                        <td className="py-3 px-4 text-left whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void onDeleteScreening(rec.id)}
                            aria-label="حذف رکورد پایش رشد"
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
