// Pure Smart Continuous Assessment Engine, Dual Numeric/Descriptive Evaluation Helpers & Monthly Trend Builder
import { toPersianDigits } from '../../lib/digits';
import { normalizePersianForMatching } from '../../lib/persianNormalizer';
import type {
  ClassRoom,
  DescriptiveLevel,
  EvaluationMode,
  GradebookEntry,
  GradebookWeightConfig,
  HomeworkAssignment,
  HomeworkSubmission,
  JalaliAcademicMonth,
  School,
  StudentAttendanceRecord,
} from '../../types/domain';

export const ACADEMIC_MONTHS: readonly JalaliAcademicMonth[] = [
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
  'فروردین',
  'اردیبهشت',
  'خرداد',
] as const;

export const DESCRIPTIVE_LEVELS: readonly DescriptiveLevel[] = [
  'خیلی خوب',
  'خوب',
  'قابل قبول',
  'نیاز به تلاش بیشتر',
] as const;

export const EVALUATION_MODE_LABELS: Record<EvaluationMode, string> = {
  descriptive: 'ارزشیابی توصیفی (دوره ابتدایی)',
  numeric: 'ارزشیابی عددی (۰ تا ۲۰)',
};

export interface DescriptiveLevelMeta {
  level: DescriptiveLevel;
  shortLabel: string;
  rank: 4 | 3 | 2 | 1;
  numericEquivalent: number;
  barClass: string;
  badgeClass: string;
  activeButtonClass: string;
  summaryHint: string;
}

export const DESCRIPTIVE_LEVEL_META: Record<DescriptiveLevel, DescriptiveLevelMeta> = {
  'خیلی خوب': {
    level: 'خیلی خوب',
    shortLabel: 'خیلی خوب',
    rank: 4,
    numericEquivalent: 19,
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    activeButtonClass: 'bg-emerald-600 text-white border-emerald-600',
    summaryHint: 'تحقق کامل اهداف آموزشی و تسلط شایسته',
  },
  'خوب': {
    level: 'خوب',
    shortLabel: 'خوب',
    rank: 3,
    numericEquivalent: 16,
    barClass: 'bg-sky-600 dark:bg-sky-500',
    badgeClass:
      'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    activeButtonClass: 'bg-sky-600 text-white border-sky-600',
    summaryHint: 'یادگیری مطلوب همراه با مشارکت مؤثر در کلاس',
  },
  'قابل قبول': {
    level: 'قابل قبول',
    shortLabel: 'قابل قبول',
    rank: 2,
    numericEquivalent: 13,
    barClass: 'bg-amber-500 dark:bg-amber-500',
    badgeClass:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    activeButtonClass: 'bg-amber-500 text-slate-950 border-amber-500',
    summaryHint: 'دستیابی به حداقل اهداف؛ نیازمند تمرین منظم‌تر',
  },
  'نیاز به تلاش بیشتر': {
    level: 'نیاز به تلاش بیشتر',
    shortLabel: 'نیازمند تلاش',
    rank: 1,
    numericEquivalent: 10,
    barClass: 'bg-rose-600 dark:bg-rose-500',
    badgeClass:
      'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    activeButtonClass: 'bg-rose-600 text-white border-rose-600',
    summaryHint: 'نیازمند حمایت آموزشی، مرور مفاهیم و همراهی خانواده',
  },
};

export const DEFAULT_GRADEBOOK_WEIGHTS: Omit<
  GradebookWeightConfig,
  'id' | 'schoolId' | 'classId' | 'subject' | 'updatedAt'
> = {
  attendanceWeight: 15,
  homeworkWeight: 30,
  oralQuizWeight: 25,
  classActivityWeight: 20,
  microQuizWeight: 10, // Pre-wired for Phase 3 Flipped Video Micro-Quiz
};

const SECONDARY_GRADE_KEYWORDS = [
  'هفتم',
  'هشتم',
  'نهم',
  'دهم',
  'یازدهم',
  'دوازدهم',
  'متوسطه',
  'دبیرستان',
  'راهنمایی',
];

/**
 * Resolves the effective evaluation mode for a class:
 * 1. Explicit `classRoom.evaluationMode` always wins.
 * 2. Secondary/high-school labels or school levels default to 'numeric' (0..20).
 * 3. Elementary grades (1..6, پیش‌دبستانی) default to 'descriptive' per Iranian Ministry of Education rules.
 */
