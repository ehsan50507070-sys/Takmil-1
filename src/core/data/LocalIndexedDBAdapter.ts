// Offline-First LocalIndexedDBAdapter — Optimized for 10,000–15,000+ Students & Chabokan Live Sync
import type {
  BackupPayload,
  CollectionName,
  CollectionTypeMap,
  DailyRollingSnapshot,
  MigrationVaultMeta,
  PanicModeState,
  School,
  SecurityAuditLogEntry,
  SoftDeletedRecordEntry,
  SoftDeleteVersionFields,
} from '../../types/domain';
import {
  authorizeBackupOperation,
  authorizeMutation,
  type AuthGuardContext,
} from '../auth/policy';
import {
  ensureManagedAdminAccountHashed,
  ensureStudentDualCredentials,
  ensureTeacherHashed,
} from '../auth/authService';
import {
  OFFICIAL_COMPLEX_NAME_FA,
  OFFICIAL_SCHOOL_NAMES,
  OFFICIAL_SYSTEM_NAME_FA,
} from '../branding/BrandLogo';
import { hashPasswordSync } from '../security/cryptoService';
import { assertTenantReadAccess } from '../security/securityGuard';
import {
  DEFAULT_PANIC_MODE_STATE,
  extractRecordDisplayTitle,
  getCollectionLabelFa,
  isRecordSoftDeleted,
  isSchoolUnderPanicLock,
  sealAuditEntrySync,
} from '../security/DataIntegrityGuard';
import {
  CURRENT_SCHEMA_VERSION,
  normalizeRecordDefaults,
} from '../storage/MigrationEngine';
import { normalizeAcademicYear } from '../academic-year/academicYearHelpers';
import type {
  IDataRepository,
  RepositoryChangeEvent,
  RepositoryChangeListener,
  StorageBackendMode,
} from './repository';
import {
  ALL_PHASE_ADDON_PLUGIN_IDS,
  createEmptySeedDataset,
  OPTIONAL_DEFAULT_DISABLED_PLUGIN_SET,
  type SeedDataset,
} from './seedConstants';
import { DEFAULT_COMPLEX_ID, generatePhase8ASeedData } from '../super-admin/superAdminHelpers';
import { dateToJalaliString, getNearestActiveWorkday, getTodayJalali } from '../../lib/jalali';
import { trainingSandboxRepository } from '../training-sandbox/TrainingSandboxRepository';
import { loadTrainingSandboxSession } from '../training-sandbox/trainingSandboxConstants';
import { chabokanSyncClient } from './chabokanSync';

const DB_NAME = 'smart_school_complex_db';
const DB_VERSION = 21; // Additive bump: Health Clinic & Student Medical Records Plugin
const VAULT_META_STORE = 'vault_metadata';
const IDB_TIMEOUT_MS = 3000;
const IDB_HYDRATE_TIMEOUT_MS = 15000;
const IDB_WRITE_CHUNK_SIZE = 1000;
const HYDRATE_CONCURRENCY = 12;
const LS_STORAGE_KEY = 'smart_school_complex_ls_v1';
const LS_VAULT_META_KEY = 'golestan_data_vault_meta_v1';
const SYNC_CHANNEL_NAME = 'golestan_school_live_sync_v1';
const MAX_DAILY_ROLLING_SNAPSHOTS = 5;

// Threshold above which localStorage mirroring is automatically skipped when IndexedDB is healthy
const LS_MIRROR_MAX_STUDENTS = 400;
const LS_MIRROR_MAX_HEAVY_ROWS = 2500;

export const ALL_COLLECTIONS: readonly CollectionName[] = [
  'schools',
  'classes',
  'students',
  'teachers',
  'schedules',
  'student_attendance',
  'staff_attendance',
  'substitutions',
  'daily_logs',
  'school_plugin_states',
  'curriculum_topics',
  'media_resources',
  'chat_outbox',
  'gradebook_entries',
  'lesson_plans',
  'gradebook_weights',
  'grade_appeals',
  'homework_assignments',
  'homework_submissions',
  'student_rewards',
  'question_bank',
  'class_chat_draft_queue',
  'exam_question_basket',
  'flipped_lessons',
  'flipped_telemetry',
  'flipped_questions',
  'online_class_sessions',
  'online_class_attendance',
  'online_exams',
  'online_exam_submissions',
  'student_360_signals',
  'parent_staff_messages',
  'class_chat_rooms',
  'class_chat_messages',
  'appointment_slots',
  'electronic_forms',
  'electronic_form_responses',
  'notification_templates',
  'sida_grade_audit_logs',
  'in_person_exam_halls',
  'in_person_exam_sessions',
  'exam_seating_charts',
  'student_profiles',
  'staff_profiles',
  'sida_speed_entry_ticks',
  'user_appearance_prefs',
  'school_branding_configs',
  'finance_fee_plans',
  'finance_student_ledgers',
  'finance_payments',
  'finance_expenses',
  'remedial_plans',
  'anonymous_surveys',
  'survey_participation_receipts',
  'survey_anonymous_responses',
  'td_courses',
  'td_progress',
  'td_certificates',
  'td_school_settings',
  'educational_complexes',
  'managed_admin_accounts',
  'role_governance_configs',
  'global_system_configs',
  'super_admin_audit_logs',
  'academic_years',
  'mock_exams',
  'mock_exam_attempts',
  'sida_appeal_windows',
  'sida_remedial_groups',
  'sida_class_balancing_drafts',
  'sida_analytics_grades',
  'security_audit_logs',
  'smart_content_archive',
  'school_announcements',
  'student_transfer_logs',
  'notification_read_receipts',
  'recovery_snapshots',
  'import_mapping_templates',
  'discipline_records',
  'discipline_pledges',
  'student_exit_passes',
  'staff_leave_requests',
  'counseling_sessions',
  'counseling_clinical_notes',
  'virtual_class_sessions',
  'virtual_class_attendance',
  'public_portal_configs',
  'public_portal_news',
  'public_portal_honors',
  'public_prereg_requests',
  'office_letters',
  'admission_applicants',
  'admission_grade_capacities',
  'student_health_profiles',
  'health_screening_records',
  'clinic_visit_records',
  'tuition_checks',
] as const;

const GLOBAL_ONLY_COLLECTIONS: ReadonlySet<CollectionName> = new Set<CollectionName>([
  'educational_complexes',
  'managed_admin_accounts',
  'role_governance_configs',
  'global_system_configs',
  'super_admin_audit_logs',
]);

