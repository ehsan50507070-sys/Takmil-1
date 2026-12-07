// Phase 1.5 Core Module: Dedicated Student Entry & School Directory («مدیریت دانش‌آموزان، کلاس‌ها و کادر»)
import React from 'react';
import { PrintShell } from '../export/PrintShell';
import { ClassFormModal } from './components/ClassFormModal';
import { ClassesTabView } from './components/ClassesTabView';
import { DirectoryHeaderAndCreds } from './components/DirectoryHeaderAndCreds';
import { DirectoryPrintSection } from './components/DirectoryPrintSection';
import { SmartCsvImportModal } from './components/SmartCsvImportModal';
import { StudentFormModal } from './components/StudentFormModal';
import { StudentsTableAndTransfers } from './components/StudentsTableAndTransfers';
import { StudentsToolbarAndFilters } from './components/StudentsToolbarAndFilters';
import { TeacherFormModal } from './components/TeacherFormModal';
import { TeachersTabView } from './components/TeachersTabView';
import { TransferStudentModal } from './components/TransferStudentModal';
import { useSchoolDirectory } from './useSchoolDirectory';

export const SchoolDirectoryPage: React.FC = () => {
  const dir = useSchoolDirectory();

  return (
    <PrintShell
      school={dir.activeSchool}
      documentTitle={dir.printDocumentTitle}
      subtitle={dir.printSubtitle}
      landscape={false}
    >
      <div className="space-y-6">
        <DirectoryHeaderAndCreds
          schoolName={dir.activeSchool.name}
          activeTab={dir.activeTab}
          onSelectTab={dir.setActiveTab}
          activeStudentsCount={dir.activeStudentsCount}
          classesCount={dir.classes.length}
          teachersCount={dir.teachers.length}
          newlyCreatedCreds={dir.newlyCreatedCreds}
          onDismissNewlyCreatedCreds={() => dir.setNewlyCreatedCreds(null)}
          showToast={dir.showToast}
        />

        {dir.activeTab === 'students' && (
          <div className="no-print space-y-4">
            <StudentsToolbarAndFilters
              schoolName={dir.activeSchool.name}
              classes={dir.classes}
              isViewingArchivedYear={dir.isViewingArchivedYear}
              csvFileInputRef={dir.csvFileInputRef}
              onOpenAddStudent={dir.openAddStudentModal}
              onCsvFileSelected={(e) => void dir.handleCsvFileSelected(e)}
              onDownloadCsvTemplate={dir.handleDownloadCsvTemplate}
              onExportStudentsCsv={dir.handleExportStudentsCsv}
              studentPrintMode={dir.studentPrintMode}
              onChangeStudentPrintMode={dir.setStudentPrintMode}
              studentSearch={dir.studentSearch}
              onChangeStudentSearch={dir.setStudentSearch}
              studentClassFilter={dir.studentClassFilter}
              onChangeStudentClassFilter={dir.setStudentClassFilter}
              showArchived={dir.showArchived}
              onChangeShowArchived={dir.setShowArchived}
              activeStudentsCount={dir.activeStudentsCount}
              archivedStudentsCount={dir.archivedStudentsCount}
            />

            <StudentsTableAndTransfers
              schoolName={dir.activeSchool.name}
              classes={dir.classes}
              classMap={dir.classMap}
              filteredStudents={dir.filteredStudents}
              showArchived={dir.showArchived}
              isViewingArchivedYear={dir.isViewingArchivedYear}
              studentsPagination={dir.studentsPagination}
              studentTransferLogs={dir.studentTransferLogs}
              transferLogsPrintHtml={dir.transferLogsPrintHtml}
              onStartTransfer={(st) => {
                const otherClass = dir.classes.find((c) => c.id !== st.classId);
                dir.setTransferStudent(st);
                dir.setTransferTargetClassId(otherClass?.id ?? '');
                dir.setTransferReason('');
              }}
              onEditStudent={dir.openEditStudentModal}
              onSetStudentActiveStatus={dir.setStudentActiveStatus}
              onDeleteStudentPermanently={dir.deleteStudentPermanently}
              showToast={dir.showToast}
            />
          </div>
        )}

        {dir.activeTab === 'classes' && (
          <ClassesTabView
            schoolName={dir.activeSchool.name}
            classes={dir.classes}
            students={dir.students}
            teacherMap={dir.teacherMap}
            isViewingArchivedYear={dir.isViewingArchivedYear}
            onOpenAddClass={dir.openAddClassModal}
            onOpenEditClass={dir.openEditClassModal}
            onViewClassStudents={(classId) => {
              dir.setStudentClassFilter(classId);
              dir.setActiveTab('students');
            }}
          />
        )}

        {dir.activeTab === 'teachers' && (
          <TeachersTabView
            teachers={dir.teachers}
            schedules={dir.schedules}
            classMap={dir.classMap}
            isViewingArchivedYear={dir.isViewingArchivedYear}
            teacherCsvFileInputRef={dir.teacherCsvFileInputRef}
            onTeacherCsvFileSelected={(e) => void dir.handleTeacherCsvFileSelected(e)}
            onDownloadTeacherTemplate={dir.handleDownloadTeacherTemplate}
            onOpenAddTeacher={dir.openAddTeacherModal}
            onOpenEditTeacher={dir.openEditTeacherModal}
          />
        )}

        <DirectoryPrintSection
          activeTab={dir.activeTab}
          studentPrintMode={dir.studentPrintMode}
          classes={dir.classes}
          students={dir.students}
          filteredStudents={dir.filteredStudents}
          teachers={dir.teachers}
          classMap={dir.classMap}
          teacherMap={dir.teacherMap}
        />
      </div>

      <StudentFormModal
        open={dir.studentModalOpen}
        onClose={() => dir.setStudentModalOpen(false)}
        schoolName={dir.activeSchool.name}
        classes={dir.classes}
        editingStudent={dir.editingStudent}
        stErrors={dir.stErrors}
        stFullName={dir.stFullName}
        onChangeStFullName={dir.setStFullName}
        stNationalId={dir.stNationalId}
        onChangeStNationalId={dir.setStNationalId}
        stClassId={dir.stClassId}
        onChangeStClassId={dir.setStClassId}
        stBirthDate={dir.stBirthDate}
        onChangeStBirthDate={dir.setStBirthDate}
        stParentName={dir.stParentName}
        onChangeStParentName={dir.setStParentName}
        stParentMobile={dir.stParentMobile}
        onChangeStParentMobile={dir.setStParentMobile}
        stNotes={dir.stNotes}
        onChangeStNotes={dir.setStNotes}
        onSubmit={(e) => void dir.handleSaveStudent(e)}
      />

      <SmartCsvImportModal
        csvModalMode={dir.csvModalMode}
        onClose={() => dir.setCsvModalMode(null)}
        schoolName={dir.activeSchool.name}
        isViewingArchivedYear={dir.isViewingArchivedYear}
        studentImportSummary={dir.studentImportSummary}
        teacherImportSummary={dir.teacherImportSummary}
        csvFilterStatus={dir.csvFilterStatus}
        onChangeCsvFilterStatus={dir.setCsvFilterStatus}
        csvPasteText={dir.csvPasteText}
        onChangeCsvPasteText={dir.setCsvPasteText}
        smartImportReportPrintHtml={dir.smartImportReportPrintHtml}
        onReparseStudents={dir.runSmartStudentCsvParse}
        onReparseTeachers={dir.runSmartTeacherCsvParse}
        onConfirmImport={() => void dir.handleConfirmSmartImport()}
      />

      <ClassFormModal
        open={dir.classModalOpen}
        onClose={() => dir.setClassModalOpen(false)}
        editingClass={dir.editingClass}
        teachers={dir.teachers}
        clsErrors={dir.clsErrors}
        clsName={dir.clsName}
        onChangeClsName={dir.setClsName}
        clsGradeLevel={dir.clsGradeLevel}
        onChangeClsGradeLevel={dir.setClsGradeLevel}
        clsCustomGrade={dir.clsCustomGrade}
        onChangeClsCustomGrade={dir.setClsCustomGrade}
        clsSection={dir.clsSection}
        onChangeClsSection={dir.setClsSection}
        clsRoomCode={dir.clsRoomCode}
        onChangeClsRoomCode={dir.setClsRoomCode}
        clsCapacity={dir.clsCapacity}
        onChangeClsCapacity={dir.setClsCapacity}
        clsHomeroomTeacherId={dir.clsHomeroomTeacherId}
        onChangeClsHomeroomTeacherId={dir.setClsHomeroomTeacherId}
        clsEvaluationMode={dir.clsEvaluationMode}
        onChangeClsEvaluationMode={dir.setClsEvaluationMode}
        onSubmit={(e) => void dir.handleSaveClass(e)}
      />

      <TeacherFormModal
        open={dir.teacherModalOpen}
        onClose={() => dir.setTeacherModalOpen(false)}
        editingTeacher={dir.editingTeacher}
        classes={dir.classes}
        activeWorkdays={dir.activeSchool.activeWorkdays}
        tErrors={dir.tErrors}
        tFullName={dir.tFullName}
        onChangeTFullName={dir.setTFullName}
        tNationalId={dir.tNationalId}
        onChangeTNationalId={dir.setTNationalId}
        tMobile={dir.tMobile}
        onChangeTMobile={dir.setTMobile}
        tSpecialty={dir.tSpecialty}
        onChangeTSpecialty={dir.setTSpecialty}
        tQuota={dir.tQuota}
        onChangeTQuota={dir.setTQuota}
        tAssignedClassIds={dir.tAssignedClassIds}
        onToggleAssignedClass={dir.toggleTeacherAssignedClass}
        tScheduleGrid={dir.tScheduleGrid}
        onChangeScheduleCell={(key, classId) =>
          dir.setTScheduleGrid((prev) => ({ ...prev, [key]: classId }))
        }
        onSubmit={(e) => void dir.handleSaveTeacher(e)}
      />

      <TransferStudentModal
        transferStudent={dir.transferStudent}
        onClose={() => dir.setTransferStudent(null)}
        classes={dir.classes}
        classMap={dir.classMap}
        transferTargetClassId={dir.transferTargetClassId}
        onChangeTargetClassId={dir.setTransferTargetClassId}
        transferReason={dir.transferReason}
        onChangeReason={dir.setTransferReason}
        onSubmit={(e) => void dir.handleConfirmMidYearTransfer(e)}
      />
    </PrintShell>
  );
};
