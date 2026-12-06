// Smart Dashboard Orchestrator: Student Home, Parent Performance Overview & Admin/Teacher KPIs
import React from 'react';
import { toPersianDigits } from '../../lib/digits';
import { formatJalaliDisplay } from '../../lib/jalali';
import { PrintShell } from '../export/PrintShell';
import { AdminAlertsAndWidgets } from './components/AdminAlertsAndWidgets';
import { AdminDashboardOverview } from './components/AdminDashboardOverview';
import { ComplexComparisonCard } from './components/ComplexComparisonCard';
import { ParentDashboardView } from './components/ParentDashboardView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { useDashboard } from './useDashboard';

export const DashboardPage: React.FC = () => {
  const {
    activeSchool,
    activeSchoolId,
    activeSchoolDisplayName,
    activeRole,
    roleDef,
    linkedStudent,
    linkedTeacher,
    defaultWorkdayJalali,
    classes,
    schedules,
    dailyLogs,
    gradebookEntries,
    homeworkAssignments,
    flippedLessons,
    onlineExamSubmissions,
    notificationCenter,
    unreadParentChatCount,
    complexComparison,
    setActiveSchoolId,
    isPluginEnabled,
    getSectionTitle,
    navigate,
    activeStudents,
    activeTeachers,
    attendanceStats,
    pendingSubstitutions,
    alerts,
    activeWidgets,
    accentBadgeText,
    totalImplementedAddons,
    dashboardSubjectCards,
    visibleAnnouncements,
    studentMetrics,
    parentMetrics,
  } = useDashboard();

  // 1. Dedicated Friendly Student Home Dashboard
  if (activeRole === 'student') {
    return (
      <StudentDashboardView
        activeSchool={activeSchool}
        activeSchoolDisplayName={activeSchoolDisplayName}
        accentBadgeText={accentBadgeText}
        linkedStudent={linkedStudent}
        defaultWorkdayJalali={defaultWorkdayJalali}
        visibleAnnouncements={visibleAnnouncements}
        dashboardSubjectCards={dashboardSubjectCards}
        homeworkTotalCount={homeworkAssignments.length}
        flippedLessonsCount={flippedLessons.length}
        onlineExamSubmissionsCount={onlineExamSubmissions.length}
        studentMetrics={studentMetrics}
        isPluginEnabled={isPluginEnabled}
        navigate={navigate}
      />
    );
  }

  // 2. Dedicated Parent Performance Overview
  if (activeRole === 'parent') {
    return (
      <ParentDashboardView
        activeSchool={activeSchool}
        activeSchoolDisplayName={activeSchoolDisplayName}
        accentBadgeText={accentBadgeText}
        linkedStudent={linkedStudent}
        defaultWorkdayJalali={defaultWorkdayJalali}
        visibleAnnouncements={visibleAnnouncements}
        dashboardSubjectCards={dashboardSubjectCards}
        unreadParentChatCount={unreadParentChatCount}
        gradebookCount={gradebookEntries.length}
        onlineExamSubmissionsCount={onlineExamSubmissions.length}
        parentMetrics={parentMetrics}
        isPluginEnabled={isPluginEnabled}
        navigate={navigate}
      />
    );
  }

  // 3. Admin / Principal / Deputy / Teacher Dashboard
  const isTeacher = activeRole === 'teacher';

  return (
    <PrintShell
      school={activeSchool}
      documentTitle={
        isTeacher
          ? `گزارش خلاصه کلاس‌های ${linkedTeacher?.fullName ?? 'معلم'}`
          : 'گزارش خلاصه مدیریتی داشبورد مدرسه'
      }
      subtitle={`آخرین روز کاری: ${formatJalaliDisplay(defaultWorkdayJalali, true)} | سال تحصیلی ${toPersianDigits(activeSchool.academicYear)}`}
    >
      <div className="space-y-6">
        <AdminDashboardOverview
          activeSchool={activeSchool}
          activeSchoolDisplayName={activeSchoolDisplayName}
          accentBadgeText={accentBadgeText}
          activeRole={activeRole}
          roleDef={roleDef}
          isTeacher={isTeacher}
          linkedTeacher={linkedTeacher}
          defaultWorkdayJalali={defaultWorkdayJalali}
          attendanceStats={attendanceStats}
          activeStudentsCount={activeStudents.length}
          classesCount={classes.length}
          activeTeachersCount={activeTeachers.length}
          schedulesCount={schedules.length}
          pendingSubstitutionsCount={pendingSubstitutions.length}
          dailyLogs={dailyLogs}
          dashboardSubjectCards={dashboardSubjectCards}
          notificationCenter={notificationCenter}
          getSectionTitle={getSectionTitle}
          navigate={navigate}
        />

        <AdminAlertsAndWidgets
          alerts={alerts}
          activeWidgets={activeWidgets}
          roleDef={roleDef}
          attendanceStats={attendanceStats}
          activeStudentsCount={activeStudents.length}
          classesCount={classes.length}
          activeTeachersCount={activeTeachers.length}
          pendingSubstitutionsCount={pendingSubstitutions.length}
          dailyLogs={dailyLogs}
          complexComparison={complexComparison}
          navigate={navigate}
        />

        {roleDef.canViewComplexComparison && (
          <ComplexComparisonCard
            complexComparison={complexComparison}
            activeSchoolId={activeSchoolId}
            totalImplementedAddons={totalImplementedAddons}
            setActiveSchoolId={setActiveSchoolId}
          />
        )}
      </div>
    </PrintShell>
  );
};
