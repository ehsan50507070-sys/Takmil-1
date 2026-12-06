// Custom Hook for Online Admissions & Enrollment Plugin (useAdmissions)
import { useCallback, useMemo, useState } from 'react';
import { toAsciiDigits } from '../../lib/digits';
import { getTodayJalali } from '../../lib/jalali';
import type { Applicant, ApplicantStatus } from '../../types/domain';
import { useAcademicYear } from '../../core/academic-year/AcademicYearContext';
import { useCoreData, useSystemData } from '../../core/data/DataContext';
import { useToast } from '../../core/ui/ToastContext';
import {
  computeAdmissionsStats,
  computeGradeCapacityRows,
  getGradeLabelFa,
  type EnrolledCredentialsBanner,
} from './admissionsHelpers';

export function useAdmissions() {
  const {
    activeSchool,
    activeSchoolId,
    classes,
    students,
    applicants,
    gradeCapacities,
    upsertApplicant,
    updateApplicantStatus,
    deleteApplicant,
    upsertGradeCapacity,
    convertApplicantToStudent,
  } = useCoreData();
  const { activeRole } = useSystemData();
  const { isViewingArchivedYear } = useAcademicYear();
  const { showToast } = useToast();

  const canManageCapacity =
    !isViewingArchivedYear &&
    (activeRole === 'super_admin' ||
      activeRole === 'complex_admin' ||
      activeRole === 'principal' ||
      activeRole === 'deputy');
  const canDeleteApplicant = canManageCapacity;
  const canConvertToStudent = canManageCapacity;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicantStatus>('all');

  // Modals & Active Selections
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingApplicant, setEditingApplicant] = useState<Applicant | null>(null);
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null>(null);
  const [enrolledBanner, setEnrolledBanner] = useState<EnrolledCredentialsBanner | null>(null);

  const selectedApplicant = useMemo(
    () => applicants.find((a) => a.id === selectedApplicantId) ?? null,
    [applicants, selectedApplicantId]
  );

  const stats = useMemo(() => computeAdmissionsStats(applicants), [applicants]);

  const capacityRows = useMemo(
    () =>
      computeGradeCapacityRows({
        school: activeSchool,
        classes,
        students,
        applicants,
        gradeCapacities,
      }),
    [activeSchool, classes, students, applicants, gradeCapacities]
  );

  const filteredApplicants = useMemo(() => {
    const q = searchQuery.trim();
    const qAscii = toAsciiDigits(q);
    return applicants.filter((a) => {
      if (gradeFilter !== 'all' && a.requestedGradeLevel !== gradeFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.includes(q) ||
        a.parentName.includes(q) ||
        a.previousSchool.includes(q) ||
        a.nationalId.includes(qAscii) ||
        a.parentMobile.includes(qAscii)
      );
    });
  }, [applicants, searchQuery, gradeFilter, statusFilter]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  const openCreateModal = useCallback(() => {
    setEditingApplicant(null);
    setFormModalOpen(true);
  }, []);

  const openEditModal = useCallback((applicant: Applicant) => {
    setEditingApplicant(applicant);
    setFormModalOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModalOpen(false);
    setEditingApplicant(null);
  }, []);

  const handleSaveApplicant = useCallback(
    async (record: Applicant): Promise<{ ok: boolean; errorFa?: string }> => {
      const res = await upsertApplicant({
        ...record,
        schoolId: activeSchoolId,
        registeredAtJalali: record.registeredAtJalali || getTodayJalali(),
      });
      if (res.ok) {
        showToast(
          editingApplicant
            ? `پرونده «${record.fullName}» با موفقیت به‌روزرسانی شد.`
            : `متقاضی «${record.fullName}» با موفقیت در فهرست پذیرش ثبت شد.`
        );
        closeFormModal();
      }
      return res;
    },
    [upsertApplicant, activeSchoolId, editingApplicant, showToast, closeFormModal]
  );

  const handleUpdateStatusAndInterview = useCallback(
    async (
      applicantId: string,
      status: ApplicantStatus,
      interviewPatch?: { interviewDateJalali?: string; interviewNotes?: string }
    ): Promise<boolean> => {
      const res = await updateApplicantStatus(applicantId, status, interviewPatch);
      if (!res.ok) {
        showToast(res.errorFa ?? 'خطا در به‌روزرسانی وضعیت پرونده.', 'error');
        return false;
      }
      showToast('وضعیت پرونده و اطلاعات مصاحبه با موفقیت ذخیره شد.');
      return true;
    },
    [updateApplicantStatus, showToast]
  );

  const handleDeleteApplicant = useCallback(
    async (applicant: Applicant) => {
      const res = await deleteApplicant(applicant.id);
      if (!res.ok) {
        showToast(res.errorFa ?? 'عدم دسترسی جهت حذف پرونده.', 'error');
        return;
      }
      if (selectedApplicantId === applicant.id) {
        setSelectedApplicantId(null);
      }
      showToast(`پرونده «${applicant.fullName}» به سطل بازیابی امن منتقل شد.`, 'info');
    },
    [deleteApplicant, selectedApplicantId, showToast]
  );

  const handleSaveGradeCapacity = useCallback(
    async (gradeLevel: number, totalCapacity: number) => {
      const res = await upsertGradeCapacity({
        id: `${activeSchoolId}:cap:grade-${gradeLevel}`,
        schoolId: activeSchoolId,
        gradeLevel,
        gradeTitleFa: getGradeLabelFa(gradeLevel),
        totalCapacity,
        updatedAtIso: new Date().toISOString(),
      });
      if (!res.ok) {
        showToast(res.errorFa ?? 'خطا در ذخیره ظرفیت پایه.', 'error');
        return false;
      }
      showToast(`ظرفیت «${getGradeLabelFa(gradeLevel)}» به‌روزرسانی شد.`);
      return true;
    },
    [activeSchoolId, upsertGradeCapacity, showToast]
  );

  const handleConvertApplicantToStudent = useCallback(
    async (applicant: Applicant, targetClassId: string): Promise<boolean> => {
      const res = await convertApplicantToStudent(applicant.id, targetClassId);
      if (!res.ok || !res.student) {
        showToast(res.errorFa ?? 'تبدیل به دانش‌آموز ناموفق بود.', 'error');
        return false;
      }
      const clsName = classMap.get(targetClassId)?.name ?? '';
      setEnrolledBanner({
        studentName: res.student.fullName,
        className: clsName,
        nationalId: res.student.nationalId,
        studentUsername: res.student.studentUsername ?? `st-${res.student.nationalId}`,
        studentPassword: res.initialStudentPassword ?? '',
        parentUsername: res.student.parentUsername ?? `pr-${res.student.nationalId}`,
        parentPassword: res.initialParentPassword ?? '',
      });
      setSelectedApplicantId(null);
      showToast(
        `«${res.student.fullName}» به دانش‌آموز فعال در «${clsName}» تبدیل شد و ۲ حساب ورود صادر گردید.`
      );
      return true;
    },
    [convertApplicantToStudent, classMap, showToast]
  );

  const existingNationalIds = useMemo(
    () =>
      applicants
        .filter((a) => !editingApplicant || a.id !== editingApplicant.id)
        .map((a) => a.nationalId),
    [applicants, editingApplicant]
  );

  return {
    activeSchool,
    activeSchoolId,
    classes,
    classMap,
    applicants,
    filteredApplicants,
    stats,
    capacityRows,
    isViewingArchivedYear,
    canManageCapacity,
    canDeleteApplicant,
    canConvertToStudent,
    searchQuery,
    setSearchQuery,
    gradeFilter,
    setGradeFilter,
    statusFilter,
    setStatusFilter,
    formModalOpen,
    editingApplicant,
    existingNationalIds,
    openCreateModal,
    openEditModal,
    closeFormModal,
    selectedApplicant,
    setSelectedApplicantId,
    enrolledBanner,
    setEnrolledBanner,
    handleSaveApplicant,
    handleUpdateStatusAndInterview,
    handleDeleteApplicant,
    handleSaveGradeCapacity,
    handleConvertApplicantToStudent,
    showToast,
  };
}
