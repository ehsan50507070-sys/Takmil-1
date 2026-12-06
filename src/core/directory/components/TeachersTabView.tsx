// Teachers & Staff Tab Grid View
import React from 'react';
import { Edit3, Plus, Upload } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { ClassRoom, ScheduleSlot, Teacher } from '../../../types/domain';
import { PrintIconButton } from '../../print/PrintIconButton';

interface TeachersTabViewProps {
  teachers: Teacher[];
  schedules: ScheduleSlot[];
  classMap: Map<string, ClassRoom>;
  isViewingArchivedYear: boolean;
  teacherCsvFileInputRef: React.RefObject<HTMLInputElement | null>;
  onTeacherCsvFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTeacherTemplate: () => void;
  onOpenAddTeacher: () => void;
  onOpenEditTeacher: (teacher: Teacher) => void;
}

export const TeachersTabView: React.FC<TeachersTabViewProps> = ({
  teachers,
  schedules,
  classMap,
  isViewingArchivedYear,
  teacherCsvFileInputRef,
  onTeacherCsvFileSelected,
  onDownloadTeacherTemplate,
  onOpenAddTeacher,
  onOpenEditTeacher,
}) => (
  <div className="no-print space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        ثبت معلمان و کادر با برنامه ۴ زنگه هفتگی (به‌محض ثبت، در حضور ۴ زنگه و جایگزینی ظاهر
        می‌شوند).
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={teacherCsvFileInputRef}
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={onTeacherCsvFileSelected}
          className="hidden"
        />
        <button
          type="button"
          disabled={isViewingArchivedYear}
          onClick={() => teacherCsvFileInputRef.current?.click()}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-sm font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
        >
          <Upload className="w-4 h-4 shrink-0" />
          ورود هوشمند اکسل معلمان (CSV)
        </button>
        <button
          type="button"
          onClick={onDownloadTeacherTemplate}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
        >
          فایل نمونه فارسی معلمان
        </button>
        <PrintIconButton documentLabel="فهرست معلمان و کادر" />
        <button
          type="button"
          disabled={isViewingArchivedYear}
          onClick={onOpenAddTeacher}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          افزودن معلم / همکار جدید
        </button>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {teachers.map((teacher) => {
        const teacherSlots = schedules.filter((s) => s.teacherId === teacher.id);
        const assignedNames = teacher.assignedClassIds
          .map((cid) => classMap.get(cid)?.name)
          .filter(Boolean)
          .join('، ');

        return (
          <article
            key={teacher.id}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {teacher.fullName}
                </h2>
                <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {teacher.specialty}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenEditTeacher(teacher)}
                aria-label={`ویرایش ${teacher.fullName}`}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                ویرایش و برنامه
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>کد ملی: {toPersianDigits(teacher.nationalId)}</div>
              <div>موبایل: {toPersianDigits(teacher.mobile)}</div>
              <div>کد پرسنلی: {toPersianDigits(teacher.personnelCode)}</div>
              <div>
                زنگ برنامه‌ریزی‌شده: {toPersianDigits(teacherSlots.length)} از{' '}
                {toPersianDigits(teacher.weeklyQuotaPeriods)}
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              کلاس‌های محول‌شده:{' '}
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {assignedNames || 'همکار آزاد / بدون کلاس ثابت'}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  </div>
);
