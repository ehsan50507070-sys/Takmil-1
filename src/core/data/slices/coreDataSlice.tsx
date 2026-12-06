// Core Data Slice — Schools, Complexes, Classes, Students, Teachers, Academic Years, Smart Import & Search
import React, { createContext, useCallback, useContext, useMemo } from 'react';
import {
  getNearestActiveWorkday,
  getTodayJalali,
} from '../../../lib/jalali';
import type {
  AcademicYear,
  Applicant,
  ApplicantStatus,
  ClassRoom,
  ClinicVisitRecord,
  GradeCapacity,
  GradebookEntry,
  HealthScreeningRecord,
  JalaliAcademicMonth,
  ScheduleSlot,
  School,
  SidaAnalyticsGradeRecord,
  StaffElectronicProfile,
  Student,
  StudentElectronicProfile,
  StudentHealthProfile,
  Teacher,
  EducationalComplex,
  SchoolGradeLevel,
  StudentTransferLog,
  ImportMappingTemplate,
  AppealTermType,
  SidaEnrollmentStatus,
} from '../../../types/domain';
import type {
  ExistingSchoolLookup,
} from '../../../services/smartImport/importPipeline';
import {
  SMART_IMPORT_TARGET_LABELS_FA,
} from '../../../services/smartImport/columnMatcher';
import {
  normalizePersianText,
} from '../../../services/smartImport/iranianValidators';
import type {
  SmartImportCommitPayload,
  SmartImportCommitReceipt,
} from '../../../services/smartImport/types';
import {
  isSchoolUnderPanicLock,
} from '../../security/DataIntegrityGuard';
import {
  scoreToDescriptiveLevel,
} from '../../../plugins/gradebook/gradebookHelpers';
import {
  createStudentWithInitialCredentials,
  ensureStudentDualCredentials,
  ensureTeacherHashed,
} from '../../auth/authService';
import {
  authorizeMutation,
} from '../../auth/policy';
import {
  ROLE_DEFINITIONS,
} from '../../auth/rbac';
import {
  generateUUID,
  sanitizeText,
} from '../../security/sanitize';
import {
  computeStudentAttendanceSummary,
} from '../../plugins/pluginHelpers';
import {
  createNewComplexBundle,
  createNewSchoolBundle,
  GLOBAL_TENANT_ID,
} from '../../super-admin/superAdminHelpers';
import {
  sharedRepository,
} from '../LocalIndexedDBAdapter';
import { DEFAULT_ENABLED_PLUGIN_IDS } from '../seedConstants';
import type { SchoolComparisonRow, SearchFocusTarget, SmartSearchCatalog, MutationResult } from './types';
import { useDataBase, buildActiveViewDataset } from './sliceBase';


export interface CoreDataSliceValue {
  allSchools: School[];
  schools: School[];
  activeSchoolId: string;
  activeSchool: School;
  setActiveSchoolId: (schoolId: string) => void;
  educationalComplexes: EducationalComplex[];
  academicYears: AcademicYear[];
  defaultWorkdayJalali: string;
  classes: ClassRoom[];
  students: Student[];
  teachers: Teacher[];
  teacherNameById: Record<string, string>;
  linkedStudent: Student | null;
  linkedTeacher: Teacher | null;
  teacherAssignedClassIds: string[];
  studentProfiles: StudentElectronicProfile[];
  staffProfiles: StaffElectronicProfile[];
  studentTransferLogs: StudentTransferLog[];
  complexComparison: SchoolComparisonRow[];
  searchCatalog: SmartSearchCatalog;
  searchFocusTarget: SearchFocusTarget | null;
  setSearchFocusTarget: (target: SearchFocusTarget | null) => void;
  clearSearchFocusTarget: () => void;
  importMappingTemplates: ImportMappingTemplate[];
  updateActiveSchool: (updated: School) => Promise<MutationResult>;
  importStudentsBatch: (newStudents: Student[]) => Promise<MutationResult>;
  importTeachersBatch: (newTeachers: Teacher[]) => Promise<MutationResult>;
  upsertStudent: (student: Student) => Promise<MutationResult>;
  setStudentActiveStatus: (studentId: string, active: boolean) => Promise<MutationResult>;
  deleteStudentPermanently: (studentId: string) => Promise<MutationResult>;
  upsertClassRoom: (cls: ClassRoom) => Promise<MutationResult>;
  upsertTeacherWithSchedule: (
    teacher: Teacher,
    teacherSlots: ScheduleSlot[]
  ) => Promise<MutationResult>;
  importSidaStudentsBatch: (
    items: Array<{ student: Student; profile: StudentElectronicProfile }>
  ) => Promise<MutationResult>;
  upsertSingleSidaStudent: (
    student: Student,
    profile: StudentElectronicProfile
  ) => Promise<MutationResult & { savedStudent?: Student }>;
  transferStudentsToClass: (
    studentIds: string[],
    targetClassId: string,
    reason?: string
  ) => Promise<MutationResult & { movedCount?: number }>;
  upsertStudentProfile: (profile: StudentElectronicProfile) => MutationResult;
  upsertStaffProfile: (profile: StaffElectronicProfile) => MutationResult;
  createNewSchool: (input: {
    complexId: string;
    name: string;
    subtitle?: string;
    gradeLevel: SchoolGradeLevel;
    principalName: string;
    phone?: string;
    address?: string;
    logoDataUrl?: string;
    createPrincipalAccount?: boolean;
    principalUsername?: string;
    principalPassword?: string;
  }) => Promise<MutationResult & { school?: School }>;
  updateSchoolUnit: (school: School) => Promise<MutationResult>;
  createNewComplex: (input: {
    name: string;
    description?: string;
    adminFullName: string;
    adminUsername: string;
    adminPassword: string;
    initialSchools: Array<{
      name: string;
      gradeLevel: SchoolGradeLevel;
      principalName: string;
      createPrincipalAccount?: boolean;
      principalUsername?: string;
      principalPassword?: string;
    }>;
  }) => Promise<MutationResult & { complex?: EducationalComplex }>;
  updateComplex: (complex: EducationalComplex) => Promise<MutationResult>;
  saveAcademicYearsList: (years: AcademicYear[]) => Promise<MutationResult>;
  getSchoolRecordsForImport: (schoolId: string) => ExistingSchoolLookup;
  saveImportMappingTemplate: (template: ImportMappingTemplate) => Promise<MutationResult>;
  deleteImportMappingTemplate: (
    templateId: string,
    schoolId: string
  ) => Promise<MutationResult>;
  commitSmartImportBatch: (
    payload: SmartImportCommitPayload
  ) => Promise<MutationResult & { receipt?: SmartImportCommitReceipt }>;
  applicants: Applicant[];
  gradeCapacities: GradeCapacity[];
  upsertApplicant: (applicant: Applicant) => Promise<MutationResult>;
  updateApplicantStatus: (
    applicantId: string,
    status: ApplicantStatus,
    interviewPatch?: { interviewDateJalali?: string; interviewNotes?: string }
  ) => Promise<MutationResult>;
  deleteApplicant: (applicantId: string) => Promise<MutationResult>;
  upsertGradeCapacity: (capacity: GradeCapacity) => Promise<MutationResult>;
  convertApplicantToStudent: (
    applicantId: string,
    targetClassId: string
  ) => Promise<
    MutationResult & {
      student?: Student;
      initialStudentPassword?: string;
      initialParentPassword?: string;
    }
  >;
  healthProfiles: StudentHealthProfile[];
  healthScreenings: HealthScreeningRecord[];
  clinicVisits: ClinicVisitRecord[];
  upsertHealthProfile: (profile: StudentHealthProfile) => Promise<MutationResult>;
  upsertHealthScreening: (record: HealthScreeningRecord) => Promise<MutationResult>;
  deleteHealthScreening: (recordId: string) => Promise<MutationResult>;
  upsertClinicVisit: (visit: ClinicVisitRecord) => Promise<MutationResult>;
  markClinicVisitParentNotified: (visitId: string, notified: boolean) => Promise<MutationResult>;
  deleteClinicVisit: (visitId: string) => Promise<MutationResult>;
}

const CoreDataContext = createContext<CoreDataSliceValue | null>(null);

