// Tab: Sayad Checks & Installments Management («مدیریت چک‌ها و اقساط»)
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  FileCheck2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { PrintButtons } from '../../../core/print/PrintButtons';
import type { PrintPaperSize } from '../../../core/print/printService';
import { formatToman, toAsciiDigits, toPersianDigits } from '../../../lib/digits';
import type {
  ClassRoom,
  FinanceStudentLedger,
  Student,
  TuitionCheck,
  TuitionCheckStatus,
} from '../../../types/domain';
import {
  classifyTuitionCheckAlert,
  computeLedgerSummary,
  formatRialEquivalent,
  formatSayadId,
  summarizeStudentChecks,
  TUITION_CHECK_STATUS_LABELS,
  TUITION_CHECK_STATUS_STYLES,
} from '../financeHelpers';
import { TuitionCheckFormModal } from './TuitionCheckFormModal';

type CheckFilterKey = 'all' | 'due_soon' | TuitionCheckStatus;

interface FinanceChecksTabProps {
  schoolId: string;
  activeUserName: string;
  todayJalali: string;
  canDeleteChecks: boolean;
  students: Student[];
  classes: ClassRoom[];
  ledgers: FinanceStudentLedger[];
  checks: TuitionCheck[];
  onSaveCheck: (check: TuitionCheck) => { ok: boolean; errorFa?: string };
  onDeleteCheck: (checkId: string) => { ok: boolean; errorFa?: string };
  onPrintCheckReceipt: (check: TuitionCheck, student: Student, size: PrintPaperSize) => void;
}

