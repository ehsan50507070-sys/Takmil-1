// Automated Smart Alert Cards, Active Add-on Widgets Grid & Print-Only Executive Summary
import React from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import type { DailyLogEntry } from '../../../types/domain';
import type { RoleDefinition } from '../../auth/rbac';
import type { SchoolComparisonRow } from '../../data/slices/types';
import type { AttendanceSummaryMetrics } from '../../plugins/pluginHelpers';
import type { PluginRuntimeStatus } from '../../plugins/types';
import type { SmartAlert } from '../dashboardHelpers';

interface AdminAlertsAndWidgetsProps {
  alerts: SmartAlert[];
  activeWidgets: PluginRuntimeStatus[];
  roleDef: RoleDefinition;
  attendanceStats: AttendanceSummaryMetrics;
  activeStudentsCount: number;
  classesCount: number;
  activeTeachersCount: number;
  pendingSubstitutionsCount: number;
  dailyLogs: DailyLogEntry[];
  complexComparison: SchoolComparisonRow[];
  navigate: (route: string) => void;
}

export const AdminAlertsAndWidgets: React.FC<AdminAlertsAndWidgetsProps> = ({
  alerts,
  activeWidgets,
  roleDef,
  attendanceStats,
  activeStudentsCount,
  classesCount,
  activeTeachersCount,
  pendingSubstitutionsCount,
  dailyLogs,
  complexComparison,
  navigate,
}) => {
  return (
    <>
      {/* Automated Smart Alert Cards */}
      {alerts.length > 0 && (
        <section aria-label="هشدارهای هوشمند روزانه" className="no-print space-y-3">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            هشدارهای هوشمند و اقدامات فوری
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {alerts.map((alert) => {
              const cardStyle =
                alert.tone === 'rose'
                  ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/70 text-rose-950 dark:text-rose-100'
                  : alert.tone === 'amber'
                    ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/70 text-amber-950 dark:text-amber-100'
                    : 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-200 dark:border-sky-900/70 text-sky-950 dark:text-sky-100';

              return (
                <div
                  key={alert.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardStyle}`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-1" />
                    <div>
                      <div className="text-sm font-bold">{alert.title}</div>
                      <p className="mt-1 text-xs leading-5 opacity-90">{alert.detail}</p>
                    </div>
                  </div>
                  {alert.targetRoute && alert.actionLabel && (
                    <button
                      type="button"
                      onClick={() => navigate(alert.targetRoute!)}
                      className="self-start inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4 hover:opacity-80"
                    >
                      <span>{alert.actionLabel}</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Dynamically Injected Active Add-on Widgets */}
      <section aria-label="ابزارک‌های بسته‌های الحاقی فعال" className="no-print space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            ماژول‌های عملیاتی فعال ({toPersianDigits(activeWidgets.length)} بسته)
          </h2>
          {roleDef.canManageAddons && (
            <button
              type="button"
              onClick={() => navigate('/addons')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              شخصی‌سازی بسته‌ها
            </button>
          )}
        </div>

        {activeWidgets.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            هیچ بسته عملیاتی برای نقش فعلی در این مدرسه فعال نیست. تمامی رکوردهای پیشین شما محفوظ
            هستند.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeWidgets.map((status) => {
              const WidgetComponent = status.manifest.dashboardWidget;
              return WidgetComponent ? <WidgetComponent key={status.manifest.id} /> : null;
            })}
          </div>
        )}
      </section>

      {/* Print-Only Admin / Teacher Executive Summary (A4 & A5) */}
      <div className="print-only space-y-4">
        <table>
          <thead>
            <tr>
              <th>شاخص اجرایی</th>
              <th>مقدار</th>
              <th>توضیحات</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="font-bold">نرخ حضور امروز</td>
              <td>{formatPersianPercent(attendanceStats.attendanceRatePercent)}</td>
              <td>
                {toPersianDigits(attendanceStats.present)} حاضر ·{' '}
                {toPersianDigits(attendanceStats.absent)} غایب ·{' '}
                {toPersianDigits(attendanceStats.late)} تاخیر ·{' '}
                {toPersianDigits(attendanceStats.excused)} موجه
              </td>
            </tr>
            <tr>
              <td className="font-bold">جمعیت دانش‌آموزی و کلاس‌ها</td>
              <td>{toPersianDigits(activeStudentsCount)} دانش‌آموز</td>
              <td>در {toPersianDigits(classesCount)} کلاس فعال</td>
            </tr>
            <tr>
              <td className="font-bold">کادر آموزشی و پوشش جایگزین</td>
              <td>{toPersianDigits(activeTeachersCount)} همکار</td>
              <td>
                {pendingSubstitutionsCount > 0
                  ? `${toPersianDigits(pendingSubstitutionsCount)} زنگ نیازمند جایگزین`
                  : 'پوشش کامل کلاس‌ها'}
              </td>
            </tr>
            <tr>
              <td className="font-bold">دفتر وقایع روزانه</td>
              <td>{toPersianDigits(dailyLogs.length)} رکورد</td>
              <td>
                {toPersianDigits(
                  dailyLogs.filter((l) => l.category === 'early_dismissal').length
                )}{' '}
                مرخصی ساعتی
              </td>
            </tr>
          </tbody>
        </table>

        {roleDef.canViewComplexComparison && complexComparison.length > 0 && (
          <div>
            <h3 className="font-bold text-sm mb-2">مقایسه مدارس مجموعه</h3>
            <table>
              <thead>
                <tr>
                  <th>واحد آموزشی</th>
                  <th>دانش‌آموز / کلاس</th>
                  <th>نرخ حضور</th>
                  <th>نیاز جایگزین</th>
                </tr>
              </thead>
              <tbody>
                {complexComparison.map((row) => (
                  <tr key={row.school.id}>
                    <td className="font-semibold">{row.school.name}</td>
                    <td>
                      {toPersianDigits(row.studentCount)} نفر / {toPersianDigits(row.classCount)}{' '}
                      کلاس
                    </td>
                    <td>{formatPersianPercent(row.presentRatePercent)}</td>
                    <td>{toPersianDigits(row.pendingSubstitutionsToday)} مورد</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
