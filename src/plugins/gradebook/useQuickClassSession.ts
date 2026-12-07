// Custom Hook: 4-in-1 Unified Quick Class Session State & Multi-Store Persistence
import { useEffect, useMemo, useState } from 'react';
import { useAcademicYear } from '../../core/academic-year/AcademicYearContext';
import { useSchoolData } from '../../core/data/DataContext';
import { useToast } from '../../core/ui/ToastContext';
import { toAsciiDigits } from '../../lib/digits';
import { getPersianWeekdayFromJalali } from '../../lib/jalali';
import { normalizePersianForMatching } from '../../lib/persianNormalizer';
import type {
  AttendanceStatus,
  DescriptiveLevel,
  PeriodNumber,
  StudentHealthProfile,
} from '../../types/domain';
import { resolveClassEvaluationMode } from './gradebookHelpers';
import { commitQuickClassSession } from './quickSessionCommit';
import {
  inferHomeworkStateFromSubmission,
  jalaliDateToAcademicMonth,
  type QuickDisciplineState,
  type QuickHomeworkState,
  type QuickSessionInitialContext,
  type StudentSessionDraft,
} from './quickSessionHelpers';

export function useQuickClassSession(
  open: boolean,
  initialContext?: QuickSessionInitialContext
) {
  const {
    activeSchool,
    activeSchoolId,
    activeRole,
    session,
    linkedTeacher,
    defaultWorkdayJalali,
    classes,
    students,
    schedules,
    studentAttendance,
    gradebookEntries,
    homeworkAssignments,
    homeworkSubmissions,
    healthProfiles,
    upsertStudentAttendance,
    upsertGradebookEntry,
    upsertHomeworkAssignment,
    upsertHomeworkSubmission,
    upsertDisciplineRecord,
  } = useSchoolData();
  const { isViewingArchivedYear } = useAcademicYear();
  const { showToast } = useToast();

  const [classId, setClassId] = useState<string>(initialContext?.classId ?? classes[0]?.id ?? '');
  const [period, setPeriod] = useState<PeriodNumber>(initialContext?.period ?? 1);
  const [jalaliDate, setJalaliDate] = useState<string>(
    initialContext?.jalaliDate ?? defaultWorkdayJalali
  );
  const [subject, setSubject] = useState<string>(initialContext?.subject ?? '');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [drafts, setDrafts] = useState<Record<string, StudentSessionDraft>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClassId(initialContext?.classId ?? classes[0]?.id ?? '');
    setPeriod(initialContext?.period ?? 1);
    setJalaliDate(initialContext?.jalaliDate ?? defaultWorkdayJalali);
    setSubject(initialContext?.subject ?? '');
    setSearchTerm('');
  }, [open, initialContext, classes, defaultWorkdayJalali]);

  const effectiveClassId = classes.some((c) => c.id === classId) ? classId : (classes[0]?.id ?? '');
  const activeClass = useMemo(
    () => classes.find((c) => c.id === effectiveClassId) ?? null,
    [classes, effectiveClassId]
  );
  const evaluationMode = useMemo(
    () => resolveClassEvaluationMode(activeClass, activeSchool),
    [activeClass, activeSchool]
  );

  const matchedSchedule = useMemo(() => {
    const weekday = getPersianWeekdayFromJalali(jalaliDate);
    return schedules.find(
      (s) => s.classId === effectiveClassId && s.weekday === weekday && s.period === period
    );
  }, [schedules, effectiveClassId, jalaliDate, period]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    if (subject) set.add(subject);
    if (matchedSchedule?.subjectName) set.add(matchedSchedule.subjectName);
    for (const s of schedules) {
      if (s.classId === effectiveClassId) set.add(s.subjectName);
    }
    if (set.size === 0) set.add('ریاضی');
    return Array.from(set);
  }, [subject, matchedSchedule, schedules, effectiveClassId]);

  const effectiveSubject = subject || matchedSchedule?.subjectName || availableSubjects[0] || 'ریاضی';

  const classAssignments = useMemo(
    () =>
      homeworkAssignments
        .filter((a) => a.classId === effectiveClassId)
        .sort((a, b) => b.dueDateJalali.localeCompare(a.dueDateJalali)),
    [homeworkAssignments, effectiveClassId]
  );

  const effectiveAssignmentId = classAssignments.some((a) => a.id === selectedAssignmentId)
    ? selectedAssignmentId
    : (classAssignments[0]?.id ?? '');

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === effectiveClassId && s.active)
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'fa')),
    [students, effectiveClassId]
  );

  const healthProfileByStudentId = useMemo(() => {
    const map = new Map<string, StudentHealthProfile>();
    for (const hp of healthProfiles) map.set(hp.studentId, hp);
    return map;
  }, [healthProfiles]);

  useEffect(() => {
    if (!open) return;
    const month = jalaliDateToAcademicMonth(jalaliDate);
    const next: Record<string, StudentSessionDraft> = {};

    for (const st of classStudents) {
      const att = studentAttendance.find(
        (r) =>
          r.classId === effectiveClassId &&
          r.jalaliDate === jalaliDate &&
          r.period === period &&
          r.studentId === st.id
      );
      const gb = gradebookEntries.find(
        (g) =>
          g.classId === effectiveClassId &&
          g.subject === effectiveSubject &&
          g.jalaliMonth === month &&
          g.studentId === st.id
      );
      const hwSub = effectiveAssignmentId
        ? homeworkSubmissions.find(
            (sub) => sub.assignmentId === effectiveAssignmentId && sub.studentId === st.id
          )
        : undefined;

      next[st.id] = {
        studentId: st.id,
        attendance: att?.status ?? 'present',
        scoreStr:
          typeof gb?.classActivityScore === 'number'
            ? String(gb.classActivityScore)
            : typeof gb?.numericScore === 'number' && gb.jalaliDate === jalaliDate
              ? String(gb.numericScore)
              : '',
        descriptiveLevel: gb?.descriptiveLevel,
        descriptiveFeedback: gb?.descriptiveFeedback ?? '',
        homeworkState: inferHomeworkStateFromSubmission(hwSub),
        disciplineKind: 'none',
        disciplineNote: '',
        dirtyAttendance: !att,
        dirtyScore: false,
        dirtyHomework: false,
        dirtyDiscipline: false,
      };
    }
    setDrafts(next);
  }, [open, effectiveClassId, period, jalaliDate, effectiveSubject, effectiveAssignmentId, classStudents, studentAttendance, gradebookEntries, homeworkSubmissions]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim();
    if (!q) return classStudents;
    const qNorm = normalizePersianForMatching(q);
    const qAscii = toAsciiDigits(q);
    return classStudents.filter(
      (s) =>
        normalizePersianForMatching(s.fullName).includes(qNorm) ||
        s.nationalId.includes(qAscii) ||
        s.studentCode.includes(qAscii)
    );
  }, [classStudents, searchTerm]);

  const updateDraft = (studentId: string, patch: Partial<StudentSessionDraft>) => {
    setDrafts((prev) => {
      const current = prev[studentId];
      if (!current) return prev;
      return { ...prev, [studentId]: { ...current, ...patch } };
    });
  };

  const markAllPresent = () => {
    setDrafts((prev) => {
      const updated = { ...prev };
      for (const st of classStudents) {
        if (updated[st.id]) {
          updated[st.id] = { ...updated[st.id], attendance: 'present', dirtyAttendance: true };
        }
      }
      return updated;
    });
    showToast('وضعیت همه دانش‌آموزان کلاس روی «حاضر» قرار گرفت.', 'info');
  };

  const pendingCounts = useMemo(() => {
    let attendance = 0;
    let scores = 0;
    let homework = 0;
    let discipline = 0;
    for (const d of Object.values(drafts)) {
      if (d.dirtyAttendance) attendance++;
      if (
        d.dirtyScore &&
        (evaluationMode === 'descriptive'
          ? Boolean(d.descriptiveLevel) || d.descriptiveFeedback.trim() !== ''
          : d.scoreStr.trim() !== '')
      ) {
        scores++;
      }
      if (d.dirtyHomework && d.homeworkState !== 'unset') homework++;
      if (d.dirtyDiscipline && d.disciplineKind !== 'none') discipline++;
    }
    return { attendance, scores, homework, discipline, total: attendance + scores + homework + discipline };
  }, [drafts, evaluationMode]);

  const commitSession = async (): Promise<boolean> => {
    if (isViewingArchivedYear) {
      showToast('در سال تحصیلی آرشیو امکان ثبت تغییرات وجود ندارد.', 'error');
      return false;
    }
    setSaving(true);
    const result = await commitQuickClassSession({
      activeSchool,
      activeSchoolId,
      activeRole,
      sessionUserId: session?.userId,
      sessionDisplayName: session?.displayName,
      linkedTeacher,
      effectiveClassId,
      period,
      jalaliDate,
      effectiveSubject,
      evaluationMode,
      effectiveAssignmentId,
      pendingHomeworkCount: pendingCounts.homework,
      drafts,
      gradebookEntries,
      upsertStudentAttendance,
      upsertGradebookEntry,
      upsertHomeworkAssignment,
      upsertHomeworkSubmission,
      upsertDisciplineRecord,
    });
    setSaving(false);
    showToast(result.messageFa, result.tone);
    return result.ok;
  };

  return {
    isViewingArchivedYear,
    classes,
    effectiveClassId,
    evaluationMode,
    setClassId,
    period,
    setPeriod,
    jalaliDate,
    setJalaliDate,
    effectiveSubject,
    setSubject,
    availableSubjects,
    classAssignments,
    effectiveAssignmentId,
    setSelectedAssignmentId,
    searchTerm,
    setSearchTerm,
    filteredStudents,
    totalClassStudents: classStudents.length,
    healthProfileByStudentId,
    drafts,
    markAllPresent,
    pendingCounts,
    saving,
    commitSession,
    setAttendance: (studentId: string, attendance: AttendanceStatus) =>
      updateDraft(studentId, { attendance, dirtyAttendance: true }),
    setScore: (studentId: string, scoreStr: string) =>
      updateDraft(studentId, { scoreStr, dirtyScore: true }),
    setDescriptiveLevel: (studentId: string, descriptiveLevel: DescriptiveLevel) =>
      updateDraft(studentId, { descriptiveLevel, dirtyScore: true }),
    setDescriptiveFeedback: (studentId: string, descriptiveFeedback: string) =>
      updateDraft(studentId, { descriptiveFeedback, dirtyScore: true }),
    setHomework: (studentId: string, homeworkState: QuickHomeworkState) =>
      updateDraft(studentId, { homeworkState, dirtyHomework: true }),
    setDiscipline: (studentId: string, disciplineKind: QuickDisciplineState) =>
      updateDraft(studentId, { disciplineKind, dirtyDiscipline: disciplineKind !== 'none' }),
    setDisciplineNote: (studentId: string, disciplineNote: string) =>
      updateDraft(studentId, { disciplineNote, dirtyDiscipline: true }),
  };
}
