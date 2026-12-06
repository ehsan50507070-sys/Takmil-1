// Main Page Shell for Health Clinic & Student Medical Records Plugin (3-Tab Workspace)
import React from 'react';
import { Lock } from 'lucide-react';
import { HealthClinicStatsBar } from './components/HealthClinicStatsBar';
import { HealthProfilesTab } from './components/HealthProfilesTab';
import { HealthProfileEditModal } from './components/HealthProfileEditModal';
import { GrowthScreeningTab } from './components/GrowthScreeningTab';
import { ClinicVisitsTab } from './components/ClinicVisitsTab';
import { useHealthClinic } from './useHealthClinic';

export const HealthClinicPage: React.FC = () => {
  const hc = useHealthClinic();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            پرونده سلامت و اتاق بهداشت
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            مدیریت پرونده‌های پزشکی دانش‌آموزان، پایش رشد و BMI سالانه و دفترچه مراجعات روزانه در{' '}
            {hc.activeSchool.name}
          </p>
        </div>

        {hc.isViewingArchivedYear && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
            <Lock className="w-3.5 h-3.5" />
            <span>سال تحصیلی آرشیو (فقط‌خواندنی)</span>
          </div>
        )}
      </div>

      {/* KPI Strip + 3-Tab Switcher */}
      <HealthClinicStatsBar
        stats={hc.stats}
        activeTab={hc.activeTab}
        onTabChange={hc.setActiveTab}
      />

      {/* Tab 1: Student Health Profiles */}
      {hc.activeTab === 'profiles' && (
        <HealthProfilesTab
          rows={hc.filteredProfileRows}
          classes={hc.classes}
          search={hc.profileSearch}
          onSearchChange={hc.setProfileSearch}
          classFilter={hc.profileClassFilter}
          onClassFilterChange={hc.setProfileClassFilter}
          alertsOnly={hc.alertsOnly}
          onAlertsOnlyChange={hc.setAlertsOnly}
          canManage={hc.canManageClinic}
          onSelectStudent={hc.setEditingStudent}
        />
      )}

      {/* Tab 2: Annual Growth Screening & Live BMI */}
      {hc.activeTab === 'screenings' && (
        <GrowthScreeningTab
          schoolId={hc.activeSchoolId}
          defaultAcademicYear={hc.activeSchool.academicYear || '1404-1405'}
          todayJalali={hc.todayJalali}
          canManage={hc.canManageClinic}
          students={hc.activeStudents}
          studentMap={hc.studentMap}
          classMap={hc.classMap}
          records={hc.filteredScreenings}
          search={hc.screeningSearch}
          onSearchChange={hc.setScreeningSearch}
          bmiFilter={hc.screeningBmiFilter}
          onBmiFilterChange={hc.setScreeningBmiFilter}
          onSaveScreening={hc.handleSaveScreening}
          onDeleteScreening={hc.handleDeleteScreening}
        />
      )}

      {/* Tab 3: Clinic Visits Log */}
      {hc.activeTab === 'visits' && (
        <ClinicVisitsTab
          schoolId={hc.activeSchoolId}
          todayJalali={hc.todayJalali}
          canManage={hc.canManageClinic}
          students={hc.activeStudents}
          studentMap={hc.studentMap}
          classMap={hc.classMap}
          profileByStudentId={hc.profileByStudentId}
          visits={hc.filteredVisits}
          search={hc.visitSearch}
          onSearchChange={hc.setVisitSearch}
          dateFilter={hc.visitDateFilter}
          onDateFilterChange={hc.setVisitDateFilter}
          pendingOnly={hc.visitPendingNotifyOnly}
          onPendingOnlyChange={hc.setVisitPendingNotifyOnly}
          onSaveVisit={hc.handleSaveVisit}
          onToggleParentNotified={hc.handleToggleParentNotified}
          onDeleteVisit={hc.handleDeleteVisit}
        />
      )}

      {/* Student Health Profile Edit Modal */}
      <HealthProfileEditModal
        student={hc.editingStudent}
        schoolId={hc.activeSchoolId}
        existingProfile={
          hc.editingStudent ? hc.profileByStudentId.get(hc.editingStudent.id) : undefined
        }
        canManage={hc.canManageClinic}
        onClose={() => hc.setEditingStudent(null)}
        onSave={hc.handleSaveProfile}
      />
    </div>
  );
};
