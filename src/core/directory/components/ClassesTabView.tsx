// Classes Tab Grid View
import React from 'react';
import { Edit3, Plus } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { resolveClassEvaluationMode } from '../../../plugins/gradebook/gradebookHelpers';
import type { ClassRoom, Student, Teacher } from '../../../types/domain';
import { PrintIconButton } from '../../print/PrintIconButton';

interface ClassesTabViewProps {
  schoolName: string;
  classes: ClassRoom[];
  students: Student[];
  teacherMap: Map<string, Teacher>;
  isViewingArchivedYear: boolean;
  onOpenAddClass: () => void;
  onOpenEditClass: (cls: ClassRoom) => void;
  onViewClassStudents: (classId: string) => void;
}

export const ClassesTabView: React.FC<ClassesTabViewProps> = ({
  schoolName,
  classes,
  students,
  teacherMap,
  isViewingArchivedYear,
  onOpenAddClass,
  onOpenEditClass,
  onViewClassStudents,
}) => (
  <div className="no-print space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        مدیریت کلاس‌ها، اتاق‌ها، ظرفیت و انتصاب آموزگار راهنمای هر کلاس در {schoolName}.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <PrintIconButton documentLabel="فهرست کلاس‌ها" />
        <button
          type="button"
          disabled={isViewingArchivedYear}
          onClick={onOpenAddClass}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          افزودن کلاس جدید
        </button>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {classes.map((cls) => {
        const count = students.filter((s) => s.classId === cls.id && s.active).length;
        const homeroom = teacherMap.get(cls.homeroomTeacherId);
        const evalMode = resolveClassEvaluationMode(cls);
        return (
          <article
            key={cls.id}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {cls.customGradeLabel ?? `پایه ${toPersianDigits(cls.gradeLevel)}`} · اتاق{' '}
                    {toPersianDigits(cls.roomCode)} ·{' '}
                    {evalMode === 'descriptive' ? 'ارزشیابی توصیفی' : 'ارزشیابی عددی'}
                  </div>
                  <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                    {cls.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenEditClass(cls)}
                  aria-label={`ویرایش کلاس ${cls.name}`}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <div>
                  آموزگار / معلم راهنما:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {homeroom?.fullName ?? 'تعیین‌نشده'}
                  </strong>
                </div>
                <div className="tabular-nums">
                  تعداد دانش‌آموز فعال:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {toPersianDigits(count)} نفر
                  </strong>{' '}
                  از ظرفیت {toPersianDigits(cls.capacity)} نفر
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onViewClassStudents(cls.id)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              مشاهده دانش‌آموزان این کلاس
            </button>
          </article>
        );
      })}
    </div>
  </div>
);
