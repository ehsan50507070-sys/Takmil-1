// Dedicated Parent Performance Overview («گزارش جامع عملکرد فرزند»)
import React from 'react';
import { ArrowLeft, MessageSquare, ShieldCheck } from 'lucide-react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import { formatJalaliDisplay } from '../../../lib/jalali';
import type { School, SchoolAnnouncement, Student } from '../../../types/domain';
import { PrintShell } from '../../export/PrintShell';
import { PrintButtons } from '../../print/PrintButtons';
import { PortalQuickSearchBar } from '../../subjects/PortalQuickSearchBar';
import type { SubjectSummaryCard } from '../../subjects/subjectHelpers';
import type { ParentDashboardMetrics } from '../dashboardHelpers';
import { ParentMonitoringSection } from './ParentMonitoringSection';

interface ParentDashboardViewProps {
  activeSchool: School;
  activeSchoolDisplayName: string;
  accentBadgeText: string;
  linkedStudent: Student | null;
  defaultWorkdayJalali: string;
  visibleAnnouncements: SchoolAnnouncement[];
  dashboardSubjectCards: SubjectSummaryCard[];
  unreadParentChatCount: number;
  gradebookCount: number;
  onlineExamSubmissionsCount: number;
  parentMetrics: ParentDashboardMetrics;
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  activeSchool,
  activeSchoolDisplayName,
  accentBadgeText,
  linkedStudent,
  defaultWorkdayJalali,
  visibleAnnouncements,
  dashboardSubjectCards,
  unreadParentChatCount,
  gradebookCount,
  onlineExamSubmissionsCount,
  parentMetrics,
  isPluginEnabled,
  navigate,
}) => {
  const {
    childClass,
    todayMeta,
    absentTotal,
    lateTotal,
    excusedTotal,
    avgGrade20,
    latestGrade,
    avgExamScore20,
    hwSubmittedCount,
    hwTotalCount,
    avgFlippedWatchPct,
    studentRewards,
  } = parentMetrics;

  return (
    <PrintShell
      school={activeSchool}
      documentTitle={`گزارش جامع عملکرد تحصیلی — ${linkedStudent?.fullName ?? 'فرزند'}`}
      subtitle={`کلاس: ${childClass?.name ?? '—'} | سال تحصیلی ${toPersianDigits(activeSchool.academicYear)}`}
    >
      <div className="space-y-6" data-testid="parent-dashboard">
        <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className={`text-xs font-bold ${accentBadgeText}`}>
              گزارش جامع عملکرد فرزند · {activeSchoolDisplayName}
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {linkedStudent ? `گزارش عملکرد ${linkedStudent.fullName}` : 'پنل خانواده'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              سال تحصیلی {toPersianDigits(activeSchool.academicYear)} · آخرین روز کاری:{' '}
              {formatJalaliDisplay(defaultWorkdayJalali, true)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>نظارت اختصاصی ولی (فقط مشاهده)</span>
            </div>
            <PrintButtons documentLabel="گزارش جامع عملکرد فرزند" compact />
          </div>
        </div>

        {linkedStudent ? (
          <>
            {/* Instant Quick Search Bar (Parent Panel) */}
            <PortalQuickSearchBar placeholder="جستجوی فوری در دروس فرزند، تکالیف، ویدیوها، آزمون‌ها، اطلاعیه‌ها و پیام‌ها..." />

            {/* Pinned School Announcements for Parents */}
            {visibleAnnouncements.length > 0 && (
              <section className="no-print rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 space-y-2">
                <div className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
                  اطلاعیه‌های رسمی مدرسه
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {visibleAnnouncements.map((ann) => (
                    <div
                      key={ann.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-3 space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {ann.title}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                        {ann.body}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Child's Subject Hub Quick Strip */}
            {dashboardSubjectCards.length > 0 && (
              <section aria-label="دروس فرزند" className="no-print space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    دروس فرزند (نمای تفکیکی تکالیف، ویدیوها و نمرات هر درس)
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/subjects')}
                    className="text-xs font-bold brand-text hover:underline"
                  >
                    مشاهده همه دروس ←
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {dashboardSubjectCards.slice(0, 8).map((card) => (
                    <button
                      key={card.subject}
                      type="button"
                      onClick={() => navigate(card.route)}
                      className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[var(--brand-primary)] p-3.5 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {card.subject}
                        </span>
                        {card.pendingHomeworkCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold tabular-nums shrink-0">
                            {toPersianDigits(card.pendingHomeworkCount)} مانده
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {toPersianDigits(card.homeworkCount)} تکلیف ·{' '}
                        {toPersianDigits(card.gradesCount)} نمره
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Prominent Private Parent-Staff Chat CTA Banner */}
            {isPluginEnabled('parent-staff-chat') && (
              <section
                aria-label="گفت‌وگوی اختصاصی با معلم و مدیر"
                className="no-print rounded-2xl bg-gradient-to-l from-indigo-600 to-indigo-700 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-extrabold">
                        گفت‌وگوی اختصاصی با معلم کلاس و مدیر مدرسه
                      </h2>
                      {unreadParentChatCount > 0 && (
                        <span className="px-2 py-0.5 rounded-lg bg-rose-500 text-white text-xs font-bold tabular-nums">
                          {toPersianDigits(unreadParentChatCount)} پیام خوانده‌نشده
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-indigo-100 leading-5">
                      پیام‌های محرمانه شما صرفاً میان شما و معلم/مدیر مدرسه تبادل می‌شود و در حساب
                      دانش‌آموز نمایش داده نمی‌شود.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/parent-staff-chat')}
                  className="min-h-[44px] px-4 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
                >
                  <span>ورود به گفت‌وگوی اختصاصی</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </section>
            )}

            {/* Child Identity & Today Summary Cards */}
            <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  مشخصات فرزند
                </div>
                <div className="mt-2 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {linkedStudent.fullName}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  کلاس: {childClass?.name ?? 'تعیین‌نشده'} · کد ملی:{' '}
                  {toPersianDigits(linkedStudent.nationalId)}
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  حضور حضوری امروز (زنگ اول)
                </div>
                <div className="mt-3">
                  <span
                    className={`inline-flex items-center px-3 py-1.5 rounded-xl border text-sm font-bold ${todayMeta.badgeClass}`}
                  >
                    {todayMeta.label}
                  </span>
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  غیبت: {toPersianDigits(absentTotal)} · تاخیر: {toPersianDigits(lateTotal)} · موجه:{' '}
                  {toPersianDigits(excusedTotal)}
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  عملکرد نمرات و آزمون‌های آنلاین
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {avgGrade20 !== null
                    ? `${toPersianDigits(avgGrade20)} از ۲۰`
                    : latestGrade?.descriptiveLevel ?? 'ثبت‌شده'}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  آزمون آنلاین: {toPersianDigits(onlineExamSubmissionsCount)} کارنامه
                  {avgExamScore20 !== null ? ` (میانگین ${toPersianDigits(avgExamScore20)})` : ''}
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  تکالیف، کلاس وارونه و تشویق‌ها
                </div>
                <div className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  تکالیف: {toPersianDigits(hwSubmittedCount)} از {toPersianDigits(hwTotalCount)}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  تماشای ویدئو: {formatPersianPercent(avgFlippedWatchPct)} · لوح تقدیر:{' '}
                  {toPersianDigits(studentRewards.length)} مورد
                </div>
              </div>
            </div>

            <ParentMonitoringSection
              linkedStudent={linkedStudent}
              defaultWorkdayJalali={defaultWorkdayJalali}
              gradebookCount={gradebookCount}
              onlineExamSubmissionsCount={onlineExamSubmissionsCount}
              parentMetrics={parentMetrics}
              isPluginEnabled={isPluginEnabled}
              navigate={navigate}
            />
          </>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-600 dark:text-slate-300">
            اطلاعات دانش‌آموز متصل به این حساب یافت نشد. لطفاً با دفتر مدرسه تماس بگیرید.
          </div>
        )}
      </div>
    </PrintShell>
  );
};
