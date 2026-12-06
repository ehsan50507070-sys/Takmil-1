// Lightweight Training Sandbox constants, role metadata, and sessionStorage helpers.
// Zero dependency on seedData.ts or phase*SeedData.ts so LoginPage and banners stay lean.
import type { AuthSession, RoleId } from '../../types/domain';

export const TRAINING_SANDBOX_COMPLEX_ID = 'training-sandbox-complex';
export const TRAINING_SANDBOX_SCHOOL_ID = 'training-sandbox-school';
export const TRAINING_SANDBOX_ACADEMIC_YEAR = '1404-1405';
export const TRAINING_SANDBOX_SCHOOL_NAME = 'دبیرستان نمونه آموزشی (محیط تمرین)';
export const TRAINING_SANDBOX_COMPLEX_NAME = 'مجموعه آموزشی تمرینی (ایزوله)';

export const TRAINING_SANDBOX_STORAGE_KEY = 'golestan_training_sandbox_v1_dataset';
export const TRAINING_SANDBOX_SESSION_KEY = 'golestan_training_sandbox_v1_session';

export interface TrainingSandboxRoleOption {
  role: RoleId;
  labelFa: string;
  shortDescFa: string;
  userId: string;
  username: string;
  displayName: string;
  linkedTeacherId?: string;
  linkedStudentId?: string;
}

export const TRAINING_SANDBOX_ROLE_OPTIONS: readonly TrainingSandboxRoleOption[] = [
  {
    role: 'principal',
    labelFa: 'مدیر مدرسه',
    shortDescFa: 'مدیریت کامل مدرسه نمونه',
    userId: 'train-user-principal',
    username: 'train-principal',
    displayName: 'دکتر فرهاد آموزگار (مدیر نمونه)',
  },
  {
    role: 'deputy',
    labelFa: 'معاون',
    shortDescFa: 'انضباطی، حضور و برنامه',
    userId: 'train-user-deputy',
    username: 'train-deputy',
    displayName: 'خانم نرگس رادمنش (معاون نمونه)',
  },
  {
    role: 'teacher',
    labelFa: 'معلم',
    shortDescFa: 'کلاس، نمره، تکلیف و آزمون',
    userId: 'train-user-teacher',
    username: 'train-teacher',
    displayName: 'استاد کیانوش بهاروند (معلم نمونه)',
    linkedTeacherId: 'train-t-1',
  },
  {
    role: 'counselor',
    labelFa: 'مشاور',
    shortDescFa: 'دفتر مشاوره محرمانه',
    userId: 'train-user-counselor',
    username: 'train-counselor',
    displayName: 'دکتر مژگان صمیمی (مشاور نمونه)',
  },
  {
    role: 'parent',
    labelFa: 'ولی',
    shortDescFa: 'پرتال اولیا، کارنامه و گفتگو',
    userId: 'train-user-parent',
    username: 'train-parent',
    displayName: 'آقای حمیدرضا کاظمی (ولی آریا کاظمی)',
    linkedStudentId: 'train-st-1',
  },
  {
    role: 'student',
    labelFa: 'دانش‌آموز',
    shortDescFa: 'دروس من، آزمون و تکالیف',
    userId: 'train-user-student',
    username: 'train-student',
    displayName: 'آریا کاظمی (دانش‌آموز نمونه)',
    linkedStudentId: 'train-st-1',
  },
  {
    role: 'super_admin',
    labelFa: 'راهبر آموزشی',
    shortDescFa: 'تنظیمات کلان در محیط تمرین',
    userId: 'train-user-super-admin',
    username: 'train-admin',
    displayName: 'راهبر آموزشی (محیط تمرین)',
  },
] as const;

export function buildTrainingSandboxSession(role: RoleId): AuthSession {
  const opt =
    TRAINING_SANDBOX_ROLE_OPTIONS.find((r) => r.role === role) ??
    TRAINING_SANDBOX_ROLE_OPTIONS[0];
  return {
    userId: opt.userId,
    username: opt.username,
    displayName: opt.displayName,
    role: opt.role,
    schoolId: TRAINING_SANDBOX_SCHOOL_ID,
    complexId: TRAINING_SANDBOX_COMPLEX_ID,
    isComplexWide: opt.role === 'super_admin' || opt.role === 'complex_admin',
    isSuperAdmin: opt.role === 'super_admin',
    mustChangePassword: false,
    linkedTeacherId: opt.linkedTeacherId,
    linkedStudentId: opt.linkedStudentId,
    loggedInAt: new Date().toISOString(),
    isTrainingSandbox: true,
  };
}

export function loadTrainingSandboxSession(): AuthSession | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(TRAINING_SANDBOX_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      !parsed ||
      parsed.isTrainingSandbox !== true ||
      parsed.schoolId !== TRAINING_SANDBOX_SCHOOL_ID ||
      typeof parsed.role !== 'string'
    ) {
      return null;
    }
    return buildTrainingSandboxSession(parsed.role as RoleId);
  } catch {
    return null;
  }
}

export function saveTrainingSandboxSession(session: AuthSession | null): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    if (!session || !session.isTrainingSandbox) {
      window.sessionStorage.removeItem(TRAINING_SANDBOX_SESSION_KEY);
      return;
    }
    window.sessionStorage.setItem(TRAINING_SANDBOX_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}
