// Student Directory Roster Table, Pagination & Safe Mid-Year Class Transfer History Log
import React from 'react';
import { Archive, ArrowLeftRight, Copy, Edit3, RotateCcw, Trash2 } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { copyTextToClipboard } from '../../../lib/messenger';
import type { ClassRoom, Student, StudentTransferLog } from '../../../types/domain';
import { ensureStudentDualCredentials } from '../../auth/authService';
import type { MutationResult } from '../../data/slices/types';
import { PrintIconButton } from '../../print/PrintIconButton';
import { PaginationBar } from '../../ui/PaginationBar';
import { buildDualCredentialCopyText } from '../directoryHelpers';

interface StudentsPaginationState {
  pageItems: Student[];
  totalItems: number;
  currentPage: number;
  pageSize: number;
  setCurrentPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

interface StudentsTableAndTransfersProps {
  schoolName: string;
  classes: ClassRoom[];
  classMap: Map<string, ClassRoom>;
  filteredStudents: Student[];
  showArchived: boolean;
  isViewingArchivedYear: boolean;
  studentsPagination: StudentsPaginationState;
  studentTransferLogs: StudentTransferLog[];
  transferLogsPrintHtml: string;
  onStartTransfer: (student: Student) => void;
  onEditStudent: (student: Student) => void;
  onSetStudentActiveStatus: (studentId: string, active: boolean) => Promise<MutationResult>;
  onDeleteStudentPermanently: (studentId: string) => Promise<MutationResult>;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const StudentsTableAndTransfers: React.FC<StudentsTableAndTransfersProps> = ({
  schoolName,
  classes,
  classMap,
  filteredStudents,
  showArchived,
  isViewingArchivedYear,
  studentsPagination,
  studentTransferLogs,
  transferLogsPrintHtml,
  onStartTransfer,
  onEditStudent,
  onSetStudentActiveStatus,
  onDeleteStudentPermanently,
  showToast,
}) => (
  <>
    {/* Student Directory Table */}
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
      {filteredStudents.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {showArchived
            ? 'هیچ دانش‌آموز بایگانی‌شده‌ای وجود ندارد.'
            : 'دانش‌آموزی با این مشخصات در این مدرسه یافت نشد.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">دانش‌آموز</th>
                <th className="py-3 px-3 font-semibold">حساب دانش‌آموز / حساب ولی</th>
                <th className="py-3 px-3 font-semibold">پایه و کلاس</th>
                <th className="py-3 px-3 font-semibold">ولی و تماس</th>
                <th className="py-3 px-4 font-semibold text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {studentsPagination.pageItems.map((rawSt) => {
                const st = ensureStudentDualCredentials(rawSt);
                const cls = classMap.get(st.classId);
                return (
                  <tr
                    key={st.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {st.fullName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        کد ملی: {toPersianDigits(st.nationalId)} · کد:{' '}
                        {toPersianDigits(st.studentCode)}
                      </div>
                      {st.emergencyNotes && (
                        <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                          یادداشت: {st.emergencyNotes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                            دانش‌آموز
                          </span>
                          <span dir="ltr" className="font-mono text-slate-800 dark:text-slate-200">
                            {st.studentUsername}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            رمز هش‌شده (محرمانه)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                            ولی
                          </span>
                          <span dir="ltr" className="font-mono text-slate-800 dark:text-slate-200">
                            {st.parentUsername}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            رمز هش‌شده (مجزا)
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 dark:text-slate-300">
                      {cls?.name ?? 'نامشخص'}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">
                        {st.parentName}
                      </div>
                      <div dir="ltr" className="text-right text-xs text-slate-500 dark:text-slate-400">
                        {toPersianDigits(st.parentMobile)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isViewingArchivedYear || classes.length < 2}
                          onClick={() => onStartTransfer(st)}
                          aria-label={`انتقال کلاس ${st.fullName}`}
                          title="انتقال امن به کلاس دیگر (با حفظ ۱۰۰٪ سوابق قبلی)"
                          className="min-h-[38px] px-2.5 inline-flex items-center justify-center gap-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 disabled:opacity-40 text-xs font-semibold whitespace-nowrap"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>انتقال کلاس</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await copyTextToClipboard(
                              buildDualCredentialCopyText(st, schoolName, classMap)
                            );
                            showToast(`مشخصات ورود دانش‌آموز و ولی برای «${st.fullName}» کپی شد.`);
                          }}
                          aria-label={`کپی مشخصات ورود ${st.fullName}`}
                          title="کپی مشخصات ورود دانش‌آموز و ولی"
                          className="min-h-[38px] px-2.5 inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-xs font-semibold whitespace-nowrap"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی رمزها</span>
                        </button>
                        <button
                          type="button"
                          disabled={isViewingArchivedYear}
                          onClick={() => onEditStudent(st)}
                          aria-label={`ویرایش ${st.fullName}`}
                          title="ویرایش مشخصات"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isViewingArchivedYear}
                          onClick={async () => {
                            const res = await onSetStudentActiveStatus(st.id, !st.active);
                            if (res.ok) {
                              showToast(
                                st.active
                                  ? `«${st.fullName}» به بایگانی منتقل شد.`
                                  : `«${st.fullName}» به فهرست فعال بازگردانده شد.`,
                                'info'
                              );
                            }
                          }}
                          aria-label={st.active ? `بایگانی ${st.fullName}` : `بازگردانی ${st.fullName}`}
                          title={st.active ? 'بایگانی (غیرفعال‌سازی)' : 'بازگردانی به فعال'}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/40 disabled:opacity-40"
                        >
                          {st.active ? <Archive className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          disabled={isViewingArchivedYear}
                          onClick={async () => {
                            const res = await onDeleteStudentPermanently(st.id);
                            if (res.ok) {
                              showToast(`دانش‌آموز «${st.fullName}» حذف شد.`, 'info');
                            }
                          }}
                          aria-label={`حذف ${st.fullName}`}
                          title="حذف کامل"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {filteredStudents.length > 0 && (
        <PaginationBar
          totalItems={studentsPagination.totalItems}
          currentPage={studentsPagination.currentPage}
          pageSize={studentsPagination.pageSize}
          onPageChange={studentsPagination.setCurrentPage}
          onPageSizeChange={studentsPagination.setPageSize}
          itemLabelFa="دانش‌آموز"
        />
      )}
    </div>

    {/* Safe Mid-Year Class Transfer History Log */}
    {studentTransferLogs.length > 0 && (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تاریخچه انتقال‌های امن میانه سال ({toPersianDigits(studentTransferLogs.length)} مورد)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              سوابق نمرات و حضور و غیاب پیشین زیر برچسب کلاس مبدأ به‌طور کامل حفظ شده‌اند.
            </p>
          </div>
          <PrintIconButton
            compact
            documentLabel="تاریخچه انتقال امن کلاس‌ها"
            html={transferLogsPrintHtml}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse tabular-nums">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 px-3">دانش‌آموز</th>
                <th className="py-2 px-3">از کلاس</th>
                <th className="py-2 px-3">به کلاس</th>
                <th className="py-2 px-3">تاریخ</th>
                <th className="py-2 px-3">سوابق حفظ‌شده</th>
                <th className="py-2 px-3">علت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {studentTransferLogs.slice(0, 15).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">
                    {log.studentName}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                    {log.fromClassName}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-sky-700 dark:text-sky-400">
                    {log.toClassName}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">
                    {toPersianDigits(log.transferDateJalali)}
                  </td>
                  <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-400">
                    {toPersianDigits(log.preservedGradesCount)} نمره ·{' '}
                    {toPersianDigits(log.preservedAttendanceCount)} حضور
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}
  </>
);
