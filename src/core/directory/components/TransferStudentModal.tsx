// Modal 5: Safe Mid-Year Class Transfer Modal
import React from 'react';
import { X } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { ClassRoom, Student } from '../../../types/domain';

interface TransferStudentModalProps {
  transferStudent: Student | null;
  onClose: () => void;
  classes: ClassRoom[];
  classMap: Map<string, ClassRoom>;
  transferTargetClassId: string;
  onChangeTargetClassId: (classId: string) => void;
  transferReason: string;
  onChangeReason: (reason: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const TransferStudentModal: React.FC<TransferStudentModalProps> = ({
  transferStudent,
  onClose,
  classes,
  classMap,
  transferTargetClassId,
  onChangeTargetClassId,
  transferReason,
  onChangeReason,
  onSubmit,
}) => {
  if (!transferStudent) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="انتقال امن کلاس دانش‌آموز"
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            انتقال امن کلاس در میانه سال
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3 text-xs text-sky-900 dark:text-sky-200 space-y-1">
          <div className="font-bold">دانش‌آموز: {transferStudent.fullName}</div>
          <div>کلاس فعلی: {classMap.get(transferStudent.classId)?.name ?? 'نامشخص'}</div>
          <div className="text-[11px] opacity-90">
            تمام نمرات و حضور و غیاب‌های قبلی زیر برچسب کلاس قبلی به‌طور کامل حفظ و این جابه‌جایی در
            تاریخچه ثبت می‌شود.
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              انتخاب کلاس مقصد *
            </label>
            <select
              required
              value={transferTargetClassId}
              onChange={(e) => onChangeTargetClassId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            >
              {classes
                .filter((c) => c.id !== transferStudent.classId)
                .map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (اتاق {toPersianDigits(cls.roomCode)})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              علت انتقال (اختیاری)
            </label>
            <input
              type="text"
              value={transferReason}
              onChange={(e) => onChangeReason(e.target.value)}
              placeholder="مثلاً توازن ظرفیت کلاس‌ها یا درخواست مشاوره‌ای..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold"
            >
              تأیید و انتقال امن
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
