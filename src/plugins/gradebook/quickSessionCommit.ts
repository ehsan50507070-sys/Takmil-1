// Batch Commit Engine for Unified Quick Class Session («دفتر کلاسی جامع»)
import { validateGradeScore, validateJalaliDate } from '../../core/validation/validators';
import { toAsciiDigits, toPersianDigits } from '../../lib/digits';
import type {
  DisciplineRecord,
  EvaluationMode,
  GradebookEntry,
  HomeworkAssignment,
  HomeworkSubmission,
  PeriodNumber,
  RoleId,
  School,
  StudentAttendanceRecord,
  Teacher,
} from '../../types/domain';
import { scoreToDescriptiveLevel } from './gradebookHelpers';
import {
  jalaliDateToAcademicMonth,
  QUICK_DISCIPLINE_DEFAULTS,
  QUICK_HOMEWORK_OPTIONS,
  type StudentSessionDraft,
} from './quickSessionHelpers';

export interface QuickSessionCommitParams {
  activeSchool: School;
  activeSchoolId: string;
  activeRole: RoleId;
  sessionUserId?: string;
  sessionDisplayName?: string;
  linkedTeacher: Teacher | null;
  effectiveClassId: string;
  period: PeriodNumber;
  jalaliDate: string;
  effectiveSubject: string;
  evaluationMode: EvaluationMode;
  effectiveAssignmentId: string;
  pendingHomeworkCount: number;
  drafts: Record<string, StudentSessionDraft>;
  gradebookEntries: GradebookEntry[];
  upsertStudentAttendance: (rec: StudentAttendanceRecord) => { ok: boolean };
  upsertGradebookEntry: (entry: GradebookEntry) => { ok: boolean };
  upsertHomeworkAssignment: (a: HomeworkAssignment) => { ok: boolean };
  upsertHomeworkSubmission: (sub: HomeworkSubmission) => { ok: boolean };
  upsertDisciplineRecord: (rec: DisciplineRecord) => Promise<{ ok: boolean }>;
}

export interface QuickSessionCommitResult {
  ok: boolean;
  messageFa: string;
  tone: 'success' | 'info' | 'error';
}