function withTimeout<T>(
  promise: Promise<T>,
  label: string,
  timeoutMs: number = IDB_TIMEOUT_MS
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`IDB timeout (${timeoutMs}ms): ${label}`));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err: unknown) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function computeBatchTimeoutMs(itemCount: number): number {
  return Math.max(IDB_TIMEOUT_MS, 5000 + Math.ceil(itemCount * 2));
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createEmptyStore(): SeedDataset {
  return createEmptySeedDataset();
}

function cloneDatasetShallow(source: SeedDataset): SeedDataset {
  const next = createEmptyStore();
  for (const col of ALL_COLLECTIONS) {
    const list = source[col];
    (next as unknown as Record<CollectionName, unknown[]>)[col] = Array.isArray(list)
      ? [...list]
      : [];
  }
  return next;
}

/**
 * Additive migration helper: dynamically imports and seeds ONLY missing phase stores
 * and tracks exact mutated collections so boot only persists changed stores.
 */
async function hydrateMissingCollectionsAsync(
  data: SeedDataset
): Promise<{ dataset: SeedDataset; mutated: boolean; mutatedCollections: Set<CollectionName> }> {
  const mutatedCollections = new Set<CollectionName>();
  const markMutated = (...cols: CollectionName[]) => {
    for (const c of cols) mutatedCollections.add(c);
  };

  const needsPhase2Data =
    data.curriculum_topics.length === 0 &&
    data.gradebook_entries.length === 0 &&
    data.homework_assignments.length === 0 &&
    data.schools.length > 0;

  let next = data;
  if (needsPhase2Data) {
    const activeDay = getNearestActiveWorkday(
      getTodayJalali(),
      data.schools[0]?.activeWorkdays ?? [3, 4, 5, 6]
    );
    const { generatePhase2SeedData } = await import('./phase2SeedData');
    const p2 = generatePhase2SeedData({
      schools: data.schools,
      classes: data.classes,
      students: data.students,
      teachers: data.teachers,
      activeDayJalali: activeDay,
    });
    next = {
      ...data,
      curriculum_topics: p2.curriculum_topics,
      media_resources: data.media_resources.length > 0 ? data.media_resources : p2.media_resources,
      chat_outbox: data.chat_outbox.length > 0 ? data.chat_outbox : p2.chat_outbox,
      gradebook_entries: p2.gradebook_entries,
      lesson_plans: data.lesson_plans.length > 0 ? data.lesson_plans : p2.lesson_plans,
      gradebook_weights:
        data.gradebook_weights.length > 0 ? data.gradebook_weights : p2.gradebook_weights,
      grade_appeals: data.grade_appeals.length > 0 ? data.grade_appeals : p2.grade_appeals,
      homework_assignments: p2.homework_assignments,
      homework_submissions:
        data.homework_submissions.length > 0 ? data.homework_submissions : p2.homework_submissions,
      student_rewards:
        data.student_rewards.length > 0 ? data.student_rewards : p2.student_rewards,
    };
    markMutated(
      'curriculum_topics',
      'media_resources',
      'chat_outbox',
      'gradebook_entries',
      'lesson_plans',
      'gradebook_weights',
      'grade_appeals',
      'homework_assignments',
      'homework_submissions',
      'student_rewards'
    );
  }

  // Ensure every school has all phase addon plugin states registered
  const existingStateKeys = new Set(next.school_plugin_states.map((s) => s.id));
  const missingStates = [...next.school_plugin_states];
  const nowIso = new Date().toISOString();
  let pluginStatesChanged = false;
  for (const school of next.schools) {
    for (const pluginId of ALL_PHASE_ADDON_PLUGIN_IDS) {
      const key = `${school.id}:${pluginId}`;
      if (!existingStateKeys.has(key)) {
        missingStates.push({
          id: key,
          schoolId: school.id,
          pluginId,
          installed: true,
          enabled: !OPTIONAL_DEFAULT_DISABLED_PLUGIN_SET.has(pluginId),
          updatedAt: nowIso,
          updatedBy: 'سیستم (ارتقای افزونه‌های سامانه)',
        });
        existingStateKeys.add(key);
        pluginStatesChanged = true;
      }
    }
  }
  if (pluginStatesChanged) {
    next = { ...next, school_plugin_states: missingStates };
    markMutated('school_plugin_states');
  }

  // Additive Phase 2.5 migration
  if (next.question_bank.length === 0 && next.schools.length > 0) {
    const activeDay = getNearestActiveWorkday(
      getTodayJalali(),
      next.schools[0]?.activeWorkdays ?? [3, 4, 5, 6]
    );
    const { generatePhase25SeedData } = await import('./phase25SeedData');
    const p25 = generatePhase25SeedData({
      schools: next.schools,
      classes: next.classes,
      teachers: next.teachers,
      activeDayJalali: activeDay,
    });
    const existingHwIds = new Set(next.homework_assignments.map((h) => h.id));
    const missingGameHw = p25.extra_homework_assignments.filter((h) => !existingHwIds.has(h.id));
    next = {
      ...next,
      question_bank: p25.question_bank,
      homework_assignments: [...missingGameHw, ...next.homework_assignments],
    };
    markMutated('question_bank', 'homework_assignments');
  }

  // Additive Phase 3 migration
  const needsFlippedSeed = next.flipped_lessons.length === 0;
  const needsOnlineClassSeed = next.online_class_sessions.length === 0;
  const needsOnlineExamSeed = next.online_exams.length === 0;
  if ((needsFlippedSeed || needsOnlineClassSeed || needsOnlineExamSeed) && next.schools.length > 0) {
    const activeDay = getNearestActiveWorkday(
      getTodayJalali(),
      next.schools[0]?.activeWorkdays ?? [3, 4, 5, 6]
    );
    const { generatePhase3SeedData } = await import('./phase3SeedData');
    const p3 = generatePhase3SeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
      teachers: next.teachers,
      activeDayJalali: activeDay,
    });
    const existingSigIds = new Set(next.student_360_signals.map((s) => s.id));
    const newSignals = p3.student_360_signals.filter((s) => !existingSigIds.has(s.id));
    next = {
      ...next,
      flipped_lessons: needsFlippedSeed ? p3.flipped_lessons : next.flipped_lessons,
      flipped_telemetry:
        needsFlippedSeed && next.flipped_telemetry.length === 0
          ? p3.flipped_telemetry
          : next.flipped_telemetry,
      flipped_questions:
        needsFlippedSeed && next.flipped_questions.length === 0
          ? p3.flipped_questions
          : next.flipped_questions,
      online_class_sessions: needsOnlineClassSeed
        ? p3.online_class_sessions
        : next.online_class_sessions,
      online_class_attendance:
        needsOnlineClassSeed && next.online_class_attendance.length === 0
          ? p3.online_class_attendance
          : next.online_class_attendance,
      online_exams: needsOnlineExamSeed ? p3.online_exams : next.online_exams,
      online_exam_submissions:
        needsOnlineExamSeed && next.online_exam_submissions.length === 0
          ? p3.online_exam_submissions
          : next.online_exam_submissions,
      student_360_signals:
        next.student_360_signals.length === 0
          ? p3.student_360_signals
          : [...next.student_360_signals, ...newSignals],
    };
    markMutated(
      'flipped_lessons',
      'flipped_telemetry',
      'flipped_questions',
      'online_class_sessions',
      'online_class_attendance',
      'online_exams',
      'online_exam_submissions',
      'student_360_signals'
    );
  }

  // Single-pass student credential upgrade
  let studentsMigrated = false;
  const migratedStudents = new Array(next.students.length);
  for (let i = 0; i < next.students.length; i++) {
    const st = next.students[i];
    const upgraded = ensureStudentDualCredentials(st);
    if (upgraded !== st) studentsMigrated = true;
    migratedStudents[i] = upgraded;
  }
  if (studentsMigrated) {
    next = { ...next, students: migratedStudents };
    markMutated('students');
  }

  // Additive Phase 3.5 migration
  if (next.parent_staff_messages.length === 0 && next.schools.length > 0) {
    const { generatePhase35SeedData } = await import('./phase35SeedData');
    const p35 = generatePhase35SeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
      teachers: next.teachers,
    });
    if (p35.parent_staff_messages.length > 0) {
      next = {
        ...next,
        parent_staff_messages: p35.parent_staff_messages,
      };
      markMutated('parent_staff_messages');
    }
  }

  // Additive Phase 4 migration
  const needsClassChatSeed = next.class_chat_messages.length === 0;
  const needsApptSeed = next.appointment_slots.length === 0;
  const needsFormsSeed = next.electronic_forms.length === 0;
  const needsTemplatesSeed = next.notification_templates.length === 0;
  if (
    (needsClassChatSeed || needsApptSeed || needsFormsSeed || needsTemplatesSeed) &&
    next.schools.length > 0
  ) {
    const { generatePhase4SeedData } = await import('./phase4SeedData');
    const p4 = generatePhase4SeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
      teachers: next.teachers,
    });
    next = {
      ...next,
      class_chat_rooms:
        needsClassChatSeed && next.class_chat_rooms.length === 0
          ? p4.class_chat_rooms
          : next.class_chat_rooms,
      class_chat_messages: needsClassChatSeed ? p4.class_chat_messages : next.class_chat_messages,
      appointment_slots: needsApptSeed ? p4.appointment_slots : next.appointment_slots,
      electronic_forms: needsFormsSeed ? p4.electronic_forms : next.electronic_forms,
      electronic_form_responses:
        needsFormsSeed && next.electronic_form_responses.length === 0
          ? p4.electronic_form_responses
          : next.electronic_form_responses,
      notification_templates: needsTemplatesSeed
        ? p4.notification_templates
        : next.notification_templates,
    };
    markMutated(
      'class_chat_rooms',
      'class_chat_messages',
      'appointment_slots',
      'electronic_forms',
      'electronic_form_responses',
      'notification_templates'
    );
  }

  // Additive Phase 5 migration
  const needsHallsSeed = next.in_person_exam_halls.length === 0;
  const needsExamSessionsSeed = next.in_person_exam_sessions.length === 0;
  const needsSeatingSeed = next.exam_seating_charts.length === 0;
  const needsStudentProfilesSeed = next.student_profiles.length === 0;
  const needsStaffProfilesSeed = next.staff_profiles.length === 0;
  const hasSchool1PendingAppeal = next.grade_appeals.some(
    (a) => a.schoolId === 'school-1' && (a.status === 'submitted' || a.status === 'in_review')
  );
  if (
    (needsHallsSeed ||
      needsExamSessionsSeed ||
      needsSeatingSeed ||
      needsStudentProfilesSeed ||
      needsStaffProfilesSeed ||
      !hasSchool1PendingAppeal) &&
    next.schools.length > 0
  ) {
    const { generatePhase5SeedData } = await import('./phase5SeedData');
    const p5 = generatePhase5SeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
      teachers: next.teachers,
      gradebookEntries: next.gradebook_entries,
      existingGradeAppeals: next.grade_appeals,
    });
    const existingAppealIds = new Set(next.grade_appeals.map((a) => a.id));
    const missingAppeals = p5.extra_grade_appeals.filter((a) => !existingAppealIds.has(a.id));
    next = {
      ...next,
      grade_appeals:
        missingAppeals.length > 0 ? [...missingAppeals, ...next.grade_appeals] : next.grade_appeals,
      in_person_exam_halls: needsHallsSeed ? p5.in_person_exam_halls : next.in_person_exam_halls,
      in_person_exam_sessions: needsExamSessionsSeed
        ? p5.in_person_exam_sessions
        : next.in_person_exam_sessions,
      exam_seating_charts: needsSeatingSeed ? p5.exam_seating_charts : next.exam_seating_charts,
      student_profiles: needsStudentProfilesSeed ? p5.student_profiles : next.student_profiles,
      staff_profiles: needsStaffProfilesSeed ? p5.staff_profiles : next.staff_profiles,
    };
    markMutated(
      'grade_appeals',
      'in_person_exam_halls',
      'in_person_exam_sessions',
      'exam_seating_charts',
      'student_profiles',
      'staff_profiles'
    );
  }

  // Additive Phase 6 migration
  const needsFinanceSeed =
    next.finance_fee_plans.length === 0 && next.finance_student_ledgers.length === 0;
  const needsRemedialSeed = next.remedial_plans.length === 0;
  const needsSurveysSeed = next.anonymous_surveys.length === 0;
  if ((needsFinanceSeed || needsRemedialSeed || needsSurveysSeed) && next.schools.length > 0) {
    const { generatePhase6SeedData } = await import('./phase6SeedData');
    const p6 = generatePhase6SeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
      teachers: next.teachers,
    });
    next = {
      ...next,
      finance_fee_plans: needsFinanceSeed ? p6.finance_fee_plans : next.finance_fee_plans,
      finance_student_ledgers: needsFinanceSeed
        ? p6.finance_student_ledgers
        : next.finance_student_ledgers,
      finance_payments:
        needsFinanceSeed && next.finance_payments.length === 0
          ? p6.finance_payments
          : next.finance_payments,
      finance_expenses:
        needsFinanceSeed && next.finance_expenses.length === 0
          ? p6.finance_expenses
          : next.finance_expenses,
      remedial_plans: needsRemedialSeed ? p6.remedial_plans : next.remedial_plans,
      anonymous_surveys: needsSurveysSeed ? p6.anonymous_surveys : next.anonymous_surveys,
      survey_participation_receipts:
        needsSurveysSeed && next.survey_participation_receipts.length === 0
          ? p6.survey_participation_receipts
          : next.survey_participation_receipts,
      survey_anonymous_responses:
        needsSurveysSeed && next.survey_anonymous_responses.length === 0
          ? p6.survey_anonymous_responses
          : next.survey_anonymous_responses,
    };
    markMutated(
      'finance_fee_plans',
      'finance_student_ledgers',
      'finance_payments',
      'finance_expenses',
      'remedial_plans',
      'anonymous_surveys',
      'survey_participation_receipts',
      'survey_anonymous_responses'
    );
  }

  // Additive Phase 7 migration
  if (next.td_courses.length === 0 && next.schools.length > 0) {
    const { generatePhase7SeedData } = await import('./phase7SeedData');
    const p7 = generatePhase7SeedData({
      schools: next.schools,
      teachers: next.teachers,
      anchorTodayJalali: getTodayJalali(),
    });
    next = {
      ...next,
      td_courses: p7.td_courses,
      td_progress: next.td_progress.length === 0 ? p7.td_progress : next.td_progress,
      td_certificates:
        next.td_certificates.length === 0 ? p7.td_certificates : next.td_certificates,
      td_school_settings:
        next.td_school_settings.length === 0 ? p7.td_school_settings : next.td_school_settings,
    };
    markMutated('td_courses', 'td_progress', 'td_certificates', 'td_school_settings');
  }

  // Additive Phase 8A migration
  let schoolsStamped = false;
  const stampedSchools = next.schools.map((school) => {
    if (!school.complexId || !school.gradeLevel || school.isActive === undefined) {
      schoolsStamped = true;
      return {
        ...school,
        complexId: school.complexId ?? DEFAULT_COMPLEX_ID,
        gradeLevel: school.gradeLevel ?? 'elementary',
        isActive: school.isActive ?? true,
      };
    }
    return school;
  });
  if (schoolsStamped) {
    next = { ...next, schools: stampedSchools };
    markMutated('schools');
  }

  const needsComplexSeed = next.educational_complexes.length === 0;
  const needsAdminAccountsSeed = next.managed_admin_accounts.length === 0;
  const needsRoleGovSeed = next.role_governance_configs.length === 0;
  const needsGlobalCfgSeed = next.global_system_configs.length === 0;
  if (
    (needsComplexSeed || needsAdminAccountsSeed || needsRoleGovSeed || needsGlobalCfgSeed) &&
    next.schools.length > 0
  ) {
    const p8 = generatePhase8ASeedData({ schools: next.schools });
    next = {
      ...next,
      educational_complexes: needsComplexSeed
        ? p8.educational_complexes
        : next.educational_complexes,
      managed_admin_accounts: needsAdminAccountsSeed
        ? p8.managed_admin_accounts
        : next.managed_admin_accounts,
      role_governance_configs: needsRoleGovSeed
        ? p8.role_governance_configs
        : next.role_governance_configs,
      global_system_configs: needsGlobalCfgSeed
        ? p8.global_system_configs
        : next.global_system_configs,
      super_admin_audit_logs:
        next.super_admin_audit_logs.length === 0
          ? p8.super_admin_audit_logs
          : next.super_admin_audit_logs,
    };
    markMutated(
      'educational_complexes',
      'managed_admin_accounts',
      'role_governance_configs',
      'global_system_configs',
      'super_admin_audit_logs'
    );
  }

  // Additive Phase 9A migration
  const needsAcademicYears = next.academic_years.length === 0;
  const needsMockExams = next.mock_exams.length === 0;
  if ((needsAcademicYears || needsMockExams) && next.schools.length > 0) {
    const { generatePhase9ASeedData } = await import('../../plugins/mock-exams/phase9ASeedData');
    const p9 = generatePhase9ASeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
    });
    next = {
      ...next,
      academic_years: needsAcademicYears ? p9.academic_years : next.academic_years,
      mock_exams: needsMockExams ? p9.mock_exams : next.mock_exams,
      mock_exam_attempts:
        needsMockExams && next.mock_exam_attempts.length === 0
          ? p9.mock_exam_attempts
          : next.mock_exam_attempts,
    };
    markMutated('academic_years', 'mock_exams', 'mock_exam_attempts');
  }

  if (next.academic_years.some((y) => !y.code || !y.status || !y.startDateJalali)) {
    next = {
      ...next,
      academic_years: next.academic_years.map(normalizeAcademicYear),
    };
    markMutated('academic_years');
  }

  // Additive Phase 9B migration
  const needsSidaAnalytics =
    (next.sida_analytics_grades.length === 0 || next.sida_appeal_windows.length === 0) &&
    next.schools.length > 0;
  if (needsSidaAnalytics) {
    const { generatePhase9BSeedData } = await import('../../plugins/sida-analytics/phase9BSeedData');
    const p9b = generatePhase9BSeedData({
      schools: next.schools,
      classes: next.classes,
      students: next.students,
    });
    next = {
      ...next,
      sida_appeal_windows:
        next.sida_appeal_windows.length === 0
          ? p9b.sida_appeal_windows
          : next.sida_appeal_windows,
      sida_remedial_groups:
        next.sida_remedial_groups.length === 0
          ? p9b.sida_remedial_groups
          : next.sida_remedial_groups,
      sida_class_balancing_drafts:
        next.sida_class_balancing_drafts.length === 0
          ? p9b.sida_class_balancing_drafts
          : next.sida_class_balancing_drafts,
      sida_analytics_grades:
        next.sida_analytics_grades.length === 0
          ? p9b.sida_analytics_grades
          : next.sida_analytics_grades,
    };
    markMutated(
      'sida_appeal_windows',
      'sida_remedial_groups',
      'sida_class_balancing_drafts',
      'sida_analytics_grades'
    );
  }

  // Non-destructive branding migration
  const LEGACY_SCHOOL_NAME_MAP: Record<
    string,
    {
      name: string;
      subtitle: string;
      gradeLevel: 'elementary' | 'middle' | 'high';
      letterheadTitle: string;
      signatureFooter: string;
    }
  > = {
    'مدرسه شماره ۱ - واحد الف': {
      name: OFFICIAL_SCHOOL_NAMES.school1,
      subtitle: 'دوره ابتدایی (اول و دوم) · مجموعه مدارس گلستان راه روشن',
      gradeLevel: 'elementary',
      letterheadTitle: `${OFFICIAL_SYSTEM_NAME_FA} — ${OFFICIAL_SCHOOL_NAMES.school1}`,
      signatureFooter: `تایید معلم مربوطه | تایید معاون اجرایی | مهر و امضای مدیریت ${OFFICIAL_SCHOOL_NAMES.school1}`,
    },
    'مدرسه شماره ۲ - واحد ب': {
      name: OFFICIAL_SCHOOL_NAMES.school2,
      subtitle: 'دوره اول متوسطه · مجموعه مدارس گلستان راه روشن',
      gradeLevel: 'middle',
      letterheadTitle: `${OFFICIAL_SYSTEM_NAME_FA} — ${OFFICIAL_SCHOOL_NAMES.school2}`,
      signatureFooter: `تایید دبیر مربوطه | تایید معاون آموزشی | مهر و امضای مدیریت ${OFFICIAL_SCHOOL_NAMES.school2}`,
    },
    'مدرسه شماره ۳ - واحد ج': {
      name: OFFICIAL_SCHOOL_NAMES.school3,
      subtitle: 'دوره دوم متوسطه و پژوهش · مجموعه مدارس گلستان راه روشن',
      gradeLevel: 'high',
      letterheadTitle: `${OFFICIAL_SYSTEM_NAME_FA} — ${OFFICIAL_SCHOOL_NAMES.school3}`,
      signatureFooter: `تایید دبیر مربوطه | تایید معاون پرورشی | مهر و امضای مدیریت ${OFFICIAL_SCHOOL_NAMES.school3}`,
    },
  };

  if (next.schools.some((s) => s.name in LEGACY_SCHOOL_NAME_MAP)) {
    next = {
      ...next,
      schools: next.schools.map((s) => {
        const mapped = LEGACY_SCHOOL_NAME_MAP[s.name];
        return mapped ? { ...s, ...mapped } : s;
      }),
    };
    markMutated('schools');
  }

  if (next.educational_complexes.some((c) => c.name === 'مجموعه آموزشی پیشفرض')) {
    next = {
      ...next,
      educational_complexes: next.educational_complexes.map((c) =>
        c.name === 'مجموعه آموزشی پیشفرض' ? { ...c, name: OFFICIAL_COMPLEX_NAME_FA } : c
      ),
    };
    markMutated('educational_complexes');
  }

  // Layer-1 Security credential hashing migration (Admin & Teachers)
  let accountsMigrated = false;
  const migratedAdmins = next.managed_admin_accounts.map((acc) => {
    if (acc.id === 'user-super-admin' && acc.username === 'superadmin') {
      accountsMigrated = true;
      const bootCred = hashPasswordSync('Admin@1404');
      const upgraded = {
        ...acc,
        fullName: 'راهبر ارشد سامانه گلستان راه روشن',
        username: '09120000001',
        passwordHash: bootCred.passwordHash,
        passwordSalt: bootCred.passwordSalt,
        mustChangePassword: true,
      };
      delete upgraded.password;
      return upgraded;
    }
    const hashedAcc = ensureManagedAdminAccountHashed(acc);
    if (hashedAcc !== acc) accountsMigrated = true;
    return hashedAcc;
  });

  if (accountsMigrated) {
    next = { ...next, managed_admin_accounts: migratedAdmins };
    markMutated('managed_admin_accounts');
  }

  let teachersMigrated = false;
  const migratedTeachers = next.teachers.map((t) => {
    const hashedT = ensureTeacherHashed(t);
    if (hashedT !== t) teachersMigrated = true;
    return hashedT;
  });
  if (teachersMigrated) {
    next = { ...next, teachers: migratedTeachers };
    markMutated('teachers');
  }

  // Enforce exclusive super_admin governance on addons module
  if (next.role_governance_configs.some((cfg) => cfg.modulePermissions?.addons?.view === true)) {
    next = {
      ...next,
      role_governance_configs: next.role_governance_configs.map((cfg) => ({
        ...cfg,
        modulePermissions: {
          ...cfg.modulePermissions,
          addons: { view: false, create: false, edit: false, delete: false, export: false },
        },
      })),
    };
    markMutated('role_governance_configs');
  }

  if (!Array.isArray(next.security_audit_logs)) {
    next = { ...next, security_audit_logs: [] };
  }

  // Additive Step 3 migration
  const needsStep3Archive =
    !Array.isArray(next.smart_content_archive) || next.smart_content_archive.length === 0;
  const needsStep3Announcements =
    !Array.isArray(next.school_announcements) || next.school_announcements.length === 0;

  if ((needsStep3Archive || needsStep3Announcements) && next.schools.length > 0) {
    const todayJalali = getTodayJalali();
    const { generateStep3InitialArchive, generateStep3InitialAnnouncements } = await import(
      './seedData'
    );
    if (needsStep3Archive) {
      const seededArchive = generateStep3InitialArchive({
        schools: next.schools,
        classes: next.classes,
        teachers: next.teachers,
        flippedLessons: next.flipped_lessons,
        mediaResources: next.media_resources,
        questionBank: next.question_bank,
        todayJalali,
      });
      next = { ...next, smart_content_archive: seededArchive };
      if (seededArchive.length > 0) markMutated('smart_content_archive');
    }
    if (needsStep3Announcements) {
      const seededAnnouncements = generateStep3InitialAnnouncements({
        schools: next.schools,
        classes: next.classes,
        todayJalali,
      });
      next = { ...next, school_announcements: seededAnnouncements };
      if (seededAnnouncements.length > 0) markMutated('school_announcements');
    }
  } else {
    if (!Array.isArray(next.smart_content_archive)) next = { ...next, smart_content_archive: [] };
    if (!Array.isArray(next.school_announcements)) next = { ...next, school_announcements: [] };
  }

  if (!Array.isArray(next.student_transfer_logs)) next = { ...next, student_transfer_logs: [] };
  if (!Array.isArray(next.notification_read_receipts)) {
    next = { ...next, notification_read_receipts: [] };
  }
  if (!Array.isArray(next.recovery_snapshots)) next = { ...next, recovery_snapshots: [] };
  if (!Array.isArray(next.import_mapping_templates)) {
    next = { ...next, import_mapping_templates: [] };
  }

  // Additive Phase 9-C, 9-D, Admissions, Health Clinic & Sayad Checks migrations
  if (next.schools.length > 0) {
    const existingAccountIds = new Set(next.managed_admin_accounts.map((a) => a.id));
    const hasMissingCounselor = next.schools.some(
      (s) => !existingAccountIds.has(`user-counselor-${s.id}`)
    );
    if (hasMissingCounselor) {
      const p8Fresh = generatePhase8ASeedData({ schools: next.schools });
      const missingCounselors = p8Fresh.managed_admin_accounts.filter(
        (a) => a.role === 'counselor' && !existingAccountIds.has(a.id)
      );
      if (missingCounselors.length > 0) {
        next = {
          ...next,
          managed_admin_accounts: [...next.managed_admin_accounts, ...missingCounselors],
        };
        markMutated('managed_admin_accounts');
      }
    }

    const needsP9CDiscipline =
      !Array.isArray(next.discipline_records) || next.discipline_records.length === 0;
    const needsP9CExit =
      !Array.isArray(next.student_exit_passes) || next.student_exit_passes.length === 0;
    const needsP9CCounseling =
      !Array.isArray(next.counseling_sessions) || next.counseling_sessions.length === 0;
    const needsP9CVirtual =
      !Array.isArray(next.virtual_class_sessions) || next.virtual_class_sessions.length === 0;

    if (needsP9CDiscipline || needsP9CExit || needsP9CCounseling || needsP9CVirtual) {
      const { generatePhase9CSeedData } = await import('../../services/phase9c/phase9cSeedData');
      const p9c = generatePhase9CSeedData({
        schools: next.schools,
        classes: next.classes,
        students: next.students,
        teachers: next.teachers,
        todayJalali: getTodayJalali(),
      });
      next = {
        ...next,
        discipline_records: needsP9CDiscipline ? p9c.discipline_records : next.discipline_records,
        discipline_pledges:
          !Array.isArray(next.discipline_pledges) || next.discipline_pledges.length === 0
            ? p9c.discipline_pledges
            : next.discipline_pledges,
        student_exit_passes: needsP9CExit ? p9c.student_exit_passes : next.student_exit_passes,
        staff_leave_requests:
          !Array.isArray(next.staff_leave_requests) || next.staff_leave_requests.length === 0
            ? p9c.staff_leave_requests
            : next.staff_leave_requests,
        counseling_sessions: needsP9CCounseling
          ? p9c.counseling_sessions
          : next.counseling_sessions,
        counseling_clinical_notes:
          !Array.isArray(next.counseling_clinical_notes) ||
          next.counseling_clinical_notes.length === 0
            ? p9c.counseling_clinical_notes
            : next.counseling_clinical_notes,
        virtual_class_sessions: needsP9CVirtual
          ? p9c.virtual_class_sessions
          : next.virtual_class_sessions,
        virtual_class_attendance:
          !Array.isArray(next.virtual_class_attendance) || next.virtual_class_attendance.length === 0
            ? p9c.virtual_class_attendance
            : next.virtual_class_attendance,
      };
      markMutated(
        'discipline_records',
        'discipline_pledges',
        'student_exit_passes',
        'staff_leave_requests',
        'counseling_sessions',
        'counseling_clinical_notes',
        'virtual_class_sessions',
        'virtual_class_attendance'
      );
    }

    const needsP9DPortal =
      !Array.isArray(next.public_portal_configs) || next.public_portal_configs.length === 0;
    const needsP9DNews =
      !Array.isArray(next.public_portal_news) || next.public_portal_news.length === 0;
    const needsP9DHonors =
      !Array.isArray(next.public_portal_honors) || next.public_portal_honors.length === 0;
    const needsP9DPreReg = !Array.isArray(next.public_prereg_requests);
    const needsP9DOffice =
      !Array.isArray(next.office_letters) || next.office_letters.length === 0;

    if (needsP9DPortal || needsP9DNews || needsP9DHonors || needsP9DPreReg || needsP9DOffice) {
      const { generatePhase9DSeedData } = await import('../../services/phase9d/phase9dSeedData');
      const p9d = generatePhase9DSeedData({
        schools: next.schools,
        managedAdmins: next.managed_admin_accounts,
        teachers: next.teachers,
        todayJalali: getTodayJalali(),
      });
      next = {
        ...next,
        public_portal_configs: needsP9DPortal
          ? p9d.public_portal_configs
          : next.public_portal_configs,
        public_portal_news: needsP9DNews ? p9d.public_portal_news : next.public_portal_news,
        public_portal_honors: needsP9DHonors ? p9d.public_portal_honors : next.public_portal_honors,
        public_prereg_requests:
          !Array.isArray(next.public_prereg_requests) || next.public_prereg_requests.length === 0
            ? p9d.public_prereg_requests
            : next.public_prereg_requests,
        office_letters: needsP9DOffice ? p9d.office_letters : next.office_letters,
      };
      markMutated(
        'public_portal_configs',
        'public_portal_news',
        'public_portal_honors',
        'public_prereg_requests',
        'office_letters'
      );
    }

    const needsAdmissionsApplicants =
      !Array.isArray(next.admission_applicants) || next.admission_applicants.length === 0;
    const needsAdmissionsCapacities =
      !Array.isArray(next.admission_grade_capacities) ||
      next.admission_grade_capacities.length === 0;
    if (needsAdmissionsApplicants || needsAdmissionsCapacities) {
      const { generateAdmissionsSeedData } = await import(
        '../../plugins/admissions/admissionsSeedData'
      );
      const admSeed = generateAdmissionsSeedData({
        schools: next.schools,
        classes: next.classes,
        todayJalali: getTodayJalali(),
      });
      next = {
        ...next,
        admission_applicants: needsAdmissionsApplicants
          ? admSeed.admission_applicants
          : next.admission_applicants,
        admission_grade_capacities: needsAdmissionsCapacities
          ? admSeed.admission_grade_capacities
          : next.admission_grade_capacities,
      };
      markMutated('admission_applicants', 'admission_grade_capacities');
    }

    const needsHealthProfiles =
      !Array.isArray(next.student_health_profiles) || next.student_health_profiles.length === 0;
    const needsHealthScreenings =
      !Array.isArray(next.health_screening_records) || next.health_screening_records.length === 0;
    const needsClinicVisits =
      !Array.isArray(next.clinic_visit_records) || next.clinic_visit_records.length === 0;
    if (needsHealthProfiles || needsHealthScreenings || needsClinicVisits) {
      const { generateHealthClinicSeedData } = await import(
        '../../plugins/health-clinic/healthClinicSeedData'
      );
      const hcSeed = generateHealthClinicSeedData({
        schools: next.schools,
        students: next.students,
        todayJalali: getTodayJalali(),
      });
      next = {
        ...next,
        student_health_profiles: needsHealthProfiles
          ? hcSeed.student_health_profiles
          : next.student_health_profiles,
        health_screening_records: needsHealthScreenings
          ? hcSeed.health_screening_records
          : next.health_screening_records,
        clinic_visit_records: needsClinicVisits
          ? hcSeed.clinic_visit_records
          : next.clinic_visit_records,
      };
      markMutated('student_health_profiles', 'health_screening_records', 'clinic_visit_records');
    }

    const needsTuitionChecks =
      !Array.isArray(next.tuition_checks) || next.tuition_checks.length === 0;
    if (needsTuitionChecks) {
      const { generateTuitionChecksSeedData } = await import(
        '../../plugins/finance/tuitionCheckSeedData'
      );
      next = {
        ...next,
        tuition_checks: generateTuitionChecksSeedData({
          schools: next.schools,
          students: next.students,
          todayJalali: getTodayJalali(),
        }),
      };
      markMutated('tuition_checks');
    }
  }

  return { dataset: next, mutated: mutatedCollections.size > 0, mutatedCollections };
}

