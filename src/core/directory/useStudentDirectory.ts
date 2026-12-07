// Sub-hook for Student Directory CRUD, Deferred Search Filtering, Pagination & Mid-Year Transfer
import type React from 'react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { toAsciiDigits } from '../../lib/digits';
import type { ClassRoom, Student } from '../../types/domain';
import {
  createStudentWithInitialCredentials,
  ensureStudentDualCredentials,
} from '../auth/authService';
import type { MutationResult } from '../data/slices/types';
import { sanitizeText } from '../security/sanitize';
import { usePagination } from '../ui/PaginationBar';
import { validateStudentFormInput } from '../validation/validators';
import type { NewlyCreatedStudentCreds } from './directoryHelpers';

interface UseStudentDirectoryParams {
  activeSchoolId: string;
  classes: ClassRoom[];
  students: Student[];
  classMap: Map<string, ClassRoom>;
  isViewingArchivedYear: boolean;
  upsertStudent: (student: Student) => Promise<MutationResult>;
  transferStudentsToClass: (
    studentIds: string[],
    targetClassId: string,
    reason?: string
  ) => Promise<MutationResult>;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function useStudentDirectory(params: UseStudentDirectoryParams) {
  const {
    activeSchoolId,
    classes,
    students,
    classMap,
    isViewingArchivedYear,
    upsertStudent,
    transferStudentsToClass,
    showToast,
  } = params;

  const [studentClassFilter, setStudentClassFilterState] = useState<string>('all');
  const [studentSearch, setStudentSearchState] = useState<string>('');
  const [showArchived, setShowArchivedState] = useState<boolean>(false);
  const [studentModalOpen, setStudentModalOpen] = useState<boolean>(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [newlyCreatedCreds, setNewlyCreatedCreds] = useState<NewlyCreatedStudentCreds | null>(null);
  const [studentPrintMode, setStudentPrintMode] = useState<'roster' | 'credentials'>('roster');

  const [stFullName, setStFullName] = useState('');
  const [stNationalId, setStNationalId] = useState('');
  const [stClassId, setStClassId] = useState(classes[0]?.id ?? '');
  const [stParentName, setStParentName] = useState('');
  const [stParentMobile, setStParentMobile] = useState('');
  const [stBirthDate, setStBirthDate] = useState('');
  const [stNotes, setStNotes] = useState('');
  const [stErrors, setStErrors] = useState<string[]>([]);

  const [transferStudent, setTransferStudent] = useState<Student | null>(null);
  const [transferTargetClassId, setTransferTargetClassId] = useState<string>('');
  const [transferReason, setTransferReason] = useState<string>('');

  // Defer heavy search string so typing stays 60fps even with 15,000+ students
  const deferredStudentSearch = useDeferredValue(studentSearch);

  // Single-pass count of active vs archived students
  const { activeStudentsCount, archivedStudentsCount } = useMemo(() => {
    let activeCount = 0;
    let archivedCount = 0;
    for (let i = 0; i < students.length; i++) {
      if (students[i].active) activeCount++;
      else archivedCount++;
    }
    return { activeStudentsCount: activeCount, archivedStudentsCount: archivedCount };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = deferredStudentSearch.trim();
    const qAscii = q ? toAsciiDigits(q) : '';
    const hasQuery = q.length > 0;
    const filterByClass = studentClassFilter !== 'all';

    return students.filter((s) => {
      if (showArchived ? s.active : !s.active) return false;
      if (filterByClass && s.classId !== studentClassFilter) return false;
      if (!hasQuery) return true;
      return (
        s.fullName.includes(q) ||
        s.parentName.includes(q) ||
        s.nationalId.includes(qAscii) ||
        s.studentCode.includes(qAscii) ||
        s.parentMobile.includes(qAscii)
      );
    });
  }, [students, showArchived, studentClassFilter, deferredStudentSearch]);

  const studentsPagination = usePagination(filteredStudents, 25);
  const { resetPage } = studentsPagination;

  const setStudentClassFilter = useCallback(
    (nextClassId: string) => {
      setStudentClassFilterState(nextClassId);
      resetPage();
    },
    [resetPage]
  );

  const setStudentSearch = useCallback(
    (nextQuery: string) => {
      setStudentSearchState(nextQuery);
      resetPage();
    },
    [resetPage]
  );

  const setShowArchived = useCallback(
    (nextArchived: boolean) => {
      setShowArchivedState(nextArchived);
      resetPage();
    },
    [resetPage]
  );

  const openAddStudentModal = () => {
    setEditingStudent(null);
    setStFullName('');
    setStNationalId('');
    setStClassId(studentClassFilter !== 'all' ? studentClassFilter : (classes[0]?.id ?? ''));
    setStParentName('');
    setStParentMobile('');
    setStBirthDate('');
    setStNotes('');
    setStErrors([]);
    setStudentModalOpen(true);
  };

  const openEditStudentModal = (student: Student) => {
    setEditingStudent(student);
    setStFullName(student.fullName);
    setStNationalId(student.nationalId);
    setStClassId(student.classId);
    setStParentName(student.parentName);
    setStParentMobile(student.parentMobile);
    setStBirthDate(student.birthDateJalali ?? '');
    setStNotes(student.emergencyNotes ?? '');
    setStErrors([]);
    setStudentModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const existingNatIds: string[] = [];
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      if (!editingStudent || s.id !== editingStudent.id) {
        existingNatIds.push(s.nationalId);
      }
    }
    const validation = validateStudentFormInput(
      {
        fullName: stFullName,
        nationalId: stNationalId,
        classId: stClassId,
        parentName: stParentName,
        parentMobile: stParentMobile,
        birthDateJalali: stBirthDate,
        emergencyNotes: stNotes,
      },
      existingNatIds
    );
    if (!validation.valid || !validation.data) {
      setStErrors(validation.errors);
      return;
    }

    const nextCode =
      editingStudent?.studentCode ??
      `${activeSchoolId.replace(/\D/g, '') || '1'}40${String(students.length + 51).padStart(2, '0')}`;
    const baseRecord: Student = {
      id: editingStudent?.id ?? `${activeSchoolId}-s-${Date.now()}`,
      schoolId: activeSchoolId,
      classId: validation.data.classId,
      fullName: validation.data.fullName,
      nationalId: validation.data.nationalId,
      studentCode: nextCode,
      parentName: validation.data.parentName,
      parentMobile: validation.data.parentMobile,
      birthDateJalali: validation.data.birthDateJalali,
      emergencyNotes: validation.data.emergencyNotes,
      studentUsername: editingStudent?.studentUsername,
      studentPasswordHash: editingStudent?.studentPasswordHash,
      studentPasswordSalt: editingStudent?.studentPasswordSalt,
      parentUsername: editingStudent?.parentUsername,
      parentPasswordHash: editingStudent?.parentPasswordHash,
      parentPasswordSalt: editingStudent?.parentPasswordSalt,
      active: editingStudent ? editingStudent.active : true,
    };

    const createdBundle = !editingStudent
      ? await createStudentWithInitialCredentials(baseRecord)
      : null;
    const record: Student = createdBundle
      ? createdBundle.student
      : ensureStudentDualCredentials(baseRecord);
    const res = await upsertStudent(record);
    if (!res.ok) {
      setStErrors([res.errorFa ?? 'خطا در ذخیره اطلاعات دانش‌آموز.']);
      return;
    }

    setStudentModalOpen(false);
    if (!editingStudent && createdBundle) {
      setNewlyCreatedCreds({
        studentName: record.fullName,
        className: classMap.get(record.classId)?.name ?? '',
        studentUsername: record.studentUsername ?? `st-${record.nationalId}`,
        studentPassword: createdBundle.initialStudentPassword,
        parentUsername: record.parentUsername ?? `pr-${record.nationalId}`,
        parentPassword: createdBundle.initialParentPassword,
        nationalId: record.nationalId,
      });
      showToast(
        `دانش‌آموز «${record.fullName}» ثبت شد و رمز اولیه مجزای دانش‌آموز و ولی (نمایش یک‌باره) تولید گردید.`
      );
    } else {
      showToast(`مشخصات «${record.fullName}» با موفقیت به‌روزرسانی شد.`);
    }
  };

  const handleConfirmMidYearTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferStudent || !transferTargetClassId || isViewingArchivedYear) return;
    if (transferTargetClassId === transferStudent.classId) {
      showToast('کلاس مقصد باید متفاوت از کلاس فعلی دانش‌آموز باشد.', 'warning');
      return;
    }
    const res = await transferStudentsToClass(
      [transferStudent.id],
      transferTargetClassId,
      sanitizeText(transferReason, 240)
    );
    if (!res.ok) {
      showToast(res.errorFa ?? 'امکان انتقال کلاس نبود.', 'warning');
      return;
    }
    const targetName = classMap.get(transferTargetClassId)?.name ?? '';
    const movedName = transferStudent.fullName;
    setTransferStudent(null);
    setTransferTargetClassId('');
    setTransferReason('');
    showToast(
      `انتقال امن «${movedName}» به «${targetName}» انجام شد و تمام نمرات و حضور و غیاب‌های قبلی با برچسب کلاس پیشین حفظ گردید.`
    );
  };

  return {
    studentClassFilter,
    setStudentClassFilter,
    studentSearch,
    setStudentSearch,
    showArchived,
    setShowArchived,
    studentModalOpen,
    setStudentModalOpen,
    editingStudent,
    newlyCreatedCreds,
    setNewlyCreatedCreds,
    studentPrintMode,
    setStudentPrintMode,
    stFullName,
    setStFullName,
    stNationalId,
    setStNationalId,
    stClassId,
    setStClassId,
    stParentName,
    setStParentName,
    stParentMobile,
    setStParentMobile,
    stBirthDate,
    setStBirthDate,
    stNotes,
    setStNotes,
    stErrors,
    transferStudent,
    setTransferStudent,
    transferTargetClassId,
    setTransferTargetClassId,
    transferReason,
    setTransferReason,
    activeStudentsCount,
    archivedStudentsCount,
    filteredStudents,
    studentsPagination,
    openAddStudentModal,
    openEditStudentModal,
    handleSaveStudent,
    handleConfirmMidYearTransfer,
  };
}