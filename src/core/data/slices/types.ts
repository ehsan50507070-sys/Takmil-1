// Shared Domain Data Slice Types (exported via DataContext Facade for 100% backward compatibility)
import type {
  AnonymousSurvey,
  ClassRoom,
  FinanceExpenseRecord,
  FinancePaymentRecord,
  FinanceStudentLedger,
  FlippedVideoTelemetry,
  GradebookEntry,
  HomeworkAssignment,
  HomeworkSubmission,
  OnlineExam,
  OnlineExamSubmission,
  RemedialPlanRecord,
  School,
  Student,
  StudentAttendanceRecord,
  SurveyAnonymousResponse,
  SurveyParticipationReceipt,
  Teacher,
  TeacherDevCertificate,
  TeacherDevCourse,
  TeacherDevProgress,
  TeacherDevSchoolSettings,
} from '../../../types/domain';

export interface SchoolComparisonRow {
  school: School;
  studentCount: number;
  teacherCount: number;
  classCount: number;
  presentRatePercent: number;
  absentStudentsToday: number;
  pendingSubstitutionsToday: number;
  dailyLogsCount: number;
  enabledAddonsCount: number;
}

export interface SearchFocusTarget {
  schoolId: string;
  classId: string;
  studentId?: string;
  studentName?: string;
  timestamp: number;
}

export interface SmartSearchCatalog {
  canSearchAllSchools: boolean;
  schools: School[];
  students: Student[];
  classes: ClassRoom[];
  teachers: Teacher[];
}

export interface MutationResult {
  ok: boolean;
  errorFa?: string;
}

export interface ComplexPhase6Dataset {
  schools: School[];
  classes: ClassRoom[];
  students: Student[];
  teachers: Teacher[];
  gradebookEntries: GradebookEntry[];
  studentAttendance: StudentAttendanceRecord[];
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  onlineExams: OnlineExam[];
  onlineExamSubmissions: OnlineExamSubmission[];
  flippedTelemetry: FlippedVideoTelemetry[];
  remedialPlans: RemedialPlanRecord[];
  financeLedgers: FinanceStudentLedger[];
  financePayments: FinancePaymentRecord[];
  financeExpenses: FinanceExpenseRecord[];
  anonymousSurveys: AnonymousSurvey[];
  surveyAnonymousResponses: SurveyAnonymousResponse[];
  surveyParticipationReceipts: SurveyParticipationReceipt[];
}

export interface ComplexPhase7Dataset {
  schools: School[];
  teachers: Teacher[];
  tdCourses: TeacherDevCourse[];
  tdProgress: TeacherDevProgress[];
  tdCertificates: TeacherDevCertificate[];
  tdSchoolSettings: TeacherDevSchoolSettings[];
}

export interface TeacherDevQuizSubmissionResult extends MutationResult {
  scorePercent?: number;
  correctCount?: number;
  totalQuestions?: number;
  passed?: boolean;
  certificate?: TeacherDevCertificate;
}