function readLocalStorageSnapshot(): SeedDataset | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SeedDataset>;
    if (!parsed || !Array.isArray(parsed.schools) || parsed.schools.length === 0) return null;
    return {
      ...createEmptyStore(),
      ...parsed,
    };
  } catch {
    return null;
  }
}

function writeLocalStorageSnapshot(data: SeedDataset): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(LS_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

interface PersistedVaultBundle {
  vaultMeta: MigrationVaultMeta;
  panicModeState: PanicModeState;
  preMigrationSnapshot: string | null;
  dailyRollingSnapshots: DailyRollingSnapshot[];
}

function createDefaultVaultBundle(): PersistedVaultBundle {
  return {
    vaultMeta: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      history: [],
    },
    panicModeState: { ...DEFAULT_PANIC_MODE_STATE },
    preMigrationSnapshot: null,
    dailyRollingSnapshots: [],
  };
}

function readLocalStorageVaultBundle(): PersistedVaultBundle {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultVaultBundle();
    }
    const raw = window.localStorage.getItem(LS_VAULT_META_KEY);
    if (!raw) return createDefaultVaultBundle();
    const parsed = JSON.parse(raw) as Partial<PersistedVaultBundle>;
    const defaults = createDefaultVaultBundle();
    return {
      vaultMeta: parsed.vaultMeta
        ? {
            schemaVersion: parsed.vaultMeta.schemaVersion ?? CURRENT_SCHEMA_VERSION,
            lastMigratedAtIso: parsed.vaultMeta.lastMigratedAtIso,
            lastMigratedAtJalali: parsed.vaultMeta.lastMigratedAtJalali,
            preMigrationSnapshotAtIso: parsed.vaultMeta.preMigrationSnapshotAtIso,
            history: Array.isArray(parsed.vaultMeta.history) ? parsed.vaultMeta.history : [],
          }
        : defaults.vaultMeta,
      panicModeState: parsed.panicModeState
        ? { ...DEFAULT_PANIC_MODE_STATE, ...parsed.panicModeState }
        : defaults.panicModeState,
      preMigrationSnapshot:
        typeof parsed.preMigrationSnapshot === 'string' ? parsed.preMigrationSnapshot : null,
      dailyRollingSnapshots: Array.isArray(parsed.dailyRollingSnapshots)
        ? parsed.dailyRollingSnapshots.slice(0, MAX_DAILY_ROLLING_SNAPSHOTS)
        : [],
    };
  } catch {
    return createDefaultVaultBundle();
  }
}

