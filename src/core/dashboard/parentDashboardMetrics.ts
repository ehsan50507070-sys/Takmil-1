// Pure parent dashboard metric computation extracted from dashboardHelpers
import type {
  AttendanceStatus,
  ClassRoom,
  FlippedVideoTelemetry,
  GradebookEntry,
  HomeworkAssignment,
  HomeworkSubmission,
  OnlineExamSubmission,
  PeriodNumber,
  Student,
  StudentAttendanceRecord,
  StudentReward,
  VirtualClassAttendance,
  VirtualClassSession,
} from '../../types/domain';
import { resolveVirtualAttendanceStatus } from '../../services/phase9c/virtualClassService';

export const PARENT_STATUS_BADGE: Record<AttendanceStatus, { label: string; badgeClass: string }> =
  {
    present: {
      label: 'حاضر',
      badgeClass:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    },
    absent: {
      label: 'غایب',
      badgeClass:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    },
    late: {
      label: 'تاخیر',
      badgeClass:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    },
    excused: {
      label: 'غیبت موجه',
      badgeClass:
        'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    },
  };

export interface ParentDashboardMetrics {
  childClass: ClassRoom | undefined;
  todayByPeriod: Map<PeriodNumber, AttendanceStatus>;
  todayMeta: { label: string; badgeClass: string };
  absentTotal: number;
  lateTotal: number;
  excusedTotal: number;
  avgGrade20: number | null;
  latestGrade: GradebookEntry | undefined;
  avgExamScore20: number | null;
  linkedVirtualSessionsCount: number;
  onlinePresentCount: number;
  hwSubmittedCount: number;
  hwTotalCount: number;
  flippedCompletedCount: number;
  avgFlippedWatchPct: number;
  studentRewards: StudentReward[];
}

export function computeParentDashboardMetrics(params: {
  classes: ClassRoom[];
  linkedStudent: Student | null;
  defaultWorkdayJalali: string;
  studentAttendance: StudentAttendanceRecord[];
  gradebookEntries: GradebookEntry[];
  onlineExamSubmissions: OnlineExamSubmission[];
  virtualClassSessions: VirtualClassSession[];
  virtualClassAttendance: VirtualClassAttendance[];
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  flippedTelemetry: FlippedVideoTelemetry[];
  studentRewards: StudentReward[];
}): ParentDashboardMetrics {
  const {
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
  } = params;
  const childClass = classes[0];
  const todayByPeriod = new Map<PeriodNumber, AttendanceStatus>();
  let absentTotal = 0;
  let lateTotal = 0;
  let excusedTotal = 0;

  for (const rec of studentAttendance) {
    if (rec.jalaliDate === defaultWorkdayJalali) {
      todayByPeriod.set(rec.period, rec.status);
    }
    if (rec.status === 'absent') absentTotal++;
    else if (rec.status === 'late') lateTotal++;
    else if (rec.status === 'excused') excusedTotal++;
  }

  const todayP1Status: AttendanceStatus = todayByPeriod.get(1) ?? 'present';
  const todayMeta = PARENT_STATUS_BADGE[todayP1Status];

  const numericGrades = gradebookEntries
    .map((g) => g.numericScore)
    .filter((n): n is number => typeof n === 'number');
  const avgGrade20 =
    numericGrades.length > 0
      ? Math.round((numericGrades.reduce((a, b) => a + b, 0) / numericGrades.length) * 10) / 10
      : null;
  const latestGrade = gradebookEntries[0];

  const avgExamScore20 =
    onlineExamSubmissions.length > 0
      ? Math.round(
          (onlineExamSubmissions.reduce((acc, s) => acc + s.finalScore20, 0) /
            onlineExamSubmissions.length) *
            10
        ) / 10
      : null;

  const linkedVirtualSessions = linkedStudent
    ? virtualClassSessions.filter((s) => s.classId === linkedStudent.classId)
    : virtualClassSessions;
  const onlinePresentCount = linkedStudent
    ? linkedVirtualSessions.filter((s) => {
        const att = virtualClassAttendance.find(
          (a) => a.sessionId === s.id && a.studentId === linkedStudent.id
        );
        return resolveVirtualAttendanceStatus(att).isEffectivePresent;
      }).length
    : virtualClassAttendance.filter((a) => resolveVirtualAttendanceStatus(a).isEffectivePresent)
        .length;
  const hwSubmittedCount = homeworkSubmissions.length;
  const hwTotalCount = homeworkAssignments.length;
  const flippedCompletedCount = flippedTelemetry.filter((t) => Boolean(t.microQuizAttempt)).length;
  const avgFlippedWatchPct =
    flippedTelemetry.length > 0
      ? Math.round(
          flippedTelemetry.reduce((acc, t) => {
            const watched = Object.values(t.secondStates).filter((s) => s !== 'unwatched').length;
            return acc + Math.min(100, (watched / Math.max(1, t.durationSeconds)) * 100);
          }, 0) / flippedTelemetry.length
        )
      : 0;

  return {
    childClass,
    todayByPeriod,
    todayMeta,
    absentTotal,
    lateTotal,
    excusedTotal,
    avgGrade20,
    latestGrade,
    avgExamScore20,
    linkedVirtualSessionsCount: linkedVirtualSessions.length,
    onlinePresentCount,
    hwSubmittedCount,
    hwTotalCount,
    flippedCompletedCount,
    avgFlippedWatchPct,
    studentRewards,
  };
}
