// Clean Card-Based Student «روز من» (Today View) Grid: Timetable, Upcoming Homework, Exams & Latest Grades
import React from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Clock,
} from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { StudentTodayData } from '../todayViewHelpers';

interface StudentTodayGridProps {
  data: StudentTodayData;
  navigate: (route: string) => void;
}

export const StudentTodayGrid: React.FC<StudentTodayGridProps> = ({ data, navigate }) => {
  const { weekdayName, todayTimetable, upcomingHomework, upcomingExams, latestGrades } = data;

  return (
    <section aria-label="نمای روز من دانش‌آموز" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Today's Class Timetable */}
      <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                برنامه کلاسی امروز ({weekdayName})
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(todayTimetable.length)} زنگ
            </span>
          </div>

          {todayTimetable.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
              امروز ({weekdayName}) کلاس حضوری در برنامه ثبت نشده است.
            </div>
          ) : (
            <ol className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayTimetable.map((slot) => (
                <li key={slot.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold inline-flex items-center justify-center shrink-0 tabular-nums">
                      {toPersianDigits(slot.period)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {slot.subjectName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        دبیر: {slot.teacherName}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    زنگ {toPersianDigits(slot.period)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/timetable')}
          className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
        >
          <span>مشاهده برنامه هفتگی کامل</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </article>

      {/* 2. Upcoming Due Homework */}
      <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                تکالیف سررسید نزدیک
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(upcomingHomework.length)} مورد
            </span>
          </div>

          {upcomingHomework.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
              آفرین! هیچ تکلیف معوق یا در انتظار ارسالی ندارید.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingHomework.map((hw) => (
                <li key={hw.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {hw.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      درس {hw.subject} · بارم {toPersianDigits(hw.maxScore)} نمره
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/homework')}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 ${
                      hw.isOverdue
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    مهلت {toPersianDigits(hw.dueDateJalali)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/homework')}
          className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
        >
          <span>همه تکالیف و ارسال پاسخ</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </article>

      {/* 3. Upcoming Exams */}
      <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                آزمون‌های پیش‌رو
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(upcomingExams.length)} آزمون
            </span>
          </div>

          {upcomingExams.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
              در حال حاضر آزمون فعالی در پیش ندارید.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingExams.map((ex) => (
                <li key={ex.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {ex.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {ex.subject} · تاریخ {toPersianDigits(ex.dateJalali)}
                      {ex.durationMinutes ? ` · ${toPersianDigits(ex.durationMinutes)} دقیقه` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(ex.route)}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                  >
                    شروع
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/online-exams')}
          className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
        >
          <span>ورود به بخش آزمون‌ها</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </article>

      {/* 4. Latest Grades */}
      <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                آخرین نمرات ثبت‌شده
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(latestGrades.length)} مورد اخیر
            </span>
          </div>

          {latestGrades.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
              هنوز نمره‌ای در کارنامه ماهانه شما ثبت نشده است.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {latestGrades.map((g) => (
                <li key={g.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {g.subject}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      ماه {g.jalaliMonth} · {toPersianDigits(g.jalaliDate)}
                    </div>
                  </div>
                  <div className="text-left shrink-0 tabular-nums">
                    {g.numericScore !== undefined ? (
                      <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                        {toPersianDigits(g.numericScore)}
                        <span className="text-[11px] font-medium text-slate-400"> / ۲۰</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {g.descriptiveLevel ?? 'ثبت‌شده'}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/gradebook')}
          className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>مشاهده کارنامه کامل</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </article>
    </section>
  );
};