export const FinanceChecksTab: React.FC<FinanceChecksTabProps> = ({
  schoolId,
  activeUserName,
  todayJalali,
  canDeleteChecks,
  students,
  classes,
  ledgers,
  checks,
  onSaveCheck,
  onDeleteCheck,
  onPrintCheckReceipt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CheckFilterKey>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c.name])), [classes]);

  const summary = useMemo(() => summarizeStudentChecks(checks), [checks]);

  const alertBuckets = useMemo(() => {
    const bounced: TuitionCheck[] = [];
    const dueSoonOrOverdue: TuitionCheck[] = [];
    for (const chk of checks) {
      const alert = classifyTuitionCheckAlert(chk, todayJalali);
      if (alert.kind === 'bounced') bounced.push(chk);
      else if (alert.kind === 'due_soon' || alert.kind === 'overdue') dueSoonOrOverdue.push(chk);
    }
    return {
      bounced,
      dueSoonOrOverdue,
      dueSoonTotal: dueSoonOrOverdue.reduce((s, c) => s + c.amountToman, 0),
    };
  }, [checks, todayJalali]);

  const filteredChecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qAscii = toAsciiDigits(q).replace(/[-\s]/g, '');
    return checks.filter((chk) => {
      const alert = classifyTuitionCheckAlert(chk, todayJalali);
      if (statusFilter === 'due_soon') {
        if (alert.kind !== 'due_soon' && alert.kind !== 'overdue') return false;
      } else if (statusFilter !== 'all' && chk.status !== statusFilter) {
        return false;
      }
      if (q) {
        const st = studentMap.get(chk.studentId);
        const hay = `${st?.fullName ?? ''} ${chk.issuerName} ${chk.bankName}`.toLowerCase();
        const numHay = `${chk.sayadId} ${chk.checkNumber} ${chk.trackingCode ?? ''}`;
        if (!hay.includes(q) && !numHay.includes(qAscii)) return false;
      }
      return true;
    });
  }, [checks, statusFilter, searchQuery, studentMap, todayJalali]);

  const studentReconciliationRows = useMemo(() => {
    const studentIdsWithChecks = new Set(checks.map((c) => c.studentId));
    return ledgers
      .filter((l) => studentIdsWithChecks.has(l.studentId))
      .map((l) => {
        const st = studentMap.get(l.studentId);
        const s = computeLedgerSummary(l, todayJalali, checks);
        return { ledger: l, student: st, summary: s };
      })
      .filter((r) => Boolean(r.student));
  }, [ledgers, checks, studentMap, todayJalali]);

  const handleStatusChange = (check: TuitionCheck, nextStatus: TuitionCheckStatus) => {
    const res = onSaveCheck({ ...check, status: nextStatus });
    if (res.ok) {
      setFeedback(
        `وضعیت چک شماره ${toPersianDigits(check.checkNumber)} به «${TUITION_CHECK_STATUS_LABELS[nextStatus]}» تغییر یافت و مانده بدهی دانش‌آموز به‌روزرسانی شد.`
      );
    } else {
      setFeedback(res.errorFa ?? 'خطا در تغییر وضعیت چک.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Alert Banners: Bounced & Due within 7 days */}
      {(alertBuckets.bounced.length > 0 || alertBuckets.dueSoonOrOverdue.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {alertBuckets.bounced.length > 0 && (
            <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-extrabold text-rose-900 dark:text-rose-200 tabular-nums">
                    هشدار چک برگشتی: {toPersianDigits(alertBuckets.bounced.length)} فقره چک
                  </div>
                  <p className="text-rose-700 dark:text-rose-300 mt-0.5 tabular-nums">
                    مجموع {formatToman(summary.bouncedToman)} نیازمند پیگیری فوری با اولیا است.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusFilter('bounced')}
                className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
              >
                مشاهده برگشتی‌ها
              </button>
            </div>
          )}

          {alertBuckets.dueSoonOrOverdue.length > 0 && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-extrabold text-amber-900 dark:text-amber-200 tabular-nums">
                    چک‌های سررسید نزدیک (تا ۷ روز آینده):{' '}
                    {toPersianDigits(alertBuckets.dueSoonOrOverdue.length)} فقره
                  </div>
                  <p className="text-amber-800 dark:text-amber-300 mt-0.5 tabular-nums">
                    مجموع {formatToman(alertBuckets.dueSoonTotal)} آماده واگذاری یا پیگیری وصول است.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusFilter('due_soon')}
                className="min-h-[34px] px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
              >
                فیلتر سررسید نزدیک
              </button>
            </div>
          )}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 4 Compact Check KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">چک‌های وصول‌شده (کسر از بدهی)</div>
          <div className="mt-1 text-base sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatToman(summary.clearedToman)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">در انتظار وصول (صندوق و بانکی)</div>
          <div className="mt-1 text-base sm:text-lg font-extrabold text-sky-700 dark:text-sky-400 tabular-nums">
            {formatToman(summary.pendingToman)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">چک‌های برگشتی</div>
          <div className="mt-1 text-base sm:text-lg font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
            {formatToman(summary.bouncedToman)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">تعداد کل چک‌های صیادی</div>
          <div className="mt-1 text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(summary.totalCount)} فقره
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس شناسه ۱۶ رقمی صیاد، شماره چک یا نام دانش‌آموز..."
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pr-9 pl-3 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <select
          aria-label="فیلتر وضعیت چک"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as CheckFilterKey)}
          className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
        >
          <option value="all">همه وضعیت‌های چک</option>
          <option value="due_soon">سررسید نزدیک (تا ۷ روز آینده)</option>
          {(Object.keys(TUITION_CHECK_STATUS_LABELS) as TuitionCheckStatus[]).map((st) => (
            <option key={st} value={st}>
              {TUITION_CHECK_STATUS_LABELS[st]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>ثبت چک صیادی جدید</span>
        </button>
      </div>

      {/* Checks Data Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-3 font-bold">دانش‌آموز</th>
                <th className="py-3 px-3 font-bold">شناسه صیاد و شماره چک</th>
                <th className="py-3 px-3 font-bold">بانک و صادرکننده</th>
                <th className="py-3 px-3 font-bold">مبلغ</th>
                <th className="py-3 px-3 font-bold">سررسید جلالی</th>
                <th className="py-3 px-3 font-bold">وضعیت چک</th>
                <th className="py-3 px-3 font-bold">رسید و عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredChecks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    <FileCheck2 className="w-7 h-7 mx-auto mb-1.5 text-slate-300 dark:text-slate-600" />
                    چک صیادی منطبق با فیلتر انتخاب‌شده یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredChecks.map((chk) => {
                  const st = studentMap.get(chk.studentId);
                  const clsName = st ? classMap.get(st.classId) : '';
                  const alert = classifyTuitionCheckAlert(chk, todayJalali);
                  return (
                    <tr
                      key={chk.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {st?.fullName ?? chk.studentId}
                        </div>
                        <div className="text-[11px] text-slate-500">{clsName}</div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div dir="ltr" className="text-right font-bold text-slate-900 dark:text-slate-100">
                          {formatSayadId(chk.sayadId)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          شماره چک: {toPersianDigits(chk.checkNumber)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {chk.bankName}
                        </div>
                        <div className="text-[11px] text-slate-500">صادرکننده: {chk.issuerName}</div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        <div className="font-extrabold text-slate-900 dark:text-slate-100">
                          {formatToman(chk.amountToman)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatRialEquivalent(chk.amountToman)}
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {toPersianDigits(chk.dueDateJalali)}
                        </div>
                        {alert.kind === 'due_soon' && alert.daysDiff !== null && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            <Clock className="w-3 h-3" />
                            {alert.daysDiff === 0
                              ? 'سررسید امروز'
                              : `${toPersianDigits(alert.daysDiff)} روز مانده`}
                          </span>
                        )}
                        {alert.kind === 'overdue' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-3 h-3" />
                            سررسید گذشته
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`تغییر وضعیت چک ${chk.checkNumber}`}
                          value={chk.status}
                          onChange={(e) =>
                            handleStatusChange(chk, e.target.value as TuitionCheckStatus)
                          }
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${TUITION_CHECK_STATUS_STYLES[chk.status]}`}
                        >
                          {(Object.keys(TUITION_CHECK_STATUS_LABELS) as TuitionCheckStatus[]).map(
                            (k) => (
                              <option key={k} value={k}>
                                {TUITION_CHECK_STATUS_LABELS[k]}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {st && (
                            <PrintButtons
                              compact
                              documentLabel="رسید تحویل چک"
                              onPrint={(size) => onPrintCheckReceipt(chk, st, size)}
                            />
                          )}
                          {canDeleteChecks && (
                            <button
                              type="button"
                              title="حذف سابقه چک"
                              onClick={() => onDeleteCheck(chk.id)}
                              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Installment & Check Balance Reconciliation Summary */}
      {studentReconciliationRows.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
            تطبیق وضعیت اقساط و چک‌های در انتظار وصول دانش‌آموزان
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {studentReconciliationRows.map(({ ledger, student, summary: s }) => (
              <div
                key={ledger.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3 space-y-1 tabular-nums"
              >
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {student!.fullName}
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">پرداختی + چک وصول‌شده:</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {formatToman(s.totalPaidToman)}
                  </strong>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">چک در انتظار وصول:</span>
                  <strong className="text-sky-700 dark:text-sky-400">
                    {formatToman(s.pendingChecksToman)}
                  </strong>
                </div>
                <div className="flex justify-between text-[11px] pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-600 dark:text-slate-300">مانده بدهی فعلی:</span>
                  <strong className="text-slate-900 dark:text-slate-100">
                    {formatToman(s.totalRemainingToman)}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <TuitionCheckFormModal
        open={modalOpen}
        schoolId={schoolId}
        activeUserName={activeUserName}
        todayJalali={todayJalali}
        existingChecksCount={checks.length}
        students={students}
        classes={classes}
        onClose={() => setModalOpen(false)}
        onSave={(chk) => {
          const res = onSaveCheck(chk);
          if (res.ok) {
            setFeedback(
              `چک صیادی ${formatSayadId(chk.sayadId)} با شماره سریال رسید ${toPersianDigits(chk.receiptSerial ?? '')} ثبت شد.`
            );
          }
          return res;
        }}
      />
    </div>
  );
};