export function resolveClassEvaluationMode(
  classRoom?: Pick<ClassRoom, 'evaluationMode' | 'gradeLevel' | 'customGradeLabel'> | null,
  school?: Pick<School, 'gradeLevel'> | null
): EvaluationMode {
  if (classRoom?.evaluationMode === 'numeric' || classRoom?.evaluationMode === 'descriptive') {
    return classRoom.evaluationMode;
  }
  const customNorm = normalizePersianForMatching(classRoom?.customGradeLabel ?? '');
  if (customNorm && SECONDARY_GRADE_KEYWORDS.some((kw) => customNorm.includes(kw))) {
    return 'numeric';
  }
  if (school?.gradeLevel === 'middle' || school?.gradeLevel === 'high') {
    return 'numeric';
  }
  if (classRoom && classRoom.gradeLevel >= 2 && classRoom.gradeLevel <= 6) {
    return 'descriptive';
  }
  return 'descriptive';
}

export function scoreToDescriptiveLevel(score: number): DescriptiveLevel {
  if (score >= 17) return 'خیلی خوب';
  if (score >= 14) return 'خوب';
  if (score >= 11) return 'قابل قبول';
  return 'نیاز به تلاش بیشتر';
}

export function descriptiveLevelToNumericEquivalent(level: DescriptiveLevel): number {
  return DESCRIPTIVE_LEVEL_META[level].numericEquivalent;
}

export interface DescriptiveDistributionItem {
  level: DescriptiveLevel;
  shortLabel: string;
  count: number;
  percent: number;
}

export interface DescriptiveDistributionSummary {
  total: number;
  items: DescriptiveDistributionItem[];
  dominantLevel: DescriptiveLevel;
  veryGoodCount: number;
  goodCount: number;
  acceptableCount: number;
  needsEffortCount: number;
}

/**
 * Computes frequency counts and percentages across the 4 Ministry descriptive levels
 * for elementary report card charts and summary cards (without any numeric GPA).
 */
