// Lightweight zero-seed-dependency constants, types, and empty dataset factory.
// Importing from this module NEVER pulls seedData.ts or phase*SeedData.ts into the initial JS bundle.
import type {
  AcademicYear,
  AnonymousSurvey,
  Applicant,
  AppointmentSlot,
  ChatOutboxItem,
  ClassChatDraftItem,
  ClassChatMessage,
  ClassChatRoomConfig,
  ClassRoom,
  ClinicVisitRecord,
  CounselingClinicalNote,
  CounselingSession,
  CurriculumTopic,
  DailyLogEntry,
  DisciplinePledge,
  DisciplineRecord,
  EducationalComplex,
  ElectronicForm,
  ElectronicFormResponse,
  ExamBasketItem,
  ExamSeatingChart,
  FinanceExpenseRecord,
  FinanceFeePlan,
  FinancePaymentRecord,
  FinanceStudentLedger,
  FlippedTimestampQuestion,
  FlippedVideoLesson,
  FlippedVideoTelemetry,
  GlobalSystemConfig,
  GradeAppeal,
  GradeCapacity,
  GradebookEntry,
  GradebookWeightConfig,
  HealthScreeningRecord,
  HomeworkAssignment,
  HomeworkSubmission,
  ImportMappingTemplate,
  InPersonExamHall,
  InPersonExamSession,
  LessonPlanRecord,
  ManagedAdminAccount,
  MediaResource,
  MockExam,
  MockExamAttempt,
  NotificationReadReceipt,
  NotificationTemplate,
  OfficeLetter,
  OnlineClassAttendanceRecord,
  OnlineClassSession,
  OnlineExam,
  OnlineExamSubmission,
  ParentStaffMessage,
  PublicPortalConfig,
  PublicPortalHonor,
  PublicPortalNews,
  PublicPreRegRequest,
  QuestionBankItem,
  RecoverySnapshotRecord,
  RemedialPlanRecord,
  RoleGovernanceConfig,
  ScheduleSlot,
  School,
  SchoolAnnouncement,
  SchoolBrandingConfig,
  SchoolPluginState,
  SecurityAuditLogEntry,
  SidaAnalyticsGradeRecord,
  SidaAppealWindowConfig,
  SidaClassBalancingDraft,
  SidaGradeAuditLog,
  SidaRemedialGroupRecord,
  SidaSpeedEntryRecord,
  SmartContentArchiveItem,
  StaffAttendanceRecord,
  StaffElectronicProfile,
  StaffLeaveRequest,
  Student,
  Student360Signal,
  StudentAttendanceRecord,
  StudentElectronicProfile,
  StudentExitPass,
  StudentHealthProfile,
  StudentReward,
  StudentTransferLog,
  SubstitutionRecord,
  SuperAdminAuditEntry,
  SurveyAnonymousResponse,
  SurveyParticipationReceipt,
  Teacher,
  TeacherDevCertificate,
  TeacherDevCourse,
  TeacherDevProgress,
  TeacherDevSchoolSettings,
  TuitionCheck,
  UserAppearancePreference,
  VirtualClassAttendance,
  VirtualClassSession,
} from '../../types/domain';

