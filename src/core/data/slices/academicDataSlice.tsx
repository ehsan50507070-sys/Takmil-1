// Academic Data Slice — Schedules, Attendance, Gradebook, Homework, Exams, SIDA Analytics, Virtual Classes, Discipline & Counseling
import React, { createContext, useCallback, useContext, useMemo } from 'react';
import {
  getTodayJalali,
} from '../../../lib/jalali';
import type {
  CurriculumTopic,
  DailyLogEntry,
  DescriptiveLevel,
  ExamBasketItem,
  ExamSeatingChart,
  FlippedTimestampQuestion,
  FlippedVideoLesson,
  FlippedVideoTelemetry,
  GradeAppeal,
  GradebookEntry,
  GradebookWeightConfig,
  HomeworkAssignment,
  HomeworkSubmission,
  InPersonExamHall,
  InPersonExamSession,
  JalaliAcademicMonth,
  LessonPlanRecord,
  MediaResource,
  MockExam,
  MockExamAttempt,
  OnlineClassAttendanceRecord,
  OnlineClassSession,
  OnlineExam,
  OnlineExamSubmission,
  QuestionBankItem,
  RemedialPlanRecord,
  ScheduleSlot,
  SidaAnalyticsGradeRecord,
  SidaAppealWindowConfig,
  SidaClassBalancingDraft,
  SidaGradeAuditLog,
  SidaRemedialGroupRecord,
  SidaSpeedEntryRecord,
  StaffAttendanceRecord,
  Student360Signal,
  StudentAttendanceRecord,
  StudentReward,
  SubstitutionRecord,
  TeacherDevCertificate,
  TeacherDevCourse,
  TeacherDevProgress,
  TeacherDevQuizAttempt,
  TeacherDevRankingPrivacyMode,
  TeacherDevSchoolSettings,
  GlobalSystemConfig,
  SmartContentArchiveItem,
  DisciplineRecord,
  DisciplinePledge,
  StudentExitPass,
  StaffLeaveRequest,
  CounselingSession,
  CounselingClinicalNote,
  VirtualClassSession,
  VirtualClassAttendance,
  VirtualClassAttendanceStatus,
  VirtualClassPlatform,
} from '../../../types/domain';
import {
  canViewClinicalLayer1,
} from '../../../services/phase9c/counselingService';
import {
  applyLeaderboardPrivacy,
  buildSchoolLeaderboard,
  generateCertificateSerial,
  gradeTeacherQuizAttempt,
  isOnTimeCompletion,
  isQuizUnlocked,
  type PrivacyFilteredLeaderboard,
} from '../../../plugins/teacher-development/teacherDevHelpers';
import {
  scoreToDescriptiveLevel,
} from '../../../plugins/gradebook/gradebookHelpers';
import {
  authorizeMutation,
} from '../../auth/policy';
import {
  generateUUID,
  sanitizeText,
} from '../../security/sanitize';
import {
  GLOBAL_TENANT_ID,
} from '../../super-admin/superAdminHelpers';
import {
  sharedRepository,
} from '../LocalIndexedDBAdapter';
import type { MutationResult, ComplexPhase7Dataset, TeacherDevQuizSubmissionResult } from './types';
import { useDataBase, buildActiveViewDataset } from './sliceBase';
import { useCoreData } from './coreDataSlice';

export interface AcademicDataSliceValue {
  schedules: ScheduleSlot[];
  studentAttendance: StudentAttendanceRecord[];
  staffAttendance: StaffAttendanceRecord[];
  substitutions: SubstitutionRecord[];
  dailyLogs: DailyLogEntry[];
  curriculumTopics: CurriculumTopic[];
  mediaResources: MediaResource[];
  gradebookEntries: GradebookEntry[];
  lessonPlans: LessonPlanRecord[];
  gradebookWeights: GradebookWeightConfig[];
  gradeAppeals: GradeAppeal[];
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  studentRewards: StudentReward[];
  questionBank: QuestionBankItem[];
  examQuestionBasket: ExamBasketItem[];
  flippedLessons: FlippedVideoLesson[];
  flippedTelemetry: FlippedVideoTelemetry[];
  flippedQuestions: FlippedTimestampQuestion[];
  onlineClassSessions: OnlineClassSession[];
  onlineClassAttendance: OnlineClassAttendanceRecord[];
  onlineExams: OnlineExam[];
  onlineExamSubmissions: OnlineExamSubmission[];
  student360Signals: Student360Signal[];
  sidaGradeAuditLogs: SidaGradeAuditLog[];
  inPersonExamHalls: InPersonExamHall[];
  inPersonExamSessions: InPersonExamSession[];
  examSeatingCharts: ExamSeatingChart[];
  sidaSpeedEntryTicks: SidaSpeedEntryRecord[];
  remedialPlans: RemedialPlanRecord[];
  tdCourses: TeacherDevCourse[];
  tdProgress: TeacherDevProgress[];
  tdCertificates: TeacherDevCertificate[];
  tdSchoolSettings: TeacherDevSchoolSettings;
  tdLeaderboard: PrivacyFilteredLeaderboard;
  complexPhase7Dataset: ComplexPhase7Dataset | null;
  upsertStudentAttendance: (record: StudentAttendanceRecord) => MutationResult;
  upsertStaffAttendance: (record: StaffAttendanceRecord) => MutationResult;
  upsertSubstitution: (record: SubstitutionRecord) => MutationResult;
  deleteSubstitution: (id: string) => MutationResult;
  addDailyLog: (entry: DailyLogEntry) => MutationResult;
  deleteDailyLog: (id: string) => MutationResult;
  upsertScheduleSlot: (slot: ScheduleSlot) => MutationResult;
  deleteScheduleSlot: (id: string) => MutationResult;
  upsertCurriculumTopic: (topic: CurriculumTopic) => MutationResult;
  toggleCurriculumClassCompletion: (topicId: string, classId: string) => MutationResult;
  deleteCurriculumTopic: (id: string) => MutationResult;
  addMediaResource: (resource: MediaResource) => MutationResult;
  deleteMediaResource: (id: string) => MutationResult;
  upsertGradebookEntry: (entry: GradebookEntry) => MutationResult;
  upsertLessonPlan: (plan: LessonPlanRecord) => MutationResult;
  deleteLessonPlan: (id: string) => MutationResult;
  upsertGradebookWeights: (config: GradebookWeightConfig) => MutationResult;
  upsertGradeAppeal: (appeal: GradeAppeal) => MutationResult;
  upsertHomeworkAssignment: (assignment: HomeworkAssignment) => MutationResult;
  deleteHomeworkAssignment: (id: string) => MutationResult;
  upsertHomeworkSubmission: (submission: HomeworkSubmission) => MutationResult;
  addStudentReward: (reward: StudentReward) => MutationResult;
  deleteStudentReward: (id: string) => MutationResult;
  upsertQuestionItem: (item: QuestionBankItem) => MutationResult;
  deleteQuestionItem: (id: string) => MutationResult;
  addToExamBasket: (items: ExamBasketItem[]) => MutationResult;
  removeFromExamBasket: (id: string) => MutationResult;
  clearExamBasket: () => MutationResult;
  upsertFlippedLesson: (lesson: FlippedVideoLesson) => MutationResult;
  deleteFlippedLesson: (id: string) => MutationResult;
  upsertFlippedTelemetry: (telemetry: FlippedVideoTelemetry) => MutationResult;
  addFlippedQuestion: (question: FlippedTimestampQuestion) => MutationResult;
  replyFlippedQuestion: (questionId: string, replyText: string) => MutationResult;
  recordFlippedMicroQuizOutcome: (params: {
    lesson: FlippedVideoLesson;
    telemetry: FlippedVideoTelemetry;
    signal: Student360Signal;
  }) => MutationResult;
  upsertOnlineClassSession: (session: OnlineClassSession) => MutationResult;
  deleteOnlineClassSession: (id: string) => MutationResult;
  upsertOnlineClassAttendance: (record: OnlineClassAttendanceRecord) => MutationResult;
  upsertOnlineExam: (exam: OnlineExam) => MutationResult;
  deleteOnlineExam: (id: string) => MutationResult;
  upsertOnlineExamSubmission: (
    submission: OnlineExamSubmission,
    signal?: Student360Signal
  ) => MutationResult;
  syncExamGradesToGradebook: (examId: string, month?: JalaliAcademicMonth) => MutationResult;
  upsertStudent360Signal: (signal: Student360Signal) => MutationResult;
  resolveSidaGradeAppeal: (params: {
    appealId: string;
    nextStatus: 'in_review' | 'teacher_reviewed' | 'principal_approved' | 'rejected';
    revisedScore?: number;
    revisedDescriptiveLevel?: DescriptiveLevel;
    explanation: string;
  }) => MutationResult;
  upsertInPersonExamHall: (hall: InPersonExamHall) => MutationResult;
  deleteInPersonExamHall: (id: string) => MutationResult;
  upsertInPersonExamSession: (examSession: InPersonExamSession) => MutationResult;
  deleteInPersonExamSession: (id: string) => MutationResult;
  upsertExamSeatingChart: (chart: ExamSeatingChart) => MutationResult;
  deleteExamSeatingChart: (id: string) => MutationResult;
  upsertSidaSpeedEntryRecord: (record: SidaSpeedEntryRecord) => MutationResult;
  upsertRemedialPlan: (plan: RemedialPlanRecord) => MutationResult;
  deleteRemedialPlan: (planId: string) => MutationResult;
  upsertTeacherDevCourse: (
    course: TeacherDevCourse,
    publishAllSchools?: boolean
  ) => Promise<MutationResult>;
  archiveTeacherDevCourse: (
    courseId: string,
    archiveAllLinked?: boolean
  ) => Promise<MutationResult>;
  deleteTeacherDevCourse: (
    courseId: string,
    deleteAllLinked?: boolean
  ) => Promise<MutationResult>;
  completeTeacherDevChapter: (courseId: string, chapterId: string) => MutationResult;
  submitTeacherDevQuizAttempt: (params: {
    courseId: string;
    seed: string;
    answers: Record<string, string>;
  }) => TeacherDevQuizSubmissionResult;
  saveTeacherDevPrivacySettings: (
    rankingPrivacyMode: TeacherDevRankingPrivacyMode
  ) => MutationResult;
  mockExams: MockExam[];
  mockExamAttempts: MockExamAttempt[];
  allMockExamsForSchool: MockExam[];
  allMockAttemptsForComplex: MockExamAttempt[];
  upsertMockExam: (exam: MockExam) => Promise<MutationResult>;
  deleteMockExam: (examId: string) => Promise<MutationResult>;
  upsertMockExamAttempt: (attempt: MockExamAttempt) => Promise<MutationResult>;
  upsertMockExamAttemptsBatch: (attempts: MockExamAttempt[]) => Promise<MutationResult>;
  deleteMockExamAttempt: (attemptId: string, schoolId: string) => Promise<MutationResult>;
  sidaAppealWindows: SidaAppealWindowConfig[];
  sidaRemedialGroups: SidaRemedialGroupRecord[];
  sidaClassBalancingDrafts: SidaClassBalancingDraft[];
  sidaAnalyticsGrades: SidaAnalyticsGradeRecord[];
  upsertSidaAppealWindow: (config: SidaAppealWindowConfig) => Promise<MutationResult>;
  upsertSidaRemedialGroup: (group: SidaRemedialGroupRecord) => Promise<MutationResult>;
  deleteSidaRemedialGroup: (groupId: string) => Promise<MutationResult>;
  upsertSidaClassBalancingDraft: (draft: SidaClassBalancingDraft) => Promise<MutationResult>;
  deleteSidaClassBalancingDraft: (draftId: string) => Promise<MutationResult>;
  disciplineRecords: DisciplineRecord[];
  disciplinePledges: DisciplinePledge[];
  studentExitPasses: StudentExitPass[];
  staffLeaveRequests: StaffLeaveRequest[];
  counselingSessions: CounselingSession[];
  counselingClinicalNotes: CounselingClinicalNote[];
  virtualClassSessions: VirtualClassSession[];
  virtualClassAttendance: VirtualClassAttendance[];
  upsertDisciplineRecord: (record: DisciplineRecord) => Promise<MutationResult>;
  softDeleteDisciplineRecord: (id: string) => Promise<MutationResult>;
  upsertDisciplinePledge: (pledge: DisciplinePledge) => Promise<MutationResult>;
  softDeleteDisciplinePledge: (id: string) => Promise<MutationResult>;
  signDisciplinePledge: (
    pledgeId: string,
    mode: 'signed_digital' | 'signed_in_person',
    note?: string
  ) => Promise<MutationResult>;
  upsertStudentExitPass: (pass: StudentExitPass) => Promise<MutationResult>;
  softDeleteStudentExitPass: (id: string) => Promise<MutationResult>;
  updateStudentExitStatus: (
    passId: string,
    nextStatus: StudentExitPass['status'],
    note?: string
  ) => Promise<MutationResult>;
  upsertStaffLeaveRequest: (req: StaffLeaveRequest) => Promise<MutationResult>;
  softDeleteStaffLeaveRequest: (id: string) => Promise<MutationResult>;
  reviewStaffLeaveRequest: (
    reqId: string,
    decision: 'approved' | 'rejected',
    note?: string
  ) => Promise<MutationResult>;
  upsertCounselingSession: (sessionRec: CounselingSession) => Promise<MutationResult>;
  softDeleteCounselingSession: (id: string) => Promise<MutationResult>;
  upsertCounselingClinicalNote: (note: CounselingClinicalNote) => Promise<MutationResult>;
  logCounselingClinicalViewed: (params: {
    sessionId: string;
    studentName: string;
    auditReasonFa?: string;
  }) => void;
  togglePrincipalCounselingAuditAccess: (
    targetSchoolId: string,
    enabled: boolean
  ) => Promise<MutationResult>;
  upsertVirtualClassSession: (sess: VirtualClassSession) => Promise<MutationResult>;
  softDeleteVirtualClassSession: (id: string) => Promise<MutationResult>;
  recordVirtualClassJoinAttendance: (sessionId: string) => Promise<MutationResult>;
  upsertVirtualClassAttendanceOverride: (input: {
    sessionId: string;
    studentId: string;
    status: VirtualClassAttendanceStatus;
    teacherNote?: string;
  }) => Promise<MutationResult>;
}

const AcademicDataContext = createContext<AcademicDataSliceValue | null>(null);