export function computeDescriptiveDistribution(
  levels: DescriptiveLevel[]
): DescriptiveDistributionSummary {
  const counts: Record<DescriptiveLevel, number> = {
    'خیلی خوب': 0,
    'خوب': 0,
    'قابل قبول': 0,
    'نیاز به تلاش بیشتر': 0,
  };
  for (const lvl of levels) {
    if (lvl in counts) counts[lvl] += 1;
  }
  const total = levels.length;
  const items: DescriptiveDistributionItem[] = DESCRIPTIVE_LEVELS.map((level) => {
    const count = counts[level];
    return {
      level,
      shortLabel: DESCRIPTIVE_LEVEL_META[level].shortLabel,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  let dominantLevel: DescriptiveLevel = 'خیلی خوب';
  let maxCount = -1;
  for (const item of items) {
    if (item.count > maxCount) {
      maxCount = item.count;
      dominantLevel = item.level;
    }
  }

  return {
    total,
    items,
    dominantLevel,
    veryGoodCount: counts['خیلی خوب'],
    goodCount: counts['خوب'],
    acceptableCount: counts['قابل قبول'],
    needsEffortCount: counts['نیاز به تلاش بیشتر'],
  };
}

/**
 * Generates a natural, score-free Persian narrative feedback suggestion for elementary teachers.
 */
export function generateElementaryDescriptiveFeedback(params: {
  studentName: string;
  subject: string;
  level: DescriptiveLevel;
  attendanceRatePercent?: number;
  homeworkCompletionPercent?: number;
}): string {
  const { studentName, subject, level, attendanceRatePercent, homeworkCompletionPercent } = params;
  const baseByLevel: Record<DescriptiveLevel, string> = {
    'خیلی خوب': `${studentName} در درس ${subject} به تسلط کامل بر اهداف آموزشی رسیده و با اشتیاق و دقت بالا در فعالیت‌های کلاسی مشارکت دارد.`,
    'خوب': `${studentName} مفاهیم اصلی درس ${subject} را به‌خوبی فراگرفته است و با تداوم تمرین‌های هفتگی می‌تواند به سطح «خیلی خوب» دست یابد.`,
    'قابل قبول': `${studentName} با بخش اصلی مباحث درس ${subject} آشنا شده است؛ مرور منظم تمرین‌ها در منزل و پرسش و پاسخ بیشتر به تثبیت یادگیری کمک می‌کند.`,
    'نیاز به تلاش بیشتر': `${studentName} در برخی مباحث درس ${subject} نیازمند تمرین هدفمندتر و همراهی نزدیک‌تر معلم و خانواده است تا اعتمادبه‌نفس و تسلط ایشان تقویت شود.`,
  };

  const parts = [baseByLevel[level]];
  if (typeof attendanceRatePercent === 'number' && attendanceRatePercent >= 95) {
    parts.push('حضور منظم و وقت‌شناسی ایشان در کلاس بسیار تحسین‌برانگیز است.');
  }
  if (typeof homeworkCompletionPercent === 'number' && homeworkCompletionPercent < 75) {
    parts.push('پیشنهاد می‌شود پیگیری منظم‌تر انجام تکالیف در منزل در برنامه روزانه قرار گیرد.');
  }
  return parts.join(' ');
}

export interface SmartContinuousScoreBreakdown {
  finalScore: number; // 0..20 rounded to 2 decimal places
  descriptiveLevel: DescriptiveLevel;
  attendanceRatePercent: number;
  attendanceScore20: number;
  homeworkAverage20: number | null;
  homeworkCompletionPercent: number;
  oralQuizScore20: number | null;
  classActivityScore20: number | null;
  microQuizScore20: number | null;
  effectiveWeights: {
    attendance: number;
    homework: number;
    oralQuiz: number;
    classActivity: number;
    microQuiz: number;
  };
}

/**
 * Computes a live student's Smart Continuous Assessment score (0..20) by combining:
 * - Live Attendance ratio (absence deducts more than lateness; excused is neutral)
 * - Live Reviewed Homework average score (0..20)
 * - Oral Quiz score (0..20)
 * - Class Activity score (0..20)
 * - Pre-wired Micro-Quiz score (0..20) for Phase 3 Flipped Video integration
 */
export function computeSmartContinuousScore(params: {
  studentId: string;
  classId: string;
  subject: string;
  weights: Pick<
    GradebookWeightConfig,
    'attendanceWeight' | 'homeworkWeight' | 'oralQuizWeight' | 'classActivityWeight' | 'microQuizWeight'
  >;
  attendanceRecords: StudentAttendanceRecord[];
  assignments: HomeworkAssignment[];
  submissions: HomeworkSubmission[];
  gradeEntry?: GradebookEntry;
}): SmartContinuousScoreBreakdown {
  const {
    studentId,
    classId,
    subject,
    weights,
    attendanceRecords,
    assignments,
    submissions,
    gradeEntry,
  } = params;

  // 1. Attendance Score (0..20)
  const studentAtt = attendanceRecords.filter((a) => a.studentId === studentId);
  let absentCount = 0;
  let lateCount = 0;
  for (const rec of studentAtt) {
    if (rec.status === 'absent') absentCount++;
    else if (rec.status === 'late') lateCount++;
  }
  const attendancePenalty = absentCount * 8 + lateCount * 3;
  const attendanceRatePercent = Math.max(0, Math.min(100, 100 - attendancePenalty));
  const attendanceScore20 = Math.round((attendanceRatePercent / 100) * 20 * 100) / 100;

  // 2. Homework Completion & Average Score (0..20)
  const subjectAssignments = assignments.filter(
    (a) => a.classId === classId && (!subject || a.subject === subject)
  );
  const targetAssignments =
    subjectAssignments.length > 0
      ? subjectAssignments
      : assignments.filter((a) => a.classId === classId);
  const assignmentIds = new Set(targetAssignments.map((a) => a.id));

  const studentSubs = submissions.filter(
    (s) => s.studentId === studentId && assignmentIds.has(s.assignmentId)
  );
  const homeworkCompletionPercent =
    targetAssignments.length > 0
      ? Math.round((studentSubs.length / targetAssignments.length) * 100)
      : 100;

  const scoredSubs = studentSubs.filter((s) => typeof s.score === 'number');
  const homeworkAverage20 =
    scoredSubs.length > 0
      ? Math.round(
          (scoredSubs.reduce((sum, s) => sum + (s.score ?? 0), 0) / scoredSubs.length) * 100
        ) / 100
      : null;

  // 3. Direct gradebook components
  const oralQuizScore20 =
    typeof gradeEntry?.oralQuizScore === 'number' ? gradeEntry.oralQuizScore : null;
  const classActivityScore20 =
    typeof gradeEntry?.classActivityScore === 'number' ? gradeEntry.classActivityScore : null;
  const microQuizScore20 =
    typeof gradeEntry?.microQuizScore === 'number' ? gradeEntry.microQuizScore : null;

  // 4. Weighted aggregation with dynamic renormalization over available components
  const parts: Array<{
    key: keyof SmartContinuousScoreBreakdown['effectiveWeights'];
    weight: number;
    score: number;
  }> = [
    { key: 'attendance', weight: Math.max(0, weights.attendanceWeight), score: attendanceScore20 },
  ];
  if (homeworkAverage20 !== null) {
    parts.push({ key: 'homework', weight: Math.max(0, weights.homeworkWeight), score: homeworkAverage20 });
  }
  if (oralQuizScore20 !== null) {
    parts.push({ key: 'oralQuiz', weight: Math.max(0, weights.oralQuizWeight), score: oralQuizScore20 });
  }
  if (classActivityScore20 !== null) {
    parts.push({ key: 'classActivity', weight: Math.max(0, weights.classActivityWeight), score: classActivityScore20 });
  }
  if (microQuizScore20 !== null) {
    parts.push({ key: 'microQuiz', weight: Math.max(0, weights.microQuizWeight), score: microQuizScore20 });
  }

  const totalActiveWeight = parts.reduce((sum, p) => sum + p.weight, 0);
  const effectiveWeights: SmartContinuousScoreBreakdown['effectiveWeights'] = {
    attendance: 0,
    homework: 0,
    oralQuiz: 0,
    classActivity: 0,
    microQuiz: 0,
  };

  let weightedSum = 0;
  if (totalActiveWeight > 0) {
    for (const part of parts) {
      const normalizedRatio = part.weight / totalActiveWeight;
      effectiveWeights[part.key] = Math.round(normalizedRatio * 100);
      weightedSum += part.score * normalizedRatio;
    }
  } else {
    weightedSum = attendanceScore20;
    effectiveWeights.attendance = 100;
  }

  const finalScore = Math.max(0, Math.min(20, Math.round(weightedSum * 100) / 100));

  return {
    finalScore,
    descriptiveLevel: scoreToDescriptiveLevel(finalScore),
    attendanceRatePercent,
    attendanceScore20,
    homeworkAverage20,
    homeworkCompletionPercent,
    oralQuizScore20,
    classActivityScore20,
    microQuizScore20,
    effectiveWeights,
  };
}

/**
 * Auto Descriptive Report Assistant («دستیار کارنامه توصیفی»):
 * Generates a polished, natural Persian evaluation paragraph from live attendance,
 * homework performance, continuous grade or descriptive level, and teacher remarks.
 */
export function generatePersianDescriptiveReport(params: {
  studentName: string;
  subject: string;
  month: JalaliAcademicMonth;
  breakdown: SmartContinuousScoreBreakdown;
  disciplinaryNote?: string;
  descriptiveFeedback?: string;
  evaluationMode?: EvaluationMode;
  explicitDescriptiveLevel?: DescriptiveLevel;
}): string {
  const {
    studentName,
    subject,
    month,
    breakdown,
    disciplinaryNote,
    descriptiveFeedback,
    evaluationMode = 'numeric',
    explicitDescriptiveLevel,
  } = params;
  const attFa = toPersianDigits(breakdown.attendanceRatePercent);
  const hwFa = toPersianDigits(breakdown.homeworkCompletionPercent);

  if (evaluationMode === 'descriptive') {
    const level = explicitDescriptiveLevel ?? breakdown.descriptiveLevel;
    const baseText =
      descriptiveFeedback && descriptiveFeedback.trim().length > 0
        ? descriptiveFeedback.trim()
        : generateElementaryDescriptiveFeedback({
            studentName,
            subject,
            level,
            attendanceRatePercent: breakdown.attendanceRatePercent,
            homeworkCompletionPercent: breakdown.homeworkCompletionPercent,
          });
    const headerSentence = `در ارزشیابی توصیفی ماه ${month} درس ${subject}، سطح عملکرد ${studentName} «${level}» ثبت شده است.`;
    const noteSentence =
      disciplinaryNote && disciplinaryNote.trim().length > 0
        ? `ملاحظه تربیتی معلم: ${disciplinaryNote.trim()}.`
        : '';
    return [headerSentence, baseText, noteSentence].filter(Boolean).join(' ');
  }

  const scoreFa = toPersianDigits(breakdown.finalScore.toFixed(1));
  let opening = '';
  if (breakdown.finalScore >= 18) {
    opening = `دانش‌آموز عزیز ${studentName} در ماه ${month} در درس ${subject} عملکردی بسیار درخشان و در سطح «${breakdown.descriptiveLevel}» (نمره مستمر ${scoreFa} از ۲۰) ارائه داده است.`;
  } else if (breakdown.finalScore >= 15.5) {
    opening = `عملکرد ${studentName} در ماه ${month} در درس ${subject} مطلوب و در سطح «${breakdown.descriptiveLevel}» (نمره مستمر ${scoreFa} از ۲۰) ارزیابی می‌شود.`;
  } else if (breakdown.finalScore >= 12) {
    opening = `${studentName} در ماه ${month} در درس ${subject} به سطح «${breakdown.descriptiveLevel}» (نمره مستمر ${scoreFa} از ۲۰) دست یافته و با تمرین هدفمندتر می‌تواند پیشرفت قابل توجهی داشته باشد.`;
  } else {
    opening = `${studentName} در ماه ${month} در درس ${subject} در سطح «${breakdown.descriptiveLevel}» (نمره مستمر ${scoreFa} از ۲۰) قرار دارد و نیازمند همراهی بیشتر منزل و تمرین‌های تقویتی منظم است.`;
  }

  const attendanceSentence =
    breakdown.attendanceRatePercent >= 95
      ? `نظم حضور ایشان در کلاس با نرخ ${attFa}٪ بسیار قابل تحسین بوده است.`
      : `نرخ حضور کلاسی ایشان ${attFa}٪ ثبت شده که توجه بیشتر به حضور مستمر موجب تثبیت بهتر مفاهیم خواهد شد.`;

  const homeworkSentence =
    breakdown.homeworkAverage20 !== null
      ? `در بخش تکالیف آنلاین، نرخ تحویل ${hwFa}٪ با میانگین کیفی ${toPersianDigits(breakdown.homeworkAverage20.toFixed(1))} از ۲۰ ثبت شده است.`
      : `در بخش تکالیف آنلاین، نرخ مشارکت ${hwFa}٪ گزارش شده است.`;

  const noteSentence =
    descriptiveFeedback && descriptiveFeedback.trim().length > 0
      ? `بازخورد معلم: ${descriptiveFeedback.trim()}.`
      : disciplinaryNote && disciplinaryNote.trim().length > 0
        ? `ملاحظه آموزشی و انضباطی معلم: ${disciplinaryNote.trim()}.`
        : 'امیدواریم با تداوم تلاش و همراهی ارزشمند خانواده، شاهد موفقیت‌های روزافزون ایشان باشیم.';

  return `${opening} ${attendanceSentence} ${homeworkSentence} ${noteSentence}`;
}

export interface MonthlyTrendPoint {
  month: JalaliAcademicMonth;
  score: number;
  descriptiveLevel: DescriptiveLevel;
}

export function buildMonthlyTrendPoints(params: {
  entries: GradebookEntry[];
  studentId: string;
  subject: string;
}): MonthlyTrendPoint[] {
  const { entries, studentId, subject } = params;
  const studentEntries = entries.filter(
    (e) =>
      e.studentId === studentId &&
      e.subject === subject &&
      (typeof e.numericScore === 'number' || Boolean(e.descriptiveLevel))
  );

  const byMonth = new Map<JalaliAcademicMonth, GradebookEntry>();
  for (const e of studentEntries) {
    byMonth.set(e.jalaliMonth, e);
  }

  const points: MonthlyTrendPoint[] = [];
  for (const m of ACADEMIC_MONTHS) {
    const found = byMonth.get(m);
    if (!found) continue;
    if (typeof found.numericScore === 'number') {
      points.push({
        month: m,
        score: found.numericScore,
        descriptiveLevel: found.descriptiveLevel ?? scoreToDescriptiveLevel(found.numericScore),
      });
    } else if (found.descriptiveLevel) {
      points.push({
        month: m,
        score: descriptiveLevelToNumericEquivalent(found.descriptiveLevel),
        descriptiveLevel: found.descriptiveLevel,
      });
    }
  }
  return points;
}

