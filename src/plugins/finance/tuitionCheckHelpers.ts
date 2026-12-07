// Pure Sayad Tuition Check, Structured Discount Presets & Official Receipt Serial Helpers
import { toAsciiDigits, toPersianDigits } from '../../lib/digits';
import { jalaliToGregorian, parseJalaliString } from '../../lib/jalali';
import type {
  FinanceDiscountMode,
  FinanceDiscountType,
  TuitionCheck,
  TuitionCheckStatus,
} from '../../types/domain';

export const TUITION_CHECK_STATUS_LABELS: Record<TuitionCheckStatus, string> = {
  in_safe: 'نزد صندوق',
  deposited: 'در جریان وصول',
  cleared: 'وصول شده',
  bounced: 'برگشتی',
  returned: 'عودت داده شده',
};

export const TUITION_CHECK_STATUS_STYLES: Record<TuitionCheckStatus, string> = {
  in_safe:
    'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700',
  deposited:
    'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800',
  cleared:
    'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
  bounced:
    'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-800',
  returned:
    'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
};

export const IRANIAN_BANKS: readonly string[] = [
  'بانک ملی ایران',
  'بانک ملت',
  'بانک صادرات ایران',
  'بانک تجارت',
  'بانک سپه',
  'بانک پاسارگاد',
  'بانک سامان',
  'بانک پارسیان',
  'بانک کشاورزی',
  'بانک مسکن',
  'بانک رفاه کارگران',
  'بانک اقتصاد نوین',
  'بانک شهر',
  'بانک قرض‌الحسنه مهر ایران',
  'بانک رسالت',
];

export interface StructuredDiscountPreset {
  type: FinanceDiscountType;
  labelFa: string;
  descriptionFa: string;
  defaultMode: FinanceDiscountMode;
  defaultValue: number;
}

export const STRUCTURED_DISCOUNT_PRESETS: readonly StructuredDiscountPreset[] = [
  {
    type: 'staff_child',
    labelFa: 'تخفیف فرزند همکار',
    descriptionFa: 'ویژه فرزندان معلمان و کادر رسمی مجموعه',
    defaultMode: 'percent',
    defaultValue: 30,
  },
  {
    type: 'gpa_excellence',
    labelFa: 'تخفیف معدل',
    descriptionFa: 'ویژه دانش‌آموزان ممتاز و معدل برتر کارنامه',
    defaultMode: 'percent',
    defaultValue: 15,
  },
  {
    type: 'sibling',
    labelFa: 'تخفیف دو فرزند همزمان',
    descriptionFa: 'تخفیف همزمانی تحصیل خواهر یا برادر در مجموعه',
    defaultMode: 'percent',
    defaultValue: 10,
  },
  {
    type: 'cash_payment',
    labelFa: 'تخفیف نقدی',
    descriptionFa: 'تخفیف تسویه یکجا و نقدی شهریه در ابتدای سال',
    defaultMode: 'percent',
    defaultValue: 10,
  },
];

export function normalizeSayadId(raw: string): string {
  return toAsciiDigits(raw).replace(/\D/g, '').slice(0, 16);
}

export function validateSayadId(raw: string): boolean {
  return /^\d{16}$/.test(normalizeSayadId(raw));
}

export function formatSayadId(raw: string): string {
  const digits = normalizeSayadId(raw);
  if (!digits) return '—';
  const grouped = digits.replace(/(\d{4})(?=\d)/g, '$1-');
  return toPersianDigits(grouped);
}

export function formatRialEquivalent(toman: number): string {
  const rial = Math.max(0, Math.round(toman)) * 10;
  return `${toPersianDigits(rial.toLocaleString('en-US'))} ریال`;
}

export function getDaysUntilJalaliDate(todayJalali: string, targetJalali: string): number | null {
  const a = parseJalaliString(todayJalali);
  const b = parseJalaliString(targetJalali);
  if (!a || !b) return null;
  const gA = jalaliToGregorian(a.jy, a.jm, a.jd);
  const gB = jalaliToGregorian(b.jy, b.jm, b.jd);
  const utcA = Date.UTC(gA.gy, gA.gm - 1, gA.gd);
  const utcB = Date.UTC(gB.gy, gB.gm - 1, gB.gd);
  return Math.round((utcB - utcA) / 86_400_000);
}

export type TuitionCheckAlertKind = 'bounced' | 'overdue' | 'due_soon' | 'none';

export function classifyTuitionCheckAlert(
  check: TuitionCheck,
  todayJalali: string
): { kind: TuitionCheckAlertKind; daysDiff: number | null } {
  if (check.status === 'bounced') {
    return { kind: 'bounced', daysDiff: getDaysUntilJalaliDate(todayJalali, check.dueDateJalali) };
  }
  if (check.status !== 'in_safe' && check.status !== 'deposited') {
    return { kind: 'none', daysDiff: null };
  }
  const daysDiff = getDaysUntilJalaliDate(todayJalali, check.dueDateJalali);
  if (daysDiff === null) return { kind: 'none', daysDiff: null };
  if (daysDiff < 0) return { kind: 'overdue', daysDiff };
  if (daysDiff <= 7) return { kind: 'due_soon', daysDiff };
  return { kind: 'none', daysDiff };
}

export interface StudentCheckSummary {
  clearedToman: number;
  pendingToman: number;
  bouncedToman: number;
  bouncedCount: number;
  returnedToman: number;
  totalCount: number;
}

export function summarizeStudentChecks(checks: TuitionCheck[]): StudentCheckSummary {
  let clearedToman = 0;
  let pendingToman = 0;
  let bouncedToman = 0;
  let bouncedCount = 0;
  let returnedToman = 0;

  for (const chk of checks) {
    const amt = Math.max(0, Math.round(chk.amountToman));
    if (chk.status === 'cleared') {
      clearedToman += amt;
    } else if (chk.status === 'in_safe' || chk.status === 'deposited') {
      pendingToman += amt;
    } else if (chk.status === 'bounced') {
      bouncedToman += amt;
      bouncedCount += 1;
    } else if (chk.status === 'returned') {
      returnedToman += amt;
    }
  }

  return {
    clearedToman,
    pendingToman,
    bouncedToman,
    bouncedCount,
    returnedToman,
    totalCount: checks.length,
  };
}

export function generateOfficialReceiptSerial(prefix = 'SR', existingCount = 0): string {
  const seq = 4001 + existingCount + Math.floor(Math.random() * 90);
  return `${prefix}-1405-${seq}`;
}
