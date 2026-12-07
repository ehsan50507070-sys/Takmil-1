// Responsive Mobile-First Unified Quick Class Session Modal («دفتر کلاسی جامع»)
import React from 'react';
import { ClipboardCheck, Lock, Save, X } from 'lucide-react';
import { toPersianDigits } from '../../lib/digits';
import { formatJalaliDisplay } from '../../lib/jalali';
import { QuickSessionDesktopTable } from './components/QuickSessionDesktopTable';
import { QuickSessionStudentCard } from './components/QuickSessionStudentCard';
import { QuickSessionToolbar } from './components/QuickSessionToolbar';
import type { QuickSessionInitialContext } from './quickSessionHelpers';
import { useQuickClassSession } from './useQuickClassSession';

interface QuickClassSessionModalProps {
  open: boolean;
  onClose: () => void;
  initialContext?: QuickSessionInitialContext;
}

export const QuickClassSessionModal: React.FC<QuickClassSessionModalProps> = ({
  open,
  onClose,
  initialContext,
}) => {
  const qs = useQuickClassSession(open, initialContext);

  if (!open) return null;

  const handleCommit = async () => {
    const ok = await qs.commitSession();
    if (ok) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="دفتر کلاسی جامع"
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-6xl h-[96vh] sm:h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                دفتر کلاسی جامع (حضور، نمره، تکلیف و انضباطی)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                {formatJalaliDisplay(qs.jalaliDate, true)} · زنگ {toPersianDigits(qs.period)} · درس{' '}
                {qs.effectiveSubject} · {toPersianDigits(qs.totalClassStudents)} دانش‌آموز
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن دفتر کلاسی"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Session Controls Toolbar */}
        <QuickSessionToolbar
          classes={qs.classes}
          classId={qs.effectiveClassId}
          onClassChange={qs.setClassId}
          period={qs.period}
          onPeriodChange={qs.setPeriod}
          jalaliDate={qs.jalaliDate}
          onDateChange={qs.setJalaliDate}
          subject={qs.effectiveSubject}
          availableSubjects={qs.availableSubjects}
          onSubjectChange={qs.setSubject}
          classAssignments={qs.classAssignments}
          selectedAssignmentId={qs.effectiveAssignmentId}
          onAssignmentChange={qs.setSelectedAssignmentId}
          searchTerm={qs.searchTerm}
          onSearchChange={qs.setSearchTerm}
          disabled={qs.isViewingArchivedYear}
          onMarkAllPresent={qs.markAllPresent}
        />

        {/* Scrollable Student List (Desktop Table on lg+, Touch Cards on Mobile) */}
        <div className="flex-1 overflow-y-auto bg-slate-50/40 dark:bg-slate-950">
          {qs.filteredStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              دانش‌آموز فعالی برای این کلاس یا عبارت جستجو یافت نشد.
            </div>
          ) : (
            <>
              <QuickSessionDesktopTable
                students={qs.filteredStudents}
                drafts={qs.drafts}
                healthProfileByStudentId={qs.healthProfileByStudentId}
                evaluationMode={qs.evaluationMode}
                disabled={qs.isViewingArchivedYear}
                onAttendanceChange={qs.setAttendance}
                onScoreChange={qs.setScore}
                onDescriptiveLevelChange={qs.setDescriptiveLevel}
                onDescriptiveFeedbackChange={qs.setDescriptiveFeedback}
                onHomeworkChange={qs.setHomework}
                onDisciplineChange={qs.setDiscipline}
                onDisciplineNoteChange={qs.setDisciplineNote}
              />

              <div className="lg:hidden p-3 space-y-3">
                {qs.filteredStudents.map((st, idx) => {
                  const draft = qs.drafts[st.id];
                  if (!draft) return null;
                  return (
                    <QuickSessionStudentCard
                      key={st.id}
                      index={idx + 1}
                      student={st}
                      draft={draft}
                      healthProfile={qs.healthProfileByStudentId.get(st.id)}
                      evaluationMode={qs.evaluationMode}
                      disabled={qs.isViewingArchivedYear}
                      onAttendanceChange={(status) => qs.setAttendance(st.id, status)}
                      onScoreChange={(val) => qs.setScore(st.id, val)}
                      onDescriptiveLevelChange={(lvl) => qs.setDescriptiveLevel(st.id, lvl)}
                      onDescriptiveFeedbackChange={(fb) => qs.setDescriptiveFeedback(st.id, fb)}
                      onHomeworkChange={(hw) => qs.setHomework(st.id, hw)}
                      onDisciplineChange={(kind) => qs.setDiscipline(st.id, kind)}
                      onDisciplineNoteChange={(note) => qs.setDisciplineNote(st.id, note)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Sticky Thumb-Zone Save Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {qs.isViewingArchivedYear ? (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                <Lock className="w-3.5 h-3.5" />
                حالت آرشیو فقط‌خواندنی است
              </span>
            ) : (
              <span>
                آماده ثبت: {toPersianDigits(qs.pendingCounts.attendance)} حضور ·{' '}
                {toPersianDigits(qs.pendingCounts.scores)}{' '}
                {qs.evaluationMode === 'descriptive' ? 'ارزشیابی توصیفی' : 'نمره'} ·{' '}
                {toPersianDigits(qs.pendingCounts.homework)} تکلیف ·{' '}
                {toPersianDigits(qs.pendingCounts.discipline)} مورد انضباطی
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={qs.saving || qs.isViewingArchivedYear || qs.filteredStudents.length === 0}
              onClick={() => void handleCommit()}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{qs.saving ? 'در حال ثبت...' : 'ثبت نهایی جلسه'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
