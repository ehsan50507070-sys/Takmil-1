// Pure helpers, constants, workflow metadata, and capacity calculations for Admissions plugin
import type {
  Applicant,
  ApplicantDocumentKind,
  ApplicantStatus,
  ClassRoom,
  GradeCapacity,
  School,
  Student,
} from '../../types/domain';

export const MAX_ADMISSION_DOC_BYTES = 1_500_000; // 1.5 MB safe IndexedDB cap

export const GRADE_LEVEL_LABELS_FA: Record<number, string> = {
  1: 'پایه اول',
  2: 'پایه دوم',
  3: 'پایه سوم',
  4: 'پایه چهارم',
  5: 'پایه پنجم',
  6: 'پایه ششم',
  7: 'پایه هفتم',
  8: 'پایه هشتم',
  9: 'پایه نهم',
  10: 'پایه دهم',
  11: 'پایه یازدهم',
  12: 'پایه دوازدهم',
};

export const ALL_GRADE_LEVELS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function getGradeLabelFa(gradeLevel: number): string {
  return GRADE_LEVEL_LABELS_FA[gradeLevel] ?? `پایه ${gradeLevel}`;
}

export function getSchoolRelevantGrades(school: School, classes: ClassRoom[]): number[] {
  const fromLevel =
    school.gradeLevel === 'middle'
      ? [7, 8, 9]
      : school.gradeLevel === 'high'
        ? [10, 11, 12]
        : [1, 2, 3, 4, 5, 6];
  const merged = new Set<number>(fromLevel);
  for (const cls of classes) {
    if (cls.gradeLevel >= 1 && cls.gradeLevel <= 12) {
      merged.add(cls.gradeLevel);
    }
  }
  return Array.from(merged).sort((a, b) => a - b);
}

export const APPLICANT_STATUS_ORDER: readonly ApplicantStatus[] = [
  'pending_review',
  'interview_scheduled',
  'accepted',
  'awaiting_tuition',
  'enrolled',
  'rejected',
];

export const APPLICANT_WORKFLOW_STEPS: readonly ApplicantStatus[] = [
  'pending_review',
  'interview_scheduled',
  'accepted',
  'awaiting_tuition',
  'enrolled',
];

export interface ApplicantStatusMeta {
  labelFa: string;
  textClass: string;
  surfaceClass: string;
  barClass: string;
}

export const APPLICANT_STATUS_META: Record<ApplicantStatus, ApplicantStatusMeta> = {
  pending_review: {
    labelFa: 'در انتظار بررسی',
    textClass: 'text-slate-700 dark:text-slate-300',
    surfaceClass: 'bg-slate-100/90 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    barClass: 'bg-slate-500',
  },
  interview_scheduled: {
    labelFa: 'دعوت به مصاحبه',
    textClass: 'text-sky-700 dark:text-sky-300',
    surfaceClass: 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800',
    barClass: 'bg-sky-600',
  },
  accepted: {
    labelFa: 'پذیرفته شده',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    surfaceClass: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
    barClass: 'bg-emerald-600',
  },
  awaiting_tuition: {
    labelFa: 'در انتظار شهریه',
    textClass: 'text-amber-700 dark:text-amber-300',
    surfaceClass: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
    barClass: 'bg-amber-500',
  },
  enrolled: {
    labelFa: 'تبدیل به دانش‌آموز',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    surfaceClass: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800',
    barClass: 'bg-indigo-600',
  },
  rejected: {
    labelFa: 'رد شده',
    textClass: 'text-rose-700 dark:text-rose-300',
    surfaceClass: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800',
    barClass: 'bg-rose-600',
  },
};

export const APPLICANT_DOC_KINDS: readonly ApplicantDocumentKind[] = [
  'birth_certificate',
  'report_card',
  'photo',
];

export const APPLICANT_DOC_KIND_LABELS_FA: Record<ApplicantDocumentKind, string> = {
  birth_certificate: 'شناسنامه',
  report_card: 'کارنامه سال قبل',
  photo: 'عکس پرسنلی',
};

