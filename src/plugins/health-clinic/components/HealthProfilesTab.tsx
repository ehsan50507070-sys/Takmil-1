// Tab 1: Student Health Profiles Roster with Search, Class Filter & Medical Alerts Toggle
import React from 'react';
import { AlertTriangle, Edit3, Search, ShieldOff } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { ClassRoom, Student, StudentHealthProfile } from '../../../types/domain';
import { ALERT_LEVEL_META, BLOOD_TYPE_LABELS_FA } from '../healthClinicHelpers';
import { MedicalAlertBadge } from '../MedicalAlertBadge';

interface HealthProfileRow {
  student: Student;
  classroom?: ClassRoom;
  profile?: StudentHealthProfile;
}

interface HealthProfilesTabProps {
  rows: HealthProfileRow[];
  classes: ClassRoom[];
  search: string;
  onSearchChange: (val: string) => void;
  classFilter: string;
  onClassFilterChange: (val: string) => void;
  alertsOnly: boolean;
  onAlertsOnlyChange: (val: boolean) => void;
  canManage: boolean;
  onSelectStudent: (student: Student) => void;
}

export const HealthProfilesTab: React.FC<HealthProfilesTabProps> = ({
  rows,
  classes,
  search,
  onSearchChange,
  classFilter,
  onClassFilterChange,
  alertsOnly,
  onAlertsOnlyChange,
  canManage,
  onSelectStudent,
}) => {
  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="جستجوی نام دانش‌آموز، کد ملی، حساسیت یا بیماری..."
            aria-label="جستجوی پرونده سلامت دانش‌آموز"
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-10 pl-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          aria-label="فیلتر بر اساس کلاس"
          value={classFilter}
          onChange={(e) => onClassFilterChange(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="all">همه کلاس‌ها</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-pressed={alertsOnly}
          onClick={() => onAlertsOnlyChange(!alertsOnly)}
          className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            alertsOnly
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>فقط دارای هشدار پزشکی</span>
        </button>
      </div>

      {/* Students Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              دانش‌آموزی با شرایط فیلتر انتخاب‌شده یافت نشد.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              فیلتر هشدار پزشکی یا متن جستجو را تغییر دهید تا همه دانش‌آموزان نمایش داده شوند.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">دانش‌آموز و کلاس</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">گروه خونی</th>
                  <th className="py-3 px-3 font-semibold">حساسیت و بیماری زمینه‌ای</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">ورزش سنگین</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">تماس اضطراری</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">وضعیت هشدار</th>
                  <th className="py-3 px-4 font-semibold text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map(({ student, classroom, profile }) => {
                  const alertMeta = ALERT_LEVEL_META[profile?.alertLevel ?? 'normal'];
                  return (
                    <tr
                      key={student.id}
                      onClick={() => onSelectStudent(student)}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {student.fullName}
                          </span>
                          <MedicalAlertBadge profile={profile} compact />
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {classroom?.name ?? 'بدون کلاس'} · کد ملی:{' '}
                          {toPersianDigits(student.nationalId)}
                        </div>
                      </td>

                      <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap tabular-nums">
                        {profile ? BLOOD_TYPE_LABELS_FA[profile.bloodType] : 'ثبت نشده'}
                      </td>

                      <td className="py-3 px-3 max-w-xs">
                        {profile && (profile.allergies || profile.chronicConditions) ? (
                          <div className="space-y-0.5 text-xs">
                            {profile.allergies && (
                              <div className="text-slate-800 dark:text-slate-200 truncate">
                                حساسیت: {profile.allergies}
                              </div>
                            )}
                            {profile.chronicConditions && (
                              <div className="text-slate-600 dark:text-slate-400 truncate">
                                بیماری: {profile.chronicConditions}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">موردی ثبت نشده</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs">
                        {profile?.exemptFromHeavySports ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                            <ShieldOff className="w-3.5 h-3.5" />
                            معاف از ورزش سنگین
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">مجاز</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        <div dir="ltr" className="text-right">
                          {toPersianDigits(profile?.emergencyContactPhone || student.parentMobile)}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs">
                        <span className={`font-semibold ${alertMeta.textClass}`}>
                          {alertMeta.shortLabelFa}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStudent(student);
                          }}
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{canManage ? 'ویرایش پرونده' : 'مشاهده'}</span>
                        </button>
                      </td>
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
