// Custom Hook encapsulating all state derivations, KPIs, alerts, and role metrics for DashboardPage
import { useMemo } from 'react';
import { getPersianWeekdayFromJalali } from '../../lib/jalali';
import { useAppearance, useSectionLabel } from '../appearance/AppearanceContext';
import { canRoleAccessRoute } from '../auth/rbac';
import { useSchoolData } from '../data/DataContext';
import {
  computeStudentAttendanceSummary,
  computeSubstitutionNeeds,
} from '../plugins/pluginHelpers';
import { useRouter } from '../router/RouterContext';
import { collectSubjectsForContext } from '../subjects/subjectHelpers';
import {
  buildDashboardSmartAlerts,
  computeConsecutiveAbsences,
  computeParentDashboardMetrics,
  computeStudentDashboardMetrics,
} from './dashboardHelpers';
import { computeStudentTodayData, computeTeacherTodayData } from './todayViewHelpers';

export function useDashboard() {
  const {
    activeSchool,
    activeSchoolId,
    activeRole,
    roleDef,
    linkedStudent,
    linkedTeacher,
    defaultWorkdayJalali,
    classes,
    students,
    teachers,
    teacherNameById,
    schedules,
    studentAttendance,
    staffAttendance,
    substitutions,
    dailyLogs,
    gradebookEntries,
    homeworkAssignments,
    homeworkSubmissions,
    studentRewards,
    flippedLessons,
    flippedTelemetry,
    virtualClassSessions,
    virtualClassAttendance,
    onlineExams,
    onlineExamSubmissions,
    mockExams,
    healthProfiles,
    mediaResources,
    questionBank,
    schoolAnnouncements,
    smartContentArchive,
    notificationCenter,
    unreadParentChatCount,
    pluginStatuses,
    isPluginEnabled,
    complexComparison,
    setActiveSchoolId,
  } = useSchoolData();

  const { activeSchoolDisplayName } = useAppearance();
  const { getSectionTitle } = useSectionLabel();
  const { navigate } = useRouter();

  const activeStudents = useMemo(() => students.filter((s) => s.active), [students]);
  const activeTeachers = useMemo(() => teachers.filter((t) => t.active), [teachers]);

  const attendanceStats = useMemo(() => {
    const todayP1 = studentAttendance.filter(
      (a) => a.jalaliDate === defaultWorkdayJalali && a.period === 1
    );
    return computeStudentAttendanceSummary({
      totalActiveStudents: activeStudents.length,
      recordsForSlot: todayP1,
    });
  }, [studentAttendance, defaultWorkdayJalali, activeStudents.length]);

  const substitutionNeeds = useMemo(
    () =>
      activeRole === 'parent' || activeRole === 'student' || activeRole === 'teacher'
        ? []
        : computeSubstitutionNeeds({
            schoolId: activeSchoolId,
            jalaliDate: defaultWorkdayJalali,
            weekday: getPersianWeekdayFromJalali(defaultWorkdayJalali),
            teachers,
            schedules,
            staffAttendance,
            substitutions,
          }),
    [activeRole, activeSchoolId, defaultWorkdayJalali, teachers, schedules, staffAttendance, substitutions]
  );

  const pendingSubstitutions = useMemo(
    () => substitutionNeeds.filter((n) => !n.existingAssignment),
    [substitutionNeeds]
  );

  const consecutiveAbsentStudents = useMemo(
    () => computeConsecutiveAbsences(studentAttendance, students),
    [studentAttendance, students]
  );

  const alerts = useMemo(
    () =>
      buildDashboardSmartAlerts({
        activeRole,
        consecutiveAbsentStudents,
        pendingSubstitutions,
        dailyLogs,
        isPluginEnabled,
      }),
    [consecutiveAbsentStudents, pendingSubstitutions, dailyLogs, isPluginEnabled, activeRole]
  );

  const activeWidgets = useMemo(
    () =>
      pluginStatuses.filter(
        (p) =>
          p.installed &&
          p.enabled &&
          p.manifest.dashboardWidget &&
          canRoleAccessRoute(activeRole, p.manifest.allowedRoles)
      ),
    [pluginStatuses, activeRole]
  );

  const accentBadgeText =
    activeSchool.accent === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : activeSchool.accent === 'violet'
        ? 'text-violet-700 dark:text-violet-400'
        : 'text-indigo-700 dark:text-indigo-400';

  const totalImplementedAddons = useMemo(
    () => pluginStatuses.filter((p) => !p.manifest.isCore && p.manifest.implemented).length,
    [pluginStatuses]
  );

  const teachersById = useMemo(() => {
    const map = new Map<string, string>(Object.entries(teacherNameById));
    for (const t of teachers) map.set(t.id, t.fullName);
    return map;
  }, [teacherNameById, teachers]);

  const dashboardSubjectCards = useMemo(
    () =>
      collectSubjectsForContext({
        role: activeRole,
        linkedStudentId: linkedStudent?.id,
        classes,
        schedules,
        teachersById,
        homeworkAssignments,
        homeworkSubmissions,
        flippedLessons,
        onlineExams,
        mockExams,
        mediaResources,
        questionBank,
        gradebookEntries,
        schoolAnnouncements,
        smartContentArchive,
      }),
    [activeRole, linkedStudent?.id, classes, schedules, teachersById, homeworkAssignments, homeworkSubmissions, flippedLessons, onlineExams, mockExams, mediaResources, questionBank, gradebookEntries, schoolAnnouncements, smartContentArchive]
  );

  const visibleAnnouncements = useMemo(
    () =>
      schoolAnnouncements
        .filter((a) => a.audienceRoles.length === 0 || a.audienceRoles.includes(activeRole))
        .slice(0, 3),
    [schoolAnnouncements, activeRole]
  );

  const studentMetrics = useMemo(
    () =>
      computeStudentDashboardMetrics({
        classes,
        linkedStudent,
        homeworkAssignments,
        homeworkSubmissions,
        flippedTelemetry,
        onlineExams,
        onlineExamSubmissions,
        virtualClassSessions,
      }),
    [classes, linkedStudent, homeworkAssignments, homeworkSubmissions, flippedTelemetry, onlineExams, onlineExamSubmissions, virtualClassSessions]
  );

  const parentMetrics = useMemo(
    () =>
      computeParentDashboardMetrics({
        classes,
        linkedStudent,
        defaultWorkdayJalali,
        studentAttendance,
        gradebookEntries,
        onlineExamSubmissions,
        virtualClassSessions,
        virtualClassAttendance,
        homeworkAssignments,
        homeworkSubmissions,
        flippedTelemetry,
        studentRewards,
      }),
    [classes, linkedStudent, defaultWorkdayJalali, studentAttendance, gradebookEntries, onlineExamSubmissions, virtualClassSessions, virtualClassAttendance, homeworkAssignments, homeworkSubmissions, flippedTelemetry, studentRewards]
  );

  const teacherTodayData = useMemo(
    () =>
      computeTeacherTodayData({
        defaultWorkdayJalali,
        linkedTeacher,
        classes,
        students,
        schedules,
        studentAttendance,
        homeworkAssignments,
        homeworkSubmissions,
        healthProfiles,
      }),
    [defaultWorkdayJalali, linkedTeacher, classes, students, schedules, studentAttendance, homeworkAssignments, homeworkSubmissions, healthProfiles]
  );

  const studentTodayData = useMemo(
    () =>
      computeStudentTodayData({
        defaultWorkdayJalali,
        linkedStudent,
        schedules,
        teachersById,
        homeworkAssignments,
        homeworkSubmissions,
        onlineExams,
        onlineExamSubmissions,
        mockExams,
        gradebookEntries,
      }),
    [defaultWorkdayJalali, linkedStudent, schedules, teachersById, homeworkAssignments, homeworkSubmissions, onlineExams, onlineExamSubmissions, mockExams, gradebookEntries]
  );

  return {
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
    teacherTodayData,
    studentTodayData,
  };
}
