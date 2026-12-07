// Pure Helpers & Types for Mobile-First Unified Quick Class Session («دفتر کلاسی جامع»)
import type {
  AttendanceStatus,
  DescriptiveLevel,
  DisciplineRecordKind,
  HomeworkSubmission,
  JalaliAcademicMonth,
  PeriodNumber,
} from '../../types/domain';
import { toAsciiDigits } from '../../lib/digits';

export type QuickHomeworkState = 'unset' | 'done' | 'partial' | 'missing';
export type QuickDisciplineState = 'none' | DisciplineRecordKind;

export interface StudentSessionDraft {
  studentId: string;
  attendance: AttendanceStatus;
  scoreStr: string;
  descriptiveLevel?: DescriptiveLevel;
  descriptiveFeedback: string;
  homeworkState: QuickHomeworkState;
  disciplineKind: QuickDisciplineState;
  disciplineNote: string;
  dirtyAttendance: boolean;
  dirtyScore: boolean;
  dirtyHomework: boolean;
  dirtyDiscipline: boolean;
}

export interface QuickSessionInitialContext {
  classId?: string;
  period?: PeriodNumber;
  jalaliDate?: string;
  subject?: string;
}

export const QUICK_ATTENDANCE_OPTIONS: Array<{
  value: AttendanceStatus;
  labelFa: string;
  activeClass: string;
  idleClass: string;
}> = [
  {
    value: 'present',
    labelFa: 'حاضر',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
    idleClass:
      'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400',
  },
  {
    value: 'absent',
    labelFa: 'غایب',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    idleClass:
      'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400',
  },
  {
    value: 'late',
    labelFa: 'تأخیر',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-500',
    idleClass:
      'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400',
  },
];

export const QUICK_HOMEWORK_OPTIONS: Array<{
  value: QuickHomeworkState;
  labelFa: string;
  activeClass: string;
  score: number;
  qualityLevel: DescriptiveLevel;
  feedbackFa: string;
}> = [
  {
    value: 'done',
    labelFa: 'کامل',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
    score: 20,
    qualityLevel: 'خیلی خوب',
    feedbackFa: 'انجام کامل تکلیف جلسه قبل (ثبت از دفتر کلاسی سریع)',
  },
  {
    value: 'partial',
    labelFa: 'ناقص',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-500',
    score: 12,
    qualityLevel: 'قابل قبول',
    feedbackFa: 'انجام ناقص تکلیف جلسه قبل (نیازمند تکمیل)',
  },
  {
    value: 'missing',
    labelFa: 'انجام نداد',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    score: 0,
    qualityLevel: 'نیاز به تلاش بیشتر',
    feedbackFa: 'عدم انجام تکلیف جلسه قبل (ثبت از دفتر کلاسی سریع)',
  },
];

export const QUICK_DISCIPLINE_DEFAULTS: Record<
  DisciplineRecordKind,
  { title: string; category: string; pointsDelta: number }
> = {
  reward: {
    title: 'مشارکت فعال و تشویق کلاسی',
    category: 'مشارکت و انضباط مثبت کلاسی',
    pointsDelta: 2,
  },
  infraction: {
    title: 'تذکر انضباطی در کلاس درس',
    category: 'نظم و توجه در کلاس',
    pointsDelta: 2,
  },
};

export function jalaliDateToAcademicMonth(jalaliDate: string): JalaliAcademicMonth {
  const parts = toAsciiDigits(jalaliDate).split('/');
  const monthNum = Number(parts[1] ?? '7');
  switch (monthNum) {
    case 7:
      return 'مهر';
    case 8:
      return 'آبان';
    case 9:
      return 'آذر';
    case 10:
      return 'دی';
    case 11:
      return 'بهمن';
    case 12:
      return 'اسفند';
    case 1:
      return 'فروردین';
    case 2:
      return 'اردیبهشت';
    case 3:
      return 'خرداد';
    default:
      return 'مهر';
  }
}

export function inferHomeworkStateFromSubmission(
  sub?: HomeworkSubmission
): QuickHomeworkState {
  if (!sub) return 'unset';
  if (typeof sub.score === 'number') {
    if (sub.score >= 16) return 'done';
    if (sub.score > 0) return 'partial';
    return 'missing';
  }
  return sub.status === 'submitted' || sub.status === 'reviewed' ? 'done' : 'partial';
}