export interface SeedDataset {
  schools: School[];
  classes: ClassRoom[];
  students: Student[];
  teachers: Teacher[];
  schedules: ScheduleSlot[];
  student_attendance: StudentAttendanceRecord[];
  staff_attendance: StaffAttendanceRecord[];
  substitutions: SubstitutionRecord[];
  daily_logs: DailyLogEntry[];
  school_plugin_states: SchoolPluginState[];
  curriculum_topics: CurriculumTopic[];
  media_resources: MediaResource[];
  chat_outbox: ChatOutboxItem[];
  gradebook_entries: GradebookEntry[];
  lesson_plans: LessonPlanRecord[];
  gradebook_weights: GradebookWeightConfig[];
  grade_appeals: GradeAppeal[];
  homework_assignments: HomeworkAssignment[];
  homework_submissions: HomeworkSubmission[];
  student_rewards: StudentReward[];
  question_bank: QuestionBankItem[];
  class_chat_draft_queue: ClassChatDraftItem[];
  exam_question_basket: ExamBasketItem[];
  flipped_lessons: FlippedVideoLesson[];
  flipped_telemetry: FlippedVideoTelemetry[];
  flipped_questions: FlippedTimestampQuestion[];
  online_class_sessions: OnlineClassSession[];
  online_class_attendance: OnlineClassAttendanceRecord[];
  online_exams: OnlineExam[];
  online_exam_submissions: OnlineExamSubmission[];
  student_360_signals: Student360Signal[];
  parent_staff_messages: ParentStaffMessage[];
  class_chat_rooms: ClassChatRoomConfig[];
  class_chat_messages: ClassChatMessage[];
  appointment_slots: AppointmentSlot[];
  electronic_forms: ElectronicForm[];
  electronic_form_responses: ElectronicFormResponse[];
  notification_templates: NotificationTemplate[];
  sida_grade_audit_logs: SidaGradeAuditLog[];
  in_person_exam_halls: InPersonExamHall[];
  in_person_exam_sessions: InPersonExamSession[];
  exam_seating_charts: ExamSeatingChart[];
  student_profiles: StudentElectronicProfile[];
  staff_profiles: StaffElectronicProfile[];
  sida_speed_entry_ticks: SidaSpeedEntryRecord[];
  user_appearance_prefs: UserAppearancePreference[];
  school_branding_configs: SchoolBrandingConfig[];
  finance_fee_plans: FinanceFeePlan[];
  finance_student_ledgers: FinanceStudentLedger[];
  finance_payments: FinancePaymentRecord[];
  finance_expenses: FinanceExpenseRecord[];
  remedial_plans: RemedialPlanRecord[];
  anonymous_surveys: AnonymousSurvey[];
  survey_participation_receipts: SurveyParticipationReceipt[];
  survey_anonymous_responses: SurveyAnonymousResponse[];
  td_courses: TeacherDevCourse[];
  td_progress: TeacherDevProgress[];
  td_certificates: TeacherDevCertificate[];
  td_school_settings: TeacherDevSchoolSettings[];
  educational_complexes: EducationalComplex[];
  managed_admin_accounts: ManagedAdminAccount[];
  role_governance_configs: RoleGovernanceConfig[];
  global_system_configs: GlobalSystemConfig[];
  super_admin_audit_logs: SuperAdminAuditEntry[];
  academic_years: AcademicYear[];
  mock_exams: MockExam[];
  mock_exam_attempts: MockExamAttempt[];
  sida_appeal_windows: SidaAppealWindowConfig[];
  sida_remedial_groups: SidaRemedialGroupRecord[];
  sida_class_balancing_drafts: SidaClassBalancingDraft[];
  sida_analytics_grades: SidaAnalyticsGradeRecord[];
  security_audit_logs: SecurityAuditLogEntry[];
  smart_content_archive: SmartContentArchiveItem[];
  school_announcements: SchoolAnnouncement[];
  student_transfer_logs: StudentTransferLog[];
  notification_read_receipts: NotificationReadReceipt[];
  recovery_snapshots: RecoverySnapshotRecord[];
  import_mapping_templates: ImportMappingTemplate[];
  discipline_records: DisciplineRecord[];
  discipline_pledges: DisciplinePledge[];
  student_exit_passes: StudentExitPass[];
  staff_leave_requests: StaffLeaveRequest[];
  counseling_sessions: CounselingSession[];
  counseling_clinical_notes: CounselingClinicalNote[];
  virtual_class_sessions: VirtualClassSession[];
  virtual_class_attendance: VirtualClassAttendance[];
  public_portal_configs: PublicPortalConfig[];
  public_portal_news: PublicPortalNews[];
  public_portal_honors: PublicPortalHonor[];
  public_prereg_requests: PublicPreRegRequest[];
  office_letters: OfficeLetter[];
  admission_applicants: Applicant[];
  admission_grade_capacities: GradeCapacity[];
  student_health_profiles: StudentHealthProfile[];
  health_screening_records: HealthScreeningRecord[];
  clinic_visit_records: ClinicVisitRecord[];
  tuition_checks: TuitionCheck[];
}

export const PHASE2_PLUGIN_IDS = [
  'timetable',
  'curriculum',
  'media-hub',
  'gradebook',
  'homework',
  'rewards',
] as const;

export const PHASE25_PLUGIN_IDS = ['question-bank'] as const;

export const PHASE3_PLUGIN_IDS = [
  'flipped-video',
  'online-classroom',
  'online-exams',
] as const;

export const PHASE35_PLUGIN_IDS = ['parent-staff-chat'] as const;

export const PHASE4_PLUGIN_IDS = [
  'parent-portal',
  'class-chat',
  'appointments',
  'electronic-forms',
  'notification-templates',
] as const;

export const PHASE5_PLUGIN_IDS = [
  'sida-bridge',
  'exams-management',
  'electronic-profiles',
] as const;

export const PHASE55_PLUGIN_IDS = [] as const;

export const PHASE6_PLUGIN_IDS = [
  'finance',
  'smart-analytics',
  'anonymous-surveys',
] as const;

export const PHASE7_PLUGIN_IDS = ['teacher-development'] as const;

export const PHASE9A_PLUGIN_IDS = ['mock-exams'] as const;

export const PHASE9B_PLUGIN_IDS = ['sida-analytics'] as const;

export const PHASE9C_PLUGIN_IDS = [
  'discipline',
  'leave-exit',
  'counseling',
  'virtual-classes',
] as const;

