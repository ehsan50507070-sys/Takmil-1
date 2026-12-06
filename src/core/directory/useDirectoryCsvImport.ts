// Sub-hook for Smart 3-Category Excel/CSV Import & Template Downloads (Students & Teachers)
import type React from 'react';
import { useMemo, useRef, useState } from 'react';
import { downloadTextFile } from '../../lib/csv';
import { toPersianDigits } from '../../lib/digits';
import type { ClassRoom, School, Student, Teacher } from '../../types/domain';
import type { MutationResult } from '../data/slices/types';
import { buildSmartImportPrintHtml, buildStudentsExportCsv } from './directoryHelpers';
import {
  buildStandardStudentTemplateCsv,
  buildStandardTeacherTemplateCsv,
  buildStudentsFromValidImportRows,
  buildTeachersFromValidImportRows,
  parseAndValidateStudentCsv,
  parseAndValidateTeacherCsv,
  type SmartImportRowStatus,
  type SmartImportSummary,
  type SmartStudentImportRow,
  type SmartTeacherImportRow,
} from './smartCsvImport';

interface UseDirectoryCsvImportParams {
  activeSchool: School;
  activeSchoolId: string;
  classes: ClassRoom[];
  students: Student[];
  teachers: Teacher[];
  filteredStudents: Student[];
  classMap: Map<string, ClassRoom>;
  isViewingArchivedYear: boolean;
  importStudentsBatch: (records: Student[]) => Promise<MutationResult>;
  importTeachersBatch: (records: Teacher[]) => Promise<MutationResult>;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function useDirectoryCsvImport(params: UseDirectoryCsvImportParams) {
  const {
    activeSchool,
    activeSchoolId,
    classes,
    students,
    teachers,
    filteredStudents,
    classMap,
    isViewingArchivedYear,
    importStudentsBatch,
    importTeachersBatch,
    showToast,
  } = params;

  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const teacherCsvFileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvModalMode, setCsvModalMode] = useState<null | 'students' | 'teachers'>(null);
  const [csvPasteText, setCsvPasteText] = useState('');
  const [csvFilterStatus, setCsvFilterStatus] = useState<'all' | SmartImportRowStatus>('all');
  const [studentImportSummary, setStudentImportSummary] =
    useState<SmartImportSummary<SmartStudentImportRow> | null>(null);
  const [teacherImportSummary, setTeacherImportSummary] =
    useState<SmartImportSummary<SmartTeacherImportRow> | null>(null);

  const runSmartStudentCsvParse = (rawText: string) => {
    const summary = parseAndValidateStudentCsv({
      csvText: rawText,
      classes,
      existingStudents: students,
    });
    if (summary.rows.length === 0) {
      showToast('فایل یا متن واردشده فاقد ردیف داده است.', 'warning');
      return;
    }
    setStudentImportSummary(summary);
    setTeacherImportSummary(null);
    setCsvFilterStatus('all');
    setCsvModalMode('students');
  };

  const runSmartTeacherCsvParse = (rawText: string) => {
    const summary = parseAndValidateTeacherCsv({
      csvText: rawText,
      classes,
      existingTeachers: teachers,
    });
    if (summary.rows.length === 0) {
      showToast('فایل یا متن همکاران فاقد ردیف داده است.', 'warning');
      return;
    }
    setTeacherImportSummary(summary);
    setStudentImportSummary(null);
    setCsvFilterStatus('all');
    setCsvModalMode('teachers');
  };

  const handleCsvFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setCsvPasteText(text);
      runSmartStudentCsvParse(text);
    } finally {
      event.target.value = '';
    }
  };

  const handleTeacherCsvFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setCsvPasteText(text);
      runSmartTeacherCsvParse(text);
    } finally {
      event.target.value = '';
    }
  };

  const handleConfirmSmartImport = async () => {
    if (isViewingArchivedYear) return;
    if (csvModalMode === 'students' && studentImportSummary) {
      const validRows = studentImportSummary.rows.filter((r) => r.status === 'valid');
      if (validRows.length === 0) {
        showToast('هیچ ردیف سالم و آماده‌ای برای ثبت وجود ندارد.', 'warning');
        return;
      }
      const newStudents = buildStudentsFromValidImportRows({
        validRows,
        schoolId: activeSchoolId,
        existingCount: students.length,
      });
      const res = await importStudentsBatch(newStudents);
      if (!res.ok) {
        showToast(res.errorFa ?? 'عدم دسترسی برای ورود گروهی.', 'error');
        return;
      }
      setCsvModalMode(null);
      setStudentImportSummary(null);
      setCsvPasteText('');
      showToast(
        `${toPersianDigits(newStudents.length)} دانش‌آموز سالم ثبت شدند و نام کاربری و رمزهای مجزای امن برای آنان ایجاد شد.`
      );
    } else if (csvModalMode === 'teachers' && teacherImportSummary) {
      const validRows = teacherImportSummary.rows.filter((r) => r.status === 'valid');
      if (validRows.length === 0) {
        showToast('هیچ ردیف سالمی در فهرست معلمان وجود ندارد.', 'warning');
        return;
      }
      const newTeachers = buildTeachersFromValidImportRows({
        validRows,
        schoolId: activeSchoolId,
      });
      const res = await importTeachersBatch(newTeachers);
      if (!res.ok) {
        showToast(res.errorFa ?? 'عدم دسترسی برای ورود گروهی معلمان.', 'error');
        return;
      }
      setCsvModalMode(null);
      setTeacherImportSummary(null);
      setCsvPasteText('');
      showToast(`${toPersianDigits(newTeachers.length)} معلم و همکار جدید با موفقیت ثبت شدند.`);
    }
  };

  const handleExportStudentsCsv = () => {
    const csv = buildStudentsExportCsv(filteredStudents, classMap);
    downloadTextFile(`students-${activeSchoolId}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('فهرست دانش‌آموزان و نام‌های کاربری (CSV امن) دریافت شد.');
  };

  const handleDownloadCsvTemplate = () => {
    downloadTextFile(
      'students-standard-template-fa.csv',
      buildStandardStudentTemplateCsv(classes[0]?.name),
      'text/csv;charset=utf-8'
    );
    showToast('فایل نمونه استاندارد فارسی دانش‌آموزان (UTF-8 BOM) دریافت شد.');
  };

  const handleDownloadTeacherTemplate = () => {
    downloadTextFile(
      'teachers-standard-template-fa.csv',
      buildStandardTeacherTemplateCsv(classes[0]?.name),
      'text/csv;charset=utf-8'
    );
    showToast('فایل نمونه استاندارد فارسی معلمان و کادر (UTF-8 BOM) دریافت شد.');
  };

  const smartImportReportPrintHtml = useMemo(
    () =>
      buildSmartImportPrintHtml({
        csvModalMode,
        studentImportSummary,
        teacherImportSummary,
        schoolName: activeSchool.name,
      }),
    [csvModalMode, studentImportSummary, teacherImportSummary, activeSchool.name]
  );

  return {
    csvFileInputRef,
    teacherCsvFileInputRef,
    csvModalMode,
    setCsvModalMode,
    csvPasteText,
    setCsvPasteText,
    csvFilterStatus,
    setCsvFilterStatus,
    studentImportSummary,
    teacherImportSummary,
    smartImportReportPrintHtml,
    runSmartStudentCsvParse,
    runSmartTeacherCsvParse,
    handleCsvFileSelected,
    handleTeacherCsvFileSelected,
    handleConfirmSmartImport,
    handleExportStudentsCsv,
    handleDownloadCsvTemplate,
    handleDownloadTeacherTemplate,
  };
}
