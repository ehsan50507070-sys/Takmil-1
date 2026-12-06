// Student Core Interactive Activity Modules & Read-Only Helper Links
import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FolderOpen,
  PlayCircle,
  Video,
} from 'lucide-react';
import type { ClassRoom } from '../../../types/domain';

interface StudentActivityModulesProps {
  studentClass: ClassRoom | undefined;
  isPluginEnabled: (pluginId: string) => boolean;
  navigate: (route: string) => void;
}

export const StudentActivityModules: React.FC<StudentActivityModulesProps> = ({
  studentClass,
  isPluginEnabled,
  navigate,
}) => {
  return (
    <>
      {/* 4 Core Interactive Student Modules */}
      <section aria-label="فعالیت‌های آموزشی دانش‌آموز" className="space-y-3">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
          فعالیت‌های درسی من
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isPluginEnabled('homework') && (
            <button
              type="button"
              onClick={() => navigate('/homework')}
              className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-700 p-5 transition-colors flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>تکالیف آنلاین و بازی آموزشی</span>
                </div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  مشاهده تکالیف جدید، ارسال پاسخ متنی/عکس/صوت/ویدئو و شرکت در بازی‌های آموزشی کلاس.
                </p>
              </div>
              <ArrowLeft className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
            </button>
          )}

          {isPluginEnabled('flipped-video') && (
            <button
              type="button"
              onClick={() => navigate('/flipped-video')}
              className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-700 p-5 transition-colors flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <PlayCircle className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                  <span>کلاس وارونه (ویدئوی آموزشی)</span>
                </div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  تماشای کامل فیلم‌های درسی، ثبت «سوال دارم از این دقیقه» و پاسخ به میکروآزمون پایان درس.
                </p>
              </div>
              <ArrowLeft className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
            </button>
          )}

          {isPluginEnabled('online-exams') && (
            <button
              type="button"
              onClick={() => navigate('/online-exams')}
              className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-700 p-5 transition-colors flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <ClipboardCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>آزمون آنلاین و کارنامه آزمون</span>
                </div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  شرکت در آزمون‌های فعال کلاس با تایمر هوشمند و مشاهده کارنامه آزمون‌های انجام‌شده.
                </p>
              </div>
              <ArrowLeft className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
            </button>
          )}

          {isPluginEnabled('virtual-classes') && (
            <button
              type="button"
              onClick={() => navigate('/virtual-classes')}
              className="text-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-700 p-5 transition-colors flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <Video className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  <span>کلاس‌های مجازی</span>
                </div>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  مشاهده برنامه جلسات کلاس مجازی، ورود با ثبت خودکار حضور و آرشیو فیلم و جزوه.
                </p>
              </div>
              <ArrowLeft className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
            </button>
          )}
        </div>
      </section>

      {/* Optional Read-Only Helper Links (Own Class Timetable & Media Hub) */}
      {(isPluginEnabled('timetable') || isPluginEnabled('media-hub')) && (
        <section aria-label="امکانات کمکی کلاس" className="space-y-3">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            ابزارهای کمکی کلاس (فقط مشاهده)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isPluginEnabled('timetable') && (
              <button
                type="button"
                onClick={() => navigate('/timetable')}
                className="text-right rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-4 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      برنامه هفتگی کلاس من
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      مشاهده برنامه زنگ‌های {studentClass?.name ?? 'کلاس'}
                    </div>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            )}

            {isPluginEnabled('media-hub') && (
              <button
                type="button"
                onClick={() => navigate('/media-hub')}
                className="text-right rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-4 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <FolderOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      محتوای آموزشی جلسه
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      جزوه‌ها، فایل‌های PDF و منابع درسی کلاس
                    </div>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            )}
          </div>
        </section>
      )}
    </>
  );
};
