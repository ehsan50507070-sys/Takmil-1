// Pure Teacher «برنامه امروز من» Selectors + Re-export of Student Today Selectors
import { getPersianWeekdayFromJalali, PERSIAN_WEEKDAY_NAMES } from '../../lib/jalali';
import { buildMedicalAlertSummaryLines } from '../../plugins/health-clinic/healthClinicHelpers';
import type {
  ClassRoom,
  HomeworkAssignment,
  HomeworkSubmission,
  PeriodNumber,
  ScheduleSlot,
  Student,
  StudentAttendanceRecord,
  StudentHealthProfile,
  Teacher,
} from '../../types/domain';

export {
  computeStudentTodayData,
  type StudentLatestGradeItem,
  type StudentTodayData,
  type StudentTodayPeriodItem,
  type StudentUpcomingExamItem,
  type StudentUpcomingHomeworkItem,
} from './studentTodayHelpers';

export interface TeacherTodayPeriodItem {
  id: string;
  classId: string;
  className: string;
  period: PeriodNumber;
  subjectName: string;
  studentCount: number;
  attendanceLoggedCount: number;
  absentCount: number;
}

export interface TeacherPendingGradingItem {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  subject: string;
  studentId: string;
  studentName: string;
  className: string;
  submittedAtJalali: string;
}

export interface TeacherMedicalAlertItem {
  studentId: string;
  studentName: string;
  className: string;
  profile: StudentHealthProfile;
  summaryLines: string[];
}

export interface TeacherTodayData {
  weekdayName: string;
  todayPeriods: TeacherTodayPeriodItem[];
  pendingGrading: TeacherPendingGradingItem[];
  medicalAlerts: TeacherMedicalAlertItem[];
  totalAssignedClasses: number;
  totalAssignedStudents: number;
}

export function computeTeacherTodayData(params: {
  defaultWorkdayJalali: string;
  linkedTeacher: Teacher | null;
  classes: ClassRoom[];
  students: Student[];
  schedules: ScheduleSlot[];
  studentAttendance: StudentAttendanceRecord[];
  homeworkAssignments: HomeworkAssignment[];
  homeworkSubmissions: HomeworkSubmission[];
  healthProfiles: StudentHealthProfile[];
}): TeacherTodayData {
  const {
    defaultWorkdayJalali,
    linkedTeacher,
    classes,
    students,
    schedules,
    studentAttendance,
    homeworkAssignments,
    homeworkSubmissions,
    healthProfiles,
  } = params;

  const weekday = getPersianWeekdayFromJalali(defaultWorkdayJalali);
  const weekdayName = PERSIAN_WEEKDAY_NAMES[weekday] ?? 'شنبه';
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const activeStudents = students.filter((s) => s.active);
  const studentMap = new Map(activeStudents.map((s) => [s.id, s]));
  const studentCountByClass = new Map<string, number>();
  for (const st of activeStudents) {
    studentCountByClass.set(st.classId, (studentCountByClass.get(st.classId) ?? 0) + 1);
  }

  const teacherSlots = schedules
    .filter((slot) => {
      if (slot.weekday !== weekday) return false;
      if (linkedTeacher) return slot.teacherId === linkedTeacher.id;
      return classMap.has(slot.classId);
    })
    .sort((a, b) => a.period - b.period);

  const todayPeriods: TeacherTodayPeriodItem[] = teacherSlots.map((slot) => {
    const slotAtt = studentAttendance.filter(
      (a) =>
        a.classId === slot.classId &&
        a.jalaliDate === defaultWorkdayJalali &&
        a.period === slot.period
    );
    return {
      id: slot.id,
      classId: slot.classId,
      className: classMap.get(slot.classId)?.name ?? 'کلاس',
      period: slot.period,
      subjectName: slot.subjectName,
      studentCount: studentCountByClass.get(slot.classId) ?? 0,
      attendanceLoggedCount: slotAtt.length,
      absentCount: slotAtt.filter((a) => a.status === 'absent').length,
    };
  });

  const assignmentMap = new Map(homeworkAssignments.map((a) => [a.id, a]));
  const pendingGrading: TeacherPendingGradingItem[] = homeworkSubmissions
    .filter((sub) => sub.status === 'submitted' || sub.status === 'late')
    .map((sub) => {
      const asgn = assignmentMap.get(sub.assignmentId);
      const st = studentMap.get(sub.studentId);
      return {
        id: sub.id,
        assignmentId: sub.assignmentId,
        assignmentTitle: asgn?.title ?? 'تکلیف کلاسی',
        subject: asgn?.subject ?? 'درسی',
        studentId: sub.studentId,
        studentName: st?.fullName ?? 'دانش‌آموز',
        className: classMap.get(sub.classId)?.name ?? 'کلاس',
        submittedAtJalali: sub.submittedAtJalali,
      };
    })
    .sort((a, b) => b.submittedAtJalali.localeCompare(a.submittedAtJalali))
    .slice(0, 8);

  const medicalAlerts: TeacherMedicalAlertItem[] = healthProfiles
    .filter((p) => p.alertLevel !== 'normal' && studentMap.has(p.studentId))
    .map((profile) => {
      const st = studentMap.get(profile.studentId)!;
      return {
        studentId: st.id,
        studentName: st.fullName,
        className: classMap.get(st.classId)?.name ?? 'کلاس',
        profile,
        summaryLines: buildMedicalAlertSummaryLines(profile),
      };
    })
    .sort((a, b) => {
      if (a.profile.alertLevel === b.profile.alertLevel) {
        return a.studentName.localeCompare(b.studentName, 'fa');
      }
      return a.profile.alertLevel === 'critical' ? -1 : 1;
    });

  return {
    weekdayName,
    todayPeriods,
    pendingGrading,
    medicalAlerts,
    totalAssignedClasses: classes.length,
    totalAssignedStudents: activeStudents.length,
  };
}