export const PHASE9D_PLUGIN_IDS = [
  'public-portal-cms',
  'office-automation',
  'admissions',
  'health-clinic',
] as const;

export const ALL_PHASE_ADDON_PLUGIN_IDS = [
  ...PHASE2_PLUGIN_IDS,
  ...PHASE25_PLUGIN_IDS,
  ...PHASE3_PLUGIN_IDS,
  ...PHASE35_PLUGIN_IDS,
  ...PHASE4_PLUGIN_IDS,
  ...PHASE5_PLUGIN_IDS,
  ...PHASE55_PLUGIN_IDS,
  ...PHASE6_PLUGIN_IDS,
  ...PHASE7_PLUGIN_IDS,
  ...PHASE9A_PLUGIN_IDS,
  ...PHASE9B_PLUGIN_IDS,
  ...PHASE9C_PLUGIN_IDS,
  ...PHASE9D_PLUGIN_IDS,
] as const;

export const OPTIONAL_DEFAULT_DISABLED_PLUGIN_IDS = [
  'public-portal-cms',
  'teacher-development',
] as const;

export const OPTIONAL_DEFAULT_DISABLED_PLUGIN_SET: ReadonlySet<string> = new Set(
  OPTIONAL_DEFAULT_DISABLED_PLUGIN_IDS
);

export const ALL_INSTALLABLE_ADDON_PLUGIN_IDS = [
  'student-attendance',
  'staff-attendance',
  'substitution',
  'daily-log',
  ...ALL_PHASE_ADDON_PLUGIN_IDS,
] as const;

export const DEFAULT_ENABLED_PLUGIN_IDS = ALL_INSTALLABLE_ADDON_PLUGIN_IDS.filter(
  (pluginId) => !OPTIONAL_DEFAULT_DISABLED_PLUGIN_SET.has(pluginId)
);

export function createEmptySeedDataset(): SeedDataset {
  return {
    schools: [],
    classes: [],
    students: [],
    teachers: [],
    schedules: [],
    student_attendance: [],
    staff_attendance: [],
    substitutions: [],
    daily_logs: [],
    school_plugin_states: [],
    curriculum_topics: [],
    media_resources: [],
    chat_outbox: [],
    gradebook_entries: [],
    lesson_plans: [],
    gradebook_weights: [],
    grade_appeals: [],
    homework_assignments: [],
    homework_submissions: [],
    student_rewards: [],
    question_bank: [],
    class_chat_draft_queue: [],
    exam_question_basket: [],
    flipped_lessons: [],
    flipped_telemetry: [],
    flipped_questions: [],
    online_class_sessions: [],
    online_class_attendance: [],
    online_exams: [],
    online_exam_submissions: [],
    student_360_signals: [],
    parent_staff_messages: [],
    class_chat_rooms: [],
    class_chat_messages: [],
    appointment_slots: [],
    electronic_forms: [],
    electronic_form_responses: [],
    notification_templates: [],
    sida_grade_audit_logs: [],
    in_person_exam_halls: [],
    in_person_exam_sessions: [],
    exam_seating_charts: [],
    student_profiles: [],
    staff_profiles: [],
    sida_speed_entry_ticks: [],
    user_appearance_prefs: [],
    school_branding_configs: [],
    finance_fee_plans: [],
    finance_student_ledgers: [],
    finance_payments: [],
    finance_expenses: [],
    remedial_plans: [],
    anonymous_surveys: [],
    survey_participation_receipts: [],
    survey_anonymous_responses: [],
    td_courses: [],
    td_progress: [],
    td_certificates: [],
    td_school_settings: [],
    educational_complexes: [],
    managed_admin_accounts: [],
    role_governance_configs: [],
    global_system_configs: [],
    super_admin_audit_logs: [],
    academic_years: [],
    mock_exams: [],
    mock_exam_attempts: [],
    sida_appeal_windows: [],
    sida_remedial_groups: [],
    sida_class_balancing_drafts: [],
    sida_analytics_grades: [],
    security_audit_logs: [],
    smart_content_archive: [],
    school_announcements: [],
    student_transfer_logs: [],
    notification_read_receipts: [],
    recovery_snapshots: [],
    import_mapping_templates: [],
    discipline_records: [],
    discipline_pledges: [],
    student_exit_passes: [],
    staff_leave_requests: [],
    counseling_sessions: [],
    counseling_clinical_notes: [],
    virtual_class_sessions: [],
    virtual_class_attendance: [],
    public_portal_configs: [],
    public_portal_news: [],
    public_portal_honors: [],
    public_prereg_requests: [],
    office_letters: [],
    admission_applicants: [],
    admission_grade_capacities: [],
    student_health_profiles: [],
    health_screening_records: [],
    clinic_visit_records: [],
    tuition_checks: [],
  };
}
