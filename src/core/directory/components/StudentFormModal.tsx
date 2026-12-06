// Modal 1: Add / Edit Student with automatic dual Student + Parent account generation
import React from 'react';
import { X } from 'lucide-react';
import type { ClassRoom, Student } from '../../../types/domain';

interface StudentFormModalProps {
  open: boolean;
  onClose: () => void;
  schoolName: string;
  classes: ClassRoom[];
  editingStudent: Student | null;
  stErrors: string[];
  stFullName: string;
  onChangeStFullName: (v: string) => void;
  stNationalId: string;
  onChangeStNationalId: (v: string) => void;
  stClassId: string;
  onChangeStClassId: (v: string) => void;
  stBirthDate: string;
  onChangeStBirthDate: (v: string) => void;
  stParentName: string;
  onChangeStParentName: (v: string) => void;
  stParentMobile: string;
  onChangeStParentMobile: (v: string) => void;
  stNotes: string;
  onChangeStNotes: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  open,
  onClose,
  schoolName,
  classes,
  editingStudent,
  stErrors,
  stFullName,
  onChangeStFullName,
  stNationalId,
  onChangeStNationalId,
  stClassId,
  onChangeStClassId,
  stBirthDate,
  onChangeStBirthDate,
  stParentName,
  onChangeStParentName,
  stParentMobile,
  onChangeStParentMobile,
  stNotes,
  onChangeStNotes,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingStudent ? 'ویرایش دانش‌آموز' : 'ثبت دانش‌آموز جدید'}
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingStudent ? 'ویرایش مشخصات دانش‌آموز' : `ثبت دانش‌آموز جدید (${schoolName})`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {stErrors.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200 space-y-1"
          >
            {stErrors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="st-fullname"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                نام و نام خانوادگی *
              </label>
              <input
                id="st-fullname"
                type="text"
                value={stFullName}
                onChange={(e) => onChangeStFullName(e.target.value)}
                placeholder="مثلاً کیانوش بهرامی"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="st-natid"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                کد ملی ۱۰ رقمی *
              </label>
              <input
                id="st-natid"
                type="text"
                dir="ltr"
                value={stNationalId}
                onChange={(e) => onChangeStNationalId(e.target.value)}
                placeholder="0012345679"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="st-class"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                پایه و کلاس *
              </label>
              <select
                id="st-class"
                value={stClassId}
                onChange={(e) => onChangeStClassId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="st-birth"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                تاریخ تولد شمسی (اختیاری)
              </label>
              <input
                id="st-birth"
                type="text"
                dir="ltr"
                value={stBirthDate}
                onChange={(e) => onChangeStBirthDate(e.target.value)}
                placeholder="1397/05/14"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="st-parent"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                نام ولی *
              </label>
              <input
                id="st-parent"
                type="text"
                value={stParentName}
                onChange={(e) => onChangeStParentName(e.target.value)}
                placeholder="مثلاً رضا بهرامی"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="st-mobile"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                شماره موبایل ولی *
              </label>
              <input
                id="st-mobile"
                type="text"
                dir="ltr"
                value={stParentMobile}
                onChange={(e) => onChangeStParentMobile(e.target.value)}
                placeholder="09123456789"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="st-notes"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              یادداشت بهداشتی / آموزشی (اختیاری)
            </label>
            <textarea
              id="st-notes"
              rows={2}
              value={stNotes}
              onChange={(e) => onChangeStNotes(e.target.value)}
              placeholder="حساسیت غذایی، عینک، ملاحظات آموزشی یا انضباطی..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
            />
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs text-slate-500 dark:text-slate-400 leading-5">
            پس از ثبت، دو حساب کاملاً مجزا ایجاد می‌شود: <strong>حساب کاربری دانش‌آموز</strong>{' '}
            (برای تکالیف، کلاس وارونه، آزمون و کلاس آنلاین) و <strong>حساب کاربری ولی</strong> (برای
            مشاهده کارنامه، حضور و گفت‌وگوی اختصاصی با معلم و مدیر).
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              {editingStudent ? 'ذخیره تغییرات' : 'ثبت دانش‌آموز و ایجاد ۲ حساب ورود'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
