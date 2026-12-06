// Tab 3: Clinic Visits Log with Date Filter & One-Click Parent Notified Button
import React from 'react';
import { BellRing, Calendar, CheckCircle2, PhoneCall, Search, Trash2 } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type {
  ClassRoom,
  ClinicVisitRecord,
  Student,
  StudentHealthProfile,
} from '../../../types/domain';
import { MedicalAlertBadge } from '../MedicalAlertBadge';
import { ClinicVisitForm } from './ClinicVisitForm';

interface ClinicVisitsTabProps {
  schoolId: string;
  todayJalali: string;
  canManage: boolean;
  students: Student[];
  studentMap: Map<string, Student>;
  classMap: Map<string, ClassRoom>;
  profileByStudentId: Map<string, StudentHealthProfile>;
  visits: ClinicVisitRecord[];
  search: string;
  onSearchChange: (val: string) => void;
  dateFilter: string;
  onDateFilterChange: (val: string) => void;
  pendingOnly: boolean;
  onPendingOnlyChange: (val: boolean) => void;
  onSaveVisit: (visit: ClinicVisitRecord) => Promise<{ ok: boolean; errorFa?: string }>;
  onToggleParentNotified: (visitId: string, nextValue: boolean) => Promise<void>;
  onDeleteVisit: (visitId: string) => Promise<void>;
}

export const ClinicVisitsTab: React.FC<ClinicVisitsTabProps> = ({
  schoolId,
  todayJalali,
  canManage,
  students,
  studentMap,
  classMap,
  profileByStudentId,
  visits,
  search,
  onSearchChange,
  dateFilter,
  onDateFilterChange,
  pendingOnly,
  onPendingOnlyChange,
  onSaveVisit,
  onToggleParentNotified,
  onDeleteVisit,
}) => {
  return (
    <div className="space-y-4">
      {canManage && (
        <ClinicVisitForm
          schoolId={schoolId}
          todayJalali={todayJalali}
          students={students}
          onSave={onSaveVisit}
        />
      )}

      {/* Filter Bar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجوی دانش‌آموز، علت مراجعه یا اقدام انجام‌شده..."
            aria-label="جستجوی دفترچه مراجعات"
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-10 pl-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              dir="ltr"
              value={dateFilter}
              onChange={(e) => onDateFilterChange(e.target.value)}
              placeholder="1405/07/15"
              aria-label="فیلتر تاریخ شمسی"
              className="w-36 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pr-9 pl-2.5 text-sm text-left tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
          {dateFilter ? (
            <button
              type="button"
              onClick={() => onDateFilterChange('')}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              همه تاریخ‌ها
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDateFilterChange(todayJalali)}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              فقط امروز
            </button>
          )}
        </div>

        <button
          type="button"
          aria-pressed={pendingOnly}
          onClick={() => onPendingOnlyChange(!pendingOnly)}
          className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            pendingOnly
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}
        >
          <BellRing className="w-3.5 h-3.5 shrink-0" />
          <span>اطلاع‌رسانی نشده به ولی</span>
        </button>
      </div>

      {/* Visits History Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {visits.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            مراجعه‌ای با فیلتر انتخاب‌شده در دفترچه اتاق بهداشت ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">تاریخ و ساعت</th>
                  <th className="py-3 px-3 font-semibold">دانش‌آموز</th>
                  <th className="py-3 px-3 font-semibold">علت مراجعه و اقدام انجام‌شده</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">اطلاع‌رسانی به ولی</th>
                  {canManage && <th className="py-3 px-4 font-semibold text-left">حذف</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visits.map((visit) => {
                  const st = studentMap.get(visit.studentId);
                  const cls = st ? classMap.get(st.classId) : undefined;
                  const profile = profileByStudentId.get(visit.studentId);
                  return (
                    <tr key={visit.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 whitespace-nowrap text-xs tabular-nums">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {toPersianDigits(visit.jalaliDate)}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          ساعت {toPersianDigits(visit.visitTime)}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {st?.fullName ?? 'دانش‌آموز نامشخص'}
                          </span>
                          <MedicalAlertBadge profile={profile} compact />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {cls?.name ?? '—'}
                          {st?.parentMobile ? ` · ${toPersianDigits(st.parentMobile)}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-md space-y-0.5 text-xs">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {visit.reason}
                        </div>
                        <div className="text-slate-700 dark:text-slate-300">
                          اقدام: {visit.actionTaken}
                        </div>
                        {visit.description && (
                          <div className="text-slate-500 dark:text-slate-400">
                            {visit.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {visit.parentNotified ? (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>اطلاع داده شد</span>
                          </div>
                        ) : canManage ? (
                          <button
                            type="button"
                            onClick={() => void onToggleParentNotified(visit.id, true)}
                            className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                          >
                            <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                            <span>اطلاع به ولی داده شد</span>
                          </button>
                        ) : (
                          <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                            در انتظار اطلاع‌رسانی
                          </span>
                        )}
                      </td>

                      {canManage && (
                        <td className="py-3 px-4 text-left whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void onDeleteVisit(visit.id)}
                            aria-label="حذف رکورد مراجعه"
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
