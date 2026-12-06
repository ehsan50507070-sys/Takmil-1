// Focused Mobile-First Teacher Today Dashboard («برنامه امروز من»)
import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Users,
} from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { formatJalaliDisplay } from '../../../lib/jalali';
import { QuickClassSessionModal } from '../../../plugins/gradebook/QuickClassSessionModal';
import type { QuickSessionInitialContext } from '../../../plugins/gradebook/quickSessionHelpers';
import type { ClassRoom, School, Teacher } from '../../../types/domain';
import type { TeacherTodayData } from '../todayViewHelpers';
import { TeacherTodayPanels } from './TeacherTodayPanels';

interface TeacherDashboardViewProps {
  activeSchool: School;
  activeSchoolDisplayName: string;
  accentBadgeText: string;
  linkedTeacher: Teacher | null;
  defaultWorkdayJalali: string;
  classes: ClassRoom[];
  teacherTodayData: TeacherTodayData;
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({
  activeSchool,
  activeSchoolDisplayName,
  accentBadgeText,
  linkedTeacher,
  defaultWorkdayJalali,
  classes,
  teacherTodayData,
  isPluginEnabled,
  navigate,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContext, setModalContext] = useState<QuickSessionInitialContext | undefined>(
    undefined
  );

  const openQuickSession = (ctx?: QuickSessionInitialContext) => {
    setModalContext(ctx);
    setModalOpen(true);
  };

  const {
    weekdayName,
    todayPeriods,
    pendingGrading,
    medicalAlerts,
    totalAssignedClasses,
    totalAssignedStudents,
  } = teacherTodayData;

  return (
    <div className="space-y-6" data-testid="teacher-today-dashboard">
      {/* Focused Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className={`text-xs font-bold ${accentBadgeText}`}>
            برنامه امروز من · {activeSchoolDisplayName}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {linkedTeacher ? `سلام ${linkedTeacher.fullName}` : 'میز کار روزانه معلم'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {weekdayName}، {formatJalaliDisplay(defaultWorkdayJalali, true)} ·{' '}
            {toPersianDigits(totalAssignedClasses)} کلاس ·{' '}
            {toPersianDigits(totalAssignedStudents)} دانش‌آموز · سال تحصیلی{' '}
            {toPersianDigits(activeSchool.academicYear)}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openQuickSession({
              classId: todayPeriods[0]?.classId ?? classes[0]?.id,
              period: todayPeriods[0]?.period ?? 1,
              subject: todayPeriods[0]?.subjectName,
              jalaliDate: defaultWorkdayJalali,
            })
          }
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm whitespace-nowrap self-start md:self-auto"
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" />
          <span>باز کردن دفتر کلاسی جامع</span>
        </button>
      </header>

      {/* Today's Class Periods («زنگ‌های کلاسی امروز») */}
      <section aria-label="زنگ‌های کلاسی امروز" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              زنگ‌های کلاسی امروز ({weekdayName})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/timetable')}
            className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
          >
            <span>برنامه هفتگی</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {todayPeriods.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                برای روز {weekdayName} زنگ کلاسی در برنامه هفتگی ثبت نشده است.
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                می‌توانید همچنان به صورت مستقیم وارد دفتر کلاسی جامع شده و کلاس و تاریخ دلخواه را ثبت کنید.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openQuickSession({
                  classId: classes[0]?.id,
                  period: 1,
                  jalaliDate: defaultWorkdayJalali,
                })
              }
              className="min-h-[44px] px-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold whitespace-nowrap self-start sm:self-auto"
            >
              ورود مستقیم به دفتر کلاسی
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {todayPeriods.map((slot) => {
              const isDone = slot.attendanceLoggedCount > 0;
              return (
                <article
                  key={slot.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        زنگ {toPersianDigits(slot.period)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                          isDone
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {isDone
                          ? slot.absentCount > 0
                            ? `ثبت‌شده (${toPersianDigits(slot.absentCount)} غایب)`
                            : 'حضور ثبت شد'
                          : 'در انتظار ثبت'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {slot.subjectName}
                      </h3>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                        <span>{slot.className}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {toPersianDigits(slot.studentCount)} نفر
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openQuickSession({
                        classId: slot.classId,
                        period: slot.period,
                        subject: slot.subjectName,
                        jalaliDate: defaultWorkdayJalali,
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ClipboardCheck className="w-4 h-4 shrink-0" />
                    <span>دفتر کلاسی سریع</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <TeacherTodayPanels
        pendingGrading={pendingGrading}
        medicalAlerts={medicalAlerts}
        isPluginEnabled={isPluginEnabled}
        navigate={navigate}
      />

      <QuickClassSessionModal
        open={modalOpen}
        initialContext={modalContext}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};
