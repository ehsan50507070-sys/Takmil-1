// Modal 4: Add / Edit Teacher & 4-Period Weekly Schedule Grid
import React from 'react';
import { X } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { PERSIAN_WEEKDAY_NAMES } from '../../../lib/jalali';
import type { ClassRoom, PeriodNumber, PersianWeekdayIndex, Teacher } from '../../../types/domain';

interface TeacherFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTeacher: Teacher | null;
  classes: ClassRoom[];
  activeWorkdays: PersianWeekdayIndex[];
  tErrors: string[];
  tFullName: string;
  onChangeTFullName: (v: string) => void;
  tNationalId: string;
  onChangeTNationalId: (v: string) => void;
  tMobile: string;
  onChangeTMobile: (v: string) => void;
  tSpecialty: string;
  onChangeTSpecialty: (v: string) => void;
  tQuota: string;
  onChangeTQuota: (v: string) => void;
  tAssignedClassIds: string[];
  onToggleAssignedClass: (classId: string) => void;
  tScheduleGrid: Record<string, string>;
  onChangeScheduleCell: (key: string, classId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const TeacherFormModal: React.FC<TeacherFormModalProps> = ({
  open,
  onClose,
  editingTeacher,
  classes,
  activeWorkdays,
  tErrors,
  tFullName,
  onChangeTFullName,
  tNationalId,
  onChangeTNationalId,
  tMobile,
  onChangeTMobile,
  tSpecialty,
  onChangeTSpecialty,
  tQuota,
  onChangeTQuota,
  tAssignedClassIds,
  onToggleAssignedClass,
  tScheduleGrid,
  onChangeScheduleCell,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingTeacher ? 'ویرایش معلم' : 'افزودن معلم جدید'}
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingTeacher ? 'ویرایش معلم و برنامه هفتگی' : 'افزودن معلم / همکار جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tErrors.length > 0 && (
          <div
            role="alert"
            className="mt-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200 space-y-1"
          >
            {tErrors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="t-name"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                نام و نام خانوادگی *
              </label>
              <input
                id="t-name"
                type="text"
                value={tFullName}
                onChange={(e) => onChangeTFullName(e.target.value)}
                placeholder="مثلاً استاد بابک کریمی"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="t-natid"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                کد ملی ۱۰ رقمی *
              </label>
              <input
                id="t-natid"
                type="text"
                dir="ltr"
                value={tNationalId}
                onChange={(e) => onChangeTNationalId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="t-mobile"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                شماره موبایل *
              </label>
              <input
                id="t-mobile"
                type="text"
                dir="ltr"
                value={tMobile}
                onChange={(e) => onChangeTMobile(e.target.value)}
                placeholder="0912..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="t-spec"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                تخصص / درس تدریسی *
              </label>
              <input
                id="t-spec"
                type="text"
                value={tSpecialty}
                onChange={(e) => onChangeTSpecialty(e.target.value)}
                placeholder="مثلاً دبیر ریاضی و علوم"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>
          </div>

          {/* Assigned Classes Multi-Check */}
          <div>
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              کلاس‌های مجاز برای ثبت حضور و غیاب توسط این معلم:
            </span>
            <div className="flex flex-wrap gap-2">
              {classes.map((cls) => {
                const checked = tAssignedClassIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onToggleAssignedClass(cls.id)}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      checked
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cls.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekly 4-Period Schedule Grid */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                برنامه ۴ زنگه هفتگی (خانه‌های خالی به‌عنوان «همکار آزاد» در جایگزینی پیشنهاد می‌شوند)
              </span>
              <div className="flex items-center gap-1.5 text-xs">
                <label htmlFor="t-quota" className="text-slate-500">
                  سقف موظف:
                </label>
                <input
                  id="t-quota"
                  type="text"
                  dir="ltr"
                  value={tQuota}
                  onChange={(e) => onChangeTQuota(e.target.value)}
                  className="w-12 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 text-center tabular-nums"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                    <th className="p-2 font-semibold">روز کاری</th>
                    {([1, 2, 3, 4] as PeriodNumber[]).map((p) => (
                      <th key={p} className="p-2 text-center font-semibold">
                        زنگ {toPersianDigits(p)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeWorkdays.map((wd) => (
                    <tr key={wd}>
                      <td className="p-2 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {PERSIAN_WEEKDAY_NAMES[wd]}
                      </td>
                      {([1, 2, 3, 4] as PeriodNumber[]).map((p) => {
                        const key = `${wd}:${p}`;
                        return (
                          <td key={key} className="p-1.5">
                            <select
                              aria-label={`${PERSIAN_WEEKDAY_NAMES[wd]} زنگ ${toPersianDigits(p)}`}
                              value={tScheduleGrid[key] ?? ''}
                              onChange={(e) => onChangeScheduleCell(key, e.target.value)}
                              className="w-full min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 text-[11px]"
                            >
                              <option value="">آزاد (بدون کلاس)</option>
                              {classes.map((cls) => (
                                <option key={cls.id} value={cls.id}>
                                  {cls.name}
                                </option>
                              ))}
                            </select>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              {editingTeacher ? 'ذخیره تغییرات معلم' : 'ثبت معلم و برنامه هفتگی'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