function writeLocalStorageVaultBundle(bundle: PersistedVaultBundle): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LS_VAULT_META_KEY, JSON.stringify(bundle));
  } catch {
    // Graceful degradation if storage quota is tight
  }
}

const PANIC_EXEMPT_COLLECTIONS: ReadonlySet<CollectionName> = new Set<CollectionName>([
  'security_audit_logs',
  'notification_read_receipts',
  'user_appearance_prefs',
]);

export class LocalIndexedDBAdapter implements IDataRepository {
  public backendMode: StorageBackendMode = 'memory';
  public readonly schemaVersion: number = CURRENT_SCHEMA_VERSION;
  private db: IDBDatabase | null = null;
  private cache: SeedDataset;
  private vaultBundle: PersistedVaultBundle;
  private initialized = false;
  private initPromise: Promise<StorageBackendMode> | null = null;
  private needsInitialSeed = false;
  private authContext: AuthGuardContext | null = null;
  private listeners = new Set<RepositoryChangeListener>();
  private tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
  private broadcastChannel: BroadcastChannel | null = null;

  // Performance scaling & remote sync state
  private idIndex = new Map<CollectionName, Map<string, number>>();
  private lsQuotaExceeded = false;
  private lsFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private remotePollingStarted = false;

  private getIdIndex(collection: CollectionName): Map<string, number> {
    let map = this.idIndex.get(collection);
    if (!map) {
      map = new Map<string, number>();
      const list = this.cache[collection] as Array<{ id: string }>;
      for (let i = 0; i < list.length; i++) {
        map.set(list[i].id, i);
      }
      this.idIndex.set(collection, map);
    }
    return map;
  }

