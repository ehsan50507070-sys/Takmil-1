// Health Clinic Helpers: BMI calculation, Alert/Screening Metadata & Tooltip Formatting
import type {
  BloodType,
  BmiCategory,
  HealthAlertLevel,
  ScreeningCheckStatus,
  StudentHealthProfile,
} from '../../types/domain';

export const BLOOD_TYPES: readonly BloodType[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
  'unknown',
];

export const BLOOD_TYPE_LABELS_FA: Record<BloodType, string> = {
  'A+': 'A+',
  'A-': 'A-',
  'B+': 'B+',
  'B-': 'B-',
  'AB+': 'AB+',
  'AB-': 'AB-',
  'O+': 'O+',
  'O-': 'O-',
  unknown: 'نامشخص',
};

export const ALERT_LEVEL_META: Record<
  HealthAlertLevel,
  {
    labelFa: string;
    shortLabelFa: string;
    textClass: string;
    surfaceClass: string;
  }
> = {
  normal: {
    labelFa: 'عادی (بدون هشدار)',
    shortLabelFa: 'عادی',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    surfaceClass:
      'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300',
  },
  warning: {
    labelFa: 'هشدار پزشکی (توجه)',
    shortLabelFa: 'هشدار پزشکی',
    textClass: 'text-amber-700 dark:text-amber-400',
    surfaceClass:
      'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800/80 text-amber-800 dark:text-amber-300',
  },
  critical: {
    labelFa: 'هشدار بحرانی (اورژانسی)',
    shortLabelFa: 'هشدار بحرانی',
    textClass: 'text-rose-700 dark:text-rose-400',
    surfaceClass:
      'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/80 text-rose-800 dark:text-rose-300',
  },
};

export const BMI_STATUS_META: Record<
  BmiCategory,
  {
    labelFa: string;
    textClass: string;
    surfaceClass: string;
  }
> = {
  underweight: {
    labelFa: 'کمبود وزن',
    textClass: 'text-sky-700 dark:text-sky-400',
    surfaceClass:
      'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300',
  },
  normal: {
    labelFa: 'نرمال',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    surfaceClass:
      'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300',
  },
  overweight: {
    labelFa: 'اضافه‌وزن',
    textClass: 'text-amber-700 dark:text-amber-400',
    surfaceClass:
      'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300',
  },
  obese: {
    labelFa: 'چاقی (نیاز به پیگیری)',
    textClass: 'text-rose-700 dark:text-rose-400',
    surfaceClass:
      'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300',
  },
};

export const SCREENING_STATUS_META: Record<
  ScreeningCheckStatus,
  {
    labelFa: string;
    textClass: string;
  }
> = {
  normal: {
    labelFa: 'سالم',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  followup: {
    labelFa: 'نیازمند پیگیری',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  referred: {
    labelFa: 'ارجاع به متخصص',
    textClass: 'text-rose-700 dark:text-rose-400',
  },
};

export const COMMON_CLINIC_REASONS: readonly string[] = [
  'سردرد',
  'آسیب ورزشی',
  'تب و لرز',
  'دل‌درد و تهوع',
  'سرگیجه و افت فشار',
  'خونریزی بینی',
  'خراشیدگی یا زخم سطحی',
  'تنگی نفس / آسم',
];

export function calculateBmi(
  heightCm: number,
  weightKg: number
): { bmi: number; bmiStatus: BmiCategory } | null {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg)) return null;
  if (heightCm < 60 || heightCm > 230 || weightKg < 10 || weightKg > 200) return null;
  const heightMeters = heightCm / 100;
  const raw = weightKg / (heightMeters * heightMeters);
  const bmi = Math.round(raw * 10) / 10;
  let bmiStatus: BmiCategory = 'normal';
  if (bmi < 18.5) bmiStatus = 'underweight';
  else if (bmi < 25) bmiStatus = 'normal';
  else if (bmi < 30) bmiStatus = 'overweight';
  else bmiStatus = 'obese';
  return { bmi, bmiStatus };
}

export function buildMedicalAlertSummaryLines(profile: StudentHealthProfile): string[] {
  const lines: string[] = [];
  if (profile.allergies.trim()) {
    lines.push(`حساسیت: ${profile.allergies.trim()}`);
  }
  if (profile.chronicConditions.trim()) {
    lines.push(`بیماری زمینه‌ای: ${profile.chronicConditions.trim()}`);
  }
  if (profile.medications.trim()) {
    lines.push(`دارو: ${profile.medications.trim()}`);
  }
  if (profile.exemptFromHeavySports) {
    lines.push('معافیت از ورزش سنگین');
  }
  if (lines.length === 0) {
    lines.push('نیازمند توجه ویژه مربی بهداشت و معلم');
  }
  return lines;
}

export function createDefaultHealthProfile(
  schoolId: string,
  studentId: string,
  fallbackParentName: string,
  fallbackParentMobile: string,
  todayJalali: string
): StudentHealthProfile {
  return {
    id: `${schoolId}:health:${studentId}`,
    schoolId,
    studentId,
    bloodType: 'unknown',
    allergies: '',
    chronicConditions: '',
    medications: '',
    exemptFromHeavySports: false,
    emergencyContactName: fallbackParentName,
    emergencyContactPhone: fallbackParentMobile,
    alertLevel: 'normal',
    notes: '',
    updatedAtJalali: todayJalali,
    updatedAtIso: new Date().toISOString(),
  };
}