export interface GradeCapacitySummaryRow {
  gradeLevel: number;
  gradeTitleFa: string;
  totalCapacity: number;
  occupiedCount: number;
  activeStudentsCount: number;
  acceptedPipelineCount: number;
  percent: number;
  isNearFull: boolean;
  isFull: boolean;
  recordId: string;
}

export function computeGradeCapacityRows(params: {
  school: School;
  classes: ClassRoom[];
  students: Student[];
  applicants: Applicant[];
  gradeCapacities: GradeCapacity[];
}): GradeCapacitySummaryRow[] {
  const { school, classes, students, applicants, gradeCapacities } = params;
  const gradeSet = new Set<number>(getSchoolRelevantGrades(school, classes));
  for (const cap of gradeCapacities) gradeSet.add(cap.gradeLevel);
  for (const app of applicants) gradeSet.add(app.requestedGradeLevel);

  const capByGrade = new Map(gradeCapacities.map((c) => [c.gradeLevel, c]));
  const classGradeById = new Map(classes.map((c) => [c.id, c.gradeLevel]));

  return Array.from(gradeSet)
    .sort((a, b) => a - b)
    .map((gradeLevel) => {
      const capRec = capByGrade.get(gradeLevel);
      const classCapacitySum = classes
        .filter((c) => c.gradeLevel === gradeLevel)
        .reduce((sum, c) => sum + c.capacity, 0);
      const totalCapacity = capRec?.totalCapacity ?? (classCapacitySum > 0 ? classCapacitySum : 30);

      const activeStudentsCount = students.filter(
        (s) => s.active && classGradeById.get(s.classId) === gradeLevel
      ).length;
      const acceptedPipelineCount = applicants.filter(
        (a) =>
          a.requestedGradeLevel === gradeLevel &&
          (a.status === 'accepted' || a.status === 'awaiting_tuition')
      ).length;
      const enrolledApplicantsCount = applicants.filter(
        (a) => a.requestedGradeLevel === gradeLevel && a.status === 'enrolled' && !a.enrolledStudentId
      ).length;

      const occupiedCount = activeStudentsCount + acceptedPipelineCount + enrolledApplicantsCount;
      const percent = Math.min(100, Math.round((occupiedCount / Math.max(1, totalCapacity)) * 100));

      return {
        gradeLevel,
        gradeTitleFa: capRec?.gradeTitleFa || getGradeLabelFa(gradeLevel),
        totalCapacity,
        occupiedCount,
        activeStudentsCount,
        acceptedPipelineCount,
        percent,
        isNearFull: percent >= 80 && occupiedCount < totalCapacity,
        isFull: occupiedCount >= totalCapacity,
        recordId: capRec?.id ?? `${school.id}:cap:grade-${gradeLevel}`,
      };
    });
}

export interface AdmissionsStats {
  total: number;
  pendingReview: number;
  interviewScheduled: number;
  readyToEnroll: number;
  enrolled: number;
  rejected: number;
}

export function computeAdmissionsStats(applicants: Applicant[]): AdmissionsStats {
  let pendingReview = 0;
  let interviewScheduled = 0;
  let readyToEnroll = 0;
  let enrolled = 0;
  let rejected = 0;

  for (const a of applicants) {
    if (a.status === 'pending_review') pendingReview++;
    else if (a.status === 'interview_scheduled') interviewScheduled++;
    else if (a.status === 'accepted' || a.status === 'awaiting_tuition') readyToEnroll++;
    else if (a.status === 'enrolled') enrolled++;
    else if (a.status === 'rejected') rejected++;
  }

  return {
    total: applicants.length,
    pendingReview,
    interviewScheduled,
    readyToEnroll,
    enrolled,
    rejected,
  };
}

export interface EnrolledCredentialsBanner {
  studentName: string;
  className: string;
  nationalId: string;
  studentUsername: string;
  studentPassword: string;
  parentUsername: string;
  parentPassword: string;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('خطا در خواندن فایل پیوست.'));
    reader.readAsDataURL(file);
  });
}

export function formatFileSizeFa(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} کیلوبایت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
}