  private invalidateIndex(collection?: CollectionName): void {
    if (collection) {
      this.idIndex.delete(collection);
    } else {
      this.idIndex.clear();
    }
  }

  private isLargeDataset(): boolean {
    return (
      this.cache.students.length > LS_MIRROR_MAX_STUDENTS ||
      this.cache.gradebook_entries.length > LS_MIRROR_MAX_HEAVY_ROWS ||
      this.cache.student_attendance.length > LS_MIRROR_MAX_HEAVY_ROWS
    );
  }

  private scheduleLocalStorageMirror(immediate = false): void {
    if (this.lsQuotaExceeded) return;
    if (this.db && this.isLargeDataset()) return;

    const flush = () => {
      this.lsFlushTimer = null;
      if (this.db && this.isLargeDataset()) return;
      const ok = writeLocalStorageSnapshot(this.cache);
      if (!ok) {
        this.lsQuotaExceeded = true;
      }
    };

    if (immediate) {
      if (this.lsFlushTimer) {
        clearTimeout(this.lsFlushTimer);
        this.lsFlushTimer = null;
      }
      flush();
      return;
    }

    if (this.lsFlushTimer) {
      clearTimeout(this.lsFlushTimer);
    }
    this.lsFlushTimer = setTimeout(flush, 600);
  }

  public setAuthContext(auth: AuthGuardContext | null): void {
    this.authContext = auth;
  }

  public subscribe(listener: RepositoryChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange(
    event: Omit<RepositoryChangeEvent, 'timestamp' | 'sourceTabId'>,
    broadcast = true
  ): void {
    const fullEvent: RepositoryChangeEvent = {
      ...event,
      timestamp: Date.now(),
      sourceTabId: this.tabId,
    };
    for (const listener of this.listeners) {
      try {
        listener(fullEvent);
      } catch {
        // Isolate listener failures
      }
    }
    if (broadcast && this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(fullEvent);
      } catch {
        // Ignore closed channel errors
      }
    }
  }

  private async handleExternalSync(incomingEvent?: RepositoryChangeEvent): Promise<void> {
    if (this.db) {
      try {
        const col = incomingEvent?.collection;
        const isSingleColEvent =
          col !== undefined &&
          incomingEvent !== undefined &&
          (incomingEvent.type === 'put' ||
            incomingEvent.type === 'putMany' ||
            incomingEvent.type === 'delete' ||
            incomingEvent.type === 'restore_soft_delete' ||
            incomingEvent.type === 'school_saved');

        if (col && isSingleColEvent) {
          const rows = await withTimeout(
            this.idbGetAll(this.db, col),
            `sync_${col}`,
            IDB_HYDRATE_TIMEOUT_MS
          );
          (this.cache as unknown as Record<CollectionName, unknown[]>)[col] = rows;
          this.invalidateIndex(col);
        } else {
          await this.hydrateAllFromIdbIntoCache(this.db);
        }

        if (this.db.objectStoreNames.contains(VAULT_META_STORE)) {
          const storedVaultRows = await withTimeout(
            this.idbGetVaultEntries(this.db),
            'sync_vault'
          );
          this.applyVaultEntries(storedVaultRows);
        }
      } catch {
        const refreshed = readLocalStorageSnapshot();
        if (refreshed) {
          this.cache = refreshed;
          this.invalidateIndex();
          this.needsInitialSeed = false;
        }
        this.vaultBundle = readLocalStorageVaultBundle();
      }
    } else {
      const refreshed = readLocalStorageSnapshot();
      if (refreshed) {
        this.cache = refreshed;
        this.invalidateIndex();
        this.needsInitialSeed = false;
      }
      this.vaultBundle = readLocalStorageVaultBundle();
    }

    this.emitChange(
      {
        type: 'external_sync',
        collection: incomingEvent?.collection,
        schoolId: incomingEvent?.schoolId,
      },
      false
    );
  }

  private assertWriteAllowed<K extends CollectionName>(
    collection: K,
    action: 'write' | 'delete',
    schoolId: string,
    record?: unknown
  ): void {
    if (
      !PANIC_EXEMPT_COLLECTIONS.has(collection) &&
      isSchoolUnderPanicLock(this.vaultBundle.panicModeState, schoolId)
    ) {
      throw new Error(
        'سامانه در حالت اضطراری (قفل فقط‌خواندنی) قرار دارد؛ ثبت، ویرایش یا حذف اطلاعات تا رفع قفل توسط راهبر ارشد غیرفعال است.'
      );
    }

    if (!this.authContext) return;
    const decision = authorizeMutation(this.authContext, collection, action, {
      schoolId,
      record,
    });
    if (!decision.allowed) {
      throw new Error(decision.reasonFa ?? 'عدم دسترسی برای انجام این عملیات.');
    }
  }