export const AcademicDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    dataset,
    setDataset,
    session,
    schools,
    visibleSchoolIdSet,
    activeRole,
    roleDef,
    resolvedSchoolId,
    activeSchool,
    globalSystemConfig,
    isParentOrStudent,
    linkedStudent,
    linkedTeacher,
    teacherAssignedClassIds,
    authGuardContext,
    refreshSoftDeletedItems,
    logSecurityEvent,
  } = useDataBase();
  const { classes, students } = useCoreData();

  const schedules = useMemo(() => {
    const schoolSchedules = dataset.schedules.filter((s) => s.schoolId === resolvedSchoolId);
    if (!session) return [];
    if (isParentOrStudent) {
      return linkedStudent
        ? schoolSchedules.filter((s) => s.classId === linkedStudent.classId)
        : [];
    }
    if (session.role === 'teacher') {
      return linkedTeacher
        ? schoolSchedules.filter(
            (s) =>
              s.teacherId === linkedTeacher.id || teacherAssignedClassIds.includes(s.classId)
          )
        : [];
    }
    return schoolSchedules;
  }, [dataset.schedules, resolvedSchoolId, session, isParentOrStudent, linkedStudent, linkedTeacher, teacherAssignedClassIds]);

  const studentAttendance = useMemo(() => {
    const schoolAtt = dataset.student_attendance.filter((a) => a.schoolId === resolvedSchoolId);
    if (!session || session.role === 'student') return [];
    if (session.role === 'parent') {
      return linkedStudent ? schoolAtt.filter((a) => a.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return schoolAtt.filter((a) => teacherAssignedClassIds.includes(a.classId));
    }
    return schoolAtt;
  }, [dataset.student_attendance, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const staffAttendance = useMemo(() => {
    const schoolStaffAtt = dataset.staff_attendance.filter((a) => a.schoolId === resolvedSchoolId);
    if (!session || isParentOrStudent) {
      return [];
    }
    if (session.role === 'teacher') {
      return linkedTeacher
        ? schoolStaffAtt.filter((a) => a.teacherId === linkedTeacher.id)
        : [];
    }
    return schoolStaffAtt;
  }, [dataset.staff_attendance, resolvedSchoolId, session, isParentOrStudent, linkedTeacher]);

  const substitutions = useMemo(() => {
    if (!session || isParentOrStudent || session.role === 'teacher') return [];
    return dataset.substitutions.filter((s) => s.schoolId === resolvedSchoolId);
  }, [dataset.substitutions, resolvedSchoolId, session, isParentOrStudent]);

  const dailyLogs = useMemo(() => {
    const schoolLogs = dataset.daily_logs
      .filter((l) => l.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (!session || session.role === 'student') return [];
    if (session.role === 'parent') {
      return linkedStudent ? schoolLogs.filter((l) => l.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      const allowedStudentIds = new Set(students.map((s) => s.id));
      return schoolLogs.filter(
        (l) =>
          (l.classId && teacherAssignedClassIds.includes(l.classId)) ||
          (l.studentId && allowedStudentIds.has(l.studentId))
      );
    }
    return schoolLogs;
  }, [dataset.daily_logs, resolvedSchoolId, session, linkedStudent, students, teacherAssignedClassIds]);

  const curriculumTopics = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    const list = dataset.curriculum_topics.filter((t) => t.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      const allowedGrades = new Set(classes.map((c) => c.gradeLevel));
      return list.filter((t) => allowedGrades.has(t.gradeLevel));
    }
    return list;
  }, [dataset.curriculum_topics, resolvedSchoolId, session, isParentOrStudent, classes]);

  const mediaResources = useMemo(() => {
    if (!session) return [];
    const list = dataset.media_resources
      .filter((m) => m.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isParentOrStudent) {
      const childClass = classes[0];
      return childClass ? list.filter((m) => m.gradeLevel === childClass.gradeLevel) : [];
    }
    if (session.role === 'teacher') {
      const allowedGrades = new Set(classes.map((c) => c.gradeLevel));
      return list.filter((m) => allowedGrades.has(m.gradeLevel));
    }
    return list;
  }, [dataset.media_resources, resolvedSchoolId, session, isParentOrStudent, classes]);

  const gradebookEntries = useMemo(() => {
    if (!session) return [];
    const list = dataset.gradebook_entries.filter((g) => g.schoolId === resolvedSchoolId);
    if (session.role === 'parent' || session.role === 'student') {
      if (!linkedStudent) return [];
      // CRITICAL PRIVACY: strip privateTeacherNote before ever reaching parent/student views!
      return list
        .filter((g) => g.studentId === linkedStudent.id)
        .map((g) => ({ ...g, privateTeacherNote: undefined }));
    }
    if (session.role === 'teacher') {
      return list.filter((g) => teacherAssignedClassIds.includes(g.classId));
    }
    return list;
  }, [dataset.gradebook_entries, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const lessonPlans = useMemo(() => {
    // Strictly hidden from parents and students
    if (!session || isParentOrStudent) return [];
    const list = dataset.lesson_plans
      .filter((lp) => lp.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (session.role === 'teacher') {
      return list.filter((lp) => teacherAssignedClassIds.includes(lp.classId));
    }
    return list;
  }, [dataset.lesson_plans, resolvedSchoolId, session, isParentOrStudent, teacherAssignedClassIds]);

  const gradebookWeights = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.gradebook_weights.filter((w) => w.schoolId === resolvedSchoolId);
    if (session.role === 'parent') {
      return linkedStudent ? list.filter((w) => w.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((w) => teacherAssignedClassIds.includes(w.classId));
    }
    return list;
  }, [dataset.gradebook_weights, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const gradeAppeals = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.grade_appeals
      .filter((a) => a.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (session.role === 'parent') {
      return linkedStudent ? list.filter((a) => a.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((a) => teacherAssignedClassIds.includes(a.classId));
    }
    return list;
  }, [dataset.grade_appeals, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const homeworkAssignments = useMemo(() => {
    if (!session) return [];
    const list = dataset.homework_assignments
      .filter((h) => h.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((h) => h.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((h) => teacherAssignedClassIds.includes(h.classId));
    }
    return list;
  }, [dataset.homework_assignments, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const homeworkSubmissions = useMemo(() => {
    if (!session) return [];
    const list = dataset.homework_submissions.filter((s) => s.schoolId === resolvedSchoolId);
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((s) => s.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((s) => teacherAssignedClassIds.includes(s.classId));
    }
    return list;
  }, [dataset.homework_submissions, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const studentRewards = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.student_rewards
      .filter((r) => r.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'parent') {
      return linkedStudent ? list.filter((r) => r.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((r) => teacherAssignedClassIds.includes(r.classId));
    }
    return list;
  }, [dataset.student_rewards, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const questionBank = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    return dataset.question_bank
      .filter((q) => q.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [dataset.question_bank, resolvedSchoolId, session, isParentOrStudent]);

  const examQuestionBasket = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    return dataset.exam_question_basket
      .filter((e) => e.schoolId === resolvedSchoolId)
      .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }, [dataset.exam_question_basket, resolvedSchoolId, session, isParentOrStudent]);

  const flippedLessons = useMemo(() => {
    if (!session) return [];
    const list = dataset.flipped_lessons
      .filter((l) => l.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((l) => l.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((l) => teacherAssignedClassIds.includes(l.classId));
    }
    return list;
  }, [dataset.flipped_lessons, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const flippedTelemetry = useMemo(() => {
    if (!session) return [];
    const list = dataset.flipped_telemetry.filter((t) => t.schoolId === resolvedSchoolId);
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((t) => t.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((t) => teacherAssignedClassIds.includes(t.classId));
    }
    return list;
  }, [dataset.flipped_telemetry, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const flippedQuestions = useMemo(() => {
    if (!session) return [];
    const list = dataset.flipped_questions
      .filter((q) => q.schoolId === resolvedSchoolId)
      .sort((a, b) => a.timestampSecond - b.timestampSecond);
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((q) => q.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((q) => teacherAssignedClassIds.includes(q.classId));
    }
    return list;
  }, [dataset.flipped_questions, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const onlineClassSessions = useMemo(() => {
    if (!session) return [];
    const list = dataset.online_class_sessions
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((s) => s.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((s) => teacherAssignedClassIds.includes(s.classId));
    }
    return list;
  }, [dataset.online_class_sessions, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const onlineClassAttendance = useMemo(() => {
    if (!session) return [];
    const list = dataset.online_class_attendance.filter((a) => a.schoolId === resolvedSchoolId);
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((a) => a.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((a) => teacherAssignedClassIds.includes(a.classId));
    }
    return list;
  }, [dataset.online_class_attendance, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const onlineExams = useMemo(() => {
    if (!session) return [];
    const list = dataset.online_exams
      .filter((e) => e.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (isParentOrStudent) {
      return linkedStudent
        ? list.filter((e) => e.classId === linkedStudent.classId && e.status !== 'draft')
        : [];
    }
    if (session.role === 'teacher') {
      return list.filter((e) => teacherAssignedClassIds.includes(e.classId));
    }
    return list;
  }, [dataset.online_exams, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const onlineExamSubmissions = useMemo(() => {
    if (!session) return [];
    const list = dataset.online_exam_submissions
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) => b.submittedAtIso.localeCompare(a.submittedAtIso));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((s) => s.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((s) => teacherAssignedClassIds.includes(s.classId));
    }
    return list;
  }, [dataset.online_exam_submissions, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const student360Signals = useMemo(() => {
    if (!session) return [];
    const list = dataset.student_360_signals
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((s) => s.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((s) => teacherAssignedClassIds.includes(s.classId));
    }
    return list;
  }, [dataset.student_360_signals, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const sidaGradeAuditLogs = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    const list = dataset.sida_grade_audit_logs
      .filter((l) => l.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'teacher') {
      return list.filter((l) => teacherAssignedClassIds.includes(l.classId));
    }
    return list;
  }, [dataset.sida_grade_audit_logs, resolvedSchoolId, session, isParentOrStudent, teacherAssignedClassIds]);

  const inPersonExamHalls = useMemo(() => {
    if (!session) return [];
    return dataset.in_person_exam_halls
      .filter((h) => h.schoolId === resolvedSchoolId)
      .sort((a, b) => a.startSeatNumber - b.startSeatNumber);
  }, [dataset.in_person_exam_halls, resolvedSchoolId, session]);

  const inPersonExamSessions = useMemo(() => {
    if (!session) return [];
    const list = dataset.in_person_exam_sessions
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) => `${a.jalaliDate} ${a.startTime}`.localeCompare(`${b.jalaliDate} ${b.startTime}`));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((s) => s.classIds.includes(linkedStudent.classId)) : [];
    }
    return list;
  }, [dataset.in_person_exam_sessions, resolvedSchoolId, session, isParentOrStudent, linkedStudent]);

  const examSeatingCharts = useMemo(() => {
    if (!session) return [];
    const list = dataset.exam_seating_charts
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (isParentOrStudent) {
      if (!linkedStudent) return [];
      // Privacy guard: parent/student ONLY sees their own seat entry, never other classmates' seat assignments
      return list
        .filter((c) => c.assignments.some((a) => a.studentId === linkedStudent.id))
        .map((c) => ({
          ...c,
          assignments: c.assignments.map((a) =>
            a.studentId === linkedStudent.id
              ? a
              : { ...a, studentId: null, classId: undefined }
          ),
        }));
    }
    return list;
  }, [dataset.exam_seating_charts, resolvedSchoolId, session, isParentOrStudent, linkedStudent]);

  const sidaSpeedEntryTicks = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    const list = dataset.sida_speed_entry_ticks.filter((t) => t.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      return list.filter((t) => teacherAssignedClassIds.includes(t.classId));
    }
    return list;
  }, [dataset.sida_speed_entry_ticks, resolvedSchoolId, session, isParentOrStudent, teacherAssignedClassIds]);

  const remedialPlans = useMemo(() => {
    if (!session || !roleDef.canAccessSmartAnalytics) return [];
    const list = dataset.remedial_plans
      .filter((r) => r.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (session.role === 'teacher') {
      return list.filter((r) => teacherAssignedClassIds.includes(r.classId));
    }
    return list;
  }, [
    dataset.remedial_plans,
    resolvedSchoolId,
    session,
    roleDef.canAccessSmartAnalytics,
    teacherAssignedClassIds,
  ]);

  const tdCourses = useMemo(() => {
    if (!session || !roleDef.canAccessTeacherDev) return [];
    const list = dataset.td_courses
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'teacher') {
      return list.filter((c) => c.status === 'active');
    }
    return list;
  }, [dataset.td_courses, resolvedSchoolId, session, roleDef.canAccessTeacherDev]);

  const tdProgress = useMemo(() => {
    if (!session || !roleDef.canAccessTeacherDev) return [];
    const list = dataset.td_progress.filter((p) => p.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      if (!linkedTeacher) return [];
      return list.filter((p) => p.teacherId === linkedTeacher.id);
    }
    return list;
  }, [dataset.td_progress, resolvedSchoolId, session, roleDef.canAccessTeacherDev, linkedTeacher]);

  const tdCertificates = useMemo(() => {
    if (!session || !roleDef.canAccessTeacherDev) return [];
    const list = dataset.td_certificates
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'teacher') {
      if (!linkedTeacher) return [];
      return list.filter((c) => c.teacherId === linkedTeacher.id);
    }
    return list;
  }, [dataset.td_certificates, resolvedSchoolId, session, roleDef.canAccessTeacherDev, linkedTeacher]);

  const tdSchoolSettings = useMemo<TeacherDevSchoolSettings>(() => {
    const existing = dataset.td_school_settings.find((s) => s.schoolId === resolvedSchoolId);
    if (existing) return existing;
    return {
      id: `${resolvedSchoolId}:tdsettings`,
      schoolId: resolvedSchoolId,
      rankingPrivacyMode: 'private',
      updatedByName: activeSchool?.principalName ?? 'مدیریت مدرسه',
      updatedAt: new Date().toISOString(),
    };
  }, [dataset.td_school_settings, resolvedSchoolId, activeSchool?.principalName]);

  const tdLeaderboard = useMemo<PrivacyFilteredLeaderboard>(() => {
    if (!session || !roleDef.canAccessTeacherDev) {
      return {
        privacyMode: 'private',
        visibleRows: [],
        ownStanding: null,
        totalTeachersCount: 0,
      };
    }
    const allRows = buildSchoolLeaderboard({
      schoolId: resolvedSchoolId,
      teachers: dataset.teachers,
      courses: dataset.td_courses,
      progressList: dataset.td_progress,
      certificates: dataset.td_certificates,
    });
    return applyLeaderboardPrivacy({
      allRows,
      privacyMode: tdSchoolSettings.rankingPrivacyMode,
      viewerIsManager: roleDef.canViewTeacherDevMatrix,
      currentTeacherId: linkedTeacher?.id ?? null,
    });
  }, [
    session,
    roleDef.canAccessTeacherDev,
    roleDef.canViewTeacherDevMatrix,
    resolvedSchoolId,
    dataset.teachers,
    dataset.td_courses,
    dataset.td_progress,
    dataset.td_certificates,
    tdSchoolSettings.rankingPrivacyMode,
    linkedTeacher?.id,
  ]);

  const complexPhase7Dataset = useMemo<ComplexPhase7Dataset | null>(() => {
    if (!session || !roleDef.canViewComplexComparison) return null;
    const inScope = (schoolId: string) => visibleSchoolIdSet.has(schoolId);
    return {
      schools,
      teachers: dataset.teachers.filter((x) => inScope(x.schoolId)),
      tdCourses: dataset.td_courses.filter((x) => inScope(x.schoolId)),
      tdProgress: dataset.td_progress.filter((x) => inScope(x.schoolId)),
      tdCertificates: dataset.td_certificates.filter((x) => inScope(x.schoolId)),
      tdSchoolSettings: dataset.td_school_settings.filter((x) => inScope(x.schoolId)),
    };
  }, [session, roleDef.canViewComplexComparison, schools, visibleSchoolIdSet, dataset]);

  const allMockExamsForSchool = useMemo(() => {
    if (!session) return [];
    return dataset.mock_exams
      .filter((ex) => {
        if (ex.scope === 'complex') return true;
        if (roleDef.canSwitchSchool && visibleSchoolIdSet.has(ex.schoolId)) return true;
        return ex.schoolId === resolvedSchoolId;
      })
      .filter((ex) => {
        if ((session.role === 'student' || session.role === 'parent') && ex.status === 'draft') {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.examDateJalali.localeCompare(a.examDateJalali) || b.stageNumber - a.stageNumber);
  }, [dataset.mock_exams, session, roleDef.canSwitchSchool, visibleSchoolIdSet, resolvedSchoolId]);

  const allMockAttemptsForComplex = useMemo(() => {
    if (!session) return [];
    // For complex-wide Taraz & cohort analytics, we need cohort attempts across visible schools
    if (roleDef.canSwitchSchool) {
      return dataset.mock_exam_attempts.filter((a) => visibleSchoolIdSet.has(a.schoolId));
    }
    // Single-school staff, student, and parent can compute accurate complex-wide Taraz on coordinated exams
    // while UI strictly restricts personal detailed drill-down to own student / own school
    const complexExamIds = new Set(
      dataset.mock_exams.filter((e) => e.scope === 'complex').map((e) => e.id)
    );
    return dataset.mock_exam_attempts.filter(
      (a) => a.schoolId === resolvedSchoolId || complexExamIds.has(a.examId)
    );
  }, [dataset.mock_exam_attempts, dataset.mock_exams, session, roleDef.canSwitchSchool, visibleSchoolIdSet, resolvedSchoolId]);

  const mockExams = allMockExamsForSchool;

  const mockExamAttempts = useMemo(() => {
    if (!session) return [];
    if (session.role === 'student' || session.role === 'parent') {
      return linkedStudent
        ? dataset.mock_exam_attempts.filter((a) => a.studentId === linkedStudent.id)
        : [];
    }
    if (roleDef.canSwitchSchool) {
      return dataset.mock_exam_attempts.filter((a) => visibleSchoolIdSet.has(a.schoolId));
    }
    return dataset.mock_exam_attempts.filter((a) => a.schoolId === resolvedSchoolId);
  }, [dataset.mock_exam_attempts, session, linkedStudent, roleDef.canSwitchSchool, visibleSchoolIdSet, resolvedSchoolId]);

  const sidaAppealWindows = useMemo(() => {
    if (!session) return [];
    return dataset.sida_appeal_windows.filter((w) => w.schoolId === resolvedSchoolId);
  }, [dataset.sida_appeal_windows, session, resolvedSchoolId]);

  const sidaRemedialGroups = useMemo(() => {
    if (!session || session.role === 'parent' || session.role === 'student') return [];
    const scoped = dataset.sida_remedial_groups.filter((g) => g.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      return scoped.filter(
        (g) => !g.classId || teacherAssignedClassIds.includes(g.classId)
      );
    }
    return scoped;
  }, [dataset.sida_remedial_groups, session, resolvedSchoolId, teacherAssignedClassIds]);

  const sidaClassBalancingDrafts = useMemo(() => {
    if (
      !session ||
      session.role === 'parent' ||
      session.role === 'student' ||
      session.role === 'teacher'
    ) {
      return [];
    }
    return dataset.sida_class_balancing_drafts.filter((d) => d.schoolId === resolvedSchoolId);
  }, [dataset.sida_class_balancing_drafts, session, resolvedSchoolId]);

  const sidaAnalyticsGrades = useMemo(() => {
    if (!session || session.role === 'parent' || session.role === 'student') return [];
    const scoped = dataset.sida_analytics_grades.filter((g) => g.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      const assignedSubjects = new Set(
        dataset.schedules
          .filter(
            (s) =>
              s.schoolId === resolvedSchoolId &&
              linkedTeacher &&
              s.teacherId === linkedTeacher.id
          )
          .map((s) => s.subjectName)
      );
      return scoped.filter((g) => {
        if (!teacherAssignedClassIds.includes(g.classId)) return false;
        if (assignedSubjects.size === 0) return true;
        return assignedSubjects.has(g.subject);
      });
    }
    return scoped;
  }, [
    dataset.sida_analytics_grades,
    dataset.schedules,
    session,
    resolvedSchoolId,
    teacherAssignedClassIds,
    linkedTeacher,
  ]);

  const upsertStudentAttendance = useCallback(
    (record: StudentAttendanceRecord): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'student_attendance', 'write', {
        schoolId: record.schoolId,
        classId: record.classId,
        record,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.student_attendance];
        const idx = list.findIndex((r) => r.id === record.id);
        if (idx >= 0) list[idx] = record;
        else list.push(record);
        return { ...prev, student_attendance: list };
      });
      void sharedRepository.putItem('student_attendance', record).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertStaffAttendance = useCallback(
    (record: StaffAttendanceRecord): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'staff_attendance', 'write', {
        schoolId: record.schoolId,
        record,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.staff_attendance];
        const idx = list.findIndex((r) => r.id === record.id);
        if (idx >= 0) list[idx] = record;
        else list.push(record);
        return { ...prev, staff_attendance: list };
      });
      void sharedRepository.putItem('staff_attendance', record).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertSubstitution = useCallback(
    (record: SubstitutionRecord): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'substitutions', 'write', {
        schoolId: record.schoolId,
        record,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.substitutions];
        const idx = list.findIndex((r) => r.id === record.id);
        if (idx >= 0) list[idx] = record;
        else list.push(record);
        return { ...prev, substitutions: list };
      });
      void sharedRepository.putItem('substitutions', record).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteSubstitution = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'substitutions', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        substitutions: prev.substitutions.filter(
          (s) => !(s.id === id && s.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('substitutions', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const addDailyLog = useCallback(
    (rawEntry: DailyLogEntry): MutationResult => {
      const entry: DailyLogEntry = {
        ...rawEntry,
        title: sanitizeText(rawEntry.title, 200),
        description: sanitizeText(rawEntry.description, 2000),
      };
      const decision = authorizeMutation(authGuardContext, 'daily_logs', 'write', {
        schoolId: entry.schoolId,
        classId: entry.classId,
        record: entry,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        daily_logs: [entry, ...prev.daily_logs],
      }));
      void sharedRepository.putItem('daily_logs', entry).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteDailyLog = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'daily_logs', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        daily_logs: prev.daily_logs.filter(
          (l) => !(l.id === id && l.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('daily_logs', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertScheduleSlot = useCallback(
    (slot: ScheduleSlot): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'schedules', 'write', {
        schoolId: slot.schoolId,
        classId: slot.classId,
        record: slot,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.schedules];
        const idx = list.findIndex((s) => s.id === slot.id);
        if (idx >= 0) list[idx] = slot;
        else list.push(slot);
        return { ...prev, schedules: list };
      });
      void sharedRepository.putItem('schedules', slot).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteScheduleSlot = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'schedules', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => !(s.id === id && s.schoolId === resolvedSchoolId)),
      }));
      void sharedRepository.deleteItem('schedules', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertCurriculumTopic = useCallback(
    (topic: CurriculumTopic): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'curriculum_topics', 'write', {
        schoolId: topic.schoolId,
        record: topic,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.curriculum_topics];
        const idx = list.findIndex((t) => t.id === topic.id);
        if (idx >= 0) list[idx] = topic;
        else list.push(topic);
        return { ...prev, curriculum_topics: list };
      });
      void sharedRepository.putItem('curriculum_topics', topic).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const toggleCurriculumClassCompletion = useCallback(
    (topicId: string, classId: string): MutationResult => {
      const existing = dataset.curriculum_topics.find(
        (t) => t.id === topicId && t.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'سرفصل مورد نظر یافت نشد.' };
      if (session?.role === 'teacher' && !teacherAssignedClassIds.includes(classId)) {
        return { ok: false, errorFa: 'معلم فقط مجاز به تغییر پیشرفت کلاس‌های خود است.' };
      }

      const hasCompleted = existing.completedClassIds.includes(classId);
      const updated: CurriculumTopic = {
        ...existing,
        completedClassIds: hasCompleted
          ? existing.completedClassIds.filter((id) => id !== classId)
          : [...existing.completedClassIds, classId],
        updatedAt: new Date().toISOString(),
      };
      return upsertCurriculumTopic(updated);
    },
    [dataset.curriculum_topics, resolvedSchoolId, session?.role, teacherAssignedClassIds, upsertCurriculumTopic]
  );

  const deleteCurriculumTopic = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'curriculum_topics', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        curriculum_topics: prev.curriculum_topics.filter(
          (t) => !(t.id === id && t.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('curriculum_topics', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const addMediaResource = useCallback(
    (resource: MediaResource): MutationResult => {
      const sanitizedResource: MediaResource = {
        ...resource,
        title: sanitizeText(resource.title, 180),
        description: sanitizeText(resource.description, 1000),
      };
      const decision = authorizeMutation(authGuardContext, 'media_resources', 'write', {
        schoolId: sanitizedResource.schoolId,
        record: sanitizedResource,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const nowIso = new Date().toISOString();
      const archiveCopy: SmartContentArchiveItem = {
        id: `arch-md-${sanitizedResource.id}`,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: sanitizedResource.schoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdByUserId: session?.userId ?? 'staff',
        title: sanitizedResource.title,
        contentType: 'handout',
        subject: sanitizedResource.subject,
        gradeLevel: sanitizedResource.gradeLevel,
        gradeLabel: `پایه ${sanitizedResource.gradeLevel}`,
        teacherId: session?.linkedTeacherId ?? session?.userId ?? 'staff',
        teacherName: sanitizedResource.uploadedByName,
        description: sanitizedResource.description,
        url: sanitizedResource.url,
        attachmentName: sanitizedResource.fileName,
        tags: [sanitizedResource.subject, 'جزوه و محتوا', sanitizedResource.kind],
        sourceEntityId: sanitizedResource.id,
        reuseCount: 0,
        reusedInClassIds: [],
        createdAtJalali: sanitizedResource.createdAtJalali || getTodayJalali(),
      };

      setDataset((prev) => ({
        ...prev,
        media_resources: [sanitizedResource, ...prev.media_resources],
        smart_content_archive: [
          archiveCopy,
          ...prev.smart_content_archive.filter((a) => a.id !== archiveCopy.id),
        ],
      }));
      void sharedRepository.putItem('media_resources', sanitizedResource).catch(() => {});
      void sharedRepository.putItem('smart_content_archive', archiveCopy).catch(() => {});
      return { ok: true };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext, session]
  );

  const deleteMediaResource = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'media_resources', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        media_resources: prev.media_resources.filter(
          (m) => !(m.id === id && m.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('media_resources', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertGradebookEntry = useCallback(
    (entry: GradebookEntry): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'gradebook_entries', 'write', {
        schoolId: entry.schoolId,
        classId: entry.classId,
        record: entry,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.gradebook_entries];
        const idx = list.findIndex((g) => g.id === entry.id);
        if (idx >= 0) list[idx] = entry;
        else list.push(entry);
        return { ...prev, gradebook_entries: list };
      });
      void sharedRepository.putItem('gradebook_entries', entry).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertLessonPlan = useCallback(
    (plan: LessonPlanRecord): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'lesson_plans', 'write', {
        schoolId: plan.schoolId,
        classId: plan.classId,
        record: plan,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.lesson_plans];
        const idx = list.findIndex((lp) => lp.id === plan.id);
        if (idx >= 0) list[idx] = plan;
        else list.unshift(plan);
        return { ...prev, lesson_plans: list };
      });
      void sharedRepository.putItem('lesson_plans', plan).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteLessonPlan = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.lesson_plans.find((p) => p.id === id && p.schoolId === resolvedSchoolId);
      const decision = authorizeMutation(authGuardContext, 'lesson_plans', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        lesson_plans: prev.lesson_plans.filter(
          (lp) => !(lp.id === id && lp.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('lesson_plans', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.lesson_plans, resolvedSchoolId]
  );

  const upsertGradebookWeights = useCallback(
    (config: GradebookWeightConfig): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'gradebook_weights', 'write', {
        schoolId: config.schoolId,
        classId: config.classId,
        record: config,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.gradebook_weights];
        const idx = list.findIndex((w) => w.id === config.id);
        if (idx >= 0) list[idx] = config;
        else list.push(config);
        return { ...prev, gradebook_weights: list };
      });
      void sharedRepository.putItem('gradebook_weights', config).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertGradeAppeal = useCallback(
    (appeal: GradeAppeal): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'grade_appeals', 'write', {
        schoolId: appeal.schoolId,
        classId: appeal.classId,
        record: appeal,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.grade_appeals];
        const idx = list.findIndex((a) => a.id === appeal.id);
        if (idx >= 0) list[idx] = appeal;
        else list.unshift(appeal);
        return { ...prev, grade_appeals: list };
      });
      void sharedRepository.putItem('grade_appeals', appeal).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertHomeworkAssignment = useCallback(
    (assignment: HomeworkAssignment): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'homework_assignments', 'write', {
        schoolId: assignment.schoolId,
        classId: assignment.classId,
        record: assignment,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.homework_assignments];
        const idx = list.findIndex((h) => h.id === assignment.id);
        if (idx >= 0) list[idx] = assignment;
        else list.unshift(assignment);
        return { ...prev, homework_assignments: list };
      });
      void sharedRepository.putItem('homework_assignments', assignment).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteHomeworkAssignment = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.homework_assignments.find(
        (h) => h.id === id && h.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'homework_assignments', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        homework_assignments: prev.homework_assignments.filter(
          (h) => !(h.id === id && h.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('homework_assignments', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.homework_assignments, resolvedSchoolId]
  );

  const upsertHomeworkSubmission = useCallback(
    (submission: HomeworkSubmission): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'homework_submissions', 'write', {
        schoolId: submission.schoolId,
        classId: submission.classId,
        record: submission,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.homework_submissions];
        const idx = list.findIndex((s) => s.id === submission.id);
        if (idx >= 0) list[idx] = submission;
        else list.unshift(submission);
        return { ...prev, homework_submissions: list };
      });
      void sharedRepository.putItem('homework_submissions', submission).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const addStudentReward = useCallback(
    (reward: StudentReward): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'student_rewards', 'write', {
        schoolId: reward.schoolId,
        classId: reward.classId,
        record: reward,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        student_rewards: [reward, ...prev.student_rewards],
      }));
      void sharedRepository.putItem('student_rewards', reward).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteStudentReward = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'student_rewards', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        student_rewards: prev.student_rewards.filter(
          (r) => !(r.id === id && r.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('student_rewards', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertQuestionItem = useCallback(
    (item: QuestionBankItem): MutationResult => {
      const sanitizedItem: QuestionBankItem = {
        ...item,
        questionText: sanitizeText(item.questionText, 1200),
        chapter: sanitizeText(item.chapter, 160),
      };
      const decision = authorizeMutation(authGuardContext, 'question_bank', 'write', {
        schoolId: sanitizedItem.schoolId,
        record: sanitizedItem,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const nowIso = new Date().toISOString();
      const archiveCopy: SmartContentArchiveItem = {
        id: `arch-qb-${sanitizedItem.id}`,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: sanitizedItem.schoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: sanitizedItem.createdAt || nowIso,
        updatedAtIso: nowIso,
        createdByUserId: sanitizedItem.createdById || session?.userId || 'staff',
        title: `${sanitizedItem.subject} — ${sanitizedItem.chapter}`,
        contentType: 'question',
        subject: sanitizedItem.subject,
        gradeLevel: sanitizedItem.gradeLevel,
        gradeLabel: sanitizedItem.gradeLabel,
        teacherId: sanitizedItem.createdById,
        teacherName: sanitizedItem.createdByName,
        description: sanitizedItem.questionText,
        tags: [sanitizedItem.subject, sanitizedItem.chapter, 'سوال امتحانی'],
        sourceEntityId: sanitizedItem.id,
        reuseCount: 0,
        reusedInClassIds: [],
        createdAtJalali: sanitizedItem.createdAtJalali || getTodayJalali(),
      };

      setDataset((prev) => {
        const list = [...prev.question_bank];
        const idx = list.findIndex((q) => q.id === sanitizedItem.id);
        if (idx >= 0) list[idx] = sanitizedItem;
        else list.unshift(sanitizedItem);
        const existingArch = prev.smart_content_archive.find((a) => a.id === archiveCopy.id);
        const mergedArch: SmartContentArchiveItem = existingArch
          ? {
              ...archiveCopy,
              reuseCount: existingArch.reuseCount,
              reusedInClassIds: existingArch.reusedInClassIds,
            }
          : archiveCopy;
        return {
          ...prev,
          question_bank: list,
          smart_content_archive: [
            mergedArch,
            ...prev.smart_content_archive.filter((a) => a.id !== archiveCopy.id),
          ],
        };
      });
      void sharedRepository.putItem('question_bank', sanitizedItem).catch(() => {});
      void sharedRepository.putItem('smart_content_archive', archiveCopy).catch(() => {});
      return { ok: true };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext]
  );

  const deleteQuestionItem = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'question_bank', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        question_bank: prev.question_bank.filter(
          (q) => !(q.id === id && q.schoolId === resolvedSchoolId)
        ),
        exam_question_basket: prev.exam_question_basket.filter(
          (b) => !(b.questionId === id && b.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('question_bank', resolvedSchoolId, id).catch(() => {});
      void sharedRepository
        .deleteItem('exam_question_basket', resolvedSchoolId, `${resolvedSchoolId}:exambasket:${id}`)
        .catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const addToExamBasket = useCallback(
    (items: ExamBasketItem[]): MutationResult => {
      if (items.length === 0) return { ok: true };
      for (const item of items) {
        const decision = authorizeMutation(authGuardContext, 'exam_question_basket', 'write', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      setDataset((prev) => {
        const existingMap = new Map(prev.exam_question_basket.map((b) => [b.id, b]));
        for (const item of items) {
          existingMap.set(item.id, item);
        }
        return { ...prev, exam_question_basket: Array.from(existingMap.values()) };
      });
      void sharedRepository.putMany('exam_question_basket', items).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const removeFromExamBasket = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'exam_question_basket', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        exam_question_basket: prev.exam_question_basket.filter(
          (b) => !(b.id === id && b.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('exam_question_basket', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const clearExamBasket = useCallback((): MutationResult => {
    const decision = authorizeMutation(authGuardContext, 'exam_question_basket', 'delete', {
      schoolId: resolvedSchoolId,
    });
    if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

    const idsToDelete = dataset.exam_question_basket
      .filter((b) => b.schoolId === resolvedSchoolId)
      .map((b) => b.id);
    setDataset((prev) => ({
      ...prev,
      exam_question_basket: prev.exam_question_basket.filter((b) => b.schoolId !== resolvedSchoolId),
    }));
    for (const id of idsToDelete) {
      void sharedRepository.deleteItem('exam_question_basket', resolvedSchoolId, id).catch(() => {});
    }
    return { ok: true };
  }, [authGuardContext, dataset.exam_question_basket, resolvedSchoolId]);

  const upsertFlippedLesson = useCallback(
    (lesson: FlippedVideoLesson): MutationResult => {
      const sanitizedLesson: FlippedVideoLesson = {
        ...lesson,
        title: sanitizeText(lesson.title, 200),
        description: lesson.description ? sanitizeText(lesson.description, 1000) : lesson.description,
      };
      const decision = authorizeMutation(authGuardContext, 'flipped_lessons', 'write', {
        schoolId: sanitizedLesson.schoolId,
        classId: sanitizedLesson.classId,
        record: sanitizedLesson,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const targetCls = dataset.classes.find((c) => c.id === sanitizedLesson.classId);
      const gradeNum = targetCls?.gradeLevel ?? 3;
      const nowIso = new Date().toISOString();
      const archiveCopy: SmartContentArchiveItem = {
        id: `arch-fv-${sanitizedLesson.id}`,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: sanitizedLesson.schoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: sanitizedLesson.createdAt || nowIso,
        updatedAtIso: nowIso,
        createdByUserId: session?.userId ?? sanitizedLesson.teacherId ?? 'staff',
        title: sanitizedLesson.title,
        contentType: 'video',
        subject: sanitizedLesson.subject,
        gradeLevel: gradeNum,
        gradeLabel: targetCls?.customGradeLabel ?? `پایه ${gradeNum}`,
        teacherId: sanitizedLesson.teacherId,
        teacherName: sanitizedLesson.teacherName,
        description: sanitizedLesson.description ?? 'ویدیوی آموزشی ثبت‌شده در کلاس',
        tags: [sanitizedLesson.subject, 'ویدیو آموزشی'],
        sourceClassId: sanitizedLesson.classId,
        sourceEntityId: sanitizedLesson.id,
        reuseCount: 0,
        reusedInClassIds: [],
        createdAtJalali: sanitizedLesson.createdAtJalali || getTodayJalali(),
      };

      setDataset((prev) => {
        const list = [...prev.flipped_lessons];
        const idx = list.findIndex((l) => l.id === sanitizedLesson.id);
        if (idx >= 0) list[idx] = sanitizedLesson;
        else list.unshift(sanitizedLesson);
        const existingArch = prev.smart_content_archive.find((a) => a.id === archiveCopy.id);
        const mergedArch: SmartContentArchiveItem = existingArch
          ? {
              ...archiveCopy,
              reuseCount: existingArch.reuseCount,
              reusedInClassIds: existingArch.reusedInClassIds,
            }
          : archiveCopy;
        return {
          ...prev,
          flipped_lessons: list,
          smart_content_archive: [
            mergedArch,
            ...prev.smart_content_archive.filter((a) => a.id !== archiveCopy.id),
          ],
        };
      });
      void sharedRepository.putItem('flipped_lessons', sanitizedLesson).catch(() => {});
      void sharedRepository.putItem('smart_content_archive', archiveCopy).catch(() => {});
      return { ok: true };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext, dataset.classes]
  );

  const deleteFlippedLesson = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.flipped_lessons.find(
        (l) => l.id === id && l.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'flipped_lessons', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        flipped_lessons: prev.flipped_lessons.filter(
          (l) => !(l.id === id && l.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('flipped_lessons', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.flipped_lessons, resolvedSchoolId]
  );

  const upsertFlippedTelemetry = useCallback(
    (telemetry: FlippedVideoTelemetry): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'flipped_telemetry', 'write', {
        schoolId: telemetry.schoolId,
        classId: telemetry.classId,
        record: telemetry,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.flipped_telemetry];
        const idx = list.findIndex((t) => t.id === telemetry.id);
        if (idx >= 0) list[idx] = telemetry;
        else list.push(telemetry);
        return { ...prev, flipped_telemetry: list };
      });
      void sharedRepository.putItem('flipped_telemetry', telemetry).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const addFlippedQuestion = useCallback(
    (question: FlippedTimestampQuestion): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'flipped_questions', 'write', {
        schoolId: question.schoolId,
        classId: question.classId,
        record: question,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        flipped_questions: [...prev.flipped_questions, question],
      }));
      void sharedRepository.putItem('flipped_questions', question).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const replyFlippedQuestion = useCallback(
    (questionId: string, replyText: string): MutationResult => {
      const existing = dataset.flipped_questions.find(
        (q) => q.id === questionId && q.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'سوال مورد نظر یافت نشد.' };
      const updated: FlippedTimestampQuestion = {
        ...existing,
        teacherReply: replyText.trim(),
        resolved: true,
      };
      const decision = authorizeMutation(authGuardContext, 'flipped_questions', 'write', {
        schoolId: updated.schoolId,
        classId: updated.classId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        flipped_questions: prev.flipped_questions.map((q) => (q.id === questionId ? updated : q)),
      }));
      void sharedRepository.putItem('flipped_questions', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.flipped_questions, resolvedSchoolId]
  );

  const upsertStudent360Signal = useCallback(
    (signal: Student360Signal): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'student_360_signals', 'write', {
        schoolId: signal.schoolId,
        classId: signal.classId,
        record: signal,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.student_360_signals];
        const idx = list.findIndex((s) => s.id === signal.id);
        if (idx >= 0) list[idx] = signal;
        else list.unshift(signal);
        return { ...prev, student_360_signals: list };
      });
      void sharedRepository.putItem('student_360_signals', signal).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const recordFlippedMicroQuizOutcome = useCallback(
    (params: {
      lesson: FlippedVideoLesson;
      telemetry: FlippedVideoTelemetry;
      signal: Student360Signal;
    }): MutationResult => {
      const { lesson, telemetry, signal } = params;
      const telRes = upsertFlippedTelemetry(telemetry);
      if (!telRes.ok) return telRes;

      upsertStudent360Signal(signal);

      // Push formative Micro-Quiz summary record directly into Gradebook
      const attempt = telemetry.microQuizAttempt;
      if (attempt) {
        const month: JalaliAcademicMonth = 'آذر';
        const gbId = `${lesson.schoolId}:gb:${lesson.classId}:${lesson.subject}:${month}:${telemetry.studentId}`;
        const existingGb = dataset.gradebook_entries.find((g) => g.id === gbId);
        const nowIso = new Date().toISOString();
        const formativeNote = `تستک کلاس وارونه «${lesson.title}»: ${attempt.descriptiveStatus} (${attempt.score20}/20)`;

        const nextGbEntry: GradebookEntry =
          session?.role === 'student'
            ? {
                id: gbId,
                schoolId: lesson.schoolId,
                studentId: telemetry.studentId,
                classId: lesson.classId,
                subject: lesson.subject,
                jalaliMonth: month,
                jalaliDate: attempt.completedAtJalali,
                numericScore: existingGb?.numericScore,
                descriptiveLevel:
                  existingGb?.descriptiveLevel ?? scoreToDescriptiveLevel(attempt.score20),
                microQuizScore: attempt.score20,
                disciplinaryNote: existingGb?.disciplinaryNote
                  ? `${existingGb.disciplinaryNote} | ${formativeNote}`
                  : formativeNote,
                recordedBy: 'student',
                updatedAt: nowIso,
              }
            : {
                ...(existingGb ?? {
                  id: gbId,
                  schoolId: lesson.schoolId,
                  studentId: telemetry.studentId,
                  classId: lesson.classId,
                  subject: lesson.subject,
                  jalaliMonth: month,
                }),
                jalaliDate: attempt.completedAtJalali,
                microQuizScore: attempt.score20,
                descriptiveLevel:
                  existingGb?.descriptiveLevel ?? scoreToDescriptiveLevel(attempt.score20),
                disciplinaryNote: existingGb?.disciplinaryNote
                  ? `${existingGb.disciplinaryNote} | ${formativeNote}`
                  : formativeNote,
                recordedBy: session?.role ?? 'teacher',
                updatedAt: nowIso,
              };

        const gbDecision = authorizeMutation(authGuardContext, 'gradebook_entries', 'write', {
          schoolId: nextGbEntry.schoolId,
          classId: nextGbEntry.classId,
          record: nextGbEntry,
        });
        if (gbDecision.allowed) {
          setDataset((prev) => {
            const list = [...prev.gradebook_entries];
            const idx = list.findIndex((g) => g.id === nextGbEntry.id);
            if (idx >= 0) {
              // Preserve existing teacher-only fields when parent triggers micro-quiz sync
              list[idx] = {
                ...list[idx],
                microQuizScore: nextGbEntry.microQuizScore,
                disciplinaryNote: nextGbEntry.disciplinaryNote,
                updatedAt: nextGbEntry.updatedAt,
              };
            } else {
              list.push(nextGbEntry);
            }
            return { ...prev, gradebook_entries: list };
          });
          void sharedRepository.putItem('gradebook_entries', nextGbEntry).catch(() => {});
        }
      }

      return { ok: true };
    },
    [authGuardContext, dataset.gradebook_entries, session?.role, upsertFlippedTelemetry, upsertStudent360Signal]
  );

  const upsertOnlineClassSession = useCallback(
    (sessionItem: OnlineClassSession): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'online_class_sessions', 'write', {
        schoolId: sessionItem.schoolId,
        classId: sessionItem.classId,
        record: sessionItem,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.online_class_sessions];
        const idx = list.findIndex((s) => s.id === sessionItem.id);
        if (idx >= 0) list[idx] = sessionItem;
        else list.unshift(sessionItem);
        return { ...prev, online_class_sessions: list };
      });
      void sharedRepository.putItem('online_class_sessions', sessionItem).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteOnlineClassSession = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.online_class_sessions.find(
        (s) => s.id === id && s.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'online_class_sessions', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        online_class_sessions: prev.online_class_sessions.filter(
          (s) => !(s.id === id && s.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('online_class_sessions', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.online_class_sessions, resolvedSchoolId]
  );

  const upsertOnlineClassAttendance = useCallback(
    (record: OnlineClassAttendanceRecord): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'online_class_attendance', 'write', {
        schoolId: record.schoolId,
        classId: record.classId,
        record,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.online_class_attendance];
        const idx = list.findIndex((a) => a.id === record.id);
        if (idx >= 0) list[idx] = record;
        else list.push(record);
        return { ...prev, online_class_attendance: list };
      });
      void sharedRepository.putItem('online_class_attendance', record).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertOnlineExam = useCallback(
    (exam: OnlineExam): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'online_exams', 'write', {
        schoolId: exam.schoolId,
        classId: exam.classId,
        record: exam,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.online_exams];
        const idx = list.findIndex((e) => e.id === exam.id);
        if (idx >= 0) list[idx] = exam;
        else list.unshift(exam);
        return { ...prev, online_exams: list };
      });
      void sharedRepository.putItem('online_exams', exam).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteOnlineExam = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.online_exams.find(
        (e) => e.id === id && e.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'online_exams', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        online_exams: prev.online_exams.filter(
          (e) => !(e.id === id && e.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('online_exams', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.online_exams, resolvedSchoolId]
  );

  const upsertOnlineExamSubmission = useCallback(
    (submission: OnlineExamSubmission, signal?: Student360Signal): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'online_exam_submissions', 'write', {
        schoolId: submission.schoolId,
        classId: submission.classId,
        record: submission,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.online_exam_submissions];
        const idx = list.findIndex((s) => s.id === submission.id);
        if (idx >= 0) list[idx] = submission;
        else list.unshift(submission);
        return { ...prev, online_exam_submissions: list };
      });
      void sharedRepository.putItem('online_exam_submissions', submission).catch(() => {});
      if (signal) {
        upsertStudent360Signal(signal);
      }
      return { ok: true };
    },
    [authGuardContext, upsertStudent360Signal]
  );

  const syncExamGradesToGradebook = useCallback(
    (examId: string, month: JalaliAcademicMonth = 'آذر'): MutationResult => {
      const exam = dataset.online_exams.find(
        (e) => e.id === examId && e.schoolId === resolvedSchoolId
      );
      if (!exam) return { ok: false, errorFa: 'آزمون مورد نظر یافت نشد.' };

      const examSubs = dataset.online_exam_submissions.filter(
        (s) =>
          s.schoolId === resolvedSchoolId &&
          s.examId === examId &&
          (s.gradingStatus === 'finalized' || s.gradingStatus === 'auto_graded')
      );
      if (examSubs.length === 0) {
        return {
          ok: false,
          errorFa: 'هیچ کارنامه تاییدشده یا تصحیح‌شده‌ای برای انتقال به دفتر کلاسی وجود ندارد.',
        };
      }

      const gbCheck = authorizeMutation(authGuardContext, 'gradebook_entries', 'write', {
        schoolId: exam.schoolId,
        classId: exam.classId,
      });
      if (!gbCheck.allowed) return { ok: false, errorFa: gbCheck.reasonFa };

      const nowIso = new Date().toISOString();
      const todayJalali = getTodayJalali();
      const updatedEntries: GradebookEntry[] = [];
      const updatedSignals: Student360Signal[] = [];
      const updatedSubs: OnlineExamSubmission[] = [];

      for (const sub of examSubs) {
        const gbId = `${exam.schoolId}:gb:${exam.classId}:${exam.subject}:${month}:${sub.studentId}`;
        const existingGb = dataset.gradebook_entries.find((g) => g.id === gbId);
        const entry: GradebookEntry = {
          ...(existingGb ?? {
            id: gbId,
            schoolId: exam.schoolId,
            studentId: sub.studentId,
            classId: exam.classId,
            subject: exam.subject,
            jalaliMonth: month,
          }),
          jalaliDate: todayJalali,
          numericScore: sub.finalScore20,
          descriptiveLevel: scoreToDescriptiveLevel(sub.finalScore20),
          oralQuizScore: existingGb?.oralQuizScore ?? sub.finalScore20,
          disciplinaryNote: `نمره آزمون آنلاین «${exam.title}»: ${sub.finalScore20} از ۲۰`,
          recordedBy: session?.role ?? 'teacher',
          updatedAt: nowIso,
        };
        updatedEntries.push(entry);

        updatedSignals.push({
          id: `${exam.schoolId}:s360:online_exam:${exam.id}:${sub.studentId}`,
          schoolId: exam.schoolId,
          studentId: sub.studentId,
          classId: exam.classId,
          subject: exam.subject,
          source: 'online_exam',
          sourceEntityId: exam.id,
          title: exam.title,
          score20: sub.finalScore20,
          statusLabelFa: scoreToDescriptiveLevel(sub.finalScore20),
          summaryFa: `نمره تاییدشده آزمون «${exam.title}»: ${sub.finalScore20} از ۲۰ (انتقال به دفتر کلاسی)`,
          metrics: { finalScore20: sub.finalScore20, tabSwitchCount: sub.tabSwitchCount },
          recordedAtJalali: todayJalali,
          updatedAt: nowIso,
        });

        updatedSubs.push({
          ...sub,
          syncedToGradebook: true,
          updatedAt: nowIso,
        });
      }

      const updatedExam: OnlineExam = {
        ...exam,
        gradebookSyncedAt: nowIso,
        updatedAt: nowIso,
      };

      setDataset((prev) => {
        const nextGb = [...prev.gradebook_entries];
        for (const entry of updatedEntries) {
          const idx = nextGb.findIndex((g) => g.id === entry.id);
          if (idx >= 0) nextGb[idx] = entry;
          else nextGb.push(entry);
        }

        const nextSigs = [...prev.student_360_signals];
        for (const sig of updatedSignals) {
          const idx = nextSigs.findIndex((s) => s.id === sig.id);
          if (idx >= 0) nextSigs[idx] = sig;
          else nextSigs.unshift(sig);
        }

        const nextSubs = prev.online_exam_submissions.map(
          (s) => updatedSubs.find((u) => u.id === s.id) ?? s
        );

        const nextExams = prev.online_exams.map((e) => (e.id === updatedExam.id ? updatedExam : e));

        return {
          ...prev,
          gradebook_entries: nextGb,
          student_360_signals: nextSigs,
          online_exam_submissions: nextSubs,
          online_exams: nextExams,
        };
      });

      void sharedRepository.putMany('gradebook_entries', updatedEntries).catch(() => {});
      void sharedRepository.putMany('student_360_signals', updatedSignals).catch(() => {});
      void sharedRepository.putMany('online_exam_submissions', updatedSubs).catch(() => {});
      void sharedRepository.putItem('online_exams', updatedExam).catch(() => {});

      return { ok: true };
    },
    [
      authGuardContext,
      dataset.gradebook_entries,
      dataset.online_exam_submissions,
      dataset.online_exams,
      resolvedSchoolId,
      session?.role,
    ]
  );

  const resolveSidaGradeAppeal = useCallback(
    (params: {
      appealId: string;
      nextStatus: 'in_review' | 'teacher_reviewed' | 'principal_approved' | 'rejected';
      revisedScore?: number;
      revisedDescriptiveLevel?: DescriptiveLevel;
      explanation: string;
    }): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً وارد حساب کاربری شوید.' };
      const existingAppeal = dataset.grade_appeals.find(
        (a) => a.id === params.appealId && a.schoolId === resolvedSchoolId
      );
      if (!existingAppeal) {
        return { ok: false, errorFa: 'درخواست اعتراض موردنظر یافت نشد.' };
      }
      const explanation = params.explanation.trim();
      if (explanation.length < 4) {
        return { ok: false, errorFa: 'لطفاً شرح بررسی برگه (حداقل ۴ کاراکتر) را وارد کنید.' };
      }

      const today = getTodayJalali();
      const nowIso = new Date().toISOString();

      const updatedAppeal: GradeAppeal = {
        ...existingAppeal,
        status: params.nextStatus,
        revisedScore:
          params.revisedScore !== undefined ? params.revisedScore : existingAppeal.revisedScore,
        revisedDescriptiveLevel:
          params.revisedDescriptiveLevel ??
          (params.revisedScore !== undefined
            ? scoreToDescriptiveLevel(params.revisedScore)
            : existingAppeal.revisedDescriptiveLevel),
        teacherResponse:
          session.role === 'teacher' ? explanation : existingAppeal.teacherResponse ?? explanation,
        teacherReviewedByName:
          session.role === 'teacher' ? session.displayName : existingAppeal.teacherReviewedByName,
        principalNote:
          session.role !== 'teacher' ? explanation : existingAppeal.principalNote,
        principalApprovedByName:
          params.nextStatus === 'principal_approved'
            ? session.displayName
            : existingAppeal.principalApprovedByName,
        sidaResolutionNote: explanation,
        resolvedAtJalali:
          params.nextStatus === 'principal_approved' || params.nextStatus === 'rejected'
            ? today
            : existingAppeal.resolvedAtJalali,
        updatedAt: nowIso,
      };

      const decAppeal = authorizeMutation(authGuardContext, 'grade_appeals', 'write', {
        schoolId: updatedAppeal.schoolId,
        classId: updatedAppeal.classId,
        record: updatedAppeal,
      });
      if (!decAppeal.allowed) return { ok: false, errorFa: decAppeal.reasonFa };

      const auditAction: SidaGradeAuditLog['action'] =
        params.nextStatus === 'principal_approved'
          ? 'approved_revised'
          : params.nextStatus === 'rejected'
            ? 'rejected_original'
            : 'in_review';

      const auditLog: SidaGradeAuditLog = {
        id: `${resolvedSchoolId}:sidaaudit:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
        schoolId: resolvedSchoolId,
        appealId: updatedAppeal.id,
        studentId: updatedAppeal.studentId,
        classId: updatedAppeal.classId,
        subject: updatedAppeal.subject,
        jalaliMonth: updatedAppeal.jalaliMonth,
        action: auditAction,
        oldScore: existingAppeal.originalScore,
        newScore:
          params.nextStatus === 'principal_approved'
            ? updatedAppeal.revisedScore
            : existingAppeal.originalScore,
        oldDescriptiveLevel: existingAppeal.originalDescriptiveLevel,
        newDescriptiveLevel:
          params.nextStatus === 'principal_approved'
            ? updatedAppeal.revisedDescriptiveLevel
            : existingAppeal.originalDescriptiveLevel,
        explanation,
        reviewerName: session.displayName,
        reviewerRole: session.role,
        jalaliDate: today,
        createdAt: nowIso,
      };

      const decAudit = authorizeMutation(authGuardContext, 'sida_grade_audit_logs', 'write', {
        schoolId: auditLog.schoolId,
        classId: auditLog.classId,
        record: auditLog,
      });
      if (!decAudit.allowed) return { ok: false, errorFa: decAudit.reasonFa };

      // Automatically sync corrected grade into gradebook_entries when objection is approved
      let updatedGradeEntry: GradebookEntry | null = null;
      if (params.nextStatus === 'principal_approved') {
        const existingEntry = dataset.gradebook_entries.find(
          (g) =>
            g.schoolId === resolvedSchoolId &&
            (g.id === updatedAppeal.gradeEntryId ||
              (g.studentId === updatedAppeal.studentId &&
                g.subject === updatedAppeal.subject &&
                g.jalaliMonth === updatedAppeal.jalaliMonth))
        );
        const nextNumeric =
          updatedAppeal.revisedScore !== undefined
            ? updatedAppeal.revisedScore
            : existingEntry?.numericScore;
        const nextDesc =
          updatedAppeal.revisedDescriptiveLevel ??
          (nextNumeric !== undefined ? scoreToDescriptiveLevel(nextNumeric) : existingEntry?.descriptiveLevel);

        const candidateEntry: GradebookEntry = existingEntry
          ? {
              ...existingEntry,
              numericScore: nextNumeric,
              descriptiveLevel: nextDesc,
              disciplinaryNote: `اصلاح نمره پس از بررسی اعتراض (${today})`,
              recordedBy: session.role,
              updatedAt: nowIso,
            }
          : {
              id: updatedAppeal.gradeEntryId,
              schoolId: resolvedSchoolId,
              studentId: updatedAppeal.studentId,
              classId: updatedAppeal.classId,
              subject: updatedAppeal.subject,
              jalaliMonth: updatedAppeal.jalaliMonth,
              jalaliDate: today,
              numericScore: nextNumeric,
              descriptiveLevel: nextDesc,
              disciplinaryNote: `اصلاح نمره پس از بررسی اعتراض (${today})`,
              recordedBy: session.role,
              updatedAt: nowIso,
            };

        const decGrade = authorizeMutation(authGuardContext, 'gradebook_entries', 'write', {
          schoolId: candidateEntry.schoolId,
          classId: candidateEntry.classId,
          record: candidateEntry,
        });
        if (!decGrade.allowed) return { ok: false, errorFa: decGrade.reasonFa };
        updatedGradeEntry = candidateEntry;
      }

      setDataset((prev) => {
        const nextAppeals = prev.grade_appeals.map((a) =>
          a.id === updatedAppeal.id ? updatedAppeal : a
        );
        const nextLogs = [auditLog, ...prev.sida_grade_audit_logs];
        let nextGrades = prev.gradebook_entries;
        if (updatedGradeEntry) {
          const exists = prev.gradebook_entries.some((g) => g.id === updatedGradeEntry!.id);
          nextGrades = exists
            ? prev.gradebook_entries.map((g) =>
                g.id === updatedGradeEntry!.id ? updatedGradeEntry! : g
              )
            : [updatedGradeEntry, ...prev.gradebook_entries];
        }
        return {
          ...prev,
          grade_appeals: nextAppeals,
          sida_grade_audit_logs: nextLogs,
          gradebook_entries: nextGrades,
        };
      });

      void sharedRepository.putItem('grade_appeals', updatedAppeal).catch(() => {});
      void sharedRepository.putItem('sida_grade_audit_logs', auditLog).catch(() => {});
      if (updatedGradeEntry) {
        void sharedRepository.putItem('gradebook_entries', updatedGradeEntry).catch(() => {});
      }

      return { ok: true };
    },
    [authGuardContext, dataset.grade_appeals, dataset.gradebook_entries, resolvedSchoolId, session]
  );

  const upsertInPersonExamHall = useCallback(
    (hall: InPersonExamHall): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'in_person_exam_halls', 'write', {
        schoolId: hall.schoolId,
        record: hall,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.in_person_exam_halls.some((h) => h.id === hall.id);
        return {
          ...prev,
          in_person_exam_halls: exists
            ? prev.in_person_exam_halls.map((h) => (h.id === hall.id ? hall : h))
            : [...prev.in_person_exam_halls, hall],
        };
      });
      void sharedRepository.putItem('in_person_exam_halls', hall).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteInPersonExamHall = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'in_person_exam_halls', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        in_person_exam_halls: prev.in_person_exam_halls.filter(
          (h) => !(h.id === id && h.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('in_person_exam_halls', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertInPersonExamSession = useCallback(
    (examSession: InPersonExamSession): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'in_person_exam_sessions', 'write', {
        schoolId: examSession.schoolId,
        record: examSession,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.in_person_exam_sessions.some((s) => s.id === examSession.id);
        return {
          ...prev,
          in_person_exam_sessions: exists
            ? prev.in_person_exam_sessions.map((s) => (s.id === examSession.id ? examSession : s))
            : [...prev.in_person_exam_sessions, examSession],
        };
      });
      void sharedRepository.putItem('in_person_exam_sessions', examSession).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteInPersonExamSession = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'in_person_exam_sessions', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        in_person_exam_sessions: prev.in_person_exam_sessions.filter(
          (s) => !(s.id === id && s.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository
        .deleteItem('in_person_exam_sessions', resolvedSchoolId, id)
        .catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertExamSeatingChart = useCallback(
    (chart: ExamSeatingChart): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'exam_seating_charts', 'write', {
        schoolId: chart.schoolId,
        record: chart,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.exam_seating_charts.some((c) => c.id === chart.id);
        return {
          ...prev,
          exam_seating_charts: exists
            ? prev.exam_seating_charts.map((c) => (c.id === chart.id ? chart : c))
            : [chart, ...prev.exam_seating_charts],
        };
      });
      void sharedRepository.putItem('exam_seating_charts', chart).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteExamSeatingChart = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'exam_seating_charts', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        exam_seating_charts: prev.exam_seating_charts.filter(
          (c) => !(c.id === id && c.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('exam_seating_charts', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertSidaSpeedEntryRecord = useCallback(
    (record: SidaSpeedEntryRecord): MutationResult => {
      const normalized: SidaSpeedEntryRecord = {
        ...record,
        schoolId: resolvedSchoolId,
      };
      const dec = authorizeMutation(authGuardContext, 'sida_speed_entry_ticks', 'write', {
        schoolId: normalized.schoolId,
        classId: normalized.classId,
        record: normalized,
      });
      if (!dec.allowed) return { ok: false, errorFa: dec.reasonFa };

      setDataset((prev) => {
        const exists = prev.sida_speed_entry_ticks.some((r) => r.id === normalized.id);
        return {
          ...prev,
          sida_speed_entry_ticks: exists
            ? prev.sida_speed_entry_ticks.map((r) => (r.id === normalized.id ? normalized : r))
            : [...prev.sida_speed_entry_ticks, normalized],
        };
      });
      void sharedRepository.putItem('sida_speed_entry_ticks', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertRemedialPlan = useCallback(
    (plan: RemedialPlanRecord): MutationResult => {
      const normalized: RemedialPlanRecord = {
        ...plan,
        schoolId: resolvedSchoolId,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'remedial_plans', 'write', {
        schoolId: normalized.schoolId,
        classId: normalized.classId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        remedial_plans: [
          ...prev.remedial_plans.filter((r) => r.id !== normalized.id),
          normalized,
        ],
      }));
      void sharedRepository.putItem('remedial_plans', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const deleteRemedialPlan = useCallback(
    (planId: string): MutationResult => {
      const existing = dataset.remedial_plans.find((r) => r.id === planId);
      const decision = authorizeMutation(authGuardContext, 'remedial_plans', 'delete', {
        schoolId: existing?.schoolId ?? resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        remedial_plans: prev.remedial_plans.filter((r) => r.id !== planId),
      }));
      void sharedRepository.deleteItem('remedial_plans', planId, resolvedSchoolId).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.remedial_plans, resolvedSchoolId]
  );

  const upsertTeacherDevCourse = useCallback(
    async (course: TeacherDevCourse, publishAllSchools = false): Promise<MutationResult> => {
      const nowIso = new Date().toISOString();
      const canPublishAll = publishAllSchools && roleDef.canPublishAllSchoolsCourses;
      if (publishAllSchools && !roleDef.canPublishAllSchoolsCourses) {
        return {
          ok: false,
          errorFa: 'انتشار همزمان دوره در هر ۳ مدرسه صرفاً توسط مدیر کل مجموعه مجاز است.',
        };
      }
      const nextScope: TeacherDevCourse['scope'] = canPublishAll ? 'all' : 'school';
      const groupKey = canPublishAll
        ? course.groupKey || `td-global-${Date.now().toString(36)}`
        : undefined;

      const targets: TeacherDevCourse[] = canPublishAll
        ? schools.map((sc) => {
            const existingLinked = dataset.td_courses.find(
              (existing) => existing.schoolId === sc.id && groupKey && existing.groupKey === groupKey
            );
            return {
              ...course,
              id:
                existingLinked?.id ??
                (sc.id === resolvedSchoolId ? course.id : `${sc.id}:tdc:${groupKey}`),
              schoolId: sc.id,
              scope: 'all',
              groupKey,
              updatedAt: nowIso,
            };
          })
        : [
            {
              ...course,
              schoolId: resolvedSchoolId,
              scope: nextScope,
              groupKey: course.scope === 'all' ? course.groupKey : undefined,
              updatedAt: nowIso,
            },
          ];

      for (const item of targets) {
        const decision = authorizeMutation(authGuardContext, 'td_courses', 'write', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      const targetIds = new Set(targets.map((t) => t.id));
      setDataset((prev) => ({
        ...prev,
        td_courses: [...prev.td_courses.filter((c) => !targetIds.has(c.id)), ...targets],
      }));
      await sharedRepository.putMany('td_courses', targets).catch(() => {});
      return { ok: true };
    },
    [
      authGuardContext,
      dataset.td_courses,
      resolvedSchoolId,
      roleDef.canPublishAllSchoolsCourses,
      schools,
    ]
  );

  const archiveTeacherDevCourse = useCallback(
    async (courseId: string, archiveAllLinked = false): Promise<MutationResult> => {
      const existing = dataset.td_courses.find((c) => c.id === courseId);
      if (!existing) return { ok: false, errorFa: 'دوره مورد نظر یافت نشد.' };
      const nextStatus: TeacherDevCourse['status'] =
        existing.status === 'active' ? 'archived' : 'active';
      const nowIso = new Date().toISOString();

      const canApplyAll =
        archiveAllLinked &&
        existing.scope === 'all' &&
        Boolean(existing.groupKey) &&
        roleDef.canPublishAllSchoolsCourses;

      const targets = canApplyAll
        ? dataset.td_courses
            .filter((c) => c.groupKey === existing.groupKey)
            .map((c) => ({ ...c, status: nextStatus, updatedAt: nowIso }))
        : [{ ...existing, status: nextStatus, updatedAt: nowIso }];

      for (const item of targets) {
        const decision = authorizeMutation(authGuardContext, 'td_courses', 'write', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      const targetIds = new Set(targets.map((t) => t.id));
      setDataset((prev) => ({
        ...prev,
        td_courses: [...prev.td_courses.filter((c) => !targetIds.has(c.id)), ...targets],
      }));
      await sharedRepository.putMany('td_courses', targets).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.td_courses, roleDef.canPublishAllSchoolsCourses]
  );

  const deleteTeacherDevCourse = useCallback(
    async (courseId: string, deleteAllLinked = false): Promise<MutationResult> => {
      const existing = dataset.td_courses.find((c) => c.id === courseId);
      if (!existing) return { ok: false, errorFa: 'دوره مورد نظر یافت نشد.' };

      const canApplyAll =
        deleteAllLinked &&
        existing.scope === 'all' &&
        Boolean(existing.groupKey) &&
        roleDef.canPublishAllSchoolsCourses;

      const targets = canApplyAll
        ? dataset.td_courses.filter((c) => c.groupKey === existing.groupKey)
        : [existing];

      for (const item of targets) {
        const decision = authorizeMutation(authGuardContext, 'td_courses', 'delete', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      const targetIds = new Set(targets.map((t) => t.id));
      setDataset((prev) => ({
        ...prev,
        td_courses: prev.td_courses.filter((c) => !targetIds.has(c.id)),
      }));
      for (const item of targets) {
        await sharedRepository.deleteItem('td_courses', item.schoolId, item.id).catch(() => {});
      }
      return { ok: true };
    },
    [authGuardContext, dataset.td_courses, roleDef.canPublishAllSchoolsCourses]
  );

  const completeTeacherDevChapter = useCallback(
    (courseId: string, chapterId: string): MutationResult => {
      if (!session || session.role !== 'teacher' || !linkedTeacher) {
        return {
          ok: false,
          errorFa: 'ثبت تکمیل مطالعه فصل‌ها صرفاً در حساب کاربری معلم انجام می‌شود.',
        };
      }
      const course = dataset.td_courses.find(
        (c) => c.id === courseId && c.schoolId === resolvedSchoolId && c.status === 'active'
      );
      if (!course) return { ok: false, errorFa: 'دوره فعال مورد نظر یافت نشد.' };
      if (!course.chapters.some((ch) => ch.id === chapterId)) {
        return { ok: false, errorFa: 'فصل انتخاب‌شده در این دوره یافت نشد.' };
      }

      const existing = dataset.td_progress.find(
        (p) =>
          p.schoolId === resolvedSchoolId &&
          p.courseId === courseId &&
          p.teacherId === linkedTeacher.id
      );
      const nextCompleted = Array.from(
        new Set([...(existing?.completedChapterIds ?? []), chapterId])
      );
      const nowIso = new Date().toISOString();
      const updated: TeacherDevProgress = {
        id: existing?.id ?? `${resolvedSchoolId}:tdprog:${courseId}:${linkedTeacher.id}`,
        schoolId: resolvedSchoolId,
        courseId,
        teacherId: linkedTeacher.id,
        completedChapterIds: nextCompleted,
        attempts: existing?.attempts ?? [],
        bestScorePercent: existing?.bestScorePercent,
        status: existing?.status === 'completed' ? 'completed' : 'in_progress',
        completedAtJalali: existing?.completedAtJalali,
        completedAtIso: existing?.completedAtIso,
        certificateId: existing?.certificateId,
        updatedAt: nowIso,
      };

      const decision = authorizeMutation(authGuardContext, 'td_progress', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        td_progress: [...prev.td_progress.filter((p) => p.id !== updated.id), updated],
      }));
      void sharedRepository.putItem('td_progress', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.td_courses, dataset.td_progress, linkedTeacher, resolvedSchoolId, session]
  );

  const submitTeacherDevQuizAttempt = useCallback(
    (params: {
      courseId: string;
      seed: string;
      answers: Record<string, string>;
    }): TeacherDevQuizSubmissionResult => {
      if (!session || session.role !== 'teacher' || !linkedTeacher) {
        return {
          ok: false,
          errorFa: 'شرکت در آزمون و صدور گواهینامه صرفاً در حساب کاربری معلم امکان‌پذیر است.',
        };
      }
      const course = dataset.td_courses.find(
        (c) => c.id === params.courseId && c.schoolId === resolvedSchoolId && c.status === 'active'
      );
      if (!course) return { ok: false, errorFa: 'دوره مورد نظر یافت نشد.' };

      const existing = dataset.td_progress.find(
        (p) =>
          p.schoolId === resolvedSchoolId &&
          p.courseId === course.id &&
          p.teacherId === linkedTeacher.id
      );

      if (existing?.status === 'completed') {
        return { ok: false, errorFa: 'شما پیش‌تر در این دوره قبول شده و گواهینامه دریافت کرده‌اید.' };
      }

      if (!isQuizUnlocked(course, existing)) {
        return {
          ok: false,
          errorFa: 'برای شرکت در آزمون پایانی، ابتدا باید مطالعه تمام فصل‌های دوره را تکمیل کنید.',
        };
      }

      const prevAttempts = existing?.attempts ?? [];
      if (prevAttempts.length >= course.maxAttempts) {
        return {
          ok: false,
          errorFa: 'سقف مجاز تعداد دفعات شرکت در آزمون این دوره به پایان رسیده است.',
        };
      }

      const grade = gradeTeacherQuizAttempt(course, params.answers);
      const todayJalali = getTodayJalali();
      const nowIso = new Date().toISOString();
      const attemptNumber = prevAttempts.length + 1;

      const attemptRecord: TeacherDevQuizAttempt = {
        attemptNumber,
        seed: params.seed,
        answers: { ...params.answers },
        correctCount: grade.correctCount,
        totalQuestions: grade.totalQuestions,
        scorePercent: grade.scorePercent,
        passed: grade.passed,
        submittedAtJalali: todayJalali,
        submittedAtIso: nowIso,
      };

      let issuedCertificate: TeacherDevCertificate | undefined;
      if (grade.passed) {
        const certId = `${resolvedSchoolId}:tdcert:${course.id}:${linkedTeacher.id}`;
        issuedCertificate = {
          id: certId,
          schoolId: resolvedSchoolId,
          courseId: course.id,
          teacherId: linkedTeacher.id,
          teacherName: linkedTeacher.fullName,
          courseTitle: course.title,
          contentType: course.contentType,
          requirement: course.requirement,
          inServiceHours: course.inServiceHours,
          scorePercent: grade.scorePercent,
          serialNumber: generateCertificateSerial({
            schoolId: resolvedSchoolId,
            teacherId: linkedTeacher.id,
            courseId: course.id,
            issuedDateJalali: todayJalali,
          }),
          issuedDateJalali: todayJalali,
          onTime: isOnTimeCompletion(todayJalali, course.deadlineJalali),
          createdAt: nowIso,
        };
        const certDecision = authorizeMutation(authGuardContext, 'td_certificates', 'write', {
          schoolId: issuedCertificate.schoolId,
          record: issuedCertificate,
        });
        if (!certDecision.allowed) return { ok: false, errorFa: certDecision.reasonFa };
      }

      const bestScore = Math.max(existing?.bestScorePercent ?? 0, grade.scorePercent);
      const updatedProgress: TeacherDevProgress = {
        id: existing?.id ?? `${resolvedSchoolId}:tdprog:${course.id}:${linkedTeacher.id}`,
        schoolId: resolvedSchoolId,
        courseId: course.id,
        teacherId: linkedTeacher.id,
        completedChapterIds: existing?.completedChapterIds ?? course.chapters.map((ch) => ch.id),
        attempts: [...prevAttempts, attemptRecord],
        bestScorePercent: bestScore,
        status: grade.passed ? 'completed' : 'quiz_failed',
        completedAtJalali: grade.passed ? todayJalali : existing?.completedAtJalali,
        completedAtIso: grade.passed ? nowIso : existing?.completedAtIso,
        certificateId: issuedCertificate?.id ?? existing?.certificateId,
        updatedAt: nowIso,
      };

      const progDecision = authorizeMutation(authGuardContext, 'td_progress', 'write', {
        schoolId: updatedProgress.schoolId,
        record: updatedProgress,
      });
      if (!progDecision.allowed) return { ok: false, errorFa: progDecision.reasonFa };

      const certToSave = issuedCertificate;
      setDataset((prev) => ({
        ...prev,
        td_progress: [...prev.td_progress.filter((p) => p.id !== updatedProgress.id), updatedProgress],
        td_certificates: certToSave
          ? [
              ...prev.td_certificates.filter((c) => c.id !== certToSave.id),
              certToSave,
            ]
          : prev.td_certificates,
      }));
      void sharedRepository.putItem('td_progress', updatedProgress).catch(() => {});
      if (certToSave) {
        void sharedRepository.putItem('td_certificates', certToSave).catch(() => {});
      }

      return {
        ok: true,
        scorePercent: grade.scorePercent,
        correctCount: grade.correctCount,
        totalQuestions: grade.totalQuestions,
        passed: grade.passed,
        certificate: issuedCertificate,
      };
    },
    [authGuardContext, dataset.td_courses, dataset.td_progress, linkedTeacher, resolvedSchoolId, session]
  );

  const saveTeacherDevPrivacySettings = useCallback(
    (rankingPrivacyMode: TeacherDevRankingPrivacyMode): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً ابتدا وارد حساب کاربری شوید.' };
      const updated: TeacherDevSchoolSettings = {
        id: `${resolvedSchoolId}:tdsettings`,
        schoolId: resolvedSchoolId,
        rankingPrivacyMode,
        updatedByName: session.displayName,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'td_school_settings', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        td_school_settings: [
          ...prev.td_school_settings.filter((s) => s.schoolId !== resolvedSchoolId),
          updated,
        ],
      }));
      void sharedRepository.putItem('td_school_settings', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, session]
  );

  const upsertMockExam = useCallback(
    async (exam: MockExam): Promise<MutationResult> => {
      const targetSchoolId = exam.scope === 'complex' ? GLOBAL_TENANT_ID : resolvedSchoolId;
      const normalized: MockExam = {
        ...exam,
        schoolId: targetSchoolId,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'mock_exams', 'write', {
        schoolId: targetSchoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.mock_exams.some((x) => x.id === normalized.id);
        return {
          ...prev,
          mock_exams: exists
            ? prev.mock_exams.map((x) => (x.id === normalized.id ? normalized : x))
            : [normalized, ...prev.mock_exams],
        };
      });
      await sharedRepository.putItem('mock_exams', normalized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const deleteMockExam = useCallback(
    async (examId: string): Promise<MutationResult> => {
      const existing = dataset.mock_exams.find((e) => e.id === examId);
      if (!existing) return { ok: false, errorFa: 'آزمون مورد نظر یافت نشد.' };
      const decision = authorizeMutation(authGuardContext, 'mock_exams', 'delete', {
        schoolId: existing.schoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        mock_exams: prev.mock_exams.filter((e) => e.id !== examId),
      }));
      await sharedRepository.deleteItem('mock_exams', existing.schoolId, examId);
      return { ok: true };
    },
    [dataset.mock_exams, authGuardContext]
  );

  const upsertMockExamAttempt = useCallback(
    async (attempt: MockExamAttempt): Promise<MutationResult> => {
      const normalized: MockExamAttempt = {
        ...attempt,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'mock_exam_attempts', 'write', {
        schoolId: normalized.schoolId,
        classId: normalized.classId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.mock_exam_attempts.some((a) => a.id === normalized.id);
        return {
          ...prev,
          mock_exam_attempts: exists
            ? prev.mock_exam_attempts.map((a) => (a.id === normalized.id ? normalized : a))
            : [normalized, ...prev.mock_exam_attempts],
        };
      });
      await sharedRepository.putItem('mock_exam_attempts', normalized);
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertMockExamAttemptsBatch = useCallback(
    async (attempts: MockExamAttempt[]): Promise<MutationResult> => {
      if (attempts.length === 0) return { ok: true };
      for (const att of attempts) {
        const decision = authorizeMutation(authGuardContext, 'mock_exam_attempts', 'write', {
          schoolId: att.schoolId,
          classId: att.classId,
          record: att,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }
      const nowIso = new Date().toISOString();
      const normalized = attempts.map((a) => ({ ...a, updatedAtIso: nowIso }));
      const byId = new Map(normalized.map((a) => [a.id, a]));
      setDataset((prev) => {
        const remaining = prev.mock_exam_attempts.filter((a) => !byId.has(a.id));
        return {
          ...prev,
          mock_exam_attempts: [...normalized, ...remaining],
        };
      });
      await sharedRepository.putMany('mock_exam_attempts', normalized);
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteMockExamAttempt = useCallback(
    async (attemptId: string, schoolId: string): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'mock_exam_attempts', 'delete', {
        schoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        mock_exam_attempts: prev.mock_exam_attempts.filter((a) => a.id !== attemptId),
      }));
      await sharedRepository.deleteItem('mock_exam_attempts', schoolId, attemptId);
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertSidaAppealWindow = useCallback(
    async (config: SidaAppealWindowConfig): Promise<MutationResult> => {
      const normalized: SidaAppealWindowConfig = {
        ...config,
        schoolId: resolvedSchoolId,
        complexId: config.complexId || activeSchool?.complexId || 'complex-1',
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'sida_appeal_windows', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.sida_appeal_windows.some((w) => w.id === normalized.id);
        return {
          ...prev,
          sida_appeal_windows: exists
            ? prev.sida_appeal_windows.map((w) => (w.id === normalized.id ? normalized : w))
            : [normalized, ...prev.sida_appeal_windows],
        };
      });
      await sharedRepository.putItem('sida_appeal_windows', normalized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, activeSchool?.complexId]
  );

  const upsertSidaRemedialGroup = useCallback(
    async (group: SidaRemedialGroupRecord): Promise<MutationResult> => {
      const normalized: SidaRemedialGroupRecord = {
        ...group,
        schoolId: resolvedSchoolId,
        complexId: group.complexId || activeSchool?.complexId || 'complex-1',
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'sida_remedial_groups', 'write', {
        schoolId: normalized.schoolId,
        classId: normalized.classId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.sida_remedial_groups.some((g) => g.id === normalized.id);
        return {
          ...prev,
          sida_remedial_groups: exists
            ? prev.sida_remedial_groups.map((g) => (g.id === normalized.id ? normalized : g))
            : [normalized, ...prev.sida_remedial_groups],
        };
      });
      await sharedRepository.putItem('sida_remedial_groups', normalized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, activeSchool?.complexId]
  );

  const deleteSidaRemedialGroup = useCallback(
    async (groupId: string): Promise<MutationResult> => {
      const existing = dataset.sida_remedial_groups.find((g) => g.id === groupId);
      if (!existing) return { ok: false, errorFa: 'گروه تقویتی مورد نظر یافت نشد.' };
      const decision = authorizeMutation(authGuardContext, 'sida_remedial_groups', 'delete', {
        schoolId: existing.schoolId,
        classId: existing.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        sida_remedial_groups: prev.sida_remedial_groups.filter((g) => g.id !== groupId),
      }));
      await sharedRepository.deleteItem('sida_remedial_groups', existing.schoolId, groupId);
      return { ok: true };
    },
    [dataset.sida_remedial_groups, authGuardContext]
  );

  const upsertSidaClassBalancingDraft = useCallback(
    async (draft: SidaClassBalancingDraft): Promise<MutationResult> => {
      const normalized: SidaClassBalancingDraft = {
        ...draft,
        schoolId: resolvedSchoolId,
        complexId: draft.complexId || activeSchool?.complexId || 'complex-1',
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(
        authGuardContext,
        'sida_class_balancing_drafts',
        'write',
        {
          schoolId: normalized.schoolId,
          record: normalized,
        }
      );
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.sida_class_balancing_drafts.some((d) => d.id === normalized.id);
        return {
          ...prev,
          sida_class_balancing_drafts: exists
            ? prev.sida_class_balancing_drafts.map((d) =>
                d.id === normalized.id ? normalized : d
              )
            : [normalized, ...prev.sida_class_balancing_drafts],
        };
      });
      await sharedRepository.putItem('sida_class_balancing_drafts', normalized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, activeSchool?.complexId]
  );

  const deleteSidaClassBalancingDraft = useCallback(
    async (draftId: string): Promise<MutationResult> => {
      const existing = dataset.sida_class_balancing_drafts.find((d) => d.id === draftId);
      if (!existing) return { ok: false, errorFa: 'پیش‌نویس کلاس‌بندی مورد نظر یافت نشد.' };
      const decision = authorizeMutation(
        authGuardContext,
        'sida_class_balancing_drafts',
        'delete',
        {
          schoolId: existing.schoolId,
          record: existing,
        }
      );
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        sida_class_balancing_drafts: prev.sida_class_balancing_drafts.filter(
          (d) => d.id !== draftId
        ),
      }));
      await sharedRepository.deleteItem('sida_class_balancing_drafts', existing.schoolId, draftId);
      return { ok: true };
    },
    [dataset.sida_class_balancing_drafts, authGuardContext]
  );

  const disciplineRecords = useMemo(
    () =>
      (dataset.discipline_records ?? [])
        .filter((r) => r.schoolId === resolvedSchoolId)
        .sort((a, b) => b.jalaliDate.localeCompare(a.jalaliDate)),
    [dataset.discipline_records, resolvedSchoolId]
  );

  const disciplinePledges = useMemo(
    () =>
      (dataset.discipline_pledges ?? [])
        .filter((p) => p.schoolId === resolvedSchoolId)
        .sort((a, b) => b.issuedAtJalali.localeCompare(a.issuedAtJalali)),
    [dataset.discipline_pledges, resolvedSchoolId]
  );

  const studentExitPasses = useMemo(
    () =>
      (dataset.student_exit_passes ?? [])
        .filter((p) => p.schoolId === resolvedSchoolId)
        .sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? '')),
    [dataset.student_exit_passes, resolvedSchoolId]
  );

  const staffLeaveRequests = useMemo(
    () =>
      (dataset.staff_leave_requests ?? [])
        .filter((r) => r.schoolId === resolvedSchoolId)
        .sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? '')),
    [dataset.staff_leave_requests, resolvedSchoolId]
  );

  const counselingSessions = useMemo(
    () =>
      (dataset.counseling_sessions ?? [])
        .filter((cs) => cs.schoolId === resolvedSchoolId)
        .sort((a, b) => b.jalaliDate.localeCompare(a.jalaliDate)),
    [dataset.counseling_sessions, resolvedSchoolId]
  );

  const counselingClinicalNotes = useMemo(() => {
    const access = canViewClinicalLayer1(
      activeRole,
      resolvedSchoolId,
      globalSystemConfig.counselingPrincipalAuditSchoolIds
    );
    if (!access.allowed) return [];
    return (dataset.counseling_clinical_notes ?? []).filter(
      (n) => n.schoolId === resolvedSchoolId
    );
  }, [
    activeRole,
    dataset.counseling_clinical_notes,
    globalSystemConfig.counselingPrincipalAuditSchoolIds,
    resolvedSchoolId,
  ]);

  const virtualClassSessions = useMemo(() => {
    const nativeSessions = (dataset.virtual_class_sessions ?? []).filter(
      (s) => s.schoolId === resolvedSchoolId
    );
    const nativeIds = new Set(nativeSessions.map((s) => s.id));
    const mapLegacyPlatform = (p: string): VirtualClassPlatform => {
      if (
        p === 'skyroom' ||
        p === 'adobe_connect' ||
        p === 'bigbluebutton' ||
        p === 'shad' ||
        p === 'google_meet'
      ) {
        return p;
      }
      return 'custom';
    };
    const parseMinutes = (hm: string): number => {
      const [hStr, mStr] = (hm || '').split(':');
      const h = Number(hStr);
      const m = Number(mStr);
      return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
    };
    const bridgedLegacy: VirtualClassSession[] = (dataset.online_class_sessions ?? [])
      .filter((os) => os.schoolId === resolvedSchoolId && !nativeIds.has(os.id))
      .map((os) => {
        const diff = parseMinutes(os.endTime) - parseMinutes(os.startTime);
        const durationMinutes = diff >= 15 && diff <= 240 ? diff : 45;
        return {
          id: os.id,
          complexId: activeSchool.complexId || 'complex-1',
          schoolId: os.schoolId,
          academicYearId: activeSchool.academicYear || '1405-1406',
          title: os.title,
          classId: os.classId,
          subject: os.subject,
          teacherId: os.teacherId,
          teacherName: os.teacherName,
          platform: mapLegacyPlatform(os.platform),
          joinUrl: os.joinUrl,
          jalaliDate: os.jalaliDate,
          startTimeHm: os.startTime || '10:00',
          durationMinutes,
          description: os.description || os.postSessionNote,
          recordingUrl: os.recordingUrl,
          recordingTitle: os.recordingUrl ? `فیلم ضبط‌شده: ${os.title}` : undefined,
          createdAtIso: os.createdAt,
          updatedAtIso: os.updatedAt,
        };
      });

    return [...nativeSessions, ...bridgedLegacy].sort((a, b) => {
      const dCmp = b.jalaliDate.localeCompare(a.jalaliDate);
      if (dCmp !== 0) return dCmp;
      return b.startTimeHm.localeCompare(a.startTimeHm);
    });
  }, [
    dataset.virtual_class_sessions,
    dataset.online_class_sessions,
    resolvedSchoolId,
    activeSchool.complexId,
    activeSchool.academicYear,
  ]);

  const virtualClassAttendance = useMemo(() => {
    const nativeAtt = (dataset.virtual_class_attendance ?? []).filter(
      (a) => a.schoolId === resolvedSchoolId
    );
    const nativeKeys = new Set(nativeAtt.map((a) => `${a.sessionId}:${a.studentId}`));
    const studentNameById = new Map(
      dataset.students
        .filter((s) => s.schoolId === resolvedSchoolId)
        .map((s) => [s.id, s.fullName])
    );

    const bridgedLegacyAtt: VirtualClassAttendance[] = (dataset.online_class_attendance ?? [])
      .filter(
        (a) =>
          a.schoolId === resolvedSchoolId &&
          !nativeKeys.has(`${a.sessionId}:${a.studentId}`)
      )
      .map((a) => ({
        id: `vcatt-${a.sessionId}-${a.studentId}`,
        complexId: activeSchool.complexId || 'complex-1',
        schoolId: a.schoolId,
        academicYearId: activeSchool.academicYear || '1405-1406',
        sessionId: a.sessionId,
        classId: a.classId,
        studentId: a.studentId,
        studentName: studentNameById.get(a.studentId) ?? 'دانش‌آموز',
        joinedAtIso: a.updatedAt || '',
        joinedAtJalali: a.joinedAtJalali ?? '',
        joinedAtTimeHm: a.joinedAtTime ?? '',
        status: a.status,
        source: a.joinedViaLink ? 'auto_join' : 'teacher_override',
        teacherNote: a.note,
        createdAtIso: a.updatedAt,
        updatedAtIso: a.updatedAt,
      }));

    return [...nativeAtt, ...bridgedLegacyAtt];
  }, [
    dataset.virtual_class_attendance,
    dataset.online_class_attendance,
    dataset.students,
    resolvedSchoolId,
    activeSchool.complexId,
    activeSchool.academicYear,
  ]);

  const upsertDisciplineRecord = useCallback(
    async (raw: DisciplineRecord): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const record: DisciplineRecord = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        title: sanitizeText(raw.title, 180),
        category: sanitizeText(raw.category, 100),
        description: sanitizeText(raw.description, 1000),
        pointsDelta: Math.max(0.25, Math.min(20, Number(raw.pointsDelta) || 0.5)),
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('discipline_records', record);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره مورد انضباطی.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteDisciplineRecord = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('discipline_records', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const upsertDisciplinePledge = useCallback(
    async (raw: DisciplinePledge): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const pledge: DisciplinePledge = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        title: sanitizeText(raw.title, 180),
        bodyText: sanitizeText(raw.bodyText, 3000),
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('discipline_pledges', pledge);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در صدور تعهدنامه.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteDisciplinePledge = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('discipline_pledges', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال تعهدنامه به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const signDisciplinePledge = useCallback(
    async (
      pledgeId: string,
      mode: 'signed_digital' | 'signed_in_person',
      note?: string
    ): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const existing = disciplinePledges.find((p) => p.id === pledgeId);
      if (!existing) return { ok: false, errorFa: 'تعهدنامه مورد نظر یافت نشد.' };
      const nowIso = new Date().toISOString();
      const todayJalali = getTodayJalali();
      const updated: DisciplinePledge = {
        ...existing,
        status: mode,
        parentSignedAtJalali: todayJalali,
        parentSignedAtIso: nowIso,
        parentSignedByName: session.displayName,
        parentSignatureNote: note ? sanitizeText(note, 500) : existing.parentSignatureNote,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('discipline_pledges', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'discipline_pledge_signed',
          schoolId: resolvedSchoolId,
          complexId: activeSchool.complexId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `ثبت ${mode === 'signed_digital' ? 'تایید دیجیتال ولی' : 'امضای حضوری'} برای تعهدنامه «${existing.title}»`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت امضای تعهدنامه.' };
      }
    },
    [session, disciplinePledges, resolvedSchoolId, activeSchool.complexId, logSecurityEvent]
  );

  const upsertStudentExitPass = useCallback(
    async (raw: StudentExitPass): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const pass: StudentExitPass = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        pickupPersonName: sanitizeText(raw.pickupPersonName, 120),
        reasonDetail: raw.reasonDetail ? sanitizeText(raw.reasonDetail, 500) : undefined,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('student_exit_passes', pass);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت برگه خروج.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteStudentExitPass = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('student_exit_passes', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const updateStudentExitStatus = useCallback(
    async (
      passId: string,
      nextStatus: StudentExitPass['status'],
      note?: string
    ): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const existing = studentExitPasses.find((p) => p.id === passId);
      if (!existing) return { ok: false, errorFa: 'برگه خروج مورد نظر یافت نشد.' };
      const now = new Date();
      const nowIso = now.toISOString();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const updated: StudentExitPass = {
        ...existing,
        status: nextStatus,
        approvedByName:
          nextStatus === 'approved' || nextStatus === 'exited'
            ? existing.approvedByName ?? session.displayName
            : existing.approvedByName,
        actualExitTimeHm: nextStatus === 'exited' ? timeHm : existing.actualExitTimeHm,
        actualExitAtIso: nextStatus === 'exited' ? nowIso : existing.actualExitAtIso,
        actualReturnTimeHm: nextStatus === 'returned' ? timeHm : existing.actualReturnTimeHm,
        actualReturnAtIso: nextStatus === 'returned' ? nowIso : existing.actualReturnAtIso,
        securityGuardNote: note ? sanitizeText(note, 300) : existing.securityGuardNote,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('student_exit_passes', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        if (nextStatus === 'exited' || nextStatus === 'returned') {
          const stName =
            dataset.students.find((s) => s.id === existing.studentId)?.fullName ?? existing.studentId;
          logSecurityEvent({
            eventType: 'student_exit_logged',
            schoolId: resolvedSchoolId,
            complexId: activeSchool.complexId,
            username: session.username,
            displayName: session.displayName,
            role: session.role,
            detailsFa:
              nextStatus === 'exited'
                ? `ثبت خروج نهایی دانش‌آموز «${stName}» (کد ${existing.trackingCode}) در ساعت ${timeHm} تحویل به ${existing.pickupPersonName}`
                : `ثبت بازگشت دانش‌آموز «${stName}» (کد ${existing.trackingCode}) به مدرسه در ساعت ${timeHm}`,
          });
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در به‌روزرسانی وضعیت خروج.' };
      }
    },
    [session, studentExitPasses, dataset.students, resolvedSchoolId, activeSchool.complexId, logSecurityEvent]
  );

  const upsertStaffLeaveRequest = useCallback(
    async (raw: StaffLeaveRequest): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const req: StaffLeaveRequest = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        reason: sanitizeText(raw.reason, 600),
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('staff_leave_requests', req);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت درخواست مرخصی.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteStaffLeaveRequest = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('staff_leave_requests', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const reviewStaffLeaveRequest = useCallback(
    async (
      reqId: string,
      decision: 'approved' | 'rejected',
      note?: string
    ): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const existing = staffLeaveRequests.find((r) => r.id === reqId);
      if (!existing) return { ok: false, errorFa: 'درخواست مرخصی یافت نشد.' };
      const nowIso = new Date().toISOString();
      const updated: StaffLeaveRequest = {
        ...existing,
        status: decision,
        reviewedByName: session.displayName,
        reviewedAtJalali: getTodayJalali(),
        principalReviewNote: note ? sanitizeText(note, 500) : existing.principalReviewNote,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('staff_leave_requests', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در بررسی درخواست مرخصی.' };
      }
    },
    [session, staffLeaveRequests]
  );

  const upsertCounselingSession = useCallback(
    async (raw: CounselingSession): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const rec: CounselingSession = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        referralReason: raw.referralReason ? sanitizeText(raw.referralReason, 600) : undefined,
        sharedAdviceText: raw.sharedAdviceText ? sanitizeText(raw.sharedAdviceText, 2000) : undefined,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('counseling_sessions', rec);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره نوبت مشاوره.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteCounselingSession = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('counseling_sessions', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال نوبت به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const upsertCounselingClinicalNote = useCallback(
    async (raw: CounselingClinicalNote): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      if (activeRole !== 'counselor' && activeRole !== 'super_admin') {
        return {
          ok: false,
          errorFa: 'ثبت یا ویرایش یادداشت‌های بالینی محرمانه صرفاً در انحصار مشاور مدرسه است.',
        };
      }
      const nowIso = new Date().toISOString();
      const note: CounselingClinicalNote = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        clinicalSummary: sanitizeText(raw.clinicalSummary, 3500),
        privateActionPlan: raw.privateActionPlan ? sanitizeText(raw.privateActionPlan, 1500) : undefined,
        lastUpdatedAtJalali: getTodayJalali(),
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('counseling_clinical_notes', note);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        const stName =
          dataset.students.find((s) => s.id === note.studentId)?.fullName ?? note.studentId;
        logSecurityEvent({
          eventType: 'counseling_clinical_edited',
          schoolId: resolvedSchoolId,
          complexId: activeSchool.complexId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `ثبت/ویرایش یادداشت بالینی لایه محرمانه برای دانش‌آموز «${stName}» (جلسه ${note.sessionId.slice(-6)})`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره یادداشت بالینی.' };
      }
    },
    [session, activeRole, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId, dataset.students, logSecurityEvent]
  );

  const logCounselingClinicalViewed = useCallback(
    (params: { sessionId: string; studentName: string; auditReasonFa?: string }) => {
      if (!session) return;
      logSecurityEvent({
        eventType: 'counseling_clinical_viewed',
        schoolId: resolvedSchoolId,
        complexId: activeSchool.complexId,
        username: session.username,
        displayName: session.displayName,
        role: session.role,
        detailsFa: params.auditReasonFa
          ? `مشاهده ممیزی‌شده یادداشت محرمانه بالینی «${params.studentName}» — علت اعلام‌شده: ${sanitizeText(params.auditReasonFa, 240)}`
          : `مشاهده یادداشت بالینی لایه محرمانه «${params.studentName}» (جلسه ${params.sessionId.slice(-6)})`,
      });
    },
    [session, resolvedSchoolId, activeSchool.complexId, logSecurityEvent]
  );

  const togglePrincipalCounselingAuditAccess = useCallback(
    async (targetSchoolId: string, enabled: boolean): Promise<MutationResult> => {
      if (!session || session.role !== 'super_admin') {
        return {
          ok: false,
          errorFa: 'اعطا یا لغو دسترسی ویژه ممیزی مشاوره برای مدیر مدرسه صرفاً در اختیار راهبر ارشد سامانه است.',
        };
      }
      const existingList = new Set(globalSystemConfig.counselingPrincipalAuditSchoolIds ?? []);
      if (enabled) existingList.add(targetSchoolId);
      else existingList.delete(targetSchoolId);

      const updatedConfig: GlobalSystemConfig = {
        ...globalSystemConfig,
        counselingPrincipalAuditSchoolIds: Array.from(existingList),
        updatedAt: new Date().toISOString(),
        updatedByName: session.displayName,
      };
      try {
        await sharedRepository.putItem('global_system_configs', updatedConfig);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        const targetSchoolName =
          dataset.schools.find((s) => s.id === targetSchoolId)?.name ?? targetSchoolId;
        logSecurityEvent({
          eventType: 'counseling_audit_access_toggled',
          schoolId: targetSchoolId,
          complexId: activeSchool.complexId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `${enabled ? 'فعال‌سازی' : 'لغو'} دسترسی ویژه ممیزی (فقط‌خواندنی) لایه محرمانه مشاوره برای مدیر «${targetSchoolName}»`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در به‌روزرسانی دسترسی امنیتی.' };
      }
    },
    [session, globalSystemConfig, dataset.schools, activeSchool.complexId, logSecurityEvent]
  );

  const upsertVirtualClassSession = useCallback(
    async (raw: VirtualClassSession): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      const nowIso = new Date().toISOString();
      const sess: VirtualClassSession = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: raw.academicYearId || activeSchool.academicYear || '1405-1406',
        title: sanitizeText(raw.title, 180),
        subject: sanitizeText(raw.subject, 100),
        description: raw.description ? sanitizeText(raw.description, 800) : undefined,
        recordingTitle: raw.recordingTitle ? sanitizeText(raw.recordingTitle, 180) : undefined,
        handoutTitle: raw.handoutTitle ? sanitizeText(raw.handoutTitle, 180) : undefined,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('virtual_class_sessions', sess);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره جلسه کلاس مجازی.' };
      }
    },
    [session, activeSchool.complexId, activeSchool.academicYear, resolvedSchoolId]
  );

  const softDeleteVirtualClassSession = useCallback(
    async (id: string): Promise<MutationResult> => {
      try {
        await sharedRepository.deleteItem('virtual_class_sessions', resolvedSchoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال جلسه به سطل بازیابی.' };
      }
    },
    [resolvedSchoolId, refreshSoftDeletedItems]
  );

  const recordVirtualClassJoinAttendance = useCallback(
    async (sessionId: string): Promise<MutationResult> => {
      if (!session || !linkedStudent) {
        return { ok: false, errorFa: 'ثبت حضور خودکار صرفاً برای حساب دانش‌آموز متصل انجام می‌شود.' };
      }
      const targetSession = virtualClassSessions.find((s) => s.id === sessionId);
      if (!targetSession) return { ok: false, errorFa: 'جلسه کلاس مجازی یافت نشد.' };

      const existing = virtualClassAttendance.find(
        (a) => a.sessionId === sessionId && a.studentId === linkedStudent.id
      );
      // Never allow student click-to-join to overwrite a teacher's manual override status
      if (existing?.source === 'teacher_override') {
        return { ok: true };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const record: VirtualClassAttendance = {
        id: existing?.id || `vcatt-${sessionId}-${linkedStudent.id}`,
        complexId: activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: activeSchool.academicYear || '1405-1406',
        sessionId,
        classId: targetSession.classId,
        studentId: linkedStudent.id,
        studentName: linkedStudent.fullName,
        joinedAtIso: existing?.joinedAtIso || nowIso,
        joinedAtJalali: existing?.joinedAtJalali || getTodayJalali(),
        joinedAtTimeHm: existing?.joinedAtTimeHm || timeHm,
        status: 'present',
        source: 'auto_join',
        createdAtIso: existing?.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      const decision = authorizeMutation(authGuardContext, 'virtual_class_attendance', 'write', {
        schoolId: resolvedSchoolId,
        classId: targetSession.classId,
        record,
      });
      if (!decision.allowed) {
        return { ok: false, errorFa: decision.reasonFa };
      }
      try {
        await sharedRepository.putItem('virtual_class_attendance', record);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت حضور کلاس مجازی.' };
      }
    },
    [
      session,
      linkedStudent,
      virtualClassSessions,
      virtualClassAttendance,
      activeSchool.complexId,
      activeSchool.academicYear,
      resolvedSchoolId,
      authGuardContext,
    ]
  );

  const upsertVirtualClassAttendanceOverride = useCallback(
    async (input: {
      sessionId: string;
      studentId: string;
      status: VirtualClassAttendanceStatus;
      teacherNote?: string;
    }): Promise<MutationResult> => {
      if (!session) {
        return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      }
      const targetSession = virtualClassSessions.find((s) => s.id === input.sessionId);
      if (!targetSession) {
        return { ok: false, errorFa: 'جلسه کلاس مجازی یافت نشد.' };
      }
      const targetStudent = students.find(
        (s) => s.id === input.studentId && s.schoolId === resolvedSchoolId
      );
      if (!targetStudent) {
        return { ok: false, errorFa: 'دانش‌آموز انتخاب‌شده در این مدرسه یافت نشد.' };
      }

      const existing = virtualClassAttendance.find(
        (a) => a.sessionId === input.sessionId && a.studentId === input.studentId
      );
      const nowIso = new Date().toISOString();
      const cleanedNote =
        input.teacherNote !== undefined
          ? sanitizeText(input.teacherNote, 240)
          : existing?.teacherNote ?? '';

      const record: VirtualClassAttendance = {
        id: existing?.id || `vcatt-${input.sessionId}-${input.studentId}`,
        complexId: activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: activeSchool.academicYear || '1405-1406',
        sessionId: input.sessionId,
        classId: targetSession.classId,
        studentId: targetStudent.id,
        studentName: targetStudent.fullName,
        // Preserve original auto-join timestamp if the student had clicked Join
        joinedAtIso: existing?.joinedAtIso ?? '',
        joinedAtJalali: existing?.joinedAtJalali ?? '',
        joinedAtTimeHm: existing?.joinedAtTimeHm ?? '',
        status: input.status,
        source: 'teacher_override',
        teacherNote: cleanedNote || undefined,
        overrideByUserId: session.userId,
        overrideByName: session.displayName,
        overrideAtIso: nowIso,
        createdAtIso: existing?.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };

      const decision = authorizeMutation(authGuardContext, 'virtual_class_attendance', 'write', {
        schoolId: resolvedSchoolId,
        classId: targetSession.classId,
        record,
      });
      if (!decision.allowed) {
        return { ok: false, errorFa: decision.reasonFa };
      }

      try {
        await sharedRepository.putItem('virtual_class_attendance', record);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ثبت ویرایش حضور و غیاب کلاس مجازی.',
        };
      }
    },
    [
      session,
      virtualClassSessions,
      students,
      resolvedSchoolId,
      virtualClassAttendance,
      activeSchool.complexId,
      activeSchool.academicYear,
      authGuardContext,
    ]
  );

  const value = useMemo<AcademicDataSliceValue>(
    () => ({
      schedules,
      studentAttendance,
      staffAttendance,
      substitutions,
      dailyLogs,
      curriculumTopics,
      mediaResources,
      gradebookEntries,
      lessonPlans,
      gradebookWeights,
      gradeAppeals,
      homeworkAssignments,
      homeworkSubmissions,
      studentRewards,
      questionBank,
      examQuestionBasket,
      flippedLessons,
      flippedTelemetry,
      flippedQuestions,
      onlineClassSessions,
      onlineClassAttendance,
      onlineExams,
      onlineExamSubmissions,
      student360Signals,
      sidaGradeAuditLogs,
      inPersonExamHalls,
      inPersonExamSessions,
      examSeatingCharts,
      sidaSpeedEntryTicks,
      remedialPlans,
      tdCourses,
      tdProgress,
      tdCertificates,
      tdSchoolSettings,
      tdLeaderboard,
      complexPhase7Dataset,
      upsertStudentAttendance,
      upsertStaffAttendance,
      upsertSubstitution,
      deleteSubstitution,
      addDailyLog,
      deleteDailyLog,
      upsertScheduleSlot,
      deleteScheduleSlot,
      upsertCurriculumTopic,
      toggleCurriculumClassCompletion,
      deleteCurriculumTopic,
      addMediaResource,
      deleteMediaResource,
      upsertGradebookEntry,
      upsertLessonPlan,
      deleteLessonPlan,
      upsertGradebookWeights,
      upsertGradeAppeal,
      upsertHomeworkAssignment,
      deleteHomeworkAssignment,
      upsertHomeworkSubmission,
      addStudentReward,
      deleteStudentReward,
      upsertQuestionItem,
      deleteQuestionItem,
      addToExamBasket,
      removeFromExamBasket,
      clearExamBasket,
      upsertFlippedLesson,
      deleteFlippedLesson,
      upsertFlippedTelemetry,
      addFlippedQuestion,
      replyFlippedQuestion,
      recordFlippedMicroQuizOutcome,
      upsertOnlineClassSession,
      deleteOnlineClassSession,
      upsertOnlineClassAttendance,
      upsertOnlineExam,
      deleteOnlineExam,
      upsertOnlineExamSubmission,
      syncExamGradesToGradebook,
      upsertStudent360Signal,
      resolveSidaGradeAppeal,
      upsertInPersonExamHall,
      deleteInPersonExamHall,
      upsertInPersonExamSession,
      deleteInPersonExamSession,
      upsertExamSeatingChart,
      deleteExamSeatingChart,
      upsertSidaSpeedEntryRecord,
      upsertRemedialPlan,
      deleteRemedialPlan,
      upsertTeacherDevCourse,
      archiveTeacherDevCourse,
      deleteTeacherDevCourse,
      completeTeacherDevChapter,
      submitTeacherDevQuizAttempt,
      saveTeacherDevPrivacySettings,
      mockExams,
      mockExamAttempts,
      allMockExamsForSchool,
      allMockAttemptsForComplex,
      upsertMockExam,
      deleteMockExam,
      upsertMockExamAttempt,
      upsertMockExamAttemptsBatch,
      deleteMockExamAttempt,
      sidaAppealWindows,
      sidaRemedialGroups,
      sidaClassBalancingDrafts,
      sidaAnalyticsGrades,
      upsertSidaAppealWindow,
      upsertSidaRemedialGroup,
      deleteSidaRemedialGroup,
      upsertSidaClassBalancingDraft,
      deleteSidaClassBalancingDraft,
      disciplineRecords,
      disciplinePledges,
      studentExitPasses,
      staffLeaveRequests,
      counselingSessions,
      counselingClinicalNotes,
      virtualClassSessions,
      virtualClassAttendance,
      upsertDisciplineRecord,
      softDeleteDisciplineRecord,
      upsertDisciplinePledge,
      softDeleteDisciplinePledge,
      signDisciplinePledge,
      upsertStudentExitPass,
      softDeleteStudentExitPass,
      updateStudentExitStatus,
      upsertStaffLeaveRequest,
      softDeleteStaffLeaveRequest,
      reviewStaffLeaveRequest,
      upsertCounselingSession,
      softDeleteCounselingSession,
      upsertCounselingClinicalNote,
      logCounselingClinicalViewed,
      togglePrincipalCounselingAuditAccess,
      upsertVirtualClassSession,
      softDeleteVirtualClassSession,
      recordVirtualClassJoinAttendance,
      upsertVirtualClassAttendanceOverride,
    }),
    [
      schedules,
      studentAttendance,
      staffAttendance,
      substitutions,
      dailyLogs,
      curriculumTopics,
      mediaResources,
      gradebookEntries,
      lessonPlans,
      gradebookWeights,
      gradeAppeals,
      homeworkAssignments,
      homeworkSubmissions,
      studentRewards,
      questionBank,
      examQuestionBasket,
      flippedLessons,
      flippedTelemetry,
      flippedQuestions,
      onlineClassSessions,
      onlineClassAttendance,
      onlineExams,
      onlineExamSubmissions,
      student360Signals,
      sidaGradeAuditLogs,
      inPersonExamHalls,
      inPersonExamSessions,
      examSeatingCharts,
      sidaSpeedEntryTicks,
      remedialPlans,
      tdCourses,
      tdProgress,
      tdCertificates,
      tdSchoolSettings,
      tdLeaderboard,
      complexPhase7Dataset,
      upsertStudentAttendance,
      upsertStaffAttendance,
      upsertSubstitution,
      deleteSubstitution,
      addDailyLog,
      deleteDailyLog,
      upsertScheduleSlot,
      deleteScheduleSlot,
      upsertCurriculumTopic,
      toggleCurriculumClassCompletion,
      deleteCurriculumTopic,
      addMediaResource,
      deleteMediaResource,
      upsertGradebookEntry,
      upsertLessonPlan,
      deleteLessonPlan,
      upsertGradebookWeights,
      upsertGradeAppeal,
      upsertHomeworkAssignment,
      deleteHomeworkAssignment,
      upsertHomeworkSubmission,
      addStudentReward,
      deleteStudentReward,
      upsertQuestionItem,
      deleteQuestionItem,
      addToExamBasket,
      removeFromExamBasket,
      clearExamBasket,
      upsertFlippedLesson,
      deleteFlippedLesson,
      upsertFlippedTelemetry,
      addFlippedQuestion,
      replyFlippedQuestion,
      recordFlippedMicroQuizOutcome,
      upsertOnlineClassSession,
      deleteOnlineClassSession,
      upsertOnlineClassAttendance,
      upsertOnlineExam,
      deleteOnlineExam,
      upsertOnlineExamSubmission,
      syncExamGradesToGradebook,
      upsertStudent360Signal,
      resolveSidaGradeAppeal,
      upsertInPersonExamHall,
      deleteInPersonExamHall,
      upsertInPersonExamSession,
      deleteInPersonExamSession,
      upsertExamSeatingChart,
      deleteExamSeatingChart,
      upsertSidaSpeedEntryRecord,
      upsertRemedialPlan,
      deleteRemedialPlan,
      upsertTeacherDevCourse,
      archiveTeacherDevCourse,
      deleteTeacherDevCourse,
      completeTeacherDevChapter,
      submitTeacherDevQuizAttempt,
      saveTeacherDevPrivacySettings,
      mockExams,
      mockExamAttempts,
      allMockExamsForSchool,
      allMockAttemptsForComplex,
      upsertMockExam,
      deleteMockExam,
      upsertMockExamAttempt,
      upsertMockExamAttemptsBatch,
      deleteMockExamAttempt,
      sidaAppealWindows,
      sidaRemedialGroups,
      sidaClassBalancingDrafts,
      sidaAnalyticsGrades,
      upsertSidaAppealWindow,
      upsertSidaRemedialGroup,
      deleteSidaRemedialGroup,
      upsertSidaClassBalancingDraft,
      deleteSidaClassBalancingDraft,
      disciplineRecords,
      disciplinePledges,
      studentExitPasses,
      staffLeaveRequests,
      counselingSessions,
      counselingClinicalNotes,
      virtualClassSessions,
      virtualClassAttendance,
      upsertDisciplineRecord,
      softDeleteDisciplineRecord,
      upsertDisciplinePledge,
      softDeleteDisciplinePledge,
      signDisciplinePledge,
      upsertStudentExitPass,
      softDeleteStudentExitPass,
      updateStudentExitStatus,
      upsertStaffLeaveRequest,
      softDeleteStaffLeaveRequest,
      reviewStaffLeaveRequest,
      upsertCounselingSession,
      softDeleteCounselingSession,
      upsertCounselingClinicalNote,
      logCounselingClinicalViewed,
      togglePrincipalCounselingAuditAccess,
      upsertVirtualClassSession,
      softDeleteVirtualClassSession,
      recordVirtualClassJoinAttendance,
      upsertVirtualClassAttendanceOverride,
    ]
  );

  return <AcademicDataContext.Provider value={value}>{children}</AcademicDataContext.Provider>;
};

export function useAcademicData(): AcademicDataSliceValue {
  const ctx = useContext(AcademicDataContext);
  if (!ctx) {
    throw new Error('useAcademicData must be used inside AcademicDataProvider');
  }
  return ctx;
}
