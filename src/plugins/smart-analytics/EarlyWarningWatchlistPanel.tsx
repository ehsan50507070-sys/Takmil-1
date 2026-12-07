// Early-Warning Academic, Attendance & Discipline Risk Watchlist Panel
// Provides 3-tier filtering (Red / Orange / Yellow), Persian-normalized search,
// quick Counseling Referral modal, and direct Parent Messaging + Eitaa/Bale/Shad copy.
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  HeartHandshake,
  MessageSquare,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { toPersianDigits } from '../../lib/digits';
import { addDaysToJalali } from '../../lib/jalali';
import { normalizePersianForMatching } from '../../lib/persianNormalizer';
import type { CounselingSessionMode } from '../../types/domain';
import {
  RISK_ALERT_LEVEL_META,
  type RiskAlertLevel,
  type RiskWatchlistSummary,
  type StudentRiskAlert,
} from './smartAnalyticsHelpers';

export interface CounselingReferralPayload {
  alert: StudentRiskAlert;
  jalaliDate: string;
  timeHm: string;
  mode: CounselingSessionMode;
  reason: string;
}

export interface EarlyWarningWatchlistPanelProps {
  alerts: StudentRiskAlert[];
  summary: RiskWatchlistSummary;
  todayJalali: string;
  onReferToCounselor: (payload: CounselingReferralPayload) => Promise<boolean>;
  onSendMessageToParent: (alert: StudentRiskAlert) => Promise<boolean>;
}

const MODE_LABELS: Record<CounselingSessionMode, string> = {
  in_person: 'حضوری در دفتر مشاوره',
  phone: 'تماس تلفنی با اولیا',
  online: 'جلسه آنلاین',
};