  constructor() {
    this.vaultBundle = readLocalStorageVaultBundle();
    const ls = readLocalStorageSnapshot();
    if (ls) {
      this.cache = ls;
      this.backendMode = 'localstorage';
      this.needsInitialSeed = false;
    } else {
      this.cache = createEmptyStore();
      this.backendMode = 'memory';
      this.needsInitialSeed = true;
    }

    if (typeof window !== 'undefined') {
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          this.broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
          this.broadcastChannel.onmessage = (msg: MessageEvent<RepositoryChangeEvent>) => {
            if (msg.data && msg.data.sourceTabId !== this.tabId) {
              void this.handleExternalSync(msg.data);
            }
          };
        } catch {
          this.broadcastChannel = null;
        }
      }
      window.addEventListener('storage', (evt: StorageEvent) => {
        if ((evt.key === LS_STORAGE_KEY || evt.key === LS_VAULT_META_KEY) && evt.newValue) {
          void this.handleExternalSync();
        }
      });
    }
  }

  public getSyncSnapshot(): SeedDataset {
    return this.cache;
  }

  public async init(): Promise<StorageBackendMode> {
    if (this.initialized) return this.backendMode;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.performInit().finally(() => {
      this.initPromise = null;
    });
    return this.initPromise;
  }

  private async ensureCacheSeededOrUpgraded(): Promise<{
    mutated: boolean;
    mutatedCollections: Set<CollectionName>;
  }> {
    if (this.needsInitialSeed || this.cache.schools.length === 0) {
      const { generateSeedDataset } = await import('./seedData');
      this.cache = generateSeedDataset();
      this.invalidateIndex();
      this.needsInitialSeed = false;
      return { mutated: true, mutatedCollections: new Set(ALL_COLLECTIONS) };
    }
    const { dataset: upgraded, mutated, mutatedCollections } =
      await hydrateMissingCollectionsAsync(this.cache);
    if (mutated) {
      this.cache = upgraded;
      for (const col of mutatedCollections) {
        this.invalidateIndex(col);
      }
    }
    return { mutated, mutatedCollections };
  }

  private async hydrateAllFromIdbIntoCache(db: IDBDatabase): Promise<SeedDataset> {
    const hydrated = createEmptyStore();
    for (let i = 0; i < ALL_COLLECTIONS.length; i += HYDRATE_CONCURRENCY) {
      const batch = ALL_COLLECTIONS.slice(i, i + HYDRATE_CONCURRENCY);
      const results = await Promise.all(
        batch.map(async (col) => {
          const rows = await withTimeout(
            this.idbGetAll(db, col),
            `hydrate_${col}`,
            IDB_HYDRATE_TIMEOUT_MS
          );
          return [col, rows] as const;
        })
      );
      for (const [col, rows] of results) {
        (hydrated as unknown as Record<CollectionName, unknown[]>)[col] = rows;
      }
    }
    this.cache = hydrated;
    this.invalidateIndex();
    this.needsInitialSeed = false;
    return hydrated;
  }

  private applyVaultEntries(storedVaultRows: Array<{ key: string; value: unknown }>): void {
    if (storedVaultRows.length === 0) return;
    const map = new Map(storedVaultRows.map((r) => [r.key, r.value]));
    if (map.has('vaultMeta')) {
      this.vaultBundle.vaultMeta = map.get('vaultMeta') as MigrationVaultMeta;
    }
    if (map.has('panicModeState')) {
      this.vaultBundle.panicModeState = {
        ...DEFAULT_PANIC_MODE_STATE,
        ...(map.get('panicModeState') as PanicModeState),
      };
    }
    if (map.has('preMigrationSnapshot')) {
      this.vaultBundle.preMigrationSnapshot = map.get('preMigrationSnapshot') as string | null;
    }
    if (map.has('dailyRollingSnapshots')) {
      const arr = map.get('dailyRollingSnapshots');
      if (Array.isArray(arr)) {
        this.vaultBundle.dailyRollingSnapshots = (arr as DailyRollingSnapshot[]).slice(
          0,
          MAX_DAILY_ROLLING_SNAPSHOTS
        );
      }
    }
  }

  private async syncInitialWithChabokan(): Promise<void> {
    const remote = await chabokanSyncClient.pullSnapshot();
    if (
      remote?.ok &&
      remote.dataset &&
      Array.isArray(remote.dataset.schools) &&
      remote.dataset.schools.length > 0
    ) {
      const mergedBase = { ...createEmptyStore(), ...remote.dataset };
      const { dataset: upgraded, mutated, mutatedCollections } =
        await hydrateMissingCollectionsAsync(mergedBase);
      this.cache = upgraded;
      this.invalidateIndex();
      this.needsInitialSeed = false;
      if (remote.vaultBundle) {
        this.vaultBundle = {
          ...createDefaultVaultBundle(),
          ...remote.vaultBundle,
        };
        writeLocalStorageVaultBundle(this.vaultBundle);
      }
      if (this.db) {
        await this.flushAllToIdb(this.db, this.cache);
      }
      this.scheduleLocalStorageMirror(true);
      this.emitChange({ type: 'restore' }, false);
      if (mutated) {
        for (const col of mutatedCollections) {
          void chabokanSyncClient.pushUpsert(col, this.cache[col]);
        }
      }
      return;
    }

    await chabokanSyncClient.pushSnapshot({
      onlyIfEmpty: true,
      dataset: this.cache,
      vaultBundle: this.vaultBundle,
    });
  }

  private startRemoteSyncPolling(): void {
    if (typeof window === 'undefined' || this.remotePollingStarted) return;
    this.remotePollingStarted = true;
    window.setInterval(() => {
      if (document.visibilityState !== 'visible' || chabokanSyncClient.isBusy()) return;
      void (async () => {
        const health = await chabokanSyncClient.checkHealth();
        if (!health?.ok || !health.hasData) return;
        const remoteRev = health.revision ?? 0;
        if (remoteRev <= chabokanSyncClient.getRevision()) return;

        const snap = await chabokanSyncClient.pullSnapshot();
        if (!snap?.ok || !snap.dataset || !Array.isArray(snap.dataset.schools)) return;
        this.cache = { ...createEmptyStore(), ...snap.dataset };
        this.invalidateIndex();
        if (snap.vaultBundle) {
          this.vaultBundle = {
            ...createDefaultVaultBundle(),
            ...snap.vaultBundle,
          };
          writeLocalStorageVaultBundle(this.vaultBundle);
        }
        if (this.db) {
          await this.flushAllToIdb(this.db, this.cache);
        }
        this.scheduleLocalStorageMirror(true);
        this.emitChange({ type: 'external_sync' }, false);
      })();
    }, 4000);
  }

  private async performInit(): Promise<StorageBackendMode> {
    if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
      const { mutated } = await this.ensureCacheSeededOrUpgraded();
      this.backendMode = writeLocalStorageSnapshot(this.cache) ? 'localstorage' : 'memory';
      this.initialized = true;
      if (mutated) {
        this.emitChange({ type: 'reset' }, false);
      }
      await this.syncInitialWithChabokan();
      this.startRemoteSyncPolling();
      return this.backendMode;
    }

    try {
      const db = await withTimeout(this.openDatabase(), 'open');
      this.db = db;

      const existingSchools = await withTimeout(
        this.idbGetAll<School>(db, 'schools'),
        'read_schools',
        IDB_HYDRATE_TIMEOUT_MS
      );

      if (existingSchools.length > 0) {
        const hydrated = await this.hydrateAllFromIdbIntoCache(db);
        const { dataset: upgraded, mutated, mutatedCollections } =
          await hydrateMissingCollectionsAsync(hydrated);
        this.cache = upgraded;
        this.needsInitialSeed = false;
        if (mutated) {
          for (const col of mutatedCollections) {
            this.invalidateIndex(col);
            const rows = upgraded[col] as CollectionTypeMap[typeof col][];
            if (rows.length > 0) {
              await this.idbPutItemsChunked(db, col, rows, `upgrade_${col}`);
            }
          }
        }
        this.scheduleLocalStorageMirror();
      } else {
        await this.ensureCacheSeededOrUpgraded();
        await this.flushAllToIdb(db, this.cache);
        this.scheduleLocalStorageMirror();
      }

      if (db.objectStoreNames.contains(VAULT_META_STORE)) {
        const storedVaultRows = await withTimeout(
          this.idbGetVaultEntries(db),
          'read_vault_metadata'
        );
        if (storedVaultRows.length > 0) {
          this.applyVaultEntries(storedVaultRows);
          writeLocalStorageVaultBundle(this.vaultBundle);
        } else {
          await this.persistVaultBundleToIdb(db);
        }
      }

      this.backendMode = 'indexeddb';
      this.initialized = true;
      this.emitChange({ type: 'reset' }, false);
      await this.syncInitialWithChabokan();
      this.startRemoteSyncPolling();
      return this.backendMode;
    } catch {
      this.db = null;
      await this.ensureCacheSeededOrUpgraded();
      this.backendMode = writeLocalStorageSnapshot(this.cache) ? 'localstorage' : 'memory';
      this.initialized = true;
      this.emitChange({ type: 'reset' }, false);
      await this.syncInitialWithChabokan();
      this.startRemoteSyncPolling();
      return this.backendMode;
    }
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        for (const col of ALL_COLLECTIONS) {
          if (!db.objectStoreNames.contains(col)) {
            const store = db.createObjectStore(col, { keyPath: 'id' });
            if (col !== 'schools') {
              store.createIndex('schoolId', 'schoolId', { unique: false });
            }
          }
        }
        if (!db.objectStoreNames.contains(VAULT_META_STORE)) {
          db.createObjectStore(VAULT_META_STORE, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
      request.onblocked = () => reject(new Error('IndexedDB open blocked'));
    });
  }

  private idbGetVaultEntries(db: IDBDatabase): Promise<Array<{ key: string; value: unknown }>> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_META_STORE, 'readonly');
      const req = tx.objectStore(VAULT_META_STORE).getAll();
      req.onsuccess = () => resolve((req.result as Array<{ key: string; value: unknown }>) ?? []);
      req.onerror = () => reject(req.error ?? new Error('IDB vault read failed'));
    });
  }

  private async persistVaultBundleToIdb(dbOverride?: IDBDatabase | null): Promise<void> {
    writeLocalStorageVaultBundle(this.vaultBundle);
    void chabokanSyncClient.pushVaultBundle(this.vaultBundle);
    const targetDb = dbOverride ?? this.db;
    if (!targetDb || !targetDb.objectStoreNames.contains(VAULT_META_STORE)) return;
    try {
      await withTimeout(
        new Promise<void>((resolve, reject) => {
          const tx = targetDb.transaction(VAULT_META_STORE, 'readwrite');
          const store = tx.objectStore(VAULT_META_STORE);
          store.put({ key: 'vaultMeta', value: this.vaultBundle.vaultMeta });
          store.put({ key: 'panicModeState', value: this.vaultBundle.panicModeState });
          store.put({ key: 'preMigrationSnapshot', value: this.vaultBundle.preMigrationSnapshot });
          store.put({ key: 'dailyRollingSnapshots', value: this.vaultBundle.dailyRollingSnapshots });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('IDB vault write failed'));
        }),
        'write_vault_metadata'
      );
    } catch {
      // Fall back gracefully without hanging
    }
  }

  private idbGetAll<T>(db: IDBDatabase, storeName: CollectionName): Promise<T[]> {
    return new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error ?? new Error(`IDB getAll failed: ${storeName}`));
    });
  }

  private idbPutItemsSingleTx<K extends CollectionName>(
    db: IDBDatabase,
    storeName: K,
    items: CollectionTypeMap[K][]
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (let i = 0; i < items.length; i++) {
        store.put(items[i]);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`IDB put failed: ${storeName}`));
      tx.onabort = () => reject(new Error(`IDB put aborted: ${storeName}`));
    });
  }

  private async idbPutItemsChunked<K extends CollectionName>(
    db: IDBDatabase,
    storeName: K,
    items: CollectionTypeMap[K][],
    label: string
  ): Promise<void> {
    if (items.length === 0) return;
    if (items.length <= IDB_WRITE_CHUNK_SIZE) {
      await withTimeout(
        this.idbPutItemsSingleTx(db, storeName, items),
        label,
        computeBatchTimeoutMs(items.length)
      );
      return;
    }

    for (let offset = 0; offset < items.length; offset += IDB_WRITE_CHUNK_SIZE) {
      const chunk = items.slice(offset, offset + IDB_WRITE_CHUNK_SIZE);
      await withTimeout(
        this.idbPutItemsSingleTx(db, storeName, chunk),
        `${label}_chunk_${offset}`,
        computeBatchTimeoutMs(chunk.length)
      );
      if (offset + IDB_WRITE_CHUNK_SIZE < items.length) {
        await yieldToMain();
      }
    }
  }

  private idbClearStore(db: IDBDatabase, storeName: CollectionName): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`IDB clear failed: ${storeName}`));
    });
  }

  private idbDeleteKeys(db: IDBDatabase, storeName: CollectionName, keys: string[]): Promise<void> {
    if (keys.length === 0) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const k of keys) {
        store.delete(k);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`IDB delete failed: ${storeName}`));
      tx.onabort = () => reject(new Error(`IDB delete aborted: ${storeName}`));
    });
  }

  private async flushAllToIdb(db: IDBDatabase, dataset: SeedDataset): Promise<void> {
    for (const col of ALL_COLLECTIONS) {
      const rows = dataset[col] as CollectionTypeMap[typeof col][];
      if (rows.length > 0) {
        await this.idbPutItemsChunked(db, col, rows, `seed_${col}`);
      }
    }
  }

  private async persistItemToIdb<K extends CollectionName>(
    collection: K,
    items: CollectionTypeMap[K][]
  ): Promise<void> {
    if (this.db) {
      try {
        await this.idbPutItemsChunked(this.db, collection, items, `put_${collection}`);
        this.scheduleLocalStorageMirror();
        return;
      } catch {
        this.db = null;
        this.backendMode = 'localstorage';
      }
    }
    this.scheduleLocalStorageMirror();
  }

  public async getAllSchools(): Promise<School[]> {
    return this.cache.schools
      .filter((s) => !isRecordSoftDeleted(s))
      .map((s) => normalizeRecordDefaults(s).record);
  }

  public async saveSchool(school: School): Promise<void> {
    this.assertWriteAllowed('schools', 'write', school.schoolId, school);
    const idxMap = this.getIdIndex('schools');
    const idx = idxMap.get(school.id);
    const normalized = normalizeRecordDefaults(school).record;
    const versioned: School =
      idx !== undefined
        ? {
            ...normalized,
            recordVersion:
              Math.max(
                (this.cache.schools[idx] as SoftDeleteVersionFields).recordVersion ?? 1,
                (normalized as SoftDeleteVersionFields).recordVersion ?? 1
              ) + 1,
          }
        : normalized;
    if (idx !== undefined) {
      this.cache.schools[idx] = versioned;
    } else {
      idxMap.set(versioned.id, this.cache.schools.length);
      this.cache.schools.push(versioned);
    }
    await this.persistItemToIdb('schools', [versioned]);
    void chabokanSyncClient.pushUpsert('schools', [versioned]);
    this.emitChange({ type: 'school_saved', collection: 'schools', schoolId: versioned.schoolId });
  }

  public async getBySchool<K extends CollectionName>(
    collection: K,
    schoolId: string
  ): Promise<CollectionTypeMap[K][]> {
    if (this.authContext) {
      const readDecision = assertTenantReadAccess(this.authContext.session, collection, schoolId);
      if (!readDecision.allowed) {
        throw new Error(readDecision.reasonFa ?? 'عدم دسترسی به داده‌های مدرسه انتخاب‌شده.');
      }
    }
    const list = this.cache[collection] as CollectionTypeMap[K][];
    const out: CollectionTypeMap[K][] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.schoolId === schoolId && !isRecordSoftDeleted(item)) {
        out.push(normalizeRecordDefaults(item).record);
      }
    }
    return out;
  }

  public async appendSecurityAuditLog(entry: SecurityAuditLogEntry): Promise<void> {
    const sealed = sealAuditEntrySync(
      normalizeRecordDefaults(entry).record,
      this.cache.security_audit_logs
    );
    this.cache.security_audit_logs = [sealed, ...this.cache.security_audit_logs].slice(0, 1000);
    this.invalidateIndex('security_audit_logs');
    await this.persistItemToIdb('security_audit_logs', [sealed]);
    void chabokanSyncClient.pushUpsert('security_audit_logs', [sealed]);
    this.emitChange({ type: 'put', collection: 'security_audit_logs', schoolId: sealed.schoolId });
  }

  public async putItem<K extends CollectionName>(
    collection: K,
    item: CollectionTypeMap[K]
  ): Promise<void> {
    this.assertWriteAllowed(collection, 'write', item.schoolId, item);
    const list = this.cache[collection] as CollectionTypeMap[K][];
    let staleKeys: string[] = [];
    if (collection === 'school_branding_configs') {
      staleKeys = list
        .filter((existing) => existing.schoolId === item.schoolId && existing.id !== item.id)
        .map((existing) => existing.id);
      if (staleKeys.length > 0) {
        const staleSet = new Set(staleKeys);
        for (let i = list.length - 1; i >= 0; i -= 1) {
          if (staleSet.has(list[i].id)) {
            list.splice(i, 1);
          }
        }
        this.invalidateIndex(collection);
      }
    }

    const idxMap = this.getIdIndex(collection);
    const idx = idxMap.get(item.id);
    const normalized = normalizeRecordDefaults(item).record;
    const versioned =
      idx !== undefined
        ? ({
            ...normalized,
            recordVersion:
              Math.max(
                (list[idx] as SoftDeleteVersionFields).recordVersion ?? 1,
                (normalized as SoftDeleteVersionFields).recordVersion ?? 1
              ) + 1,
          } as CollectionTypeMap[K])
        : normalized;

    if (idx !== undefined) {
      list[idx] = versioned;
    } else {
      idxMap.set(versioned.id, list.length);
      list.push(versioned);
    }

    if (staleKeys.length > 0 && this.db) {
      try {
        await withTimeout(this.idbDeleteKeys(this.db, collection, staleKeys), `del_${collection}`);
      } catch {
        // ignore cleanup failure
      }
    }
    await this.persistItemToIdb(collection, [versioned]);
    void chabokanSyncClient.pushUpsert(collection, [versioned]);
    this.emitChange({ type: 'put', collection, schoolId: versioned.schoolId });
  }

  public async putMany<K extends CollectionName>(
    collection: K,
    items: CollectionTypeMap[K][]
  ): Promise<void> {
    if (items.length === 0) return;
    for (let i = 0; i < items.length; i++) {
      this.assertWriteAllowed(collection, 'write', items[i].schoolId, items[i]);
    }
    const list = this.cache[collection] as CollectionTypeMap[K][];
    const staleKeys: string[] = [];
    if (collection === 'school_branding_configs') {
      const incomingBySchool = new Map(items.map((it) => [it.schoolId, it.id]));
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const incomingId = incomingBySchool.get(list[i].schoolId);
        if (incomingId && list[i].id !== incomingId) {
          staleKeys.push(list[i].id);
          list.splice(i, 1);
        }
      }
      if (staleKeys.length > 0) this.invalidateIndex(collection);
    }

    const idxMap = this.getIdIndex(collection);
    const persistedItems: CollectionTypeMap[K][] = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const normalized = normalizeRecordDefaults(item).record;
      const idx = idxMap.get(item.id);
      if (idx !== undefined) {
        const versioned = {
          ...normalized,
          recordVersion:
            Math.max(
              (list[idx] as SoftDeleteVersionFields).recordVersion ?? 1,
              (normalized as SoftDeleteVersionFields).recordVersion ?? 1
            ) + 1,
        } as CollectionTypeMap[K];
        list[idx] = versioned;
        persistedItems[i] = versioned;
      } else {
        idxMap.set(normalized.id, list.length);
        list.push(normalized);
        persistedItems[i] = normalized;
      }
    }
    if (staleKeys.length > 0 && this.db) {
      try {
        await withTimeout(this.idbDeleteKeys(this.db, collection, staleKeys), `del_${collection}`);
      } catch {
        // ignore cleanup failure
      }
    }
    await this.persistItemToIdb(collection, persistedItems);
    void chabokanSyncClient.pushUpsert(collection, persistedItems);
    this.emitChange({ type: 'putMany', collection, schoolId: items[0]?.schoolId });
  }

  public async deleteItem<K extends CollectionName>(
    collection: K,
    schoolId: string,
    id: string
  ): Promise<void> {
    this.assertWriteAllowed(collection, 'delete', schoolId);
    const list = this.cache[collection] as CollectionTypeMap[K][];
    const idx = this.getIdIndex(collection).get(id);
    if (idx === undefined || list[idx]?.schoolId !== schoolId) return;

    const target = list[idx];
    const nowIso = new Date().toISOString();
    const softDeleted = {
      ...normalizeRecordDefaults(target).record,
      recordVersion: ((target as SoftDeleteVersionFields).recordVersion ?? 1) + 1,
      deletedAtIso: nowIso,
      deletedByUserId: this.authContext?.session?.userId ?? 'system',
      deletedByName: this.authContext?.session?.displayName ?? 'کاربر سامانه',
    } as CollectionTypeMap[K];

    list[idx] = softDeleted;
    await this.persistItemToIdb(collection, [softDeleted]);
    void chabokanSyncClient.pushSoftDelete(collection, schoolId, id, softDeleted, false);
    this.emitChange({ type: 'delete', collection, schoolId });
  }

  public async getSoftDeletedItems(schoolId?: string): Promise<SoftDeletedRecordEntry[]> {
    const entries: SoftDeletedRecordEntry[] = [];
    for (const col of ALL_COLLECTIONS) {
      if (col === 'security_audit_logs' || col === 'recovery_snapshots') continue;
      const list = this.cache[col] as unknown as Array<
        Record<string, unknown> & SoftDeleteVersionFields & { id: string; schoolId: string }
      >;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!isRecordSoftDeleted(item)) continue;
        if (schoolId && item.schoolId !== schoolId) continue;
        const deletedAtIso = item.deletedAtIso as string;
        const deletedDate = new Date(deletedAtIso);
        const deletedAtJalali = Number.isNaN(deletedDate.getTime())
          ? getTodayJalali()
          : dateToJalaliString(deletedDate);
        const deletedAtTimeHm = Number.isNaN(deletedDate.getTime())
          ? '۰۰:۰۰'
          : `${String(deletedDate.getHours()).padStart(2, '0')}:${String(deletedDate.getMinutes()).padStart(2, '0')}`;
        const { titleFa, subtitleFa } = extractRecordDisplayTitle(col, item);
        entries.push({
          id: item.id,
          collection: col,
          collectionLabelFa: getCollectionLabelFa(col),
          schoolId: item.schoolId,
          titleFa,
          subtitleFa,
          recordVersion: item.recordVersion ?? 1,
          deletedAtIso,
          deletedAtJalali,
          deletedAtTimeHm,
          deletedByUserId: item.deletedByUserId ?? 'system',
          deletedByName: item.deletedByName ?? 'کاربر سامانه',
        });
      }
    }
    return entries.sort((a, b) => b.deletedAtIso.localeCompare(a.deletedAtIso));
  }

  public async restoreSoftDeletedItem<K extends CollectionName>(
    collection: K,
    schoolId: string,
    id: string
  ): Promise<boolean> {
    this.assertWriteAllowed(collection, 'write', schoolId);
    const list = this.cache[collection] as CollectionTypeMap[K][];
    const idx = this.getIdIndex(collection).get(id);
    if (
      idx === undefined ||
      list[idx]?.schoolId !== schoolId ||
      !isRecordSoftDeleted(list[idx])
    ) {
      return false;
    }

    const target = list[idx];
    const restored = {
      ...normalizeRecordDefaults(target).record,
      recordVersion: ((target as SoftDeleteVersionFields).recordVersion ?? 1) + 1,
      deletedAtIso: null,
      deletedByUserId: null,
      deletedByName: null,
    } as CollectionTypeMap[K];

    list[idx] = restored;
    await this.persistItemToIdb(collection, [restored]);
    void chabokanSyncClient.pushSoftDelete(collection, schoolId, id, restored, true);
    this.emitChange({ type: 'restore_soft_delete', collection, schoolId });
    return true;
  }

  public getVaultMeta(): MigrationVaultMeta {
    return structuredClone(this.vaultBundle.vaultMeta);
  }

  public async saveVaultMeta(meta: MigrationVaultMeta): Promise<void> {
    this.vaultBundle.vaultMeta = structuredClone(meta);
    await this.persistVaultBundleToIdb();
    this.emitChange({ type: 'vault_updated' });
  }

  public getPanicModeState(): PanicModeState {
    return structuredClone(this.vaultBundle.panicModeState);
  }

  public async savePanicModeState(state: PanicModeState): Promise<void> {
    this.vaultBundle.panicModeState = structuredClone(state);
    await this.persistVaultBundleToIdb();
    this.emitChange({ type: 'panic_mode_changed' });
  }

  public getDailyRollingSnapshots(): DailyRollingSnapshot[] {
    return structuredClone(this.vaultBundle.dailyRollingSnapshots);
  }

  public async saveDailyRollingSnapshot(snapshot: DailyRollingSnapshot): Promise<void> {
    const existing = this.vaultBundle.dailyRollingSnapshots.filter((item) => {
      if (snapshot.trigger === 'auto_daily' && item.trigger === 'auto_daily') {
        return item.jalaliDate !== snapshot.jalaliDate;
      }
      return item.id !== snapshot.id;
    });
    this.vaultBundle.dailyRollingSnapshots = [snapshot, ...existing].slice(
      0,
      MAX_DAILY_ROLLING_SNAPSHOTS
    );
    await this.persistVaultBundleToIdb();
    this.emitChange({ type: 'vault_updated' });
  }

  public async savePreMigrationSnapshot(snapshotJson: string): Promise<void> {
    this.vaultBundle.preMigrationSnapshot = snapshotJson;
    this.vaultBundle.vaultMeta = {
      ...this.vaultBundle.vaultMeta,
      preMigrationSnapshotAtIso: new Date().toISOString(),
    };
    await this.persistVaultBundleToIdb();
  }

  public getPreMigrationSnapshot(): string | null {
    return this.vaultBundle.preMigrationSnapshot;
  }

  public async replaceEntireDataset(newDataset: SeedDataset): Promise<void> {
    this.cache = cloneDatasetShallow(newDataset);
    this.invalidateIndex();
    this.scheduleLocalStorageMirror(true);
    void chabokanSyncClient.pushSnapshot({
      dataset: this.cache,
      vaultBundle: this.vaultBundle,
    });
    this.emitChange({ type: 'restore' });
    if (this.db) {
      try {
        for (const col of ALL_COLLECTIONS) {
          await this.clearAndWriteIdbStore(this.db, col, this.cache[col], `replace_${col}`);
        }
      } catch {
        this.db = null;
        this.backendMode = 'localstorage';
      }
    }
  }

  public async getCollectionCountsBySchool(
    schoolId: string
  ): Promise<Record<CollectionName, number>> {
    const counts = {} as Record<CollectionName, number>;
    for (const col of ALL_COLLECTIONS) {
      const list = this.cache[col];
      let count = 0;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.schoolId === schoolId && !isRecordSoftDeleted(item)) {
          count++;
        }
      }
      counts[col] = count;
    }
    return counts;
  }

  public async exportSchoolBackup(schoolId: string): Promise<BackupPayload> {
    if (this.authContext) {
      const decision = authorizeBackupOperation(this.authContext, 'single_school', schoolId);
      if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی پشتیبان‌گیری.');
    }

    const data = createEmptyStore();
    for (const col of ALL_COLLECTIONS) {
      const dest = data as unknown as Record<CollectionName, unknown[]>;
      if (GLOBAL_ONLY_COLLECTIONS.has(col)) {
        dest[col] = [];
      } else if (col === 'academic_years') {
        dest[col] = [...this.cache.academic_years];
      } else if (col === 'mock_exams') {
        dest[col] = this.cache.mock_exams.filter(
          (x) => x.schoolId === schoolId || x.scope === 'complex'
        );
      } else {
        const list = (this.cache[col] ?? []) as Array<{ schoolId: string }>;
        dest[col] = list.filter((x) => x.schoolId === schoolId);
      }
    }

    return {
      schemaVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      scope: 'single_school',
      schoolId,
      data,
    };
  }

  public async exportComplexBackup(): Promise<BackupPayload> {
    if (this.authContext) {
      const decision = authorizeBackupOperation(this.authContext, 'complex_wide');
      if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی پشتیبان‌گیری کل مجموعه.');
    }
    return {
      schemaVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      scope: 'complex_wide',
      data: cloneDatasetShallow(this.cache),
    };
  }

  public async restoreBackup(payload: BackupPayload): Promise<void> {
    if (this.authContext) {
      const decision = authorizeBackupOperation(this.authContext, payload.scope, payload.schoolId);
      if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی بازیابی پشتیبان.');
    }
    if (payload.scope === 'complex_wide') {
      const restored = createEmptyStore();
      for (const col of ALL_COLLECTIONS) {
        const incoming = payload.data[col];
        (restored as unknown as Record<CollectionName, unknown[]>)[col] = Array.isArray(incoming)
          ? [...incoming]
          : [];
      }
      this.cache = (await hydrateMissingCollectionsAsync(restored)).dataset;
      this.invalidateIndex();
      this.needsInitialSeed = false;
    } else if (payload.schoolId) {
      const targetSchoolId = payload.schoolId;
      for (const col of ALL_COLLECTIONS) {
        const existingOtherSchools = this.cache[col].filter(
          (item) => item.schoolId !== targetSchoolId
        );
        const incoming = payload.data[col] ?? [];
        (this.cache as unknown as Record<CollectionName, unknown[]>)[col] = [
          ...existingOtherSchools,
          ...incoming,
        ];
      }
      this.invalidateIndex();
    }

    this.scheduleLocalStorageMirror(true);
    void chabokanSyncClient.pushSnapshot({
      dataset: this.cache,
      vaultBundle: this.vaultBundle,
    });
    this.emitChange({ type: 'restore', schoolId: payload.schoolId });

    if (this.db) {
      try {
        for (const col of ALL_COLLECTIONS) {
          await this.clearAndWriteIdbStore(this.db, col, this.cache[col], `restore_${col}`);
        }
      } catch {
        this.db = null;
        this.backendMode = 'localstorage';
      }
    }
  }

  private async clearAndWriteIdbStore<K extends CollectionName>(
    db: IDBDatabase,
    storeName: K,
    items: CollectionTypeMap[K][],
    label: string
  ): Promise<void> {
    await withTimeout(this.idbClearStore(db, storeName), `${label}_clear`, IDB_HYDRATE_TIMEOUT_MS);
    if (items.length > 0) {
      await this.idbPutItemsChunked(db, storeName, items, label);
    }
  }

  public async resetToSeed(): Promise<void> {
    const { generateSeedDataset } = await import('./seedData');
    this.cache = generateSeedDataset();
    this.invalidateIndex();
    this.needsInitialSeed = false;
    this.lsQuotaExceeded = false;
    this.scheduleLocalStorageMirror(true);
    void chabokanSyncClient.pushSnapshot({
      dataset: this.cache,
      vaultBundle: this.vaultBundle,
    });
    this.emitChange({ type: 'reset' });
    if (this.db) {
      try {
        for (const col of ALL_COLLECTIONS) {
          await this.clearAndWriteIdbStore(this.db, col, this.cache[col], `reset_${col}`);
        }
      } catch {
        this.db = null;
        this.backendMode = 'localstorage';
      }
    }
  }
}

