// Students Tab Action Toolbar & Search/Class/Archive Filter Row
import React from 'react';
import { Download, Lock, Plus, Search, Upload } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { ClassRoom } from '../../../types/domain';
import { PrintIconButton } from '../../print/PrintIconButton';

interface StudentsToolbarAndFiltersProps {
  schoolName: string;
  classes: ClassRoom[];
  isViewingArchivedYear: boolean;
  csvFileInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenAddStudent: () => void;
  onCsvFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadCsvTemplate: () => void;
  onExportStudentsCsv: () => void;
  studentPrintMode: 'roster' | 'credentials';
  onChangeStudentPrintMode: (mode: 'roster' | 'credentials') => void;
  studentSearch: string;
  onChangeStudentSearch: (value: string) => void;
  studentClassFilter: string;
  onChangeStudentClassFilter: (value: string) => void;
  showArchived: boolean;
  onChangeShowArchived: (archived: boolean) => void;
  activeStudentsCount: number;
  archivedStudentsCount: number;
}

export const StudentsToolbarAndFilters: React.FC<StudentsToolbarAndFiltersProps> = ({
  schoolName,
  classes,
  isViewingArchivedYear,
  csvFileInputRef,
  onOpenAddStudent,
  onCsvFileSelected,
  onDownloadCsvTemplate,
  onExportStudentsCsv,
  studentPrintMode,
  onChangeStudentPrintMode,
  studentSearch,
  onChangeStudentSearch,
  studentClassFilter,
  onChangeStudentClassFilter,
  showArchived,
  onChangeShowArchived,
  activeStudentsCount,
  archivedStudentsCount,
}) => (
  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isViewingArchivedYear}
          onClick={onOpenAddStudent}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          ثبت دانش‌آموز جدید
        </button>

        <input
          ref={csvFileInputRef}
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={onCsvFileSelected}
          className="hidden"
        />
        <button
          type="button"
          disabled={isViewingArchivedYear}
          onClick={() => csvFileInputRef.current?.click()}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-sm font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
        >
          <Upload className="w-4 h-4 shrink-0" />
          ورود هوشمند اکسل (CSV)
        </button>

        <button
          type="button"
          onClick={onDownloadCsvTemplate}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium px-3 py-2 transition-colors whitespace-nowrap"
        >
          دانلود فایل نمونه استاندارد فارسی
        </button>
        {isViewingArchivedYear && (
          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Lock className="w-3.5 h-3.5" />
            سال آرشیو
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onExportStudentsCsv}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          خروجی اکسل
        </button>
        <select
          aria-label="نوع سند چاپی دانش‌آموزان"
          value={studentPrintMode}
          onChange={(e) => onChangeStudentPrintMode(e.target.value as 'roster' | 'credentials')}
          className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <option value="roster">چاپ فهرست کلاسی</option>
          <option value="credentials">چاپ کارت‌های ورود (دانش‌آموز و ولی)</option>
        </select>
        <PrintIconButton
          documentLabel={
            studentPrintMode === 'credentials'
              ? 'مشخصات ورود دانش‌آموزان و اولیا'
              : 'فهرست دانش‌آموزان'
          }
        />
      </div>
    </div>

    {/* Filter & Search Row */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={studentSearch}
          onChange={(e) => onChangeStudentSearch(e.target.value)}
          placeholder="جستجوی نام، کد ملی، ولی یا موبایل..."
          aria-label="جستجو در فهرست دانش‌آموزان"
          className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      <select
        aria-label="فیلتر بر اساس کلاس"
        value={studentClassFilter}
        onChange={(e) => onChangeStudentClassFilter(e.target.value)}
        className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
      >
        <option value="all">همه کلاس‌های {schoolName}</option>
        {classes.map((cls) => (
          <option key={cls.id} value={cls.id}>
            {cls.name} (اتاق {toPersianDigits(cls.roomCode)})
          </option>
        ))}
      </select>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onChangeShowArchived(false)}
          className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
            !showArchived
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-500'
          }`}
        >
          فعال ({toPersianDigits(activeStudentsCount)})
        </button>
        <button
          type="button"
          onClick={() => onChangeShowArchived(true)}
          className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
            showArchived
              ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-500'
          }`}
        >
          بایگانی‌شده ({toPersianDigits(archivedStudentsCount)})
        </button>
      </div>
    </div>
  </div>
);
