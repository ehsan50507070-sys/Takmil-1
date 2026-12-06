// High-Density RTL Applicants Table with Quick Detail, Edit, Convert-to-Student & Delete Actions
import React from 'react';
import { Edit3, Eye, Paperclip, Plus, Trash2, UserCheck } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { Applicant, ClassRoom } from '../../../types/domain';
import {
  APPLICANT_DOC_KINDS,
  APPLICANT_STATUS_META,
  getGradeLabelFa,
} from '../admissionsHelpers';

interface ApplicantsTableProps {
  applicants: Applicant[];
  totalApplicantsCount: number;
  classMap: Map<string, ClassRoom>;
  isViewingArchivedYear: boolean;
  canConvertToStudent: boolean;
  canDeleteApplicant: boolean;
  onSelectApplicant: (applicantId: string) => void;
  onEditApplicant: (applicant: Applicant) => void;
  onDeleteApplicant: (applicant: Applicant) => void;
  onOpenCreate: () => void;
}

export const ApplicantsTable: React.FC<ApplicantsTableProps> = ({
  applicants,
  totalApplicantsCount,
  classMap,
  isViewingArchivedYear,
  canConvertToStudent,
  canDeleteApplicant,
  onSelectApplicant,
  onEditApplicant,
  onDeleteApplicant,
  onOpenCreate,
}) => {
  if (applicants.length === 0) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {totalApplicantsCount === 0
            ? 'هنوز هیچ متقاضی ثبت‌نامی در این مدرسه ثبت نشده است.'
            : 'هیچ پرونده‌ای با فیلترهای انتخابی یافت نشد.'}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {totalApplicantsCount === 0
            ? 'برای آغاز فرآیند پذیرش و پیگیری ظرفیت پایه‌ها، اولین متقاضی را ثبت کنید.'
            : 'عبارت جستجو یا فیلترهای پایه و وضعیت را تغییر دهید.'}
        </p>
        {totalApplicantsCount === 0 && !isViewingArchivedYear && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenCreate}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              ثبت اولین متقاضی
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-semibold">متقاضی و کد ملی</th>
              <th className="py-3 px-3 font-semibold">پایه و سوابق</th>
              <th className="py-3 px-3 font-semibold">ولی و تماس</th>
              <th className="py-3 px-3 font-semibold">مدارک</th>
              <th className="py-3 px-3 font-semibold">وضعیت پرونده</th>
              <th className="py-3 px-4 font-semibold text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
            {applicants.map((app) => {
              const statusMeta = APPLICANT_STATUS_META[app.status];
              const canConvert =
                canConvertToStudent &&
                (app.status === 'accepted' || app.status === 'awaiting_tuition');
              const enrolledClass = app.enrolledClassId
                ? classMap.get(app.enrolledClassId)?.name
                : undefined;

              return (
                <tr
                  key={app.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => onSelectApplicant(app.id)}
                      className="text-right font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      {app.fullName}
                    </button>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      کد ملی: {toPersianDigits(app.nationalId)} · ثبت:{' '}
                      {toPersianDigits(app.registeredAtJalali)}
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {getGradeLabelFa(app.requestedGradeLevel)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      معدل: {toPersianDigits(app.previousGpa.toFixed(2))} · {app.previousSchool}
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {app.parentName}
                    </div>
                    <div dir="ltr" className="text-right text-xs text-slate-500 dark:text-slate-400">
                      {toPersianDigits(app.parentMobile)}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                      {toPersianDigits(app.documents.length)} از{' '}
                      {toPersianDigits(APPLICANT_DOC_KINDS.length)} مدرک
                    </span>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className={`text-xs font-bold ${statusMeta.textClass}`}>
                      {statusMeta.labelFa}
                    </div>
                    {app.interviewDateJalali && app.status === 'interview_scheduled' && (
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        مصاحبه: {toPersianDigits(app.interviewDateJalali)}
                      </div>
                    )}
                    {enrolledClass && app.status === 'enrolled' && (
                      <div className="mt-0.5 text-[11px] text-indigo-600 dark:text-indigo-400">
                        کلاس: {enrolledClass}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {canConvert && (
                        <button
                          type="button"
                          onClick={() => onSelectApplicant(app.id)}
                          className="min-h-[38px] px-2.5 inline-flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-semibold whitespace-nowrap transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>تبدیل به دانش‌آموز</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectApplicant(app.id)}
                        aria-label={`جزئیات و مصاحبه ${app.fullName}`}
                        title="مشاهده پرونده، مصاحبه و تغییر وضعیت"
                        className="min-h-[38px] px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>جزئیات</span>
                      </button>

                      {!isViewingArchivedYear && app.status !== 'enrolled' && (
                        <button
                          type="button"
                          onClick={() => onEditApplicant(app)}
                          aria-label={`ویرایش ${app.fullName}`}
                          title="ویرایش مشخصات و مدارک"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}

                      {canDeleteApplicant && (
                        <button
                          type="button"
                          onClick={() => onDeleteApplicant(app)}
                          aria-label={`حذف ${app.fullName}`}
                          title="انتقال به سطل بازیابی امن"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