export const productionRepository = new LocalIndexedDBAdapter();

class SwitchableRepositoryProxy implements IDataRepository {
  private sandboxActive: boolean = Boolean(loadTrainingSandboxSession());
  private proxyListeners = new Set<RepositoryChangeListener>();

  constructor() {
    productionRepository.subscribe((event) => {
      if (!this.sandboxActive) this.forwardEvent(event);
    });
    trainingSandboxRepository.subscribe((event) => {
      if (this.sandboxActive) this.forwardEvent(event);
    });
  }

  private forwardEvent(event: RepositoryChangeEvent): void {
    this.proxyListeners.forEach((listener) => {
      try {
        listener(event);
      } catch {
        // isolate listener errors
      }
    });
  }

  private active() {
    return this.sandboxActive ? trainingSandboxRepository : productionRepository;
  }

  public isSandboxMode(): boolean {
    return this.sandboxActive;
  }

  public setSandboxMode(enabled: boolean): void {
    this.sandboxActive = enabled;
  }

  public get backendMode(): StorageBackendMode {
    return this.active().backendMode;
  }

  public get schemaVersion(): number {
    return this.active().schemaVersion;
  }

  public setAuthContext(auth: AuthGuardContext | null): void {
    this.active().setAuthContext(auth);
  }

  public subscribe(listener: RepositoryChangeListener): () => void {
    this.proxyListeners.add(listener);
    return () => {
      this.proxyListeners.delete(listener);
    };
  }

