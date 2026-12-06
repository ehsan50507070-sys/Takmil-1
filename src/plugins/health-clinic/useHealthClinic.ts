// Custom Hook: State, Filtering, KPIs & Mutations for Health Clinic Plugin
import { useMemo, useState } from 'react';
import { useAcademicYear } from '../../core/academic-year/AcademicYearContext';
import { useSchoolData } from '../../core/data/DataContext';
import { useToast } from '../../core/ui/ToastContext';
import { toAsciiDigits } from '../../lib/digits';
import { getTodayJalali } from '../../lib/jalali';
import type {
  BmiCategory,
  ClassRoom,
  ClinicVisitRecord,
  HealthScreeningRecord,
  Student,
  StudentHealthProfile,
} from '../../types/domain';

export type HealthClinicTab = 'profiles' | 'screenings' | 'visits';

export function useHealthClinic() {
  const {
    activeSchool,
    activeSchoolId,
    activeRole,
    students,
    classes,
    healthProfiles,
    healthScreenings,
    clinicVisits,
    upsertHealthProfile,
    upsertHealthScreening,
    deleteHealthScreening,
    upsertClinicVisit,
    markClinicVisitParentNotified,
    deleteClinicVisit,
  } = useSchoolData();
  const { isViewingArchivedYear } = useAcademicYear();
  const { showToast } = useToast();

  const canManageClinic =
    !isViewingArchivedYear &&
    (activeRole === 'super_admin' ||
      activeRole === 'complex_admin' ||
      activeRole === 'principal' ||
      activeRole === 'deputy' ||
      activeRole === 'counselor');

  const [activeTab, setActiveTab] = useState<HealthClinicTab>('profiles');

  // Tab 1 filters & modal
  const [profileSearch, setProfileSearch] = useState('');
  const [profileClassFilter, setProfileClassFilter] = useState<string>('all');
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Tab 2 filters
  const [screeningSearch, setScreeningSearch] = useState('');
  const [screeningBmiFilter, setScreeningBmiFilter] = useState<BmiCategory | 'all'>('all');

  // Tab 3 filters
  const [visitSearch, setVisitSearch] = useState('');
  const [visitDateFilter, setVisitDateFilter] = useState('');
  const [visitPendingNotifyOnly, setVisitPendingNotifyOnly] = useState(false);

  const activeStudents = useMemo(
    () => students.filter((s) => s.active).sort((a, b) => a.fullName.localeCompare(b.fullName, 'fa')),
    [students]
  );

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    for (const s of students) map.set(s.id, s);
    return map;
  }, [students]);

  const classMap = useMemo(() => {
    const map = new Map<string, ClassRoom>();
    for (const c of classes) map.set(c.id, c);
    return map;
  }, [classes]);

  const profileByStudentId = useMemo(() => {
    const map = new Map<string, StudentHealthProfile>();
    for (const p of healthProfiles) map.set(p.studentId, p);
    return map;
  }, [healthProfiles]);

  const stats = useMemo(() => {
    let warningCount = 0;
    let criticalCount = 0;
    let sportsExemptCount = 0;
    for (const p of healthProfiles) {
      if (p.alertLevel === 'warning') warningCount++;
      if (p.alertLevel === 'critical') criticalCount++;
      if (p.exemptFromHeavySports) sportsExemptCount++;
    }
    const pendingParentNoticeVisits = clinicVisits.filter((v) => !v.parentNotified).length;
    return {
      totalStudents: activeStudents.length,
      recordedProfiles: healthProfiles.length,
      medicalAlertsTotal: warningCount + criticalCount,
      warningCount,
      criticalCount,
      sportsExemptCount,
      totalScreenings: healthScreenings.length,
      totalVisits: clinicVisits.length,
      pendingParentNoticeVisits,
    };
  }, [activeStudents.length, healthProfiles, healthScreenings.length, clinicVisits]);

  const filteredProfileRows = useMemo(() => {
    const q = profileSearch.trim();
    const qAscii = toAsciiDigits(q);
    return activeStudents
      .map((student) => ({
        student,
        classroom: classMap.get(student.classId),
        profile: profileByStudentId.get(student.id),
      }))
      .filter(({ student, profile }) => {
        if (profileClassFilter !== 'all' && student.classId !== profileClassFilter) return false;
        if (alertsOnly && (!profile || profile.alertLevel === 'normal')) return false;
        if (!q) return true;
        return (
          student.fullName.includes(q) ||
          student.parentName.includes(q) ||
          student.nationalId.includes(qAscii) ||
          (profile?.allergies ?? '').includes(q) ||
          (profile?.chronicConditions ?? '').includes(q)
        );
      });
  }, [activeStudents, classMap, profileByStudentId, profileClassFilter, alertsOnly, profileSearch]);

  const filteredScreenings = useMemo(() => {
    const q = screeningSearch.trim();
    const qAscii = toAsciiDigits(q);
    return healthScreenings.filter((rec) => {
      if (screeningBmiFilter !== 'all' && rec.bmiStatus !== screeningBmiFilter) return false;
      if (!q) return true;
      const st = studentMap.get(rec.studentId);
      return (
        (st?.fullName ?? '').includes(q) ||
        (st?.nationalId ?? '').includes(qAscii) ||
        rec.academicYear.includes(qAscii) ||
        rec.jalaliDate.includes(qAscii)
      );
    });
  }, [healthScreenings, screeningBmiFilter, screeningSearch, studentMap]);

  const filteredVisits = useMemo(() => {
    const q = visitSearch.trim();
    const qAscii = toAsciiDigits(q);
    const dateAscii = toAsciiDigits(visitDateFilter.trim());
    return clinicVisits.filter((visit) => {
      if (visitPendingNotifyOnly && visit.parentNotified) return false;
      if (dateAscii && !visit.jalaliDate.includes(dateAscii)) return false;
      if (!q) return true;
      const st = studentMap.get(visit.studentId);
      return (
        (st?.fullName ?? '').includes(q) ||
        (st?.nationalId ?? '').includes(qAscii) ||
        visit.reason.includes(q) ||
        visit.actionTaken.includes(q)
      );
    });
  }, [clinicVisits, visitPendingNotifyOnly, visitDateFilter, visitSearch, studentMap]);

  const handleSaveProfile = async (profile: StudentHealthProfile) => {
    const res = await upsertHealthProfile(profile);
    if (!res.ok) {
      showToast(res.errorFa ?? 'خطا در ذخیره پرونده سلامت.', 'error');
      return res;
    }
    showToast('پرونده سلامت دانش‌آموز با موفقیت ذخیره شد.', 'success');
    setEditingStudent(null);
    return res;
  };

  const handleSaveScreening = async (record: HealthScreeningRecord) => {
    const res = await upsertHealthScreening(record);
    if (!res.ok) {
      showToast(res.errorFa ?? 'خطا در ثبت پایش رشد.', 'error');
      return res;
    }
    showToast('رکورد پایش رشد و شاخص BMI با موفقیت ثبت شد.', 'success');
    return res;
  };

  const handleDeleteScreening = async (recordId: string) => {
    const res = await deleteHealthScreening(recordId);
    if (!res.ok) {
      showToast(res.errorFa ?? 'حذف رکورد پایش رشد ناموفق بود.', 'error');
      return;
    }
    showToast('رکورد پایش رشد حذف شد.', 'info');
  };

  const handleSaveVisit = async (visit: ClinicVisitRecord) => {
    const res = await upsertClinicVisit(visit);
    if (!res.ok) {
      showToast(res.errorFa ?? 'خطا در ثبت مراجعه اتاق بهداشت.', 'error');
      return res;
    }
    showToast('مراجعه جدید در دفترچه اتاق بهداشت ثبت شد.', 'success');
    return res;
  };

  const handleToggleParentNotified = async (visitId: string, nextValue: boolean) => {
    const res = await markClinicVisitParentNotified(visitId, nextValue);
    if (!res.ok) {
      showToast(res.errorFa ?? 'به‌روزرسانی وضعیت اطلاع‌رسانی ناموفق بود.', 'error');
      return;
    }
    showToast(
      nextValue ? 'وضعیت «اطلاع به ولی داده شد» ثبت گردید.' : 'وضعیت اطلاع‌رسانی به ولی لغو شد.',
      'success'
    );
  };

  const handleDeleteVisit = async (visitId: string) => {
    const res = await deleteClinicVisit(visitId);
    if (!res.ok) {
      showToast(res.errorFa ?? 'حذف رکورد مراجعه ناموفق بود.', 'error');
      return;
    }
    showToast('رکورد مراجعه حذف شد.', 'info');
  };

  return {
    activeSchool,
    activeSchoolId,
    isViewingArchivedYear,
    canManageClinic,
    todayJalali: getTodayJalali(),
    activeTab,
    setActiveTab,
    classes,
    classMap,
    activeStudents,
    studentMap,
    profileByStudentId,
    stats,
    // Tab 1
    profileSearch,
    setProfileSearch,
    profileClassFilter,
    setProfileClassFilter,
    alertsOnly,
    setAlertsOnly,
    filteredProfileRows,
    editingStudent,
    setEditingStudent,
    handleSaveProfile,
    // Tab 2
    screeningSearch,
    setScreeningSearch,
    screeningBmiFilter,
    setScreeningBmiFilter,
    filteredScreenings,
    handleSaveScreening,
    handleDeleteScreening,
    // Tab 3
    visitSearch,
    setVisitSearch,
    visitDateFilter,
    setVisitDateFilter,
    visitPendingNotifyOnly,
    setVisitPendingNotifyOnly,
    filteredVisits,
    handleSaveVisit,
    handleToggleParentNotified,
    handleDeleteVisit,
  };
}
