import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePersianDigits,
  normalizePersianForMatching,
  normalizePersianText,
  toNormalizedPersianKey,
} from './persianNormalizer';
import { fuzzyMatchScore, fuzzyNumericMatchScore } from './fuzzySearch';
import { parseSmartImportSource } from '../services/smartImport/nativeTableParser';
import { autoMatchColumns } from '../services/smartImport/columnMatcher';
import {
  computeDescriptiveDistribution,
  DEFAULT_GRADEBOOK_WEIGHTS,
  generatePersianDescriptiveReport,
  resolveClassEvaluationMode,
} from '../plugins/gradebook/gradebookHelpers';
import {
  buildComprehensiveParentReport,
  formatSingleColumnReportForMessenger,
} from '../plugins/parent-portal/parentReportCardHelpers';
import type { GradebookEntry } from '../types/domain';

test('persianNormalizer converts Arabic Yeh/Kaf, unifies digits, and cleans extra spaces & ZWNJ', () => {
  assert.equal(normalizePersianText('علي   كريمي  ١٢٣٤٥  مي\u200c\u200cآيد'), 'علی کریمی 12345 می‌آید');
  assert.equal(normalizePersianDigits('۰۹۱۲-٣٤٥٦٧٨٩', 'ascii'), '0912-3456789');
  assert.equal(normalizePersianDigits('09123456789', 'persian'), '۰۹۱۲۳۴۵۶۷۸۹');
  assert.equal(normalizePersianForMatching('كُدِ   ملّي   ١٢٣'), 'کد ملی 123');
  assert.equal(
    toNormalizedPersianKey('نام و نام خانوادگي (دانش‌آموز)'),
    'نامونامخانوادگیدانشاموز'
  );
});

test('fuzzySearch matches Arabic Yeh/Kaf and Arabic-Indic digits against standard Persian records', () => {
  const score = fuzzyMatchScore('علي كريمي', 'علی کریمی');
  assert.equal(score, 100);

  const zwnjScore = fuzzyMatchScore('مي  آيد', 'می‌آید');
  assert.ok(zwnjScore >= 90, `Expected high score with ZWNJ/space difference, got ${zwnjScore}`);

  const numScore = fuzzyNumericMatchScore('٠٠١٢٣٤٥٦٧٨', '0012345678');
  assert.equal(numScore, 100);
});

test('smartImport nativeTableParser and columnMatcher normalize Arabic Yeh/Kaf headers accurately', () => {
  const csv = [
    'نام و نام خانوادگي,كد ملي,تلفن ولي,پايه و كلاس',
    'علي كريمي,٠٠١٢٣٤٥٦٧٨,٠٩١٢٣٤٥٦٧٨٩,سوم الف',
  ].join('\n');

  const parsed = parseSmartImportSource(csv, 'sida_arabic.csv', 'students', 'file');
  const headerRow = parsed.rows[parsed.detectedHeaderRowIndex];
  const dataRows = parsed.rows.slice(parsed.detectedHeaderRowIndex + 1);

  assert.equal(headerRow[0], 'نام و نام خانوادگی');
  assert.equal(headerRow[1], 'کد ملی');

  const { mappings } = autoMatchColumns(headerRow, dataRows, 'students');
  const byField = new Map(mappings.map((m) => [m.targetField, m.colIndex]));
  assert.equal(byField.get('fullName'), 0);
  assert.equal(byField.get('nationalId'), 1);
  assert.equal(byField.get('parentMobile'), 2);
  assert.equal(byField.get('className'), 3);
});

test('resolveClassEvaluationMode defaults elementary to descriptive and respects explicit override', () => {
  assert.equal(
    resolveClassEvaluationMode(
      { gradeLevel: 3, customGradeLabel: 'سوم ابتدایی' },
      { gradeLevel: 'elementary' }
    ),
    'descriptive'
  );
  assert.equal(
    resolveClassEvaluationMode(
      { gradeLevel: 3, evaluationMode: 'numeric' },
      { gradeLevel: 'elementary' }
    ),
    'numeric'
  );
  assert.equal(
    resolveClassEvaluationMode(
      { gradeLevel: 6, customGradeLabel: 'هفتم' },
      { gradeLevel: 'middle' }
    ),
    'numeric'
  );
  assert.equal(
    resolveClassEvaluationMode(
      { gradeLevel: 6, customGradeLabel: 'هفتم', evaluationMode: 'descriptive' },
      { gradeLevel: 'middle' }
    ),
    'descriptive'
  );
});