export async function commitQuickClassSession(
  params: QuickSessionCommitParams
): Promise<QuickSessionCommitResult> {
  const {
    activeSchool,
    activeSchoolId,
    activeRole,
    sessionUserId,
    sessionDisplayName,
    linkedTeacher,
    effectiveClassId,
    period,
    jalaliDate,
    effectiveSubject,
    evaluationMode,
    effectiveAssignmentId,
    pendingHomeworkCount,
    drafts,
    gradebookEntries,
    upsertStudentAttendance,
    upsertGradebookEntry,
    upsertHomeworkAssignment,
    upsertHomeworkSubmission,
    upsertDisciplineRecord,
  } = params;

  const cleanDate = toAsciiDigits(jalaliDate).trim();
  if (!validateJalaliDate(cleanDate)) {
    return { ok: false, messageFa: 'تاریخ شمسی انتخاب‌شده معتبر نیست.', tone: 'error' };
  }

  if (evaluationMode === 'numeric') {
    for (const d of Object.values(drafts)) {
      if (d.dirtyScore && d.scoreStr.trim() !== '') {
        const num = Number(toAsciiDigits(d.scoreStr).replace(',', '.').trim());
        if (!validateGradeScore(num)) {
          return {
            ok: false,
            messageFa: 'یکی از نمرات واردشده خارج از بازه معتبر ۰ تا ۲۰ است.',
            tone: 'error',
          };
        }
      }
    }
  }

  const nowIso = new Date().toISOString();
  const academicMonth = jalaliDateToAcademicMonth(cleanDate);
  let targetAssignmentId = effectiveAssignmentId;

  if (pendingHomeworkCount > 0 && !targetAssignmentId) {
    const quickAssignment: HomeworkAssignment = {
      id: `${activeSchoolId}-hw-quick-${effectiveClassId}-${Date.now()}`,
      schoolId: activeSchoolId,
      classId: effectiveClassId,
      teacherId: linkedTeacher?.id ?? sessionUserId ?? 'teacher',
      teacherName: linkedTeacher?.fullName ?? sessionDisplayName ?? 'معلم کلاس',
      subject: effectiveSubject,
      title: `تکلیف کلاسی ${effectiveSubject} (${toPersianDigits(cleanDate)})`,
      description: 'ثبت خودکار از طریق دفتر کلاسی جامع برای پیگیری تکلیف جلسه قبل.',
      dueDateJalali: cleanDate,
      createdAtJalali: cleanDate,
      maxScore: 20,
      mode: 'standard',
      createdAt: nowIso,
    };
    if (upsertHomeworkAssignment(quickAssignment).ok) {
      targetAssignmentId = quickAssignment.id;
    }
  }

  let savedAtt = 0;
  let savedScores = 0;
  let savedHw = 0;
  let savedDisc = 0;

  for (const d of Object.values(drafts)) {
    if (d.dirtyAttendance) {
      if (
        upsertStudentAttendance({
          id: `${activeSchoolId}:${cleanDate}:${effectiveClassId}:${period}:${d.studentId}`,
          schoolId: activeSchoolId,
          jalaliDate: cleanDate,
          classId: effectiveClassId,
          period,
          studentId: d.studentId,
          status: d.attendance,
          recordedBy: activeRole,
          updatedAt: nowIso,
        }).ok
      ) {
        savedAtt++;
      }
    }

    const hasDescriptiveCommit =
      evaluationMode === 'descriptive' &&
      d.dirtyScore &&
      (Boolean(d.descriptiveLevel) || d.descriptiveFeedback.trim().length > 0);
    const hasNumericCommit =
      evaluationMode === 'numeric' && d.dirtyScore && d.scoreStr.trim() !== '';

    if (hasDescriptiveCommit || hasNumericCommit) {
      const existingGb = gradebookEntries.find(
        (g) =>
          g.classId === effectiveClassId &&
          g.subject === effectiveSubject &&
          g.jalaliMonth === academicMonth &&
          g.studentId === d.studentId
      );
      if (evaluationMode === 'descriptive') {
        const gbEntry: GradebookEntry = {
          ...(existingGb ?? {}),
          id:
            existingGb?.id ??
            `${activeSchoolId}:gb:${effectiveClassId}:${effectiveSubject}:${academicMonth}:${d.studentId}`,
          schoolId: activeSchoolId,
          studentId: d.studentId,
          classId: effectiveClassId,
          subject: effectiveSubject,
          jalaliMonth: academicMonth,
          jalaliDate: cleanDate,
          descriptiveLevel: d.descriptiveLevel ?? existingGb?.descriptiveLevel ?? 'خیلی خوب',
          descriptiveFeedback:
            d.descriptiveFeedback.trim() || existingGb?.descriptiveFeedback || undefined,
          recordedBy: activeRole,
          updatedAt: nowIso,
        };
        if (upsertGradebookEntry(gbEntry).ok) savedScores++;
      } else {
        const scoreNum =
          Math.round(Number(toAsciiDigits(d.scoreStr).replace(',', '.').trim()) * 100) / 100;
        const gbEntry: GradebookEntry = {
          ...(existingGb ?? {}),
          id:
            existingGb?.id ??
            `${activeSchoolId}:gb:${effectiveClassId}:${effectiveSubject}:${academicMonth}:${d.studentId}`,
          schoolId: activeSchoolId,
          studentId: d.studentId,
          classId: effectiveClassId,
          subject: effectiveSubject,
          jalaliMonth: academicMonth,
          jalaliDate: cleanDate,
          numericScore: existingGb?.numericScore ?? scoreNum,
          classActivityScore: scoreNum,
          descriptiveLevel: scoreToDescriptiveLevel(scoreNum),
          recordedBy: activeRole,
          updatedAt: nowIso,
        };
        if (upsertGradebookEntry(gbEntry).ok) savedScores++;
      }
    }

    if (d.dirtyHomework && d.homeworkState !== 'unset' && targetAssignmentId) {
      const opt = QUICK_HOMEWORK_OPTIONS.find((o) => o.value === d.homeworkState);
      if (opt) {
        const hwSub: HomeworkSubmission = {
          id: `${activeSchoolId}:hwsub:${targetAssignmentId}:${d.studentId}`,
          schoolId: activeSchoolId,
          assignmentId: targetAssignmentId,
          studentId: d.studentId,
          classId: effectiveClassId,
          answerText: opt.feedbackFa,
          manualInPerson: true,
          submittedAtJalali: cleanDate,
          submittedAtIso: nowIso,
          status: 'reviewed',
          score: opt.score,
          qualityLevel: opt.qualityLevel,
          teacherFeedback: opt.feedbackFa,
          reviewedAt: nowIso,
        };
        if (upsertHomeworkSubmission(hwSub).ok) savedHw++;
      }
    }

    if (d.dirtyDiscipline && d.disciplineKind !== 'none') {
      const defaults = QUICK_DISCIPLINE_DEFAULTS[d.disciplineKind];
      const discRecord: DisciplineRecord = {
        id: `${activeSchoolId}-disc-qs-${d.studentId}-${Date.now()}`,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: activeSchoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        studentId: d.studentId,
        classId: effectiveClassId,
        kind: d.disciplineKind,
        severity: 'minor',
        category: defaults.category,
        title: d.disciplineNote.trim() || defaults.title,
        description:
          d.disciplineNote.trim() ||
          `${defaults.title} در زنگ ${toPersianDigits(period)} درس ${effectiveSubject}`,
        jalaliDate: cleanDate,
        pointsDelta: defaults.pointsDelta,
        visibleToParentStudent: true,
        recordedByUserId: sessionUserId ?? linkedTeacher?.id ?? 'teacher',
        recordedByName: sessionDisplayName ?? linkedTeacher?.fullName ?? 'معلم کلاس',
        recordedByRole: activeRole,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      const res = await upsertDisciplineRecord(discRecord);
      if (res.ok) savedDisc++;
    }
  }

  const summaryParts = [
    savedAtt > 0 ? `${toPersianDigits(savedAtt)} حضور` : '',
    savedScores > 0
      ? `${toPersianDigits(savedScores)} ${evaluationMode === 'descriptive' ? 'ارزشیابی توصیفی' : 'نمره'}`
      : '',
    savedHw > 0 ? `${toPersianDigits(savedHw)} تکلیف` : '',
    savedDisc > 0 ? `${toPersianDigits(savedDisc)} مورد انضباطی` : '',
  ].filter(Boolean);

  return {
    ok: true,
    messageFa:
      summaryParts.length > 0
        ? `جلسه با موفقیت ثبت شد: ${summaryParts.join(' · ')}`
        : 'تغییری برای ثبت انتخاب نشده بود.',
    tone: summaryParts.length > 0 ? 'success' : 'info',
  };
}
