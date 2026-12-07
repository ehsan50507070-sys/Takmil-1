// Mobile-First Compact Touch Card for Each Student in QuickClassSessionModal (<lg)
import React from 'react';
import { Award, ShieldAlert } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type {
  AttendanceStatus,
  DescriptiveLevel,
  EvaluationMode,
  Student,
  StudentHealthProfile,
} from '../../../types/domain';
import { MedicalAlertBadge } from '../../health-clinic/MedicalAlertBadge';
import { DESCRIPTIVE_LEVEL_META, DESCRIPTIVE_LEVELS } from '../gradebookHelpers';
import {
  QUICK_ATTENDANCE_OPTIONS,
  QUICK_HOMEWORK_OPTIONS,
  type QuickDisciplineState,
  type QuickHomeworkState,
  type StudentSessionDraft,
} from '../quickSessionHelpers';

interface QuickSessionStudentCardProps {
  index: number;
  student: Student;
  draft: StudentSessionDraft;
  healthProfile?: StudentHealthProfile;
  evaluationMode: EvaluationMode;
  disabled: boolean;
  onAttendanceChange: (status: AttendanceStatus) => void;
  onScoreChange: (val: string) => void;
  onDescriptiveLevelChange: (level: DescriptiveLevel) => void;
  onDescriptiveFeedbackChange: (feedback: string) => void;
  onHomeworkChange: (state: QuickHomeworkState) => void;
  onDisciplineChange: (kind: QuickDisciplineState) => void;
  onDisciplineNoteChange: (note: string) => void;
}

export const QuickSessionStudentCard: React.FC<QuickSessionStudentCardProps> = ({
  index,
  student,
  draft,
  healthProfile,
  evaluationMode,
  disabled,
  onAttendanceChange,
  onScoreChange,
  onDescriptiveLevelChange,
  onDescriptiveFeedbackChange,
  onHomeworkChange,
  onDisciplineChange,
  onDisciplineNoteChange,
}) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
      {/* Header Row: Index + Student Name + MedicalAlertBadge + Quick Score */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
            {toPersianDigits(index)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {student.fullName}
              </span>
              <MedicalAlertBadge profile={healthProfile} compact />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              کد: {toPersianDigits(student.studentCode)}
            </div>
          </div>
        </div>

        {evaluationMode === 'numeric' && (
          <div className="shrink-0 w-24">
            <label
              htmlFor={`qs-mob-score-${student.id}`}
              className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5 text-center"
            >
              نمره جلسه (۰-۲۰)
            </label>
            <input
              id={`qs-mob-score-${student.id}`}
              type="text"
              inputMode="decimal"
              dir="ltr"
              disabled={disabled}
              value={draft.scoreStr}
              onChange={(e) => onScoreChange(e.target.value)}
              placeholder="—"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-center text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Elementary Descriptive Assessment Block (2x2 Touch Grid + Narrative Feedback) */}
      {evaluationMode === 'descriptive' && (
        <div className="space-y-2">
          <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            ارزشیابی توصیفی جلسه
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {DESCRIPTIVE_LEVELS.map((lvl) => {
              const active = draft.descriptiveLevel === lvl;
              const meta = DESCRIPTIVE_LEVEL_META[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onDescriptiveLevelChange(lvl)}
                  className={`min-h-[44px] px-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? meta.activeButtonClass
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            disabled={disabled}
            value={draft.descriptiveFeedback}
            onChange={(e) => onDescriptiveFeedbackChange(e.target.value)}
            placeholder="بازخورد تشریحی معلم برای کارنامه اولیا (اختیاری)..."
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
      )}

      {/* 1. Attendance 3-Way Large Touch Buttons */}
      <div className="space-y-1">
        <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          وضعیت حضور و غیاب
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {QUICK_ATTENDANCE_OPTIONS.map((opt) => {
            const active = draft.attendance === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onAttendanceChange(opt.value)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                  active ? opt.activeClass : opt.idleClass
                }`}
              >
                {opt.labelFa}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Previous Homework 3-Way Touch Buttons */}
      <div className="space-y-1">
        <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          تکلیف جلسه قبل
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {QUICK_HOMEWORK_OPTIONS.map((opt) => {
            const active = draft.homeworkState === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onHomeworkChange(active ? 'unset' : opt.value)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? opt.activeClass
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.labelFa}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Quick Discipline Reward / Infraction Toggle */}
      <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled}
            aria-pressed={draft.disciplineKind === 'reward'}
            onClick={() =>
              onDisciplineChange(draft.disciplineKind === 'reward' ? 'none' : 'reward')
            }
            className={`min-h-[44px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              draft.disciplineKind === 'reward'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span>تشویق کلاسی</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={draft.disciplineKind === 'infraction'}
            onClick={() =>
              onDisciplineChange(draft.disciplineKind === 'infraction' ? 'none' : 'infraction')
            }
            className={`min-h-[44px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              draft.disciplineKind === 'infraction'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>تذکر انضباطی</span>
          </button>
        </div>

        {draft.disciplineKind !== 'none' && (
          <input
            type="text"
            disabled={disabled}
            value={draft.disciplineNote}
            onChange={(e) => onDisciplineNoteChange(e.target.value)}
            placeholder={
              draft.disciplineKind === 'reward'
                ? 'عنوان تشویق (اختیاری — مثلاً حل تمرین پای تخته)'
                : 'عنوان تذکر (اختیاری — مثلاً صحبت در حین تدریس)'
            }
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          />
        )}
      </div>
    </div>
  );
};
