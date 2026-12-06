// Pure Student «روز من» (Today View) Selectors
import { getPersianWeekdayFromJalali, PERSIAN_WEEKDAY_NAMES } from '../../lib/jalali';
import type {
  GradebookEntry,
  HomeworkAssignment,
  HomeworkSubmission,
  MockExam,
  OnlineExam,
  OnlineExamSubmission,
  PeriodNumber,
  ScheduleSlot,
  Student,
} from '../../types/domain';

export interface StudentTodayPeriodItem {
  id: string;
  period: PeriodNumber;
  subjectName: string;
  teacherName: string;
}

export interface StudentUpcomingHomeworkItem {
  id: string;
  title: string;
  subject: string;
  dueDateJalali: string;
  maxScore: number;
  isOverdue: boolean;
}

export interface StudentUpcomingExamItem {
  id: string;
  title: string;
  subject: string;
  dateJalali: string;
  durationMinutes?: number;
  kind: 'online' | 'mock';
  route: string;
}

export interface StudentLatestGradeItem {
  id: string;
  subject: string;
  jalaliMonth: string;
  jalaliDate: string;
  numericScore?: number;
  descriptiveLevel?: string;
}

export interface StudentTodayData {
  weekdayName: string;
  todayTimetable: StudentTodayPeriodItem[];
  upcomingHomework: StudentUpcomingHomeworkItem[];
  upcomingExams: StudentUpcomingExamItem[];
  latestGrades: StudentLatestGradeItem[];
}

export function computeStudentTodayData(params: {
  defaultWorkdayJalali: string;
  linkedStudent: Student | null;
  schedules: ScheduleSlot[];
  teachersById: Map<string, string>;
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  onlineExams: OnlineExam[];
  onlineExamSubmissions: OnlineExamSubmission[];
  mockExams: MockExam[];
  gradebookEntries: GradebookEntry[];
}): StudentTodayData {
  const {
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
  } = params;

  const weekday = getPersianWeekdayFromJalali(defaultWorkdayJalali);
  const weekdayName = PERSIAN_WEEKDAY_NAMES[weekday] ?? 'شنبه';
  const studentClassId = linkedStudent?.classId;

  const todayTimetable: StudentTodayPeriodItem[] = schedules
    .filter((s) => s.weekday === weekday && (!studentClassId || s.classId === studentClassId))
    .sort((a, b) => a.period - b.period)
    .map((s) => ({
      id: s.id,
      period: s.period,
      subjectName: s.subjectName,
      teacherName: teachersById.get(s.teacherId) ?? 'دبیر درس',
    }));

  const submittedAssignmentIds = new Set(
    homeworkSubmissions
      .filter((sub) => !linkedStudent || sub.studentId === linkedStudent.id)
      .map((sub) => sub.assignmentId)
  );

  const upcomingHomework: StudentUpcomingHomeworkItem[] = homeworkAssignments
    .filter((a) => (!studentClassId || a.classId === studentClassId) && !submittedAssignmentIds.has(a.id))
    .sort((a, b) => a.dueDateJalali.localeCompare(b.dueDateJalali))
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      title: a.title,
      subject: a.subject,
      dueDateJalali: a.dueDateJalali,
      maxScore: a.maxScore,
      isOverdue: a.dueDateJalali < defaultWorkdayJalali,
    }));

  const submittedExamIds = new Set(
    onlineExamSubmissions
      .filter((sub) => !linkedStudent || sub.studentId === linkedStudent.id)
      .map((sub) => sub.examId)
  );

  const onlineItems: StudentUpcomingExamItem[] = onlineExams
    .filter(
      (ex) =>
        ex.status === 'published' &&
        (!studentClassId || ex.classId === studentClassId) &&
        !submittedExamIds.has(ex.id)
    )
    .map((ex) => ({
      id: ex.id,
      title: ex.title,
      subject: ex.subject,
      dateJalali: ex.endDateJalali || ex.startDateJalali,
      durationMinutes: ex.durationMinutes,
      kind: 'online' as const,
      route: '/online-exams',
    }));

  const mockItems: StudentUpcomingExamItem[] = mockExams
    .filter((mx) => mx.status === 'published' || mx.status === 'active')
    .map((mx) => ({
      id: mx.id,
      title: mx.title,
      subject: mx.stageLabelFa || 'آزمون آزمایشی',
      dateJalali: mx.examDateJalali,
      kind: 'mock' as const,
      route: '/mock-exams',
    }));

  const upcomingExams = [...onlineItems, ...mockItems]
    .sort((a, b) => a.dateJalali.localeCompare(b.dateJalali))
    .slice(0, 5);

  const latestGrades: StudentLatestGradeItem[] = gradebookEntries
    .filter((g) => !linkedStudent || g.studentId === linkedStudent.id)
    .sort((a, b) => (b.updatedAt || b.jalaliDate).localeCompare(a.updatedAt || a.jalaliDate))
    .slice(0, 5)
    .map((g) => ({
      id: g.id,
      subject: g.subject,
      jalaliMonth: g.jalaliMonth,
      jalaliDate: g.jalaliDate,
      numericScore: g.numericScore,
      descriptiveLevel: g.descriptiveLevel,
    }));

  return { weekdayName, todayTimetable, upcomingHomework, upcomingExams, latestGrades };
}