export const EarlyWarningWatchlistPanel: React.FC<EarlyWarningWatchlistPanelProps> = ({
  alerts,
  summary,
  todayJalali,
  onReferToCounselor,
  onSendMessageToParent,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | RiskAlertLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [referralTarget, setReferralTarget] = useState<StudentRiskAlert | null>(null);
  const [referralDate, setReferralDate] = useState(() => addDaysToJalali(todayJalali, 1));
  const [referralTime, setReferralTime] = useState('10:00');
  const [referralMode, setReferralMode] = useState<CounselingSessionMode>('in_person');
  const [referralReason, setReferralReason] = useState('');
  const [submittingReferral, setSubmittingReferral] = useState(false);
  const [sentMessageStudentIds, setSentMessageStudentIds] = useState<Record<string, boolean>>({});
  const [locallyReferredIds, setLocallyReferredIds] = useState<Record<string, boolean>>({});

  const filteredAlerts = useMemo(() => {
    const q = normalizePersianForMatching(searchQuery);
    return alerts.filter((alert) => {
      if (levelFilter !== 'all' && alert.riskLevel !== levelFilter) return false;
      if (!q) return true;
      const haystack = normalizePersianForMatching(
        `${alert.studentName} ${alert.className} ${alert.parentName} ${alert.reasonsFa.join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [alerts, levelFilter, searchQuery]);

  const openReferralModal = (alert: StudentRiskAlert) => {
    setReferralTarget(alert);
    setReferralDate(addDaysToJalali(todayJalali, 1));
    setReferralTime('10:00');
    setReferralMode('in_person');
    setReferralReason(
      `ارجاع از پایش زودهنگام (${RISK_ALERT_LEVEL_META[alert.riskLevel].labelFa}): ${alert.reasonsFa.join('؛ ')}`
    );
  };

  const handleConfirmReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralTarget || submittingReferral) return;
    setSubmittingReferral(true);
    try {
      const ok = await onReferToCounselor({
        alert: referralTarget,
        jalaliDate: referralDate.trim() || todayJalali,
        timeHm: referralTime.trim() || '10:00',
        mode: referralMode,
        reason: referralReason.trim() || referralTarget.reasonsFa.join('؛ '),
      });
      if (ok) {
        setLocallyReferredIds((prev) => ({ ...prev, [referralTarget.studentId]: true }));
        setReferralTarget(null);
      }
    } finally {
      setSubmittingReferral(false);
    }
  };

  const handleMessageClick = async (alert: StudentRiskAlert) => {
    const ok = await onSendMessageToParent(alert);
    if (ok) {
      setSentMessageStudentIds((prev) => ({ ...prev, [alert.studentId]: true }));
      window.setTimeout(() => {
        setSentMessageStudentIds((prev) => {
          const next = { ...prev };
          delete next[alert.studentId];
          return next;
        });
      }, 3000);
    }
  };

  return (
    <div className="space-y-4" data-testid="early-warning-watchlist">
      {/* 4 Summary Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">کل دانش‌آموزان در پایش</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {toPersianDigits(summary.totalAtRisk)}{' '}
            <span className="text-xs font-normal text-slate-500">نفر</span>
          </div>
        </div>
        <div className="rounded-xl border border-rose-200 dark:border-rose-800/80 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
            هشدار قرمز (فوری)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-rose-700 dark:text-rose-400">
            {toPersianDigits(summary.redCount)}{' '}
            <span className="text-xs font-normal text-slate-500">نفر</span>
          </div>
        </div>
        <div className="rounded-xl border border-orange-200 dark:border-orange-800/80 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-semibold text-orange-700 dark:text-orange-400">
            هشدار نارنجی (مداخله)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-orange-700 dark:text-orange-400">
            {toPersianDigits(summary.orangeCount)}{' '}
            <span className="text-xs font-normal text-slate-500">نفر</span>
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            هشدار زرد (پایش اولیه)
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-400">
            {toPersianDigits(summary.yellowCount)}{' '}
            <span className="text-xs font-normal text-slate-500">نفر</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>فهرست پایش و هشدار زودهنگام تحصیلی و انضباطی</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ترکیب افت ناگهانی نمره (بیش از ۲.۵ نمره)، غیبت و تأخیر ۳۰ روز گذشته (بیش از ۳ مورد) و موارد انضباطی متعدد
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="فیلتر سطح هشدار"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
            >
              {(
                [
                  { id: 'all', label: `همه (${toPersianDigits(summary.totalAtRisk)})` },
                  { id: 'red', label: `قرمز (${toPersianDigits(summary.redCount)})` },
                  { id: 'orange', label: `نارنجی (${toPersianDigits(summary.orangeCount)})` },
                  { id: 'yellow', label: `زرد (${toPersianDigits(summary.yellowCount)})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLevelFilter(opt.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    levelFilter === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام دانش‌آموز یا کلاس..."
                className="w-full min-h-[40px] pr-9 pl-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Watchlist Items */}
        {filteredAlerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center space-y-1.5">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {alerts.length === 0
                ? 'در حال حاضر دانش‌آموزی در وضعیت هشدار زودهنگام قرار ندارد.'
                : 'دانش‌آموزی با فیلتر انتخاب‌شده یافت نشد.'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              به‌محض ثبت افت نمره، تکرار غیبت/تأخیر یا موارد انضباطی، دانش‌آموز به‌صورت خودکار در این فهرست ظاهر می‌شود.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredAlerts.map((alert) => {
              const meta = RISK_ALERT_LEVEL_META[alert.riskLevel];
              const isReferred =
                alert.hasActiveCounselingReferral || Boolean(locallyReferredIds[alert.studentId]);
              const isSent = Boolean(sentMessageStudentIds[alert.studentId]);

              return (
                <div
                  key={alert.id}
                  className="p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {alert.studentName}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${meta.badgeClass}`}
                      >
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>{meta.labelFa}</span>
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        شاخص ریسک: {toPersianDigits(alert.riskScore)} از ۱۰۰
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{alert.className}</span>
                      <span aria-hidden="true">·</span>
                      <span>ولی: {alert.parentName || '—'}</span>
                      {alert.parentMobile && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr">{toPersianDigits(alert.parentMobile)}</span>
                        </>
                      )}
                      {isReferred && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            ارجاع فعال مشاوره دارد
                          </span>
                        </>
                      )}
                    </div>

                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 list-disc list-inside">
                      {alert.reasonsFa.map((reason, idx) => (
                        <li key={idx} className="leading-5">
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Quick Intervention Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openReferralModal(alert)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                        isReferred
                          ? 'border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      <HeartHandshake className="w-4 h-4 shrink-0" />
                      <span>{isReferred ? 'ثبت ارجاع مجدد به مشاور' : 'ارجاع به مشاور'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleMessageClick(alert)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {isSent ? (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <MessageSquare className="w-4 h-4 shrink-0" />
                      )}
                      <span>{isSent ? 'پیام ارسال و کپی شد' : 'ارسال پیام به ولی'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Counseling Referral Confirmation Modal */}
      {referralTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ثبت ارجاع به مشاور مدرسه"
        >
          <form
            onSubmit={(e) => void handleConfirmReferral(e)}
            className="max-w-lg w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  ارجاع فوری به دفتر مشاوره
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReferralTarget(null)}
                aria-label="بستن فرم ارجاع"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold text-slate-900 dark:text-white">
                {referralTarget.studentName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{referralTarget.className}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-bold ${RISK_ALERT_LEVEL_META[referralTarget.riskLevel].accentTextClass}`}>
                {RISK_ALERT_LEVEL_META[referralTarget.riskLevel].labelFa}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تاریخ پیشنهادی (جلالی)
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={referralDate}
                  onChange={(e) => setReferralDate(e.target.value)}
                  required
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  ساعت جلسه
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={referralTime}
                  onChange={(e) => setReferralTime(e.target.value)}
                  required
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  شیوه برگزاری
                </span>
                <select
                  value={referralMode}
                  onChange={(e) => setReferralMode(e.target.value as CounselingSessionMode)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  {(Object.keys(MODE_LABELS) as CounselingSessionMode[]).map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                دلایل ارجاع و شرح ریسک (قابل مشاهده توسط مشاور)
              </span>
              <textarea
                rows={3}
                value={referralReason}
                onChange={(e) => setReferralReason(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs leading-6 text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setReferralTarget(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={submittingReferral}
                className="min-h-[40px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
              >
                {submittingReferral ? 'در حال ثبت...' : 'تایید و ثبت جلسه در مشاوره'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