export const CoreDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    manifests,
    dataset,
    setDataset,
    realSession,
    setComplexSelectedSchoolId,
    searchFocusTarget,
    setSearchFocusTarget,
    session,
    allSchools,
    schools,
    visibleSchoolIdSet,
    roleDef,
    resolvedSchoolId,
    activeSchool,
    defaultWorkdayJalali,
    isParentOrStudent,
    linkedStudent,
    linkedTeacher,
    teacherAssignedClassIds,
    authGuardContext,
    refreshSoftDeletedItems,
    logSecurityEvent,
    appendAudit,
  } = useDataBase();


  const educationalComplexes = dataset.educational_complexes;

  const setActiveSchoolId = useCallback(
    (nextId: string) => {
      if (!roleDef.canSwitchSchool) return;
      if (schools.some((s) => s.id === nextId)) {
        setComplexSelectedSchoolId(nextId);
      }
    },
    [roleDef.canSwitchSchool, schools]
  );

  const clearSearchFocusTarget = useCallback(() => {
    setSearchFocusTarget(null);
  }, []);

  const classes = useMemo(() => {
    const schoolClasses = dataset.classes.filter((c) => c.schoolId === resolvedSchoolId);
    if (!session) return [];
    if (isParentOrStudent) {
      return linkedStudent ? schoolClasses.filter((c) => c.id === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return schoolClasses.filter((c) => teacherAssignedClassIds.includes(c.id));
    }
    return schoolClasses;
  }, [dataset.classes, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const students = useMemo(() => {
    const schoolStudents = dataset.students.filter((s) => s.schoolId === resolvedSchoolId);
    if (!session) return [];
    if (isParentOrStudent) {
      return linkedStudent ? [linkedStudent] : [];
    }
    if (session.role === 'teacher') {
      return schoolStudents.filter((s) => teacherAssignedClassIds.includes(s.classId));
    }
    return schoolStudents;
  }, [dataset.students, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const teachers = useMemo(() => {
    const schoolTeachers = dataset.teachers.filter((t) => t.schoolId === resolvedSchoolId);
    if (!session) return [];
    if (isParentOrStudent) {
      return [];
    }
    if (session.role === 'teacher') {
      return linkedTeacher ? [linkedTeacher] : [];
    }
    return schoolTeachers;
  }, [dataset.teachers, resolvedSchoolId, session, isParentOrStudent, linkedTeacher]);

  const teacherNameById = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const t of dataset.teachers) {
      if (t.schoolId === resolvedSchoolId) {
        map[t.id] = t.fullName;
      }
    }
    return map;
  }, [dataset.teachers, resolvedSchoolId]);

  const studentProfiles = useMemo(() => {
    if (!session) return [];
    const list = dataset.student_profiles.filter((p) => p.schoolId === resolvedSchoolId);
    if (isParentOrStudent) {
      if (!linkedStudent) return [];
      return list
        .filter((p) => p.studentId === linkedStudent.id)
        .map((p) => ({ ...p, confidentialAdminNotes: undefined }));
    }
    if (session.role === 'teacher') {
      const allowedStudentIds = new Set(
        dataset.students
          .filter(
            (st) => st.schoolId === resolvedSchoolId && teacherAssignedClassIds.includes(st.classId)
          )
          .map((st) => st.id)
      );
      return list
        .filter((p) => allowedStudentIds.has(p.studentId))
        .map((p) => ({ ...p, confidentialAdminNotes: undefined }));
    }
    return list;
  }, [
    dataset.student_profiles,
    dataset.students,
    resolvedSchoolId,
    session,
    isParentOrStudent,
    linkedStudent,
    teacherAssignedClassIds,
  ]);

  const staffProfiles = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    const list = dataset.staff_profiles.filter((p) => p.schoolId === resolvedSchoolId);
    if (session.role === 'teacher') {
      if (!linkedTeacher) return [];
      return list
        .filter((p) => p.teacherId === linkedTeacher.id)
        .map((p) => ({ ...p, confidentialEvaluationNotes: undefined }));
    }
    if (!roleDef.canViewConfidentialStaffEvaluation) {
      return list.map((p) => ({ ...p, confidentialEvaluationNotes: undefined }));
    }
    return list;
  }, [
    dataset.staff_profiles,
    resolvedSchoolId,
    session,
    isParentOrStudent,
    linkedTeacher,
    roleDef.canViewConfidentialStaffEvaluation,
  ]);

  const academicYears = useMemo(
    () => [...dataset.academic_years].sort((a, b) => a.label.localeCompare(b.label)),
    [dataset.academic_years]
  );

  const updateActiveSchool = useCallback(
    async (updated: School): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'schools', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === updated.id ? updated : s)),
      }));
      await sharedRepository.saveSchool(updated);
      return { ok: true };
    },
    [authGuardContext]
  );

  const importStudentsBatch = useCallback(
    async (rawStudents: Student[]): Promise<MutationResult> => {
      if (rawStudents.length === 0) return { ok: true };
      const newStudents = rawStudents.map(ensureStudentDualCredentials);
      for (const st of newStudents) {
        const decision = authorizeMutation(authGuardContext, 'students', 'write', {
          schoolId: st.schoolId,
          classId: st.classId,
          record: st,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      setDataset((prev) => {
        const next = [...prev.students];
        for (const st of newStudents) {
          const idx = next.findIndex((x) => x.id === st.id);
          if (idx >= 0) next[idx] = st;
          else next.push(st);
        }
        return { ...prev, students: next };
      });
      await sharedRepository.putMany('students', newStudents);
      return { ok: true };
    },
    [authGuardContext]
  );

  const importTeachersBatch = useCallback(
    async (rawTeachers: Teacher[]): Promise<MutationResult> => {
      if (rawTeachers.length === 0) return { ok: true };
      const newTeachers = rawTeachers.map((t) =>
        ensureTeacherHashed({
          ...t,
          fullName: sanitizeText(t.fullName, 140),
          specialty: sanitizeText(t.specialty, 120),
        })
      );
      for (const teacher of newTeachers) {
        const decision = authorizeMutation(authGuardContext, 'teachers', 'write', {
          schoolId: teacher.schoolId,
          record: teacher,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }
      setDataset((prev) => {
        const next = [...prev.teachers];
        for (const t of newTeachers) {
          const idx = next.findIndex((x) => x.id === t.id);
          if (idx >= 0) next[idx] = t;
          else next.push(t);
        }
        return { ...prev, teachers: next };
      });
      await sharedRepository.putMany('teachers', newTeachers);
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertStudent = useCallback(
    async (rawStudent: Student): Promise<MutationResult> => {
      const sanitizedRaw: Student = {
        ...rawStudent,
        fullName: sanitizeText(rawStudent.fullName, 140),
        fatherName: sanitizeText(rawStudent.fatherName, 120),
        emergencyNotes: rawStudent.emergencyNotes
          ? sanitizeText(rawStudent.emergencyNotes, 600)
          : rawStudent.emergencyNotes,
      };
      const student = ensureStudentDualCredentials(sanitizedRaw);
      const decision = authorizeMutation(authGuardContext, 'students', 'write', {
        schoolId: student.schoolId,
        classId: student.classId,
        record: student,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const isNew = !dataset.students.some((s) => s.id === student.id);
      setDataset((prev) => {
        const list = [...prev.students];
        const idx = list.findIndex((s) => s.id === student.id);
        if (idx >= 0) list[idx] = student;
        else list.unshift(student);
        return { ...prev, students: list };
      });
      await sharedRepository.putItem('students', student);
      if (isNew && session) {
        logSecurityEvent({
          eventType: 'user_created',
          schoolId: student.schoolId,
          username: student.studentUsername ?? student.nationalId,
          displayName: student.fullName,
          role: 'student',
          detailsFa: `ایجاد حساب دانش‌آموز و ولی برای «${student.fullName}» توسط ${session.displayName}`,
        });
      }
      return { ok: true };
    },
    [authGuardContext, dataset.students, session, logSecurityEvent]
  );

  const setStudentActiveStatus = useCallback(
    async (studentId: string, active: boolean): Promise<MutationResult> => {
      const existing = dataset.students.find(
        (s) => s.id === studentId && s.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'دانش‌آموز یافت نشد.' };

      const updated: Student = { ...existing, active };
      return upsertStudent(updated);
    },
    [dataset.students, resolvedSchoolId, upsertStudent]
  );

  const deleteStudentPermanently = useCallback(
    async (studentId: string): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'students', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        students: prev.students.filter(
          (s) => !(s.id === studentId && s.schoolId === resolvedSchoolId)
        ),
      }));
      await sharedRepository.deleteItem('students', resolvedSchoolId, studentId);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertClassRoom = useCallback(
    async (cls: ClassRoom): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'classes', 'write', {
        schoolId: cls.schoolId,
        record: cls,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...prev.classes];
        const idx = list.findIndex((c) => c.id === cls.id);
        if (idx >= 0) list[idx] = cls;
        else list.push(cls);
        return { ...prev, classes: list };
      });
      await sharedRepository.putItem('classes', cls);
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertTeacherWithSchedule = useCallback(
    async (teacher: Teacher, teacherSlots: ScheduleSlot[]): Promise<MutationResult> => {
      const teacherDecision = authorizeMutation(authGuardContext, 'teachers', 'write', {
        schoolId: teacher.schoolId,
        record: teacher,
      });
      if (!teacherDecision.allowed) return { ok: false, errorFa: teacherDecision.reasonFa };

      const schedDecision = authorizeMutation(authGuardContext, 'schedules', 'write', {
        schoolId: teacher.schoolId,
      });
      if (!schedDecision.allowed) return { ok: false, errorFa: schedDecision.reasonFa };

      const existingTeacherSlots = dataset.schedules.filter(
        (s) => s.schoolId === teacher.schoolId && s.teacherId === teacher.id
      );

      setDataset((prev) => {
        const nextTeachers = [...prev.teachers];
        const tIdx = nextTeachers.findIndex((t) => t.id === teacher.id);
        if (tIdx >= 0) nextTeachers[tIdx] = teacher;
        else nextTeachers.push(teacher);

        // Replace this teacher's schedule slots in active school cleanly
        const otherSlots = prev.schedules.filter(
          (s) => !(s.schoolId === teacher.schoolId && s.teacherId === teacher.id)
        );
        return {
          ...prev,
          teachers: nextTeachers,
          schedules: [...otherSlots, ...teacherSlots],
        };
      });

      await sharedRepository.putItem('teachers', teacher);
      // Remove obsolete slots for this teacher and persist updated slots
      const newIds = new Set(teacherSlots.map((s) => s.id));
      for (const old of existingTeacherSlots) {
        if (!newIds.has(old.id)) {
          await sharedRepository.deleteItem('schedules', teacher.schoolId, old.id);
        }
      }
      if (teacherSlots.length > 0) {
        await sharedRepository.putMany('schedules', teacherSlots);
      }
      return { ok: true };
    },
    [authGuardContext, dataset.schedules]
  );

  const importSidaStudentsBatch = useCallback(
    async (
      items: Array<{ student: Student; profile: StudentElectronicProfile }>
    ): Promise<MutationResult> => {
      if (!session || !roleDef.canImportSidaStudents) {
        return {
          ok: false,
          errorFa: 'ورود گروهی دانش‌آموزان از سیدا صرفاً بر عهده مدیریت و معاونت مدرسه است.',
        };
      }
      if (items.length === 0) {
        return { ok: false, errorFa: 'هیچ ردیف معتبری برای ثبت انتخاب نشده است.' };
      }
      for (const item of items) {
        const decStudent = authorizeMutation(authGuardContext, 'students', 'write', {
          schoolId: item.student.schoolId,
          classId: item.student.classId,
          record: item.student,
        });
        if (!decStudent.allowed) return { ok: false, errorFa: decStudent.reasonFa };
        const decProf = authorizeMutation(authGuardContext, 'student_profiles', 'write', {
          schoolId: item.profile.schoolId,
          record: item.profile,
        });
        if (!decProf.allowed) return { ok: false, errorFa: decProf.reasonFa };
      }

      const upgradedStudents = items.map((i) => ensureStudentDualCredentials(i.student));
      const incomingProfiles = items.map((i) => i.profile);

      setDataset((prev) => {
        const studentMap = new Map(prev.students.map((s) => [s.id, s]));
        for (const st of upgradedStudents) {
          studentMap.set(st.id, st);
        }
        const profileMap = new Map(prev.student_profiles.map((p) => [p.studentId, p]));
        for (const prof of incomingProfiles) {
          const existing = profileMap.get(prof.studentId);
          profileMap.set(
            prof.studentId,
            existing
              ? {
                  ...existing,
                  fatherName: prof.fatherName || existing.fatherName,
                  emergencyContactName: prof.emergencyContactName || existing.emergencyContactName,
                  emergencyContactPhone: prof.emergencyContactPhone || existing.emergencyContactPhone,
                  updatedAt: prof.updatedAt,
                  updatedByName: prof.updatedByName,
                }
              : prof
          );
        }
        return {
          ...prev,
          students: Array.from(studentMap.values()),
          student_profiles: Array.from(profileMap.values()),
        };
      });

      for (const st of upgradedStudents) {
        await sharedRepository.putItem('students', st).catch(() => {});
      }
      for (const prof of incomingProfiles) {
        const existing = dataset.student_profiles.find(
          (p) => p.schoolId === prof.schoolId && p.studentId === prof.studentId
        );
        const merged = existing
          ? {
              ...existing,
              fatherName: prof.fatherName || existing.fatherName,
              emergencyContactName: prof.emergencyContactName || existing.emergencyContactName,
              emergencyContactPhone: prof.emergencyContactPhone || existing.emergencyContactPhone,
              updatedAt: prof.updatedAt,
              updatedByName: prof.updatedByName,
            }
          : prof;
        await sharedRepository.putItem('student_profiles', merged).catch(() => {});
      }
      return { ok: true };
    },
    [authGuardContext, dataset.student_profiles, roleDef.canImportSidaStudents, session]
  );

  const upsertStudentProfile = useCallback(
    (profile: StudentElectronicProfile): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'student_profiles', 'write', {
        schoolId: profile.schoolId,
        record: profile,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.student_profiles.some(
          (p) => p.schoolId === profile.schoolId && p.studentId === profile.studentId
        );
        return {
          ...prev,
          student_profiles: exists
            ? prev.student_profiles.map((p) =>
                p.schoolId === profile.schoolId && p.studentId === profile.studentId ? profile : p
              )
            : [...prev.student_profiles, profile],
        };
      });
      void sharedRepository.putItem('student_profiles', profile).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertStaffProfile = useCallback(
    (profile: StaffElectronicProfile): MutationResult => {
      const existing = dataset.staff_profiles.find(
        (p) => p.schoolId === profile.schoolId && p.teacherId === profile.teacherId
      );
      // If deputy edits non-confidential staff profile fields, preserve prior principal confidential notes without failing policy
      const sanitizedProfile: StaffElectronicProfile = roleDef.canViewConfidentialStaffEvaluation
        ? profile
        : { ...profile, confidentialEvaluationNotes: undefined };

      const decision = authorizeMutation(authGuardContext, 'staff_profiles', 'write', {
        schoolId: sanitizedProfile.schoolId,
        record: sanitizedProfile,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const persistedProfile: StaffElectronicProfile = roleDef.canViewConfidentialStaffEvaluation
        ? profile
        : {
            ...sanitizedProfile,
            confidentialEvaluationNotes: existing?.confidentialEvaluationNotes,
          };

      setDataset((prev) => {
        const exists = prev.staff_profiles.some(
          (p) => p.schoolId === persistedProfile.schoolId && p.teacherId === persistedProfile.teacherId
        );
        return {
          ...prev,
          staff_profiles: exists
            ? prev.staff_profiles.map((p) =>
                p.schoolId === persistedProfile.schoolId &&
                p.teacherId === persistedProfile.teacherId
                  ? persistedProfile
                  : p
              )
            : [...prev.staff_profiles, persistedProfile],
        };
      });
      void sharedRepository.putItem('staff_profiles', persistedProfile).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.staff_profiles, roleDef.canViewConfidentialStaffEvaluation]
  );

  const upsertSingleSidaStudent = useCallback(
    async (
      rawStudent: Student,
      profile: StudentElectronicProfile
    ): Promise<MutationResult & { savedStudent?: Student }> => {
      if (!session || !roleDef.canImportSidaStudents) {
        return { ok: false, errorFa: 'ثبت یا ویرایش دانش‌آموز در سیدا صرفاً بر عهده مدیریت و معاونت است.' };
      }
      const student = ensureStudentDualCredentials({
        ...rawStudent,
        schoolId: resolvedSchoolId,
      });
      const decSt = authorizeMutation(authGuardContext, 'students', 'write', {
        schoolId: student.schoolId,
        record: student,
      });
      if (!decSt.allowed) return { ok: false, errorFa: decSt.reasonFa };

      const normalizedProfile: StudentElectronicProfile = {
        ...profile,
        id: `${resolvedSchoolId}:stprof:${student.id}`,
        schoolId: resolvedSchoolId,
        studentId: student.id,
      };
      const decProf = authorizeMutation(authGuardContext, 'student_profiles', 'write', {
        schoolId: normalizedProfile.schoolId,
        record: normalizedProfile,
      });
      if (!decProf.allowed) return { ok: false, errorFa: decProf.reasonFa };

      const existingProfile = dataset.student_profiles.find(
        (p) => p.schoolId === resolvedSchoolId && p.studentId === student.id
      );
      const mergedProfile: StudentElectronicProfile = existingProfile
        ? {
            ...existingProfile,
            fatherName: normalizedProfile.fatherName || existingProfile.fatherName,
            emergencyContactName:
              normalizedProfile.emergencyContactName || existingProfile.emergencyContactName,
            emergencyContactPhone:
              normalizedProfile.emergencyContactPhone || existingProfile.emergencyContactPhone,
            updatedByName: normalizedProfile.updatedByName,
            updatedAt: normalizedProfile.updatedAt,
          }
        : normalizedProfile;

      setDataset((prev) => {
        const stExists = prev.students.some((s) => s.id === student.id);
        const nextStudents = stExists
          ? prev.students.map((s) => (s.id === student.id ? student : s))
          : [...prev.students, student];
        const profExists = prev.student_profiles.some(
          (p) => p.schoolId === resolvedSchoolId && p.studentId === student.id
        );
        const nextProfiles = profExists
          ? prev.student_profiles.map((p) =>
              p.schoolId === resolvedSchoolId && p.studentId === student.id ? mergedProfile : p
            )
          : [...prev.student_profiles, mergedProfile];
        return {
          ...prev,
          students: nextStudents,
          student_profiles: nextProfiles,
        };
      });

      await sharedRepository.putItem('students', student).catch(() => {});
      await sharedRepository.putItem('student_profiles', mergedProfile).catch(() => {});
      return { ok: true, savedStudent: student };
    },
    [authGuardContext, dataset.student_profiles, resolvedSchoolId, roleDef.canImportSidaStudents, session]
  );

  const transferStudentsToClass = useCallback(
    async (
      studentIds: string[],
      targetClassId: string,
      reason?: string
    ): Promise<MutationResult & { movedCount?: number }> => {
      if (!session || !roleDef.canManageStudents) {
        return { ok: false, errorFa: 'جابه‌جایی کلاس و ارتقای پایه صرفاً توسط مدیریت و معاونت مجاز است.' };
      }
      const targetClass = dataset.classes.find(
        (c) => c.id === targetClassId && c.schoolId === resolvedSchoolId
      );
      if (!targetClass) {
        return { ok: false, errorFa: 'کلاس مقصد در مدرسه فعال یافت نشد.' };
      }
      const idSet = new Set(studentIds);
      const targets = dataset.students.filter(
        (s) => s.schoolId === resolvedSchoolId && idSet.has(s.id) && s.classId !== targetClassId
      );
      if (targets.length === 0) {
        return { ok: false, errorFa: 'هیچ دانش‌آموزی برای انتقال انتخاب نشده یا همه در کلاس مقصد هستند.' };
      }
      const updatedStudents = targets.map((s) => ({ ...s, classId: targetClassId }));
      for (const st of updatedStudents) {
        const dec = authorizeMutation(authGuardContext, 'students', 'write', {
          schoolId: st.schoolId,
          record: st,
        });
        if (!dec.allowed) return { ok: false, errorFa: dec.reasonFa };
      }

      const classNameById = new Map(dataset.classes.map((c) => [c.id, c.name]));
      const nowIso = new Date().toISOString();
      const todayJalali = getTodayJalali();
      const cleanReason = sanitizeText(reason || 'انتقال امن کلاس در میانه سال تحصیلی', 300);

      const newTransferLogs: StudentTransferLog[] = targets.map((st) => {
        const preservedGradesCount = dataset.gradebook_entries.filter(
          (g) => g.schoolId === resolvedSchoolId && g.studentId === st.id
        ).length;
        const preservedAttendanceCount = dataset.student_attendance.filter(
          (a) => a.schoolId === resolvedSchoolId && a.studentId === st.id
        ).length;
        return {
          id: generateUUID(),
          complexId: activeSchool.complexId ?? 'complex-1',
          schoolId: resolvedSchoolId,
          academicYearId: activeSchool.academicYear || '1404-1405',
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
          createdByUserId: session.userId,
          studentId: st.id,
          studentName: st.fullName,
          fromClassId: st.classId,
          fromClassName: classNameById.get(st.classId) ?? 'کلاس قبلی',
          toClassId: targetClass.id,
          toClassName: targetClass.name,
          transferDateJalali: todayJalali,
          reason: cleanReason,
          performedByName: session.displayName,
          performedByRole: session.role,
          preservedGradesCount,
          preservedAttendanceCount,
        };
      });

      // Safely update ONLY student.classId so 100% of past grades, attendance, and electronic profile history stays intact!
      const updatedById = new Map(updatedStudents.map((s) => [s.id, s]));
      setDataset((prev) => ({
        ...prev,
        students: prev.students.map((s) => updatedById.get(s.id) ?? s),
        student_transfer_logs: [...newTransferLogs, ...prev.student_transfer_logs],
      }));
      await sharedRepository.putMany('students', updatedStudents).catch(() => {});
      await sharedRepository.putMany('student_transfer_logs', newTransferLogs).catch(() => {});
      return { ok: true, movedCount: updatedStudents.length };
    },
    [
      activeSchool.academicYear,
      activeSchool.complexId,
      authGuardContext,
      dataset.classes,
      dataset.gradebook_entries,
      dataset.student_attendance,
      dataset.students,
      resolvedSchoolId,
      roleDef.canManageStudents,
      session,
    ]
  );

  const createNewSchool = useCallback(
    async (input: {
      complexId: string;
      name: string;
      subtitle?: string;
      gradeLevel: SchoolGradeLevel;
      principalName: string;
      phone?: string;
      address?: string;
      logoDataUrl?: string;
      createPrincipalAccount?: boolean;
      principalUsername?: string;
      principalPassword?: string;
    }): Promise<MutationResult & { school?: School }> => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد سامانه مجاز به افزودن مدرسه جدید است.' };
      }
      if (!input.name.trim() || input.name.trim().length < 3) {
        return { ok: false, errorFa: 'نام مدرسه باید حداقل ۳ کاراکتر باشد.' };
      }
      if (!input.principalName.trim()) {
        return { ok: false, errorFa: 'نام مدیر مدرسه الزامی است.' };
      }
      if (input.createPrincipalAccount && input.principalUsername) {
        const cleanUser = input.principalUsername.trim().toLowerCase();
        if (
          dataset.managed_admin_accounts.some(
            (a) => a.username.trim().toLowerCase() === cleanUser
          )
        ) {
          return { ok: false, errorFa: `نام کاربری «${cleanUser}» تکراری است.` };
        }
      }
      const bundle = createNewSchoolBundle({
        complexId: input.complexId,
        name: input.name,
        gradeLevel: input.gradeLevel,
        phone: input.phone,
        address: input.address,
        logoDataUrl: input.logoDataUrl,
        printHeaderSubtitle: input.subtitle,
        principalFullName: input.principalName,
        createPrincipalAccount: input.createPrincipalAccount,
        principalUsername: input.principalUsername,
        principalPassword: input.principalPassword,
        existingSchoolIds: dataset.schools.map((s) => s.id),
        activePluginIds: [...DEFAULT_ENABLED_PLUGIN_IDS],
      });

      setDataset((prev) => ({
        ...prev,
        schools: [...prev.schools, bundle.school],
        school_plugin_states: [...prev.school_plugin_states, ...bundle.pluginStates],
        td_school_settings: [...prev.td_school_settings, bundle.tdSettings],
        managed_admin_accounts: bundle.principalAccount
          ? [...prev.managed_admin_accounts, bundle.principalAccount]
          : prev.managed_admin_accounts,
      }));

      await sharedRepository.putItem('schools', bundle.school);
      await sharedRepository.putMany('school_plugin_states', bundle.pluginStates);
      await sharedRepository.putItem('td_school_settings', bundle.tdSettings);
      if (bundle.principalAccount) {
        await sharedRepository.putItem('managed_admin_accounts', bundle.principalAccount);
      }

      appendAudit(
        'complex_school',
        `افزودن مدرسه جدید «${bundle.school.name}» با شناسه ایزوله ${bundle.school.id}`,
        bundle.principalAccount
          ? `حساب مدیر مدرسه ایجاد شد: ${bundle.principalAccount.username}`
          : undefined
      );
      return { ok: true, school: bundle.school };
    },
    [realSession, dataset.managed_admin_accounts, dataset.schools, appendAudit]
  );

  const updateSchoolUnit = useCallback(
    async (school: School): Promise<MutationResult> => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const updated: School = {
        ...school,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === updated.id ? updated : s)),
      }));
      await sharedRepository.putItem('schools', updated);
      appendAudit('complex_school', `ویرایش مشخصات واحد آموزشی «${updated.name}»`);
      return { ok: true };
    },
    [realSession, appendAudit]
  );

  const createNewComplex = useCallback(
    async (input: {
      name: string;
      description?: string;
      adminFullName: string;
      adminUsername: string;
      adminPassword: string;
      initialSchools: Array<{
        name: string;
        gradeLevel: SchoolGradeLevel;
        principalName: string;
        createPrincipalAccount?: boolean;
        principalUsername?: string;
        principalPassword?: string;
      }>;
    }): Promise<MutationResult & { complex?: EducationalComplex }> => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد سامانه مجاز به ایجاد مجموعه مدارس جدید است.' };
      }
      if (!input.name.trim() || input.name.trim().length < 3) {
        return { ok: false, errorFa: 'نام مجموعه مدارس باید حداقل ۳ کاراکتر باشد.' };
      }
      if (!input.adminFullName.trim() || input.adminUsername.trim().length < 3) {
        return { ok: false, errorFa: 'مشخصات مدیر کل مجموعه جدید را کامل وارد کنید.' };
      }
      const cleanAdminUser = input.adminUsername.trim().toLowerCase();
      if (
        dataset.managed_admin_accounts.some(
          (a) => a.username.trim().toLowerCase() === cleanAdminUser
        )
      ) {
        return { ok: false, errorFa: `نام کاربری «${cleanAdminUser}» قبلاً استفاده شده است.` };
      }
      if (input.initialSchools.length === 0) {
        return { ok: false, errorFa: 'حداقل یک مدرسه اولیه برای مجموعه جدید تعریف کنید.' };
      }

      const bundle = createNewComplexBundle({
        name: input.name,
        description: input.description,
        adminFullName: input.adminFullName,
        adminUsername: input.adminUsername,
        adminPassword: input.adminPassword,
        initialSchools: input.initialSchools.map((s) => ({
          name: s.name,
          gradeLevel: s.gradeLevel,
          principalFullName: s.principalName,
          createPrincipalAccount: s.createPrincipalAccount,
          principalUsername: s.principalUsername,
          principalPassword: s.principalPassword,
        })),
        existingComplexIds: dataset.educational_complexes.map((c) => c.id),
        existingSchoolIds: dataset.schools.map((s) => s.id),
        activePluginIds: [...DEFAULT_ENABLED_PLUGIN_IDS],
      });

      setDataset((prev) => ({
        ...prev,
        educational_complexes: [...prev.educational_complexes, bundle.complex],
        schools: [...prev.schools, ...bundle.schools],
        school_plugin_states: [...prev.school_plugin_states, ...bundle.pluginStates],
        td_school_settings: [...prev.td_school_settings, ...bundle.tdSettings],
        managed_admin_accounts: [...prev.managed_admin_accounts, ...bundle.accounts],
      }));

      await sharedRepository.putItem('educational_complexes', bundle.complex);
      await sharedRepository.putMany('schools', bundle.schools);
      await sharedRepository.putMany('school_plugin_states', bundle.pluginStates);
      await sharedRepository.putMany('td_school_settings', bundle.tdSettings);
      await sharedRepository.putMany('managed_admin_accounts', bundle.accounts);

      appendAudit(
        'complex_school',
        `ایجاد مجموعه مدارس جدید «${bundle.complex.name}» به همراه ${bundle.schools.length} مدرسه اولیه`,
        `مدیر کل مجموعه: ${bundle.adminAccount.fullName} (${bundle.adminAccount.username})`
      );
      return { ok: true, complex: bundle.complex };
    },
    [realSession, dataset.managed_admin_accounts, dataset.educational_complexes, dataset.schools, appendAudit]
  );

  const updateComplex = useCallback(
    async (complex: EducationalComplex): Promise<MutationResult> => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const updated: EducationalComplex = {
        ...complex,
        schoolId: GLOBAL_TENANT_ID,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        educational_complexes: prev.educational_complexes.map((c) =>
          c.id === updated.id ? updated : c
        ),
      }));
      await sharedRepository.putItem('educational_complexes', updated);
      appendAudit('complex_school', `ویرایش مجموعه آموزشی «${updated.name}»`);
      return { ok: true };
    },
    [realSession, appendAudit]
  );

  const saveAcademicYearsList = useCallback(
    async (years: AcademicYear[]): Promise<MutationResult> => {
      if (
        !session ||
        (session.role !== 'super_admin' &&
          session.role !== 'complex_admin' &&
          session.role !== 'principal')
      ) {
        return {
          ok: false,
          errorFa:
            'مدیریت سال‌های تحصیلی صرفاً در اختیار راهبر ارشد، مدیر کل مجموعه و مدیر مدرسه است.',
        };
      }
      const decision = authorizeMutation(authGuardContext, 'academic_years', 'write', {
        schoolId: GLOBAL_TENANT_ID,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        academic_years: [...years].sort((a, b) => a.code.localeCompare(b.code)),
      }));
      await sharedRepository.putMany('academic_years', years);
      return { ok: true };
    },
    [session, authGuardContext]
  );

  const complexComparison = useMemo<SchoolComparisonRow[]>(() => {
    if (!session || !roleDef.canViewComplexComparison) return [];
    const today = getTodayJalali();
    return schools.map((school) => {
      const sStudents = dataset.students.filter((x) => x.schoolId === school.id && x.active);
      const sTeachers = dataset.teachers.filter((x) => x.schoolId === school.id && x.active);
      const sClasses = dataset.classes.filter((x) => x.schoolId === school.id);
      const workday = getNearestActiveWorkday(today, school.activeWorkdays);

      const attToday = dataset.student_attendance.filter(
        (x) => x.schoolId === school.id && x.jalaliDate === workday && x.period === 1
      );
      const summary = computeStudentAttendanceSummary({
        totalActiveStudents: sStudents.length,
        recordsForSlot: attToday,
      });
      const absentCount = summary.absent;
      const presentRatePercent = summary.attendanceRatePercent;

      const staffAbsentToday = dataset.staff_attendance.filter(
        (x) =>
          x.schoolId === school.id &&
          x.jalaliDate === workday &&
          (x.status === 'absent' || x.status === 'late')
      );
      const subsToday = dataset.substitutions.filter(
        (x) => x.schoolId === school.id && x.jalaliDate === workday
      );
      const pendingSubstitutionsToday = staffAbsentToday.filter(
        (st) =>
          !subsToday.some(
            (sub) => sub.period === st.period && sub.absentTeacherId === st.teacherId
          )
      ).length;

      const logsCount = dataset.daily_logs.filter((x) => x.schoolId === school.id).length;
      const states = dataset.school_plugin_states.filter((x) => x.schoolId === school.id);
      const enabledAddonsCount = manifests.filter((m) => {
        if (m.isCore || !m.implemented) return false;
        const st = states.find((p) => p.pluginId === m.id);
        return st ? st.installed && st.enabled : m.defaultEnabled;
      }).length;

      return {
        school,
        studentCount: sStudents.length,
        teacherCount: sTeachers.length,
        classCount: sClasses.length,
        presentRatePercent,
        absentStudentsToday: absentCount,
        pendingSubstitutionsToday,
        dailyLogsCount: logsCount,
        enabledAddonsCount,
      };
    });
  }, [session, roleDef.canViewComplexComparison, schools, dataset, manifests]);

  const searchCatalog = useMemo<SmartSearchCatalog>(() => {
    if (!session || isParentOrStudent) {
      return {
        canSearchAllSchools: false,
        schools: [],
        students: [],
        classes: [],
        teachers: [],
      };
    }

    if (roleDef.canSwitchSchool) {
      return {
        canSearchAllSchools: true,
        schools,
        students: dataset.students.filter((x) => visibleSchoolIdSet.has(x.schoolId)),
        classes: dataset.classes.filter((x) => visibleSchoolIdSet.has(x.schoolId)),
        teachers: dataset.teachers.filter((x) => visibleSchoolIdSet.has(x.schoolId)),
      };
    }

    return {
      canSearchAllSchools: false,
      schools: activeSchool ? [activeSchool] : [],
      students,
      classes,
      teachers,
    };
  }, [session, roleDef.canSwitchSchool, dataset, schools, visibleSchoolIdSet, activeSchool, students, classes, teachers]);

  const studentTransferLogs = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    return (dataset.student_transfer_logs ?? [])
      .filter((log) => log.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [dataset.student_transfer_logs, isParentOrStudent, resolvedSchoolId, session]);

  const importMappingTemplates = useMemo(
    () => dataset.import_mapping_templates ?? [],
    [dataset.import_mapping_templates]
  );

  const getSchoolRecordsForImport = useCallback(
    (targetSchoolId: string): ExistingSchoolLookup => {
      const snap = buildActiveViewDataset(sharedRepository.getSyncSnapshot());
      return {
        students: snap.students.filter((s) => s.schoolId === targetSchoolId),
        teachers: snap.teachers.filter((t) => t.schoolId === targetSchoolId),
        classes: snap.classes.filter((c) => c.schoolId === targetSchoolId),
        gradebookEntries: snap.gradebook_entries.filter((g) => g.schoolId === targetSchoolId),
      };
    },
    []
  );

  const saveImportMappingTemplate = useCallback(
    async (template: ImportMappingTemplate): Promise<MutationResult> => {
      if (!session) {
        return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      }
      if (session.role !== 'super_admin' && session.role !== 'principal') {
        return {
          ok: false,
          errorFa: 'ذخیره الگوی نگاشت صرفاً در اختیار راهبر ارشد و مدیر مدرسه است.',
        };
      }
      if (session.role === 'principal' && template.schoolId !== session.schoolId) {
        return {
          ok: false,
          errorFa: 'مدیر مدرسه فقط مجاز به ذخیره الگو برای مدرسه خود است.',
        };
      }
      const enforcedTemplate: ImportMappingTemplate = {
        ...template,
        isComplexWide: session.role === 'super_admin' ? Boolean(template.isComplexWide) : false,
        updatedAtIso: new Date().toISOString(),
      };
      try {
        await sharedRepository.putItem('import_mapping_templates', enforcedTemplate);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ذخیره الگوی نگاشت.',
        };
      }
    },
    [session]
  );

  const deleteImportMappingTemplate = useCallback(
    async (templateId: string, schoolId: string): Promise<MutationResult> => {
      if (!session || (session.role !== 'super_admin' && session.role !== 'principal')) {
        return { ok: false, errorFa: 'عدم دسترسی به حذف نرم الگوی نگاشت.' };
      }
      if (session.role === 'principal' && schoolId !== session.schoolId) {
        return { ok: false, errorFa: 'شما مجاز به حذف الگوی مدرسه دیگر نیستید.' };
      }
      try {
        await sharedRepository.deleteItem('import_mapping_templates', schoolId, templateId);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در انتقال الگو به سطل بازیابی.',
        };
      }
    },
    [session, refreshSoftDeletedItems]
  );

  const commitSmartImportBatch = useCallback(
    async (
      payload: SmartImportCommitPayload
    ): Promise<MutationResult & { receipt?: SmartImportCommitReceipt }> => {
      if (!session) {
        return { ok: false, errorFa: 'نشست کاربری معتبر نیست.' };
      }
      if (session.role !== 'super_admin' && session.role !== 'principal') {
        return {
          ok: false,
          errorFa: 'اجرای ورود هوشمند داده صرفاً برای راهبر ارشد و مدیر مدرسه مجاز است.',
        };
      }
      if (session.role === 'principal' && payload.schoolId !== session.schoolId) {
        return {
          ok: false,
          errorFa: 'تخلف ایزوله‌سازی مدرسه: مدیر مدرسه فقط مجاز به ثبت داده در مدرسه فعال خود است.',
        };
      }
      if (isSchoolUnderPanicLock(sharedRepository.getPanicModeState(), payload.schoolId)) {
        return {
          ok: false,
          errorFa:
            'مدرسه انتخاب‌شده در وضعیت قفل اضطراری (فقط‌خواندنی) قرار دارد و ثبت داده جدید ممکن نیست.',
        };
      }

      const targetSchool = dataset.schools.find((s) => s.id === payload.schoolId);
      if (!targetSchool) {
        return { ok: false, errorFa: 'مدرسه انتخاب‌شده در سامانه یافت نشد.' };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const todayJalali = getTodayJalali();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const batchId = generateUUID();

      const snap = buildActiveViewDataset(sharedRepository.getSyncSnapshot());
      const schoolClasses = snap.classes.filter((c) => c.schoolId === payload.schoolId);
      const schoolStudents = snap.students.filter((s) => s.schoolId === payload.schoolId);
      const schoolTeachers = snap.teachers.filter((t) => t.schoolId === payload.schoolId);
      const schoolGrades = snap.gradebook_entries.filter((g) => g.schoolId === payload.schoolId);

      const classByName = new Map<string, ClassRoom>(
        schoolClasses.map((c) => [normalizePersianText(c.name), c])
      );
      const studentById = new Map<string, Student>(schoolStudents.map((s) => [s.id, s]));
      const studentByNatId = new Map<string, Student>(schoolStudents.map((s) => [s.nationalId, s]));
      const teacherById = new Map<string, Teacher>(schoolTeachers.map((t) => [t.id, t]));

      const inferGradeNumber = (label: string): 2 | 3 | 4 | 5 | 6 => {
        if (label.includes('دوم') || label.includes('2') || label.includes('۲')) return 2;
        if (label.includes('سوم') || label.includes('3') || label.includes('۳')) return 3;
        if (label.includes('چهارم') || label.includes('4') || label.includes('۴')) return 4;
        if (label.includes('پنجم') || label.includes('5') || label.includes('۵')) return 5;
        if (label.includes('ششم') || label.includes('6') || label.includes('۶')) return 6;
        return 4;
      };

      const classesToPersist: ClassRoom[] = [];
      let newClassesCreatedCount = 0;

      const ensureClassIdByName = (rawName: string, gradeHint?: string): string => {
        const clean = normalizePersianText(rawName);
        if (!clean) {
          return schoolClasses[0]?.id ?? `${payload.schoolId}-c-1`;
        }
        const existing = classByName.get(clean);
        if (existing) return existing.id;

        const newClass: ClassRoom & {
          complexId?: string;
          academicYearId?: string;
          createdAtIso?: string;
          updatedAtIso?: string;
        } = {
          id: generateUUID(),
          complexId: payload.complexId,
          schoolId: payload.schoolId,
          academicYearId: payload.academicYearId,
          name: clean,
          gradeLevel: inferGradeNumber(gradeHint || clean),
          customGradeLabel: gradeHint?.trim() || undefined,
          section: clean.includes('ب') ? 'ب' : clean.includes('ج') ? 'ج' : 'الف',
          homeroomTeacherId: schoolTeachers[0]?.id ?? '',
          capacity: 28,
          roomCode: String(110 + schoolClasses.length + classesToPersist.length + 1),
          recordVersion: 1,
          deletedAtIso: null,
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        classByName.set(clean, newClass);
        classesToPersist.push(newClass);
        newClassesCreatedCount++;
        return newClass.id;
      };

      let createdCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      let newAccountsCreatedCount = 0;

      try {
        if (payload.targetType === 'students') {
          const studentsToPersist: Student[] = [];
          for (const row of payload.validRows) {
            if (row.operation === 'skip') {
              skippedCount++;
              continue;
            }
            const v = row.normalizedValues;
            const classId = ensureClassIdByName(v.className ?? '', v.gradeLabel);
            const existing = row.existingRecordId
              ? studentById.get(row.existingRecordId)
              : undefined;

            if (existing) {
              const fillOnly = payload.duplicateStrategy === 'fill_empty_only';
              const mergeVal = (incoming: string | undefined, current: string | undefined): string => {
                const inc = (incoming ?? '').trim();
                const cur = (current ?? '').trim();
                if (fillOnly) return cur || inc;
                return inc || cur;
              };
              const updatedStudent: Student & {
                complexId?: string;
                academicYearId?: string;
                updatedAtIso?: string;
              } = ensureStudentDualCredentials({
                ...existing,
                complexId: payload.complexId,
                academicYearId: payload.academicYearId,
                classId: fillOnly ? existing.classId || classId : classId || existing.classId,
                fullName: mergeVal(v.fullName, existing.fullName),
                firstName: mergeVal(v.firstName, existing.firstName) || undefined,
                lastName: mergeVal(v.lastName, existing.lastName) || undefined,
                fatherName: mergeVal(v.fatherName, existing.fatherName) || undefined,
                parentName: mergeVal(v.parentName, existing.parentName),
                parentMobile: mergeVal(v.parentMobile, existing.parentMobile),
                birthDateJalali: mergeVal(v.birthDateJalali, existing.birthDateJalali) || undefined,
                sidaStudentCode: mergeVal(v.sidaStudentCode, existing.sidaStudentCode) || undefined,
                enrollmentStatus: (mergeVal(v.enrollmentStatus, existing.enrollmentStatus) ||
                  'عادی') as SidaEnrollmentStatus,
                emergencyNotes: mergeVal(v.emergencyNotes, existing.emergencyNotes) || undefined,
                recordVersion: (existing.recordVersion ?? 1) + 1,
                deletedAtIso: null,
                updatedAtIso: nowIso,
              });
              studentsToPersist.push(updatedStudent);
              updatedCount++;
            } else {
              const createdStudent: Student & {
                complexId?: string;
                academicYearId?: string;
                createdAtIso?: string;
                updatedAtIso?: string;
              } = ensureStudentDualCredentials({
                id: generateUUID(),
                complexId: payload.complexId,
                schoolId: payload.schoolId,
                academicYearId: payload.academicYearId,
                classId,
                fullName: v.fullName ?? 'دانش‌آموز جدید',
                firstName: v.firstName || undefined,
                lastName: v.lastName || undefined,
                fatherName: v.fatherName || undefined,
                nationalId: v.nationalId ?? '',
                studentCode:
                  v.studentCode || String(50000 + Math.floor(Math.random() * 45000)),
                sidaStudentCode: v.sidaStudentCode || undefined,
                enrollmentStatus: (v.enrollmentStatus || 'عادی') as SidaEnrollmentStatus,
                parentName: v.parentName || `ولی ${v.fullName ?? ''}`,
                parentMobile: v.parentMobile ?? '',
                birthDateJalali: v.birthDateJalali || undefined,
                emergencyNotes: v.emergencyNotes || undefined,
                studentMustChangePassword: true,
                parentMustChangePassword: true,
                active: true,
                recordVersion: 1,
                deletedAtIso: null,
                createdAtIso: nowIso,
                updatedAtIso: nowIso,
              });
              studentsToPersist.push(createdStudent);
              createdCount++;
              newAccountsCreatedCount++;
            }
          }

          if (classesToPersist.length > 0) {
            await sharedRepository.putMany('classes', classesToPersist);
          }
          if (studentsToPersist.length > 0) {
            await sharedRepository.putMany('students', studentsToPersist);
          }
        } else if (payload.targetType === 'teachers') {
          const teachersToPersist: Teacher[] = [];
          for (const row of payload.validRows) {
            if (row.operation === 'skip') {
              skippedCount++;
              continue;
            }
            const v = row.normalizedValues;
            const existing = row.existingRecordId
              ? teacherById.get(row.existingRecordId)
              : undefined;

            if (existing) {
              const fillOnly = payload.duplicateStrategy === 'fill_empty_only';
              const mergeVal = (incoming: string | undefined, current: string | undefined): string => {
                const inc = (incoming ?? '').trim();
                const cur = (current ?? '').trim();
                if (fillOnly) return cur || inc;
                return inc || cur;
              };
              const updatedTeacher: Teacher & {
                complexId?: string;
                academicYearId?: string;
                updatedAtIso?: string;
              } = ensureTeacherHashed({
                ...existing,
                complexId: payload.complexId,
                academicYearId: payload.academicYearId,
                fullName: mergeVal(v.fullName, existing.fullName),
                mobile: mergeVal(v.mobile, existing.mobile),
                personnelCode: mergeVal(v.personnelCode, existing.personnelCode),
                specialty: mergeVal(v.specialty, existing.specialty),
                weeklyQuotaPeriods: v.weeklyQuotaPeriods
                  ? Number(v.weeklyQuotaPeriods)
                  : existing.weeklyQuotaPeriods,
                recordVersion: (existing.recordVersion ?? 1) + 1,
                deletedAtIso: null,
                updatedAtIso: nowIso,
              });
              teachersToPersist.push(updatedTeacher);
              updatedCount++;
            } else {
              const createdTeacher: Teacher & {
                complexId?: string;
                academicYearId?: string;
                createdAtIso?: string;
                updatedAtIso?: string;
              } = ensureTeacherHashed({
                id: generateUUID(),
                complexId: payload.complexId,
                schoolId: payload.schoolId,
                academicYearId: payload.academicYearId,
                fullName: v.fullName ?? 'همکار جدید',
                nationalId: v.nationalId ?? '',
                personnelCode:
                  v.personnelCode || String(480000 + Math.floor(Math.random() * 19000)),
                mobile: v.mobile ?? '',
                specialty: v.specialty || 'آموزگار عمومی',
                assignedClassIds: [],
                weeklyQuotaPeriods: Number(v.weeklyQuotaPeriods || '24') || 24,
                mustChangePassword: true,
                active: true,
                recordVersion: 1,
                deletedAtIso: null,
                createdAtIso: nowIso,
                updatedAtIso: nowIso,
              });
              teachersToPersist.push(createdTeacher);
              createdCount++;
              newAccountsCreatedCount++;
            }
          }
          if (teachersToPersist.length > 0) {
            await sharedRepository.putMany('teachers', teachersToPersist);
          }
        } else if (payload.targetType === 'classes') {
          for (const row of payload.validRows) {
            if (row.operation === 'skip') {
              skippedCount++;
              continue;
            }
            const v = row.normalizedValues;
            const cleanName = normalizePersianText(v.className ?? '');
            const existing = classByName.get(cleanName);
            if (existing) {
              const fillOnly = payload.duplicateStrategy === 'fill_empty_only';
              const updatedClass: ClassRoom & {
                complexId?: string;
                academicYearId?: string;
                updatedAtIso?: string;
              } = {
                ...existing,
                complexId: payload.complexId,
                academicYearId: payload.academicYearId,
                gradeLevel: v.gradeLabel ? inferGradeNumber(v.gradeLabel) : existing.gradeLevel,
                customGradeLabel: v.gradeLabel || existing.customGradeLabel,
                section: fillOnly ? existing.section || v.section || 'الف' : v.section || existing.section,
                roomCode: fillOnly ? existing.roomCode || v.roomCode || '101' : v.roomCode || existing.roomCode,
                capacity: v.capacity ? Number(v.capacity) : existing.capacity,
                recordVersion: (existing.recordVersion ?? 1) + 1,
                deletedAtIso: null,
                updatedAtIso: nowIso,
              };
              classesToPersist.push(updatedClass);
              updatedCount++;
            } else {
              const newCls: ClassRoom & {
                complexId?: string;
                academicYearId?: string;
                createdAtIso?: string;
                updatedAtIso?: string;
              } = {
                id: generateUUID(),
                complexId: payload.complexId,
                schoolId: payload.schoolId,
                academicYearId: payload.academicYearId,
                name: cleanName,
                gradeLevel: inferGradeNumber(v.gradeLabel || cleanName),
                customGradeLabel: v.gradeLabel || undefined,
                section: v.section || 'الف',
                homeroomTeacherId: schoolTeachers[0]?.id ?? '',
                capacity: Number(v.capacity || '28') || 28,
                roomCode: v.roomCode || String(100 + schoolClasses.length + classesToPersist.length + 1),
                recordVersion: 1,
                deletedAtIso: null,
                createdAtIso: nowIso,
                updatedAtIso: nowIso,
              };
              classByName.set(cleanName, newCls);
              classesToPersist.push(newCls);
              createdCount++;
              newClassesCreatedCount++;
            }
          }
          if (classesToPersist.length > 0) {
            await sharedRepository.putMany('classes', classesToPersist);
          }
        } else if (payload.targetType === 'sida_grades') {
          const gradebookToPersist: GradebookEntry[] = [];
          const sidaAnalyticsToPersist: SidaAnalyticsGradeRecord[] = [];
          const existingGradeKeyMap = new Map<string, GradebookEntry>(
            schoolGrades.map((g) => [`${g.studentId}:${g.subject}:${g.jalaliMonth}`, g])
          );

          for (const row of payload.validRows) {
            if (row.operation === 'skip') {
              skippedCount++;
              continue;
            }
            const v = row.normalizedValues;
            const matchedStudent = v.nationalId ? studentByNatId.get(v.nationalId) : undefined;
            const studentId = matchedStudent?.id ?? `sida-ext-${v.nationalId || generateUUID()}`;
            const studentName = matchedStudent?.fullName ?? v.fullName ?? 'دانش‌آموز سیدا';
            const classId = matchedStudent?.classId ?? ensureClassIdByName(v.className ?? '', v.gradeLabel);
            const className =
              schoolClasses.find((c) => c.id === classId)?.name ??
              classesToPersist.find((c) => c.id === classId)?.name ??
              (v.className || 'کلاس عمومی');
            const subject = v.subject || 'ریاضی';
            const jalaliMonth = (v.jalaliMonth || payload.defaultMonth || 'دی') as JalaliAcademicMonth;
            const term = (v.term || payload.defaultTerm || 'نوبت اول') as AppealTermType;
            const finalNum = Number(v.finalScore ?? '0');
            const contNum = v.continuousScore ? Number(v.continuousScore) : finalNum;

            const gKey = `${studentId}:${subject}:${jalaliMonth}`;
            const existingEntry = existingGradeKeyMap.get(gKey);
            const entryId = existingEntry?.id ?? generateUUID();

            const gbEntry: GradebookEntry & {
              complexId?: string;
              academicYearId?: string;
              createdAtIso?: string;
              updatedAtIso?: string;
            } = {
              ...(existingEntry ?? {}),
              id: entryId,
              complexId: payload.complexId,
              schoolId: payload.schoolId,
              academicYearId: payload.academicYearId,
              studentId,
              classId,
              subject,
              jalaliMonth,
              jalaliDate: todayJalali,
              numericScore: finalNum,
              classActivityScore: contNum,
              descriptiveLevel: scoreToDescriptiveLevel(finalNum),
              recordedBy: session.role,
              updatedAt: nowIso,
              createdAtIso: existingEntry ? undefined : nowIso,
              updatedAtIso: nowIso,
              recordVersion: (existingEntry?.recordVersion ?? 0) + 1,
              deletedAtIso: null,
            };
            gradebookToPersist.push(gbEntry);

            const analyticsEntry: SidaAnalyticsGradeRecord = {
              id: generateUUID(),
              complexId: payload.complexId,
              schoolId: payload.schoolId,
              academicYearId: payload.academicYearId,
              createdByUserId: session.userId,
              createdAtIso: nowIso,
              updatedAtIso: nowIso,
              studentId,
              studentName,
              classId,
              className,
              gradeNumber: inferGradeNumber(v.gradeLabel || className),
              subject,
              subjectCoefficient: 2,
              score: finalNum,
              previousScore: contNum,
              schoolInternalScore: contNum,
              finalExamScore: finalNum,
              disciplineScore: 20,
              term,
              recordVersion: 1,
              deletedAtIso: null,
            };
            sidaAnalyticsToPersist.push(analyticsEntry);

            if (existingEntry) {
              updatedCount++;
            } else {
              createdCount++;
            }
          }

          if (classesToPersist.length > 0) {
            await sharedRepository.putMany('classes', classesToPersist);
          }
          if (gradebookToPersist.length > 0) {
            await sharedRepository.putMany('gradebook_entries', gradebookToPersist);
          }
          if (sidaAnalyticsToPersist.length > 0) {
            await sharedRepository.putMany('sida_analytics_grades', sidaAnalyticsToPersist);
          }
        }

        // Refresh in-memory view dataset from repository
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));

        // Append tamper-evident SHA-256 summary event to security_audit_logs
        const targetLabelFa = SMART_IMPORT_TARGET_LABELS_FA[payload.targetType];
        const summaryText = `ورود هوشمند «${targetLabelFa}» از فایل «${payload.sourceFileName}» در «${targetSchool.name}» (${payload.academicYearId}): ${createdCount} جدید، ${updatedCount} به‌روزرسانی، ${payload.joinedCount} پیوندخورده، ${payload.quarantinedRows.length} قرنطینه`;
        logSecurityEvent({
          eventType: 'smart_import_executed',
          schoolId: payload.schoolId,
          complexId: payload.complexId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: summaryText,
        });

        const latestHash =
          sharedRepository.getSyncSnapshot().security_audit_logs[0]?.entryHash;

        const receipt: SmartImportCommitReceipt = {
          batchId,
          executedAtIso: nowIso,
          executedAtJalali: todayJalali,
          executedAtTimeHm: timeHm,
          complexId: payload.complexId,
          schoolId: payload.schoolId,
          schoolName: targetSchool.name,
          academicYearId: payload.academicYearId,
          targetType: payload.targetType,
          targetLabelFa,
          actorName: session.displayName,
          actorRoleFa: ROLE_DEFINITIONS[session.role].labelFa,
          sourceFileName: payload.sourceFileName,
          secondaryFileName: payload.secondaryFileName,
          createdCount,
          updatedCount,
          skippedCount,
          newClassesCreatedCount,
          joinedCount: payload.joinedCount,
          quarantinedCount: payload.quarantinedRows.length,
          newAccountsCreatedCount,
          auditLogEntryHash: latestHash,
          quarantinedRows: payload.quarantinedRows.map((q) => ({
            sourceRowNumber: q.sourceRowNumber,
            identifier:
              q.rawValues.nationalId ||
              q.normalizedValues.nationalId ||
              q.rawValues.className ||
              '—',
            displayName:
              q.rawValues.fullName ||
              q.normalizedValues.fullName ||
              q.rawValues.className ||
              'بدون نام',
            errors: q.errors,
          })),
        };

        return { ok: true, receipt };
      } catch (err) {
        return {
          ok: false,
          errorFa:
            err instanceof Error
              ? err.message
              : 'خطای غیرمنتظره در ثبت نهایی داده‌های ورود هوشمند.',
        };
      }
    },
    [session, dataset.schools, logSecurityEvent]
  );

  // ==================== Online Admissions & Enrollment ====================
  const applicants = useMemo<Applicant[]>(() => {
    if (!session || isParentOrStudent || session.role === 'teacher') return [];
    return (dataset.admission_applicants ?? [])
      .filter((a) => a.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [dataset.admission_applicants, resolvedSchoolId, session, isParentOrStudent]);

  const gradeCapacities = useMemo<GradeCapacity[]>(() => {
    if (!session || isParentOrStudent || session.role === 'teacher') return [];
    return (dataset.admission_grade_capacities ?? [])
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => a.gradeLevel - b.gradeLevel);
  }, [dataset.admission_grade_capacities, resolvedSchoolId, session, isParentOrStudent]);

  const upsertApplicant = useCallback(
    async (raw: Applicant): Promise<MutationResult> => {
      const sanitized: Applicant = {
        ...raw,
        schoolId: raw.schoolId || resolvedSchoolId,
        fullName: sanitizeText(raw.fullName, 140),
        parentName: sanitizeText(raw.parentName, 120),
        previousSchool: sanitizeText(raw.previousSchool, 160),
        interviewNotes: raw.interviewNotes ? sanitizeText(raw.interviewNotes, 1200) : undefined,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'admission_applicants', 'write', {
        schoolId: sanitized.schoolId,
        record: sanitized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.admission_applicants ?? [])];
        const idx = list.findIndex((a) => a.id === sanitized.id);
        if (idx >= 0) list[idx] = sanitized;
        else list.unshift(sanitized);
        return { ...prev, admission_applicants: list };
      });
      await sharedRepository.putItem('admission_applicants', sanitized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset]
  );

  const updateApplicantStatus = useCallback(
    async (
      applicantId: string,
      status: ApplicantStatus,
      interviewPatch?: { interviewDateJalali?: string; interviewNotes?: string }
    ): Promise<MutationResult> => {
      const existing = (dataset.admission_applicants ?? []).find(
        (a) => a.id === applicantId && a.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'پرونده متقاضی یافت نشد.' };
      const updated: Applicant = {
        ...existing,
        status,
        interviewDateJalali:
          interviewPatch?.interviewDateJalali !== undefined
            ? interviewPatch.interviewDateJalali || undefined
            : existing.interviewDateJalali,
        interviewNotes:
          interviewPatch?.interviewNotes !== undefined
            ? sanitizeText(interviewPatch.interviewNotes, 1200) || undefined
            : existing.interviewNotes,
        updatedAtIso: new Date().toISOString(),
      };
      return upsertApplicant(updated);
    },
    [dataset.admission_applicants, resolvedSchoolId, upsertApplicant]
  );

  const deleteApplicant = useCallback(
    async (applicantId: string): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'admission_applicants', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        admission_applicants: (prev.admission_applicants ?? []).filter(
          (a) => !(a.id === applicantId && a.schoolId === resolvedSchoolId)
        ),
      }));
      await sharedRepository.deleteItem('admission_applicants', resolvedSchoolId, applicantId);
      await refreshSoftDeletedItems();
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset, refreshSoftDeletedItems]
  );

  const upsertGradeCapacity = useCallback(
    async (raw: GradeCapacity): Promise<MutationResult> => {
      const sanitized: GradeCapacity = {
        ...raw,
        schoolId: raw.schoolId || resolvedSchoolId,
        gradeTitleFa: sanitizeText(raw.gradeTitleFa, 60),
        totalCapacity: Math.max(1, Math.min(500, Math.round(raw.totalCapacity))),
        notes: raw.notes ? sanitizeText(raw.notes, 300) : undefined,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'admission_grade_capacities', 'write', {
        schoolId: sanitized.schoolId,
        record: sanitized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.admission_grade_capacities ?? [])];
        const idx = list.findIndex((c) => c.id === sanitized.id);
        if (idx >= 0) list[idx] = sanitized;
        else list.push(sanitized);
        return { ...prev, admission_grade_capacities: list };
      });
      await sharedRepository.putItem('admission_grade_capacities', sanitized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset]
  );

  const convertApplicantToStudent = useCallback(
    async (
      applicantId: string,
      targetClassId: string
    ): Promise<
      MutationResult & {
        student?: Student;
        initialStudentPassword?: string;
        initialParentPassword?: string;
      }
    > => {
      const applicant = (dataset.admission_applicants ?? []).find(
        (a) => a.id === applicantId && a.schoolId === resolvedSchoolId
      );
      if (!applicant) return { ok: false, errorFa: 'پرونده متقاضی در این مدرسه یافت نشد.' };
      if (applicant.status !== 'accepted' && applicant.status !== 'awaiting_tuition') {
        return {
          ok: false,
          errorFa:
            'تبدیل به دانش‌آموز فقط برای پرونده‌های با وضعیت «پذیرفته شده» یا «در انتظار شهریه» مجاز است.',
        };
      }
      const targetClass = dataset.classes.find(
        (c) => c.id === targetClassId && c.schoolId === resolvedSchoolId
      );
      if (!targetClass) return { ok: false, errorFa: 'کلاس انتخاب‌شده معتبر نیست.' };

      const duplicateStudent = dataset.students.find(
        (s) => s.schoolId === resolvedSchoolId && s.nationalId === applicant.nationalId
      );
      if (duplicateStudent) {
        return {
          ok: false,
          errorFa: `دانش‌آموزی با کد ملی ${applicant.nationalId} قبلاً در فهرست مدرسه ثبت شده است.`,
        };
      }

      const schoolStudentsCount = dataset.students.filter((s) => s.schoolId === resolvedSchoolId).length;
      const nextCode = `${resolvedSchoolId.replace(/\D/g, '') || '1'}40${String(
        schoolStudentsCount + 51
      ).padStart(2, '0')}`;

      const baseStudent: Student = {
        id: `${resolvedSchoolId}-s-${Date.now()}`,
        schoolId: resolvedSchoolId,
        classId: targetClass.id,
        fullName: sanitizeText(applicant.fullName, 140),
        nationalId: applicant.nationalId,
        studentCode: nextCode,
        parentName: sanitizeText(applicant.parentName, 120),
        parentMobile: applicant.parentMobile,
        emergencyNotes: applicant.interviewNotes
          ? `یادداشت پذیرش: ${sanitizeText(applicant.interviewNotes, 300)}`
          : undefined,
        active: true,
      };

      const bundle = await createStudentWithInitialCredentials(baseStudent);
      const studentDecision = authorizeMutation(authGuardContext, 'students', 'write', {
        schoolId: resolvedSchoolId,
        classId: targetClass.id,
        record: bundle.student,
      });
      if (!studentDecision.allowed) return { ok: false, errorFa: studentDecision.reasonFa };

      const enrolledApplicant: Applicant = {
        ...applicant,
        status: 'enrolled',
        enrolledStudentId: bundle.student.id,
        enrolledClassId: targetClass.id,
        updatedAtIso: new Date().toISOString(),
      };
      const applicantDecision = authorizeMutation(
        authGuardContext,
        'admission_applicants',
        'write',
        { schoolId: resolvedSchoolId, record: enrolledApplicant }
      );
      if (!applicantDecision.allowed) return { ok: false, errorFa: applicantDecision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        students: [bundle.student, ...prev.students],
        admission_applicants: (prev.admission_applicants ?? []).map((a) =>
          a.id === enrolledApplicant.id ? enrolledApplicant : a
        ),
      }));
      await sharedRepository.putItem('students', bundle.student);
      await sharedRepository.putItem('admission_applicants', enrolledApplicant);

      if (session) {
        logSecurityEvent({
          eventType: 'user_created',
          schoolId: resolvedSchoolId,
          username: bundle.student.studentUsername ?? bundle.student.nationalId,
          displayName: bundle.student.fullName,
          role: 'student',
          detailsFa: `تبدیل متقاضی پذیرش «${bundle.student.fullName}» به دانش‌آموز فعال در کلاس «${targetClass.name}» توسط ${session.displayName}`,
        });
      }

      return {
        ok: true,
        student: bundle.student,
        initialStudentPassword: bundle.initialStudentPassword,
        initialParentPassword: bundle.initialParentPassword,
      };
    },
    [
      dataset.admission_applicants,
      dataset.classes,
      dataset.students,
      resolvedSchoolId,
      authGuardContext,
      setDataset,
      session,
      logSecurityEvent,
    ]
  );

  // ==================== Health Clinic & Student Medical Records ====================
  const healthProfiles = useMemo<StudentHealthProfile[]>(() => {
    if (!session) return [];
    const schoolProfiles = (dataset.student_health_profiles ?? []).filter(
      (p) => p.schoolId === resolvedSchoolId
    );
    if (isParentOrStudent) {
      return linkedStudent ? schoolProfiles.filter((p) => p.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      const allowedStudentIds = new Set(students.map((s) => s.id));
      return schoolProfiles.filter((p) => allowedStudentIds.has(p.studentId));
    }
    return schoolProfiles;
  }, [dataset.student_health_profiles, resolvedSchoolId, session, isParentOrStudent, linkedStudent, students]);

  const healthScreenings = useMemo<HealthScreeningRecord[]>(() => {
    if (!session || isParentOrStudent || session.role === 'teacher') return [];
    return (dataset.health_screening_records ?? [])
      .filter((r) => r.schoolId === resolvedSchoolId)
      .sort((a, b) => b.jalaliDate.localeCompare(a.jalaliDate) || b.createdAtIso.localeCompare(a.createdAtIso));
  }, [dataset.health_screening_records, resolvedSchoolId, session, isParentOrStudent]);

  const clinicVisits = useMemo<ClinicVisitRecord[]>(() => {
    if (!session || isParentOrStudent || session.role === 'teacher') return [];
    return (dataset.clinic_visit_records ?? [])
      .filter((v) => v.schoolId === resolvedSchoolId)
      .sort((a, b) => b.jalaliDate.localeCompare(a.jalaliDate) || b.visitTime.localeCompare(a.visitTime));
  }, [dataset.clinic_visit_records, resolvedSchoolId, session, isParentOrStudent]);

  const upsertHealthProfile = useCallback(
    async (raw: StudentHealthProfile): Promise<MutationResult> => {
      const sanitized: StudentHealthProfile = {
        ...raw,
        schoolId: raw.schoolId || resolvedSchoolId,
        allergies: sanitizeText(raw.allergies, 400),
        chronicConditions: sanitizeText(raw.chronicConditions, 400),
        medications: sanitizeText(raw.medications, 400),
        emergencyContactName: sanitizeText(raw.emergencyContactName, 120),
        emergencyContactPhone: sanitizeText(raw.emergencyContactPhone, 24),
        notes: raw.notes ? sanitizeText(raw.notes, 800) : undefined,
        updatedAtJalali: raw.updatedAtJalali || getTodayJalali(),
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'student_health_profiles', 'write', {
        schoolId: sanitized.schoolId,
        record: sanitized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.student_health_profiles ?? [])];
        const idx = list.findIndex(
          (p) => p.id === sanitized.id || (p.schoolId === sanitized.schoolId && p.studentId === sanitized.studentId)
        );
        if (idx >= 0) list[idx] = sanitized;
        else list.unshift(sanitized);
        return { ...prev, student_health_profiles: list };
      });
      await sharedRepository.putItem('student_health_profiles', sanitized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset]
  );

  const upsertHealthScreening = useCallback(
    async (raw: HealthScreeningRecord): Promise<MutationResult> => {
      const sanitized: HealthScreeningRecord = {
        ...raw,
        schoolId: raw.schoolId || resolvedSchoolId,
        academicYear: sanitizeText(raw.academicYear, 20),
        notes: raw.notes ? sanitizeText(raw.notes, 600) : undefined,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'health_screening_records', 'write', {
        schoolId: sanitized.schoolId,
        record: sanitized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.health_screening_records ?? [])];
        const idx = list.findIndex((r) => r.id === sanitized.id);
        if (idx >= 0) list[idx] = sanitized;
        else list.unshift(sanitized);
        return { ...prev, health_screening_records: list };
      });
      await sharedRepository.putItem('health_screening_records', sanitized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset]
  );

  const deleteHealthScreening = useCallback(
    async (recordId: string): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'health_screening_records', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        health_screening_records: (prev.health_screening_records ?? []).filter(
          (r) => !(r.id === recordId && r.schoolId === resolvedSchoolId)
        ),
      }));
      await sharedRepository.deleteItem('health_screening_records', resolvedSchoolId, recordId);
      await refreshSoftDeletedItems();
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset, refreshSoftDeletedItems]
  );

  const upsertClinicVisit = useCallback(
    async (raw: ClinicVisitRecord): Promise<MutationResult> => {
      const sanitized: ClinicVisitRecord = {
        ...raw,
        schoolId: raw.schoolId || resolvedSchoolId,
        reason: sanitizeText(raw.reason, 200),
        actionTaken: sanitizeText(raw.actionTaken, 400),
        description: raw.description ? sanitizeText(raw.description, 800) : undefined,
        recordedByName: raw.recordedByName
          ? sanitizeText(raw.recordedByName, 120)
          : session?.displayName,
        updatedAtIso: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'clinic_visit_records', 'write', {
        schoolId: sanitized.schoolId,
        record: sanitized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.clinic_visit_records ?? [])];
        const idx = list.findIndex((v) => v.id === sanitized.id);
        if (idx >= 0) list[idx] = sanitized;
        else list.unshift(sanitized);
        return { ...prev, clinic_visit_records: list };
      });
      await sharedRepository.putItem('clinic_visit_records', sanitized);
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, session?.displayName, setDataset]
  );

  const markClinicVisitParentNotified = useCallback(
    async (visitId: string, notified: boolean): Promise<MutationResult> => {
      const existing = (dataset.clinic_visit_records ?? []).find(
        (v) => v.id === visitId && v.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'رکورد مراجعه در دفترچه بهداشت یافت نشد.' };
      return upsertClinicVisit({
        ...existing,
        parentNotified: notified,
        parentNotifiedAtJalali: notified ? getTodayJalali() : undefined,
      });
    },
    [dataset.clinic_visit_records, resolvedSchoolId, upsertClinicVisit]
  );

  const deleteClinicVisit = useCallback(
    async (visitId: string): Promise<MutationResult> => {
      const decision = authorizeMutation(authGuardContext, 'clinic_visit_records', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        clinic_visit_records: (prev.clinic_visit_records ?? []).filter(
          (v) => !(v.id === visitId && v.schoolId === resolvedSchoolId)
        ),
      }));
      await sharedRepository.deleteItem('clinic_visit_records', resolvedSchoolId, visitId);
      await refreshSoftDeletedItems();
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, setDataset, refreshSoftDeletedItems]
  );

  const value = useMemo<CoreDataSliceValue>(
    () => ({
      allSchools,
      schools,
      activeSchoolId: resolvedSchoolId,
      activeSchool,
      setActiveSchoolId,
      educationalComplexes,
      academicYears,
      defaultWorkdayJalali,
      classes,
      students,
      teachers,
      teacherNameById,
      linkedStudent,
      linkedTeacher,
      teacherAssignedClassIds,
      studentProfiles,
      staffProfiles,
      studentTransferLogs,
      complexComparison,
      searchCatalog,
      searchFocusTarget,
      setSearchFocusTarget,
      clearSearchFocusTarget,
      importMappingTemplates,
      updateActiveSchool,
      importStudentsBatch,
      importTeachersBatch,
      upsertStudent,
      setStudentActiveStatus,
      deleteStudentPermanently,
      upsertClassRoom,
      upsertTeacherWithSchedule,
      importSidaStudentsBatch,
      upsertSingleSidaStudent,
      transferStudentsToClass,
      upsertStudentProfile,
      upsertStaffProfile,
      createNewSchool,
      updateSchoolUnit,
      createNewComplex,
      updateComplex,
      saveAcademicYearsList,
      getSchoolRecordsForImport,
      saveImportMappingTemplate,
      deleteImportMappingTemplate,
      commitSmartImportBatch,
      applicants,
      gradeCapacities,
      upsertApplicant,
      updateApplicantStatus,
      deleteApplicant,
      upsertGradeCapacity,
      convertApplicantToStudent,
      healthProfiles,
      healthScreenings,
      clinicVisits,
      upsertHealthProfile,
      upsertHealthScreening,
      deleteHealthScreening,
      upsertClinicVisit,
      markClinicVisitParentNotified,
      deleteClinicVisit,
    }),
    [
      allSchools,
      schools,
      resolvedSchoolId,
      activeSchool,
      setActiveSchoolId,
      educationalComplexes,
      academicYears,
      defaultWorkdayJalali,
      classes,
      students,
      teachers,
      teacherNameById,
      linkedStudent,
      linkedTeacher,
      teacherAssignedClassIds,
      studentProfiles,
      staffProfiles,
      studentTransferLogs,
      complexComparison,
      searchCatalog,
      searchFocusTarget,
      setSearchFocusTarget,
      clearSearchFocusTarget,
      importMappingTemplates,
      updateActiveSchool,
      importStudentsBatch,
      importTeachersBatch,
      upsertStudent,
      setStudentActiveStatus,
      deleteStudentPermanently,
      upsertClassRoom,
      upsertTeacherWithSchedule,
      importSidaStudentsBatch,
      upsertSingleSidaStudent,
      transferStudentsToClass,
      upsertStudentProfile,
      upsertStaffProfile,
      createNewSchool,
      updateSchoolUnit,
      createNewComplex,
      updateComplex,
      saveAcademicYearsList,
      getSchoolRecordsForImport,
      saveImportMappingTemplate,
      deleteImportMappingTemplate,
      commitSmartImportBatch,
      applicants,
      gradeCapacities,
      upsertApplicant,
      updateApplicantStatus,
      deleteApplicant,
      upsertGradeCapacity,
      convertApplicantToStudent,
      healthProfiles,
      healthScreenings,
      clinicVisits,
      upsertHealthProfile,
      upsertHealthScreening,
      deleteHealthScreening,
      upsertClinicVisit,
      markClinicVisitParentNotified,
      deleteClinicVisit,
    ]
  );

  return <CoreDataContext.Provider value={value}>{children}</CoreDataContext.Provider>;
};

export function useCoreData(): CoreDataSliceValue {
  const ctx = useContext(CoreDataContext);
  if (!ctx) {
    throw new Error('useCoreData must be used inside CoreDataProvider');
  }
  return ctx;
}
