// Modal 3: Add / Edit ClassRoom
import React from 'react';
import { X } from 'lucide-react';
import type { ClassRoom, EvaluationMode, Teacher } from '../../../types/domain';
import { GRADE_OPTIONS } from '../directoryHelpers';

interface ClassFormModalProps {
  open: boolean;
  onClose: () => void;
  editingClass: ClassRoom | null;
  teachers: Teacher[];
  clsErrors: string[];
  clsName: string;
  onChangeClsName: (v: string) => void;
  clsGradeLevel: 2 | 3 | 4 | 5 | 6;
  onChangeClsGradeLevel: (v: 2 | 3 | 4 | 5 | 6) => void;
  clsCustomGrade: string;
  onChangeClsCustomGrade: (v: string) => void;
  clsSection: string;
  onChangeClsSection: (v: string) => void;
  clsRoomCode: string;
  onChangeClsRoomCode: (v: string) => void;
  clsCapacity: string;
  onChangeClsCapacity: (v: string) => void;
  clsHomeroomTeacherId: string;
  onChangeClsHomeroomTeacherId: (v: string) => void;
  clsEvaluationMode: EvaluationMode;
  onChangeClsEvaluationMode: (v: EvaluationMode) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ClassFormModal: React.FC<ClassFormModalProps> = ({
  open,
  onClose,
  editingClass,
  teachers,
  clsErrors,
  clsName,
  onChangeClsName,
  clsGradeLevel,
  onChangeClsGradeLevel,
  clsCustomGrade,
  onChangeClsCustomGrade,
  clsSection,
  onChangeClsSection,
  clsRoomCode,
  onChangeClsRoomCode,
  clsCapacity,
  onChangeClsCapacity,
  clsHomeroomTeacherId,
  onChangeClsHomeroomTeacherId,
  clsEvaluationMode,
  onChangeClsEvaluationMode,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingClass ? 'ویرایش کلاس' : 'افزودن کلاس جدید'}
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingClass ? 'ویرایش اطلاعات کلاس' : 'افزودن کلاس جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {clsErrors.length > 0 && (
          <div
            role="alert"
            className="mt-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200 space-y-1"
          >
            {clsErrors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="cls-name"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
            >
              عنوان کامل کلاس *
            </label>
            <input
              id="cls-name"
              type="text"
              value={clsName}
              onChange={(e) => onChangeClsName(e.target.value)}
              placeholder="مثلاً پایه پنجم - کلاس ب"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cls-grade"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                پایه تحصیلی
              </label>
              <select
                id="cls-grade"
                value={clsGradeLevel}
                onChange={(e) => onChangeClsGradeLevel(Number(e.target.value) as 2 | 3 | 4 | 5 | 6)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cls-custom-grade"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                عنوان پایه سفارشی (اختیاری)
              </label>
              <input
                id="cls-custom-grade"
                type="text"
                value={clsCustomGrade}
                onChange={(e) => onChangeClsCustomGrade(e.target.value)}
                placeholder="مثلاً پیش‌دبستانی / اول"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="cls-section"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                شعبه *
              </label>
              <input
                id="cls-section"
                type="text"
                value={clsSection}
                onChange={(e) => onChangeClsSection(e.target.value)}
                placeholder="الف / ب"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="cls-room"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                کد اتاق *
              </label>
              <input
                id="cls-room"
                type="text"
                dir="ltr"
                value={clsRoomCode}
                onChange={(e) => onChangeClsRoomCode(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="cls-cap"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                ظرفیت
              </label>
              <input
                id="cls-cap"
                type="text"
                dir="ltr"
                value={clsCapacity}
                onChange={(e) => onChangeClsCapacity(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-left tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="cls-teacher"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                آموزگار راهنما
              </label>
              <select
                id="cls-teacher"
                value={clsHomeroomTeacherId}
                onChange={(e) => onChangeClsHomeroomTeacherId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                <option value="">انتخاب معلم...</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              نظام ارزشیابی کلاس
            </span>
            <div
              role="group"
              aria-label="انتخاب نظام ارزشیابی کلاس"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                aria-pressed={clsEvaluationMode === 'descriptive'}
                onClick={() => onChangeClsEvaluationMode('descriptive')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  clsEvaluationMode === 'descriptive'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                توصیفی (دوره ابتدایی)
              </button>
              <button
                type="button"
                aria-pressed={clsEvaluationMode === 'numeric'}
                onClick={() => onChangeClsEvaluationMode('numeric')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  clsEvaluationMode === 'numeric'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                عددی (۰ تا ۲۰)
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {clsEvaluationMode === 'descriptive'
                ? 'ثبت ۴ سطح استاندارد آموزش و پرورش، بازخورد تشریحی معلم و کارنامه ابتدایی بدون معدل عددی.'
                : 'ثبت نمره عددی ۰ تا ۲۰ همراه با محاسبه معدل، روند نمره و کارنامه عددی/ترکیبی.'}
            </p>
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
              {editingClass ? 'ذخیره تغییرات' : 'ایجاد کلاس'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
