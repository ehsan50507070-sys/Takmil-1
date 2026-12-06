// Admin / Principal / Deputy / Teacher Hero Strip, 4 Daily KPI Cards & Teacher Subject/Homework Hub
import React from 'react';
import {
  Blocks,
  Building2,
  ClipboardList,
  GraduationCap,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import { formatJalaliDisplay } from '../../../lib/jalali';
import type { DailyLogEntry, RoleId, School, Teacher } from '../../../types/domain';
import type { RoleDefinition } from '../../auth/rbac';
import type { useSchoolData } from '../../data/DataContext';
import type { AttendanceSummaryMetrics } from '../../plugins/pluginHelpers';
import { PrintButtons } from '../../print/PrintButtons';
import { buildSubjectRoute, type SubjectSummaryCard } from '../../subjects/subjectHelpers';

interface AdminDashboardOverviewProps {
  activeSchool: School;
  activeSchoolDisplayName: string;
  accentBadgeText: string;
  activeRole: RoleId;
  roleDef: RoleDefinition;
  isTeacher: boolean;
  linkedTeacher: Teacher | null;
  defaultWorkdayJalali: string;
  attendanceStats: AttendanceSummaryMetrics;
  activeStudentsCount: number;
  classesCount: number;
  activeTeachersCount: number;
  schedulesCount: number;
  pendingSubstitutionsCount: number;
  dailyLogs: DailyLogEntry[];
  dashboardSubjectCards: SubjectSummaryCard[];
  notificationCenter: ReturnType<typeof useSchoolData>['notificationCenter'];
  getSectionTitle: (id: string, fallback: string) => string;
  navigate: (route: string) => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  activeSchool,
  activeSchoolDisplayName,
  accentBadgeText,
  activeRole,
  roleDef,
  isTeacher,
  linkedTeacher,
  defaultWorkdayJalali,
  attendanceStats,
  activeStudentsCount,
  classesCount,
  activeTeachersCount,
  schedulesCount,
  pendingSubstitutionsCount,
  dailyLogs,
  dashboardSubjectCards,
  notificationCenter,
  getSectionTitle,
  navigate,
}) => {
  return (
    <>
      {/* Hero Overview Strip */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className={`text-xs font-bold ${accentBadgeText}`}>
            {activeSchool.subtitle} · سال تحصیلی {toPersianDigits(activeSchool.academicYear)}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {activeSchoolDisplayName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {isTeacher && linkedTeacher
              ? `معلم: ${linkedTeacher.fullName} (${linkedTeacher.specialty}) · آخرین روز کاری فعال: ${formatJalaliDisplay(defaultWorkdayJalali, true)}`
              : `مدیر واحد: ${activeSchool.principalName} · آخرین روز کاری فعال: ${formatJalaliDisplay(defaultWorkdayJalali, true)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <PrintButtons documentLabel="خلاصه داشبورد مدرسه" compact />
          {roleDef.canEditSchoolSettings && activeRole !== 'super_admin' && (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
            >
              <Building2 className="w-4 h-4 shrink-0 brand-text" />
              لوگو و سربرگ مدرسه
            </button>
          )}
          {roleDef.canManageDirectory && (
            <button
              type="button"
              onClick={() => navigate('/directory')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4 shrink-0 brand-text" />
              {getSectionTitle('directory', 'مدیریت دانش‌آموزان و کادر')}
            </button>
          )}
          {roleDef.canManageAddons && (
            <button
              type="button"
              onClick={() => navigate('/addons')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl brand-btn text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
            >
              <Blocks className="w-4 h-4 shrink-0" />
              {getSectionTitle('addons', 'مدیریت بسته‌های الحاقی')}
            </button>
          )}
        </div>
      </div>

      {/* 4 Active-School Daily KPI Cards */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">
              {isTeacher ? 'نرخ حضور کلاس‌های من' : 'نرخ حضور امروز'}
            </span>
            <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatPersianPercent(attendanceStats.attendanceRatePercent)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toPersianDigits(attendanceStats.present)} حاضر · {toPersianDigits(attendanceStats.absent)}{' '}
            غایب · {toPersianDigits(attendanceStats.late)} تاخیر ·{' '}
            {toPersianDigits(attendanceStats.excused)} موجه
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">
              {isTeacher ? 'دانش‌آموزان کلاس‌های من' : 'جمعیت دانش‌آموزی'}
            </span>
            <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(activeStudentsCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isTeacher
              ? `در ${toPersianDigits(classesCount)} کلاس تحت تدریس شما`
              : `در ${toPersianDigits(classesCount)} کلاس فعال`}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">
              {isTeacher ? 'زنگ‌های تدریس هفتگی من' : 'کادر و پوشش جایگزین'}
            </span>
            <UserPlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {isTeacher ? toPersianDigits(schedulesCount) : toPersianDigits(activeTeachersCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isTeacher
              ? `${toPersianDigits(activeSchool.activeWorkdays.length)} روز کاری در هفته`
              : pendingSubstitutionsCount > 0
                ? `${toPersianDigits(pendingSubstitutionsCount)} زنگ در انتظار جایگزین`
                : 'تمام کلاس‌ها تحت پوشش کامل'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">
              {isTeacher ? 'دفتر وقایع کلاس‌های من' : 'دفتر وقایع روزانه'}
            </span>
            <ClipboardList className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(dailyLogs.length)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toPersianDigits(dailyLogs.filter((l) => l.category === 'early_dismissal').length)} مورد
            مرخصی ساعتی ثبت‌شده
          </div>
        </div>
      </div>

      {/* Teacher Subject-Centric Hub & Live Homework Submission Tracker */}
      {isTeacher && (
        <section className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                کلاس‌ها و دروس تدریسی من
              </h2>
              <button
                type="button"
                onClick={() => navigate('/subjects')}
                className="text-xs font-bold brand-text hover:underline"
              >
                باز کردن میز درس‌محور ←
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {dashboardSubjectCards.slice(0, 6).map((card) => (
                <button
                  key={card.subject}
                  type="button"
                  onClick={() => navigate(card.route)}
                  className="text-right rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[var(--brand-primary)] p-3 space-y-1 transition-colors"
                >
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {card.subject}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(card.videosCount)} ویدیو · {toPersianDigits(card.homeworkCount)}{' '}
                    تکلیف
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                وضعیت لحظه‌ای تحویل تکالیف دانش‌آموزان
              </h2>
              <button
                type="button"
                onClick={() => navigate('/smart-archive')}
                className="text-xs font-bold brand-text hover:underline"
              >
                آرشیو هوشمند محتوا ←
              </button>
            </div>
            {notificationCenter.teacherHomeworkTrackers.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                تکلیف فعالی ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2">
                {notificationCenter.teacherHomeworkTrackers.slice(0, 4).map((tr) => (
                  <button
                    key={tr.assignmentId}
                    type="button"
                    onClick={() => navigate(buildSubjectRoute(tr.subject, 'homework'))}
                    className="w-full text-right rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 p-3 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {tr.title} ({tr.subject})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {tr.className} · مهلت {toPersianDigits(tr.dueDateJalali)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                        {toPersianDigits(tr.submittedStudents.length)} تحویل
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                        {toPersianDigits(tr.missingStudents.length)} مانده
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
};
