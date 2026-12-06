// Dedicated Friendly Student Home Dashboard («پیشخوان دانش‌آموز»)
import React from 'react';
import { BookOpen, ClipboardCheck, PlayCircle, Sparkles, Video } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { formatJalaliDisplay } from '../../../lib/jalali';
import type { School, SchoolAnnouncement, Student } from '../../../types/domain';
import { PortalQuickSearchBar } from '../../subjects/PortalQuickSearchBar';
import type { SubjectSummaryCard } from '../../subjects/subjectHelpers';
import type { StudentDashboardMetrics } from '../dashboardHelpers';
import type { StudentTodayData } from '../todayViewHelpers';
import { StudentActivityModules } from './StudentActivityModules';
import { StudentTodayGrid } from './StudentTodayGrid';

interface StudentDashboardViewProps {
  activeSchool: School;
  activeSchoolDisplayName: string;
  accentBadgeText: string;
  linkedStudent: Student | null;
  defaultWorkdayJalali: string;
  visibleAnnouncements: SchoolAnnouncement[];
  dashboardSubjectCards: SubjectSummaryCard[];
  homeworkTotalCount: number;
  flippedLessonsCount: number;
  onlineExamSubmissionsCount: number;
  studentMetrics: StudentDashboardMetrics;
  studentTodayData: StudentTodayData;
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  activeSchool,
  activeSchoolDisplayName,
  accentBadgeText,
  linkedStudent,
  defaultWorkdayJalali,
  visibleAnnouncements,
  dashboardSubjectCards,
  homeworkTotalCount,
  flippedLessonsCount,
  onlineExamSubmissionsCount,
  studentMetrics,
  studentTodayData,
  isPluginEnabled,
  navigate,
}) => {
  const {
    studentClass,
    pendingHomeworkCount,
    completedFlippedCount,
    pendingExamsCount,
    liveOrUpcomingSessionsCount,
  } = studentMetrics;

  return (
    <div className="space-y-6" data-testid="student-dashboard">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className={`text-xs font-bold ${accentBadgeText}`}>
            روز من · {activeSchoolDisplayName}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {linkedStudent ? `سلام ${linkedStudent.fullName}!` : 'پیشخوان دانش‌آموز'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            کلاس: {studentClass?.name ?? 'تعیین‌نشده'} · سال تحصیلی{' '}
            {toPersianDigits(activeSchool.academicYear)} ·{' '}
            {formatJalaliDisplay(defaultWorkdayJalali, true)}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 px-3.5 py-2 text-xs font-semibold text-indigo-800 dark:text-indigo-300 self-start md:self-auto">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>میز یادگیری هوشمند شما</span>
        </div>
      </div>

      {/* Instant Quick Search Bar (Student Panel) */}
      <PortalQuickSearchBar placeholder="جستجوی فوری درس، تکلیف، ویدیو، آزمون یا جزوه..." />

      {/* Student Today 4-Card Grid (Timetable, Upcoming Homework, Exams, Latest Grades) */}
      <StudentTodayGrid data={studentTodayData} navigate={navigate} />

      {/* Pinned School Announcements */}
      {visibleAnnouncements.length > 0 && (
        <section className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 space-y-2">
          <div className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
            اطلاعیه‌های مدرسه و دروس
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

      {/* Quick Subject Cards («دروس من») */}
      {dashboardSubjectCards.length > 0 && (
        <section aria-label="دروس من" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              دروس من (ورود یک‌کلیکی به ویدیوها، تکالیف و آزمون هر درس)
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
                className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[var(--brand-primary)] p-4 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {card.subject}
                  </span>
                  {card.pendingHomeworkCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold tabular-nums shrink-0">
                      {toPersianDigits(card.pendingHomeworkCount)}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {toPersianDigits(card.videosCount)} ویدیو · {toPersianDigits(card.homeworkCount)}{' '}
                  تکلیف · {toPersianDigits(card.examsCount)} آزمون
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4 Student Activity Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">تکالیف و بازی آموزشی</span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(pendingHomeworkCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            تکلیف در انتظار انجام (از {toPersianDigits(homeworkTotalCount)} تکلیف)
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">کلاس وارونه (ویدئو)</span>
            <PlayCircle className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(flippedLessonsCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            درس ویدئویی · {toPersianDigits(completedFlippedCount)} میکروآزمون تکمیل‌شده
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">آزمون‌های آنلاین فعال</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(pendingExamsCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            آزمون آماده شرکت · {toPersianDigits(onlineExamSubmissionsCount)} کارنامه ثبت‌شده
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">کلاس‌های آنلاین</span>
            <Video className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(liveOrUpcomingSessionsCount)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            جلسه در حال برگزاری یا پیش‌رو
          </div>
        </div>
      </div>

      <StudentActivityModules
        studentClass={studentClass}
        isPluginEnabled={isPluginEnabled}
        navigate={navigate}
      />
    </div>
  );
};
