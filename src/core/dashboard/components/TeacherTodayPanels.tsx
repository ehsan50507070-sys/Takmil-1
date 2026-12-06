// Lower Action Panels for Teacher Today Dashboard: Pending Grading & Student Medical Alerts
import React from 'react';
import { ArrowLeft, BookOpen, FileCheck2, HeartPulse, PhoneCall } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { MedicalAlertBadge } from '../../../plugins/health-clinic/MedicalAlertBadge';
import type { TeacherMedicalAlertItem, TeacherPendingGradingItem } from '../todayViewHelpers';

interface TeacherTodayPanelsProps {
  pendingGrading: TeacherPendingGradingItem[];
  medicalAlerts: TeacherMedicalAlertItem[];
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const TeacherTodayPanels: React.FC<TeacherTodayPanelsProps> = ({
  pendingGrading,
  medicalAlerts,
  isPluginEnabled,
  navigate,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Pending Homework Grading */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                تکالیف در انتظار تصحیح
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(pendingGrading.length)} مورد
            </span>
          </div>

          {pendingGrading.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              همه تکالیف ارسالی دانش‌آموزان بررسی و تصحیح شده‌اند.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingGrading.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.studentName}
                      <span className="mx-1.5 text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {item.assignmentTitle}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.className} · درس {item.subject} · ارسال{' '}
                      {toPersianDigits(item.submittedAtJalali)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/homework')}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shrink-0"
                  >
                    تصحیح
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {isPluginEnabled('homework') && (
          <button
            type="button"
            onClick={() => navigate('/homework')}
            className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
          >
            <span>ورود به مدیریت تکالیف</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        )}
      </section>

      {/* Medical Alerts of Teacher's Students */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                هشدارهای پزشکی دانش‌آموزان کلاس‌های من
              </h2>
            </div>
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 tabular-nums">
              {toPersianDigits(medicalAlerts.length)} دانش‌آموز
            </span>
          </div>

          {medicalAlerts.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              هیچ هشدار پزشکی یا معافیت ورزشی برای دانش‌آموزان کلاس‌های شما ثبت نشده است.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {medicalAlerts.map((item) => (
                <li key={item.studentId} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.studentName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        ({item.className})
                      </span>
                    </div>
                    <MedicalAlertBadge profile={item.profile} />
                  </div>
                  {item.summaryLines.length > 0 && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.summaryLines.join(' · ')}
                    </p>
                  )}
                  {item.profile.emergencyContactPhone && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums">
                      <PhoneCall className="w-3 h-3" />
                      <span>
                        اضطراری: {item.profile.emergencyContactName || 'ولی'} —{' '}
                        <span dir="ltr">
                          {toPersianDigits(item.profile.emergencyContactPhone)}
                        </span>
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {isPluginEnabled('gradebook') && (
          <button
            type="button"
            onClick={() => navigate('/gradebook')}
            className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 self-start"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>مشاهده دفتر نمره و ارزشیابی کامل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        )}
      </section>
    </div>
  );
};
