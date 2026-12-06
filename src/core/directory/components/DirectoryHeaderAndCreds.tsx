// Page Header, 3-Tab Segmented Switcher & Newly Created Dual Credentials Callout
import React from 'react';
import { BookOpen, Copy, GraduationCap, KeyRound, Users, X } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { copyTextToClipboard } from '../../../lib/messenger';
import {
  buildNewlyCreatedCredsCopyText,
  type DirectoryTab,
  type NewlyCreatedStudentCreds,
} from '../directoryHelpers';

interface DirectoryHeaderAndCredsProps {
  schoolName: string;
  activeTab: DirectoryTab;
  onSelectTab: (tab: DirectoryTab) => void;
  activeStudentsCount: number;
  classesCount: number;
  teachersCount: number;
  newlyCreatedCreds: NewlyCreatedStudentCreds | null;
  onDismissNewlyCreatedCreds: () => void;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const DirectoryHeaderAndCreds: React.FC<DirectoryHeaderAndCredsProps> = ({
  schoolName,
  activeTab,
  onSelectTab,
  activeStudentsCount,
  classesCount,
  teachersCount,
  newlyCreatedCreds,
  onDismissNewlyCreatedCreds,
  showToast,
}) => (
  <>
    {/* Page Header */}
    <div className="no-print flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          مدیریت دانش‌آموزان، کلاس‌ها و کادر
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          ثبت و ویرایش اختصاصی «{schoolName}» با ایجاد خودکار دو حساب مجزای «دانش‌آموز» و «ولی» و
          اتصال لحظه‌ای به تمام ماژول‌ها.
        </p>
      </div>

      {/* 3-Tab Segmented Switcher */}
      <div
        role="tablist"
        aria-label="بخش‌های مدیریت مدرسه"
        className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1 self-start lg:self-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'students'}
          onClick={() => onSelectTab('students')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'students'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <GraduationCap className="w-4 h-4 shrink-0" />
          <span>دانش‌آموزان ({toPersianDigits(activeStudentsCount)})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'classes'}
          onClick={() => onSelectTab('classes')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'classes'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>کلاس‌ها ({toPersianDigits(classesCount)})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'teachers'}
          onClick={() => onSelectTab('teachers')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'teachers'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>معلمان و کادر ({toPersianDigits(teachersCount)})</span>
        </button>
      </div>
    </div>

    {/* Newly Created Dual Credentials Callout (Student + Parent) */}
    {newlyCreatedCreds && activeTab === 'students' && (
      <div
        role="status"
        data-testid="new-parent-credentials"
        className="no-print rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3">
          <KeyRound className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-bold text-emerald-900 dark:text-emerald-200">
              دو حساب مجزای «دانش‌آموز» و «ولی» برای «{newlyCreatedCreds.studentName}» ایجاد شد
            </div>
            <div className="text-xs text-emerald-800 dark:text-emerald-300 tabular-nums space-y-0.5">
              <div>
                <strong>حساب دانش‌آموز:</strong> نام کاربری{' '}
                <strong dir="ltr" className="font-mono">
                  {newlyCreatedCreds.studentUsername}
                </strong>{' '}
                · رمز{' '}
                <strong dir="ltr" className="font-mono">
                  {toPersianDigits(newlyCreatedCreds.studentPassword)}
                </strong>
              </div>
              <div>
                <strong>حساب ولی:</strong> نام کاربری{' '}
                <strong dir="ltr" className="font-mono">
                  {newlyCreatedCreds.parentUsername}
                </strong>{' '}
                (یا کد ملی {toPersianDigits(newlyCreatedCreds.nationalId)}) · رمز{' '}
                <strong dir="ltr" className="font-mono">
                  {toPersianDigits(newlyCreatedCreds.parentPassword)}
                </strong>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={async () => {
              const text = buildNewlyCreatedCredsCopyText(newlyCreatedCreds, schoolName);
              await copyTextToClipboard(text);
              showToast('مشخصات هر دو حساب (دانش‌آموز و ولی) کپی شد.');
            }}
            className="min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            کپی مشخصات ورود
          </button>
          <button
            type="button"
            onClick={onDismissNewlyCreatedCreds}
            aria-label="بستن اعلان"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    )}
  </>
);
