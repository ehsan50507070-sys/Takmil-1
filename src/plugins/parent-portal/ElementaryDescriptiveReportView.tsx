// Official Iranian Elementary School Descriptive Report Card View (No Numeric GPA)
// Renders Ministry-standard 4-level evaluation table, horizontal frequency bar chart, and teacher recommendations.
import React from 'react';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  FileWarning,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { toPersianDigits } from '../../lib/digits';
import type { DescriptiveLevel } from '../../types/domain';
import { DESCRIPTIVE_LEVEL_META } from '../gradebook/gradebookHelpers';
import {
  ALL_ACADEMIC_MONTHS,
  getShortDescriptiveLabel,
  TERM1_MONTHS,
  TERM2_MONTHS,
  type ComprehensiveParentReport,
  type ComprehensiveSubjectRow,
  type FullYearTableMode,
  type ReportTimeframe,
} from './parentReportCardHelpers';
import type { QuickAppealRequest } from './ComprehensiveReportCardView';

export interface ElementaryDescriptiveReportViewProps {
  report: ComprehensiveParentReport;
  timeframe: ReportTimeframe;
  fullYearTableMode: FullYearTableMode;
  isParent: boolean;
  onQuickAppeal?: (req: QuickAppealRequest) => void;
}

function LevelBadge({
  level,
  compact = false,
}: {
  level: DescriptiveLevel;
  compact?: boolean;
}) {
  const meta = DESCRIPTIVE_LEVEL_META[level];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg border font-bold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${meta.badgeClass}`}
    >
      {compact ? getShortDescriptiveLabel(level) : level}
    </span>
  );
}

function QualitativeTrendLabel({ row }: { row: ComprehensiveSubjectRow }) {
  if (row.activeTrendTone === 'improving') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <span>▲</span>
        <span>رشد کیفی</span>
      </span>
    );
  }
  if (row.activeTrendTone === 'declining') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <span>▼</span>
        <span>نیازمند تقویت</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
      <span>●</span>
      <span>پایدار</span>
    </span>
  );
}

export const ElementaryDescriptiveReportView: React.FC<ElementaryDescriptiveReportViewProps> = ({
  report,
  timeframe,
  fullYearTableMode,
  isParent,
  onQuickAppeal,
}) => {
  const dist = report.descriptiveDistribution;
  const dominantMeta = DESCRIPTIVE_LEVEL_META[dist.dominantLevel];
  const veryGoodPercent =
    dist.total > 0 ? Math.round((dist.veryGoodCount / dist.total) * 100) : 0;

  const renderAppealCell = (row: ComprehensiveSubjectRow) => {
    if (!onQuickAppeal) return null;
    return (
      <td className="no-print py-2.5 px-2.5 text-center whitespace-nowrap">
        <button
          type="button"
          onClick={() =>
            onQuickAppeal({
              subject: row.subject,
              jalaliMonth: row.appealMonth,
              gradeEntryId: row.appealGradeEntryId,
              score: row.appealScore,
            })
          }
          title={
            isParent
              ? `ثبت درخواست بررسی ارزشیابی درس ${row.subject}`
              : `مشاهده درخواست‌های بررسی درس ${row.subject}`
          }
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-amber-800 dark:hover:text-amber-300 transition-colors whitespace-nowrap"
        >
          <FileWarning className="w-3.5 h-3.5 shrink-0" />
          <span>درخواست بازبینی</span>
        </button>
      </td>
    );
  };

  return (
    <div className="space-y-5" data-testid="elementary-descriptive-report-card">
      {/* Top 4 Qualitative KPI Cards (Zero Numeric GPA) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums break-inside-avoid">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>سطح غالب ارزشیابی</span>
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="mt-2.5">
            <LevelBadge level={dist.dominantLevel} />
          </div>
          <div className="mt-1.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
            {dominantMeta.summaryHint}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>دروس در سطح خیلی خوب</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {toPersianDigits(dist.veryGoodCount)}{' '}
            <span className="text-xs font-bold text-slate-400">
              از {toPersianDigits(dist.total)} درس
            </span>
          </div>
          <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {toPersianDigits(veryGoodPercent)}٪ از دروس در بالاترین سطح
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>نرخ حضور کلاسی</span>
            <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {toPersianDigits(report.kpis.attendanceRatePercent)}٪
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {report.kpis.attendanceRatePercent >= 95
              ? 'نظم و حضور درخشان'
              : 'مبتنی بر حضور و غیاب کلاسی'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>مشارکت در تکالیف</span>
            <BookOpenCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {toPersianDigits(report.kpis.homeworkCompletionPercent)}٪
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            پویایی و انجام فعالیت‌های منزل
          </div>
        </div>
      </div>

      {/* Horizontal Frequency Bar Chart of the 4 Descriptive Levels */}
      <section
        aria-label="نمودار فراوانی سطوح ارزشیابی توصیفی"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 break-inside-avoid"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              نمودار فراوانی سطوح ارزشیابی توصیفی ({report.timeframeLabelFa})
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            مبنا: {toPersianDigits(dist.total)} عنوان درسی · بدون محاسبه معدل عددی
          </span>
        </div>

        <div className="space-y-3 tabular-nums">
          {dist.items.map((item) => {
            const meta = DESCRIPTIVE_LEVEL_META[item.level];
            return (
              <div key={item.level} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.barClass}`}
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {item.level}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 shrink-0">
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {toPersianDigits(item.count)} درس
                    </span>
                    <span className="text-slate-400">({toPersianDigits(item.percent)}٪)</span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    role="progressbar"
                    aria-label={`${item.level}: ${item.count} درس`}
                    aria-valuenow={item.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                    style={{ width: `${item.count > 0 ? Math.max(4, item.percent) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
          {dist.items.map((item) => {
            const meta = DESCRIPTIVE_LEVEL_META[item.level];
            return (
              <div
                key={`stat-${item.level}`}
                className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                  {meta.shortLabel}
                </span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white shrink-0">
                  {toPersianDigits(item.count)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Elementary Descriptive Subject Table */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              کارنامه ارزشیابی کیفی — توصیفی دروس ({report.timeframeLabelFa})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مطابق مقیاس چهارگانه وزارت آموزش و پرورش: خیلی خوب · خوب · قابل قبول · نیاز به تلاش بیشتر
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            تعداد دروس: {toPersianDigits(report.visibleSubjectRows.length)}
          </span>
        </div>

        <div className="overflow-x-auto">
          {timeframe === 'monthly' && (
            <table className="w-full text-right text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">نام درس</th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                    نتیجه ارزشیابی ({report.selectedMonth})
                  </th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">روند کیفی</th>
                  <th className="py-2.5 px-3 font-bold min-w-[240px]">
                    بازخورد و توصیه تشریحی معلم
                  </th>
                  {onQuickAppeal && (
                    <th className="no-print py-2.5 px-2.5 font-bold text-center whitespace-nowrap">
                      بازبینی
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.visibleSubjectRows.map((row) => (
                  <tr
                    key={row.subject}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.subject}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <LevelBadge level={row.activeLevel} />
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <QualitativeTrendLabel row={row} />
                    </td>
                    <td className="py-3 px-3 text-xs leading-6 text-slate-600 dark:text-slate-300">
                      {row.teacherFeedback}
                    </td>
                    {renderAppealCell(row)}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700">
                  <td
                    colSpan={onQuickAppeal ? 5 : 4}
                    className="py-2.5 px-3 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    جمع‌بندی کیفی بازه: سطح غالب «{dist.dominantLevel}» · خیلی خوب:{' '}
                    {toPersianDigits(dist.veryGoodCount)} · خوب: {toPersianDigits(dist.goodCount)} ·
                    قابل قبول: {toPersianDigits(dist.acceptableCount)} · نیازمند تلاش:{' '}
                    {toPersianDigits(dist.needsEffortCount)} (بدون محاسبه معدل عددی)
                  </td>
                </tr>
              </tfoot>
            </table>
          )}

          {(timeframe === 'term1' || timeframe === 'term2') && (
            <table className="w-full text-right text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">نام درس</th>
                  {(timeframe === 'term1' ? TERM1_MONTHS : TERM2_MONTHS).map((m) => (
                    <th key={m} className="py-2.5 px-2 font-bold text-center whitespace-nowrap">
                      {m}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                    نتیجه {timeframe === 'term1' ? 'نوبت اول' : 'نوبت دوم'}
                  </th>
                  <th className="py-2.5 px-3 font-bold min-w-[210px]">توصیه تشریحی معلم</th>
                  {onQuickAppeal && (
                    <th className="no-print py-2.5 px-2.5 font-bold text-center whitespace-nowrap">
                      بازبینی
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.visibleSubjectRows.map((row) => {
                  const months = timeframe === 'term1' ? TERM1_MONTHS : TERM2_MONTHS;
                  const termLevel = timeframe === 'term1' ? row.term1Level : row.term2Level;
                  return (
                    <tr
                      key={row.subject}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.subject}
                      </td>
                      {months.map((m) => (
                        <td key={m} className="py-3 px-2 text-center whitespace-nowrap">
                          <LevelBadge level={row.monthLevels[m]} compact />
                        </td>
                      ))}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <LevelBadge level={termLevel} />
                      </td>
                      <td className="py-3 px-3 text-xs leading-6 text-slate-600 dark:text-slate-300">
                        {row.teacherFeedback}
                      </td>
                      {renderAppealCell(row)}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700">
                  <td
                    colSpan={
                      (timeframe === 'term1' ? TERM1_MONTHS.length : TERM2_MONTHS.length) +
                      (onQuickAppeal ? 4 : 3)
                    }
                    className="py-2.5 px-3 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    جمع‌بندی کیفی {timeframe === 'term1' ? 'نوبت اول' : 'نوبت دوم'}: سطح غالب «
                    {dist.dominantLevel}» · بدون محاسبه معدل عددی
                  </td>
                </tr>
              </tfoot>
            </table>
          )}

          {timeframe === 'full_year' && fullYearTableMode === 'summary' && (
            <table className="w-full text-right text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">نام درس</th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">نوبت اول</th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">نوبت دوم</th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                    ارزشیابی پایانی سال
                  </th>
                  <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">روند کیفی</th>
                  <th className="py-2.5 px-3 font-bold min-w-[220px]">توصیه تشریحی معلم</th>
                  {onQuickAppeal && (
                    <th className="no-print py-2.5 px-2.5 font-bold text-center whitespace-nowrap">
                      بازبینی
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.visibleSubjectRows.map((row) => (
                  <tr
                    key={row.subject}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.subject}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <LevelBadge level={row.term1Level} compact />
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <LevelBadge level={row.term2Level} compact />
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <LevelBadge level={row.fullYearLevel} />
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <QualitativeTrendLabel row={row} />
                    </td>
                    <td className="py-3 px-3 text-xs leading-6 text-slate-600 dark:text-slate-300">
                      {row.teacherFeedback}
                    </td>
                    {renderAppealCell(row)}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700">
                  <td
                    colSpan={onQuickAppeal ? 7 : 6}
                    className="py-2.5 px-3 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    جمع‌بندی کیفی سال تحصیلی: سطح غالب «{dist.dominantLevel}» · مطابق آیین‌نامه
                    ارزشیابی توصیفی دوره ابتدایی (بدون نمره و معدل عددی)
                  </td>
                </tr>
              </tfoot>
            </table>
          )}

          {timeframe === 'full_year' && fullYearTableMode === 'full_9months' && (
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">نام درس</th>
                  {ALL_ACADEMIC_MONTHS.map((m) => (
                    <th key={m} className="py-2.5 px-1.5 font-bold text-center whitespace-nowrap">
                      {m}
                    </th>
                  ))}
                  <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap">
                    جمع‌بندی سال
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.visibleSubjectRows.map((row) => (
                  <tr
                    key={row.subject}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.subject}
                    </td>
                    {ALL_ACADEMIC_MONTHS.map((m) => (
                      <td key={m} className="py-2.5 px-1 text-center whitespace-nowrap">
                        <LevelBadge level={row.monthLevels[m]} compact />
                      </td>
                    ))}
                    <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                      <LevelBadge level={row.fullYearLevel} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Teacher Narrative Summary & Educational Recommendations */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-2.5 break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              جمع‌بندی و توصیه‌های تشریحی معلم ({report.timeframeLabelFa})
            </h3>
          </div>
          <span className="no-print text-[11px] text-slate-400 dark:text-slate-500">
            قابل کپی تک‌ستونه ویژه ایتا، بله و شاد
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-200">
          {report.descriptiveSummaryFa}
        </p>
      </section>

      {/* Official Elementary Approval & Signature Strip */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 break-inside-avoid">
        <div className="grid grid-cols-3 gap-4 text-center text-xs text-slate-500 dark:text-slate-400">
          <div className="space-y-6">
            <div className="font-bold text-slate-700 dark:text-slate-200">امضای آموزگار کلاس</div>
            <div className="border-b border-dashed border-slate-300 dark:border-slate-700 mx-4" />
          </div>
          <div className="space-y-6">
            <div className="font-bold text-slate-700 dark:text-slate-200">مهر و امضای مدیر دبستان</div>
            <div className="border-b border-dashed border-slate-300 dark:border-slate-700 mx-4" />
          </div>
          <div className="space-y-6">
            <div className="font-bold text-slate-700 dark:text-slate-200">ملاحظه و امضای ولی</div>
            <div className="border-b border-dashed border-slate-300 dark:border-slate-700 mx-4" />
          </div>
        </div>
      </section>
    </div>
  );
};