test('descriptive evaluation helpers and elementary report card omit numeric GPA and preserve teacher feedback', () => {
  const dist = computeDescriptiveDistribution(['خیلی خوب', 'خیلی خوب', 'خوب', 'نیاز به تلاش بیشتر']);
  assert.equal(dist.dominantLevel, 'خیلی خوب');
  assert.equal(dist.veryGoodCount, 2);
  assert.equal(dist.needsEffortCount, 1);

  const entries: GradebookEntry[] = [
    {
      id: 'e1',
      schoolId: 's1',
      studentId: 'stu-1',
      classId: 'cls-1',
      subject: 'ریاضی',
      jalaliMonth: 'آذر',
      jalaliDate: '1405/09/20',
      descriptiveLevel: 'خیلی خوب',
      descriptiveFeedback: 'در حل مسائل کسر و هندسه بسیار خلاق و دقیق است.',
      recordedBy: 'teacher',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'e2',
      schoolId: 's1',
      studentId: 'stu-1',
      classId: 'cls-1',
      subject: 'فارسی',
      jalaliMonth: 'آذر',
      jalaliDate: '1405/09/20',
      descriptiveLevel: 'خوب',
      descriptiveFeedback: 'روان‌خوانی عالی دارد و در املا نیاز به دقت بیشتر روی کلمات هم‌آوا دارد.',
      recordedBy: 'teacher',
      updatedAt: '2026-12-01T10:00:00Z',
    },
  ];

  const report = buildComprehensiveParentReport({
    studentId: 'stu-1',
    studentName: 'آرش محمدی',
    classId: 'cls-1',
    schoolId: 's1',
    evaluationMode: 'descriptive',
    timeframe: 'monthly',
    selectedMonth: 'آذر',
    selectedSubject: 'ALL',
    gradebookEntries: entries,
    gradebookWeights: [],
    studentAttendance: [],
    homeworkAssignments: [],
    homeworkSubmissions: [],
    onlineExams: [],
    onlineExamSubmissions: [],
  });

  assert.equal(report.evaluationMode, 'descriptive');
  const mathRow = report.visibleSubjectRows.find((r) => r.subject === 'ریاضی');
  assert.equal(mathRow?.activeLevel, 'خیلی خوب');
  assert.equal(mathRow?.teacherFeedback, 'در حل مسائل کسر و هندسه بسیار خلاق و دقیق است.');
  assert.ok(!report.descriptiveSummaryFa.includes('معدل'), 'Descriptive summary must not mention numeric GPA');
  assert.ok(!report.descriptiveSummaryFa.includes('از ۲۰'), 'Descriptive summary must not mention 0-20 scale');

  const messengerText = formatSingleColumnReportForMessenger({
    schoolName: 'دبستان امید',
    studentName: 'آرش محمدی',
    className: 'سوم الف',
    academicYear: '1405-1406',
    todayJalali: '1405/09/25',
    report,
    displayMode: 'descriptive',
  });
  assert.ok(messengerText.includes('کارنامه ارزشیابی توصیفی'));
  assert.ok(!messengerText.includes('معدل کل'));
  assert.ok(!messengerText.includes('از ۲۰'));

  const singleFeedback = generatePersianDescriptiveReport({
    studentName: 'آرش محمدی',
    subject: 'ریاضی',
    month: 'آذر',
    evaluationMode: 'descriptive',
    explicitDescriptiveLevel: 'خیلی خوب',
    descriptiveFeedback: 'مشارکت فعال در کار گروهی کلاس.',
    breakdown: {
      finalScore: 18,
      descriptiveLevel: 'خیلی خوب',
      attendanceRatePercent: 98,
      attendanceScore20: 19.6,
      homeworkAverage20: null,
      homeworkCompletionPercent: 100,
      oralQuizScore20: null,
      classActivityScore20: null,
      microQuizScore20: null,
      effectiveWeights: {
        attendance: DEFAULT_GRADEBOOK_WEIGHTS.attendanceWeight,
        homework: 0,
        oralQuiz: 0,
        classActivity: 0,
        microQuiz: 0,
      },
    },
  });
  assert.ok(singleFeedback.includes('خیلی خوب'));
  assert.ok(!singleFeedback.includes('از ۲۰'));
});
