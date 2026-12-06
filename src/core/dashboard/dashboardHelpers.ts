// Pure helpers & types for DashboardPage metrics and smart alerts
import { toPersianDigits } from '../../lib/digits';
import type {
  ClassRoom,
  DailyLogEntry,
  FlippedVideoTelemetry,
  HomeworkAssignment,
  HomeworkSubmission,
  OnlineExam,
  OnlineExamSubmission,
  RoleId,
  Student,
  StudentAttendanceRecord,
  VirtualClassSession,
} from '../../types/domain';
import { computeVirtualClassLiveStatus } from '../../services/phase9c/virtualClassService';
import { canRoleAccessRoute } from '../auth/rbac';
import type { SubstitutionNeed } from '../plugins/pluginHelpers';

export {
  PARENT_STATUS_BADGE,
  computeParentDashboardMetrics,
  type ParentDashboardMetrics,
} from './parentDashboardMetrics';

export interface SmartAlert {
  id: string;
  tone: 'rose' | 'amber' | 'sky';
  title: string;
  detail: string;
  targetRoute?: string;
  actionLabel?: string;
}

export function computeConsecutiveAbsences(
  studentAttendance: StudentAttendanceRecord[],
  students: Student[]
): Array<{ studentName: string; days: number }> {
  const datesByStudent = new Map<string, Set<string>>();
  for (const rec of studentAttendance) {
    if (rec.status !== 'absent') continue;
    const set = datesByStudent.get(rec.studentId) ?? new Set<string>();
    set.add(rec.jalaliDate);
    datesByStudent.set(rec.studentId, set);
  }
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const flagged: Array<{ studentName: string; days: number }> = [];
  for (const [sid, dateSet] of datesByStudent.entries()) {
    if (dateSet.size >= 2) {
      const st = studentMap.get(sid);
      if (st) flagged.push({ studentName: st.fullName, days: dateSet.size });
    }
  }
  return flagged;
}

export function buildDashboardSmartAlerts(params: {
  activeRole: RoleId;
  consecutiveAbsentStudents: Array<{ studentName: string; days: number }>;
  pendingSubstitutions: SubstitutionNeed[];
  dailyLogs: DailyLogEntry[];
  isPluginEnabled: (pluginId: string) => boolean;
}): SmartAlert[] {
  const {
    activeRole,
    consecutiveAbsentStudents,
    pendingSubstitutions,
    dailyLogs,
    isPluginEnabled,
  } = params;
  if (activeRole === 'parent' || activeRole === 'student') return [];
  const list: SmartAlert[] = [];

  if (consecutiveAbsentStudents.length > 0 && isPluginEnabled('student-attendance')) {
    const names = consecutiveAbsentStudents
      .slice(0, 2)
      .map((x) => `${x.studentName} (${toPersianDigits(x.days)} روز)`)
      .join('، ');
    list.push({
      id: 'consecutive-absence',
      tone: 'rose',
      title: `هشدار غیبت مستمر (${toPersianDigits(consecutiveAbsentStudents.length)} دانش‌آموز)`,
      detail: `${names} — نیازمند تماس مشاوره‌ای یا پیگیری با اولیا.`,
      targetRoute: '/student-attendance',
      actionLabel: 'بررسی حضور و غیاب',
    });
  }

  if (
    pendingSubstitutions.length > 0 &&
    isPluginEnabled('substitution') &&
    canRoleAccessRoute(activeRole, ['complex_admin', 'principal', 'deputy'])
  ) {
    const first = pendingSubstitutions[0];
    list.push({
      id: 'pending-sub',
      tone: 'amber',
      title: `${toPersianDigits(pendingSubstitutions.length)} کلاس در انتظار معلم جایگزین`,
      detail: `زنگ ${toPersianDigits(first.period)} (${first.absentTeacher.fullName}) — ${toPersianDigits(first.suggestedFreeTeachers.length)} همکار آزاد آماده تخصیص هستند.`,
      targetRoute: '/substitution',
      actionLabel: 'تخصیص فوری جایگزین',
    });
  }

  const attentionLogs = dailyLogs.filter(
    (l) => l.severity === 'urgent' || l.severity === 'attention'
  );
  if (attentionLogs.length > 0 && isPluginEnabled('daily-log')) {
    list.push({
      id: 'daily-log-alert',
      tone: 'sky',
      title: `${toPersianDigits(attentionLogs.length)} گزارش نیازمند پیگیری در دفتر روزانه`,
      detail: `آخرین مورد: ${attentionLogs[0].title}`,
      targetRoute: '/daily-log',
      actionLabel: 'مشاهده دفتر روزانه',
    });
  }

  return list;
}

export interface StudentDashboardMetrics {
  studentClass: ClassRoom | undefined;
  pendingHomeworkCount: number;
  completedFlippedCount: number;
  pendingExamsCount: number;
  liveOrUpcomingSessionsCount: number;
}

export function computeStudentDashboardMetrics(params: {
  classes: ClassRoom[];
  linkedStudent: Student | null;
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  flippedTelemetry: FlippedVideoTelemetry[];
  onlineExams: OnlineExam[];
  onlineExamSubmissions: OnlineExamSubmission[];
  virtualClassSessions: VirtualClassSession[];
}): StudentDashboardMetrics {
  const {
    classes,
    linkedStudent,
    homeworkAssignments,
    homeworkSubmissions,
    flippedTelemetry,
    onlineExams,
    onlineExamSubmissions,
    virtualClassSessions,
  } = params;
  const studentClass = classes.find((c) => c.id === linkedStudent?.classId) ?? classes[0];
  const submittedHwIds = new Set(homeworkSubmissions.map((s) => s.assignmentId));
  const pendingHomeworkCount = homeworkAssignments.filter((a) => !submittedHwIds.has(a.id)).length;
  const completedFlippedCount = flippedTelemetry.filter((t) => Boolean(t.microQuizAttempt)).length;
  const publishedExams = onlineExams.filter((e) => e.status === 'published');
  const submittedExamIds = new Set(onlineExamSubmissions.map((s) => s.examId));
  const pendingExamsCount = publishedExams.filter((e) => !submittedExamIds.has(e.id)).length;
  const studentVirtualSessions = linkedStudent
    ? virtualClassSessions.filter((s) => s.classId === linkedStudent.classId)
    : virtualClassSessions;
  const liveOrUpcomingSessionsCount = studentVirtualSessions.filter(
    (s) => computeVirtualClassLiveStatus(s) !== 'ended'
  ).length;

  return {
    studentClass,
    pendingHomeworkCount,
    completedFlippedCount,
    pendingExamsCount,
    liveOrUpcomingSessionsCount,
  };
}
