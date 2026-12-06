// Top KPI Stats Row & 3-Tab Navigation Bar for Health Clinic Plugin
import React from 'react';
import { Activity, ClipboardPlus, HeartPulse, ShieldAlert, Stethoscope } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { HealthClinicTab } from '../useHealthClinic';

interface HealthClinicStatsBarProps {
  stats: {
    totalStudents: number;
    recordedProfiles: number;
    medicalAlertsTotal: number;
    criticalCount: number;
    sportsExemptCount: number;
    totalScreenings: number;
    totalVisits: number;
    pendingParentNoticeVisits: number;
  };
  activeTab: HealthClinicTab;
  onTabChange: (tab: HealthClinicTab) => void;
}

export const HealthClinicStatsBar: React.FC<HealthClinicStatsBarProps> = ({
  stats,
  activeTab,
  onTabChange,
}) => {
  const tabs: Array<{
    id: HealthClinicTab;
    label: string;
    count: number;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'profiles',
      label: 'پرونده سلامت دانش‌آموزان',
      count: stats.totalStudents,
      icon: HeartPulse,
    },
    {
      id: 'screenings',
      label: 'پایش رشد و سنجش سالانه',
      count: stats.totalScreenings,
      icon: Activity,
    },
    {
      id: 'visits',
      label: 'دفترچه مراجعات اتاق بهداشت',
      count: stats.totalVisits,
      icon: Stethoscope,
    },
  ];

  return (
    <div className="space-y-4">
      {/* 4-Column Flat KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>پرونده‌های سلامت ثبت‌شده</span>
            <HeartPulse className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(stats.recordedProfiles)}
            <span className="text-sm font-normal text-slate-400 mr-1">
              / {toPersianDigits(stats.totalStudents)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            دانش‌آموز فعال مدرسه
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>دارای هشدار پزشکی</span>
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
            {toPersianDigits(stats.medicalAlertsTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            بحرانی: {toPersianDigits(stats.criticalCount)} · معاف از ورزش:{' '}
            {toPersianDigits(stats.sportsExemptCount)}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>سنجش‌های رشد ثبت‌شده</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(stats.totalScreenings)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            قد، وزن، BMI و غربالگری
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>مراجعات اتاق بهداشت</span>
            <ClipboardPlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {toPersianDigits(stats.totalVisits)}
          </div>
          <div className="mt-1 text-xs text-amber-700 dark:text-amber-400 tabular-nums">
            نیازمند اطلاع به ولی: {toPersianDigits(stats.pendingParentNoticeVisits)} مورد
          </div>
        </div>
      </div>

      {/* 3-Tab Segmented Switcher */}
      <div
        role="tablist"
        aria-label="بخش‌های اتاق بهداشت"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[42px] flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              <span className="text-xs opacity-70 tabular-nums">
                ({toPersianDigits(tab.count)})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
