// Unified Custom Hook for SchoolDirectoryPage composing student, CSV, class/teacher, and print state
import { useMemo, useState } from 'react';
import { toPersianDigits } from '../../lib/digits';
import { useAcademicYear } from '../academic-year/AcademicYearContext';
import { useSchoolData } from '../data/DataContext';
import { useToast } from '../ui/ToastContext';
import { buildTransferLogsPrintHtml, type DirectoryTab } from './directoryHelpers';
import { useClassTeacherDirectory } from './useClassTeacherDirectory';
import { useDirectoryCsvImport } from './useDirectoryCsvImport';
import { useStudentDirectory } from './useStudentDirectory';

export function useSchoolDirectory() {
  const {
    activeSchool,
    activeSchoolId,
    classes,
    students,
    teachers,
    schedules,
    studentTransferLogs,
    upsertStudent,
    setStudentActiveStatus,
    deleteStudentPermanently,
    importStudentsBatch,
    importTeachersBatch,
    transferStudentsToClass,
    upsertClassRoom,
    upsertTeacherWithSchedule,
  } = useSchoolData();
  const { isViewingArchivedYear } = useAcademicYear();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<DirectoryTab>('students');

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);

  const studentDir = useStudentDirectory({
    activeSchoolId,
    classes,
    students,
    classMap,
    isViewingArchivedYear,
    upsertStudent,
    transferStudentsToClass,
    showToast,
  });

  const csvImport = useDirectoryCsvImport({
    activeSchool,
    activeSchoolId,
    classes,
    students,
    teachers,
    filteredStudents: studentDir.filteredStudents,
    classMap,
    isViewingArchivedYear,
    importStudentsBatch,
    importTeachersBatch,
    showToast,
  });

  const classTeacherDir = useClassTeacherDirectory({
    activeSchoolId,
    classes,
    teachers,
    schedules,
    upsertClassRoom,
    upsertTeacherWithSchedule,
    showToast,
  });

  const transferLogsPrintHtml = useMemo(
    () => buildTransferLogsPrintHtml(studentTransferLogs, activeSchool.name),
    [studentTransferLogs, activeSchool.name]
  );

  const selectedClassNameForPrint =
    studentDir.studentClassFilter === 'all'
      ? 'کل دانش‌آموزان مدرسه'
      : (classMap.get(studentDir.studentClassFilter)?.name ?? 'کلاس انتخابی');

  const printDocumentTitle =
    activeTab === 'classes'
      ? `فهرست کلاس‌های ${activeSchool.name}`
      : activeTab === 'teachers'
        ? `فهرست کادر و معلمان ${activeSchool.name}`
        : studentDir.studentPrintMode === 'credentials'
          ? `مشخصات ورود مجزای دانش‌آموز و ولی — ${selectedClassNameForPrint}`
          : `فهرست رسمی دانش‌آموزان — ${selectedClassNameForPrint}`;

  const printSubtitle = `تعداد: ${toPersianDigits(
    activeTab === 'classes'
      ? classes.length
      : activeTab === 'teachers'
        ? teachers.length
        : studentDir.filteredStudents.length
  )} مورد | سال تحصیلی ${toPersianDigits(activeSchool.academicYear)}`;

  return {
    activeSchool,
    activeSchoolId,
    classes,
    students,
    teachers,
    schedules,
    studentTransferLogs,
    setStudentActiveStatus,
    deleteStudentPermanently,
    isViewingArchivedYear,
    showToast,
    activeTab,
    setActiveTab,
    classMap,
    teacherMap,
    transferLogsPrintHtml,
    printDocumentTitle,
    printSubtitle,
    ...studentDir,
    ...csvImport,
    ...classTeacherDir,
  };
}