  public getSyncSnapshot(): SeedDataset {
    return this.active().getSyncSnapshot();
  }

  public init(): Promise<StorageBackendMode> {
    return this.active().init();
  }

  public getAllSchools(): Promise<School[]> {
    return this.active().getAllSchools();
  }

  public saveSchool(school: School): Promise<void> {
    return this.active().saveSchool(school);
  }

  public getBySchool<K extends CollectionName>(
    collection: K,
    schoolId: string
  ): Promise<CollectionTypeMap[K][]> {
    return this.active().getBySchool(collection, schoolId);
  }

  public appendSecurityAuditLog(entry: SecurityAuditLogEntry): Promise<void> {
    return this.active().appendSecurityAuditLog(entry);
  }

  public putItem<K extends CollectionName>(
    collection: K,
    item: CollectionTypeMap[K]
  ): Promise<void> {
    return this.active().putItem(collection, item);
  }

  public putMany<K extends CollectionName>(
    collection: K,
    items: CollectionTypeMap[K][]
  ): Promise<void> {
    return this.active().putMany(collection, items);
  }

  public deleteItem<K extends CollectionName>(
    collection: K,
    schoolId: string,
    id: string
  ): Promise<void> {
    return this.active().deleteItem(collection, schoolId, id);
  }

  public getSoftDeletedItems(schoolId?: string): Promise<SoftDeletedRecordEntry[]> {
    return this.active().getSoftDeletedItems(schoolId);
  }

  public restoreSoftDeletedItem<K extends CollectionName>(
    collection: K,
    schoolId: string,
    id: string
  ): Promise<boolean> {
    return this.active().restoreSoftDeletedItem(collection, schoolId, id);
  }

  public getVaultMeta(): MigrationVaultMeta {
    return this.active().getVaultMeta();
  }

  public saveVaultMeta(meta: MigrationVaultMeta): Promise<void> {
    return this.active().saveVaultMeta(meta);
  }

  public getPanicModeState(): PanicModeState {
    return this.active().getPanicModeState();
  }

  public savePanicModeState(state: PanicModeState): Promise<void> {
    return this.active().savePanicModeState(state);
  }

  public getDailyRollingSnapshots(): DailyRollingSnapshot[] {
    return this.active().getDailyRollingSnapshots();
  }

  public saveDailyRollingSnapshot(snapshot: DailyRollingSnapshot): Promise<void> {
    return this.active().saveDailyRollingSnapshot(snapshot);
  }

  public savePreMigrationSnapshot(snapshotJson: string): Promise<void> {
    return this.active().savePreMigrationSnapshot(snapshotJson);
  }

  public getPreMigrationSnapshot(): string | null {
    return this.active().getPreMigrationSnapshot();
  }

  public replaceEntireDataset(newDataset: SeedDataset): Promise<void> {
    return this.active().replaceEntireDataset(newDataset);
  }

  public getCollectionCountsBySchool(
    schoolId: string
  ): Promise<Record<CollectionName, number>> {
    return this.active().getCollectionCountsBySchool(schoolId);
  }

  public exportSchoolBackup(schoolId: string): Promise<BackupPayload> {
    return this.active().exportSchoolBackup(schoolId);
  }

  public exportComplexBackup(): Promise<BackupPayload> {
    return this.active().exportComplexBackup();
  }

  public restoreBackup(payload: BackupPayload): Promise<void> {
    return this.active().restoreBackup(payload);
  }

  public resetToSeed(): Promise<void> {
    return this.active().resetToSeed();
  }
}

export const sharedRepository = new SwitchableRepositoryProxy();
