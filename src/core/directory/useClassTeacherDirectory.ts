// Sub-hook for Class & Teacher Directory CRUD and 4-Period Weekly Schedule Grid
import type React from 'react';
import { useState } from 'react';
import { toAsciiDigits } from '../../lib/digits';
import type {
  ClassRoom,
  EvaluationMode,
  PeriodNumber,
  PersianWeekdayIndex,
  ScheduleSlot,
  Teacher,
} from '../../types/domain';
import { resolveClassEvaluationMode } from '../../plugins/gradebook/gradebookHelpers';
import type { MutationResult } from '../data/slices/types';
import { validateClassFormInput, validateTeacherFormInput } from '../validation/validators';

interface UseClassTeacherDirectoryParams {
  activeSchoolId: string;
  classes: ClassRoom[];
  teachers: Teacher[];
  schedules: ScheduleSlot[];
  upsertClassRoom: (cls: ClassRoom) => Promise<MutationResult>;
  upsertTeacherWithSchedule: (teacher: Teacher, slots: ScheduleSlot[]) => Promise<MutationResult>;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function useClassTeacherDirectory(params: UseClassTeacherDirectoryParams) {
  const {
    activeSchoolId,
    classes,
    teachers,
    schedules,
    upsertClassRoom,
    upsertTeacherWithSchedule,
    showToast,
  } = params;

  // Classes Modal State
  const [classModalOpen, setClassModalOpen] = useState<boolean>(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsGradeLevel, setClsGradeLevel] = useState<2 | 3 | 4 | 5 | 6>(2);
  const [clsCustomGrade, setClsCustomGrade] = useState('');
  const [clsSection, setClsSection] = useState('ب');
  const [clsRoomCode, setClsRoomCode] = useState('');
  const [clsCapacity, setClsCapacity] = useState('24');
  const [clsHomeroomTeacherId, setClsHomeroomTeacherId] = useState('');
  const [clsEvaluationMode, setClsEvaluationMode] = useState<EvaluationMode>('descriptive');
  const [clsErrors, setClsErrors] = useState<string[]>([]);

  // Teachers Modal State
  const [teacherModalOpen, setTeacherModalOpen] = useState<boolean>(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [tFullName, setTFullName] = useState('');
  const [tNationalId, setTNationalId] = useState('');
  const [tMobile, setTMobile] = useState('');
  const [tSpecialty, setTSpecialty] = useState('');
  const [tQuota, setTQuota] = useState('16');
  const [tAssignedClassIds, setTAssignedClassIds] = useState<string[]>([]);
  const [tScheduleGrid, setTScheduleGrid] = useState<Record<string, string>>({});
  const [tErrors, setTErrors] = useState<string[]>([]);

  const openAddClassModal = () => {
    setEditingClass(null);
    setClsGradeLevel(2);
    setClsCustomGrade('');
    setClsSection('ب');
    setClsName('پایه دوم - کلاس ب');
    setClsRoomCode(`${activeSchoolId.replace(/\D/g, '') || '1'}0${classes.length + 2}`);
    setClsCapacity('24');
    setClsHomeroomTeacherId(teachers[0]?.id ?? '');
    setClsEvaluationMode('descriptive');
    setClsErrors([]);
    setClassModalOpen(true);
  };

  const openEditClassModal = (cls: ClassRoom) => {
    setEditingClass(cls);
    setClsName(cls.name);
    setClsGradeLevel(cls.gradeLevel);
    setClsCustomGrade(cls.customGradeLabel ?? '');
    setClsSection(cls.section);
    setClsRoomCode(cls.roomCode);
    setClsCapacity(String(cls.capacity));
    setClsHomeroomTeacherId(cls.homeroomTeacherId);
    setClsEvaluationMode(resolveClassEvaluationMode(cls));
    setClsErrors([]);
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateClassFormInput({
      name: clsName,
      gradeLevel: clsGradeLevel,
      customGradeLabel: clsCustomGrade,
      section: clsSection,
      homeroomTeacherId: clsHomeroomTeacherId,
      capacity: Number(toAsciiDigits(clsCapacity)),
      roomCode: clsRoomCode,
      evaluationMode: clsEvaluationMode,
    });
    if (!validation.valid || !validation.data) {
      setClsErrors(validation.errors);
      return;
    }

    const record: ClassRoom = {
      id: editingClass?.id ?? `${activeSchoolId}-c-${Date.now()}`,
      schoolId: activeSchoolId,
      name: validation.data.name,
      gradeLevel: validation.data.gradeLevel,
      customGradeLabel: validation.data.customGradeLabel,
      section: validation.data.section,
      homeroomTeacherId: validation.data.homeroomTeacherId,
      capacity: validation.data.capacity,
      roomCode: validation.data.roomCode,
      evaluationMode: validation.data.evaluationMode ?? clsEvaluationMode,
    };

    const res = await upsertClassRoom(record);
    if (!res.ok) {
      setClsErrors([res.errorFa ?? 'خطا در ذخیره کلاس.']);
      return;
    }

    setClassModalOpen(false);
    showToast(
      editingClass ? `کلاس «${record.name}» ویرایش شد.` : `کلاس جدید «${record.name}» اضافه شد.`
    );
  };

  const openAddTeacherModal = () => {
    setEditingTeacher(null);
    setTFullName('');
    setTNationalId('');
    setTMobile('');
    setTSpecialty('');
    setTQuota('16');
    setTAssignedClassIds(classes[0] ? [classes[0].id] : []);
    setTScheduleGrid({});
    setTErrors([]);
    setTeacherModalOpen(true);
  };

  const openEditTeacherModal = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setTFullName(teacher.fullName);
    setTNationalId(teacher.nationalId);
    setTMobile(teacher.mobile);
    setTSpecialty(teacher.specialty);
    setTQuota(String(teacher.weeklyQuotaPeriods));
    setTAssignedClassIds([...teacher.assignedClassIds]);

    const grid: Record<string, string> = {};
    for (const slot of schedules) {
      if (slot.teacherId === teacher.id) {
        grid[`${slot.weekday}:${slot.period}`] = slot.classId;
      }
    }
    setTScheduleGrid(grid);
    setTErrors([]);
    setTeacherModalOpen(true);
  };

  const toggleTeacherAssignedClass = (classId: string) => {
    setTAssignedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const existingNatIds = teachers
      .filter((t) => !editingTeacher || t.id !== editingTeacher.id)
      .map((t) => t.nationalId);

    const validation = validateTeacherFormInput(
      {
        fullName: tFullName,
        nationalId: tNationalId,
        mobile: tMobile,
        specialty: tSpecialty,
        assignedClassIds: tAssignedClassIds,
        weeklyQuotaPeriods: Number(toAsciiDigits(tQuota)),
      },
      existingNatIds
    );
    if (!validation.valid || !validation.data) {
      setTErrors(validation.errors);
      return;
    }

    const teacherId = editingTeacher?.id ?? `${activeSchoolId}-t-${Date.now()}`;
    const teacherRecord: Teacher = {
      id: teacherId,
      schoolId: activeSchoolId,
      fullName: validation.data.fullName,
      nationalId: validation.data.nationalId,
      personnelCode:
        editingTeacher?.personnelCode ??
        `${activeSchoolId.replace(/\D/g, '') || '1'}0${String(teachers.length + 21).padStart(2, '0')}`,
      mobile: validation.data.mobile,
      specialty: validation.data.specialty,
      assignedClassIds: validation.data.assignedClassIds,
      weeklyQuotaPeriods: validation.data.weeklyQuotaPeriods,
      active: editingTeacher ? editingTeacher.active : true,
    };

    const teacherSlots: ScheduleSlot[] = [];
    for (const [key, assignedClassId] of Object.entries(tScheduleGrid)) {
      if (!assignedClassId) continue;
      const [wdStr, pStr] = key.split(':');
      const weekday = Number(wdStr) as PersianWeekdayIndex;
      const period = Number(pStr) as PeriodNumber;
      teacherSlots.push({
        id: `${activeSchoolId}:sched:${weekday}:${period}:${teacherId}:${assignedClassId}`,
        schoolId: activeSchoolId,
        weekday,
        period,
        classId: assignedClassId,
        teacherId,
        subjectName: teacherRecord.specialty,
      });
    }

    const res = await upsertTeacherWithSchedule(teacherRecord, teacherSlots);
    if (!res.ok) {
      setTErrors([res.errorFa ?? 'خطا در ذخیره اطلاعات معلم.']);
      return;
    }

    setTeacherModalOpen(false);
    showToast(
      editingTeacher
        ? `اطلاعات و برنامه «${teacherRecord.fullName}» به‌روزرسانی شد.`
        : `همکار جدید «${teacherRecord.fullName}» ثبت شد و در حضور کادر و جایگزینی فعال است.`
    );
  };

  return {
    classModalOpen,
    setClassModalOpen,
    editingClass,
    clsName,
    setClsName,
    clsGradeLevel,
    setClsGradeLevel,
    clsCustomGrade,
    setClsCustomGrade,
    clsSection,
    setClsSection,
    clsRoomCode,
    setClsRoomCode,
    clsCapacity,
    setClsCapacity,
    clsHomeroomTeacherId,
    setClsHomeroomTeacherId,
    clsEvaluationMode,
    setClsEvaluationMode,
    clsErrors,
    openAddClassModal,
    openEditClassModal,
    handleSaveClass,
    teacherModalOpen,
    setTeacherModalOpen,
    editingTeacher,
    tFullName,
    setTFullName,
    tNationalId,
    setTNationalId,
    tMobile,
    setTMobile,
    tSpecialty,
    setTSpecialty,
    tQuota,
    setTQuota,
    tAssignedClassIds,
    tScheduleGrid,
    setTScheduleGrid,
    tErrors,
    openAddTeacherModal,
    openEditTeacherModal,
    toggleTeacherAssignedClass,
    handleSaveTeacher,
  };
}
