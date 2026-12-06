// Online Admissions & Enrollment Plugin Main Page («ثبت‌نام و پذیرش آنلاین»)
import React from 'react';
import { Lock, Plus } from 'lucide-react';
import { AdmissionsFilterBar } from './components/AdmissionsFilterBar';
import { AdmissionsStatsAndCapacity } from './components/AdmissionsStatsAndCapacity';
import { ApplicantDetailModal } from './components/ApplicantDetailModal';
import { ApplicantFormModal } from './components/ApplicantFormModal';
import { ApplicantsTable } from './components/ApplicantsTable';
import { EnrolledStudentBanner } from './components/EnrolledStudentBanner';
import { useAdmissions } from './useAdmissions';

export const AdmissionsPage: React.FC = () => {
  const adm = useAdmissions();
  const availableGrades = adm.capacityRows.map((r) => r.gradeLevel);
  const defaultGradeLevel = availableGrades[0] ?? adm.classes[0]?.gradeLevel ?? 7;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            ثبت‌نام و پذیرش آنلاین
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            مدیریت پرونده متقاضیان جدید، ظرفیت پایه‌ها، مصاحبه و تبدیل مستقیم به دانش‌آموز فعال در «
            {adm.activeSchool.name}».
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {adm.isViewingArchivedYear && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              سال آرشیو
            </span>
          )}
          <button
            type="button"
            disabled={adm.isViewingArchivedYear}
            onClick={adm.openCreateModal}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            ثبت متقاضی جدید
          </button>
        </div>
      </div>

      <EnrolledStudentBanner
        banner={adm.enrolledBanner}
        schoolName={adm.activeSchool.name}
        onDismiss={() => adm.setEnrolledBanner(null)}
        showToast={adm.showToast}
      />

      <AdmissionsStatsAndCapacity
        stats={adm.stats}
        capacityRows={adm.capacityRows}
        canManageCapacity={adm.canManageCapacity}
        onSaveGradeCapacity={adm.handleSaveGradeCapacity}
      />

      <AdmissionsFilterBar
        searchQuery={adm.searchQuery}
        onChangeSearch={adm.setSearchQuery}
        gradeFilter={adm.gradeFilter}
        onChangeGradeFilter={adm.setGradeFilter}
        statusFilter={adm.statusFilter}
        onChangeStatusFilter={adm.setStatusFilter}
        availableGrades={availableGrades}
        totalCount={adm.applicants.length}
        filteredCount={adm.filteredApplicants.length}
      />

      <ApplicantsTable
        applicants={adm.filteredApplicants}
        totalApplicantsCount={adm.applicants.length}
        classMap={adm.classMap}
        isViewingArchivedYear={adm.isViewingArchivedYear}
        canConvertToStudent={adm.canConvertToStudent}
        canDeleteApplicant={adm.canDeleteApplicant}
        onSelectApplicant={adm.setSelectedApplicantId}
        onEditApplicant={adm.openEditModal}
        onDeleteApplicant={(app) => void adm.handleDeleteApplicant(app)}
        onOpenCreate={adm.openCreateModal}
      />

      <ApplicantFormModal
        open={adm.formModalOpen}
        onClose={adm.closeFormModal}
        schoolId={adm.activeSchoolId}
        schoolName={adm.activeSchool.name}
        defaultGradeLevel={defaultGradeLevel}
        editingApplicant={adm.editingApplicant}
        existingNationalIds={adm.existingNationalIds}
        onSave={adm.handleSaveApplicant}
      />

      <ApplicantDetailModal
        applicant={adm.selectedApplicant}
        onClose={() => adm.setSelectedApplicantId(null)}
        classes={adm.classes}
        classMap={adm.classMap}
        isViewingArchivedYear={adm.isViewingArchivedYear}
        canConvertToStudent={adm.canConvertToStudent}
        onSaveStatusAndInterview={adm.handleUpdateStatusAndInterview}
        onConvertToStudent={adm.handleConvertApplicantToStudent}
      />
    </div>
  );
};
