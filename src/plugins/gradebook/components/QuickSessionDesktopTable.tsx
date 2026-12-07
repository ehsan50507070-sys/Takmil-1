// Desktop Compact Data Table for QuickClassSessionModal (lg+)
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

interface QuickSessionDesktopTableProps {
  students: Student[];
  drafts: Record<string, StudentSessionDraft>;
  healthProfileByStudentId: Map<string, StudentHealthProfile>;
  evaluationMode: EvaluationMode;
  disabled: boolean;
  onAttendanceChange: (studentId: string, status: AttendanceStatus) => void;
  onScoreChange: (studentId: string, val: string) => void;
  onDescriptiveLevelChange: (studentId: string, level: DescriptiveLevel) => void;
  onDescriptiveFeedbackChange: (studentId: string, feedback: string) => void;
  onHomeworkChange: (studentId: string, state: QuickHomeworkState) => void;
  onDisciplineChange: (studentId: string, kind: QuickDisciplineState) => void;
  onDisciplineNoteChange: (studentId: string, note: string) => void;
}

export const QuickSessionDesktopTable: React.FC<QuickSessionDesktopTableProps> = ({
  students,
  drafts,
  healthProfileByStudentId,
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
    <div className="hidden lg:block overflow-x-auto">
      <table className="w-full text-right text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          <tr>
            <th className="py-3 px-4 font-semibold">دانش‌آموز</th>
            <th className="py-3 px-3 font-semibold whitespace-nowrap">۱. حضور و غیاب</th>
            <th className="py-3 px-3 font-semibold whitespace-nowrap">
              {evaluationMode === 'descriptive'
                ? '۲. ارزشیابی توصیفی و بازخورد'
                : '۲. نمره کلاسی'}
            </th>
            <th className="py-3 px-3 font-semibold whitespace-nowrap">۳. تکلیف جلسه قبل</th>
            <th className="py-3 px-4 font-semibold whitespace-nowrap">۴. تشویق / تذکر</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {students.map((st, idx) => {
            const draft = drafts[st.id];
            if (!draft) return null;
            return (
              <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-xs text-slate-400 tabular-nums shrink-0">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {st.fullName}
                        </span>
                        <MedicalAlertBadge profile={healthProfileByStudentId.get(st.id)} compact />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        کد: {toPersianDigits(st.studentCode)}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Attendance */}
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    {QUICK_ATTENDANCE_OPTIONS.map((opt) => {
                      const active = draft.attendance === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() => onAttendanceChange(st.id, opt.value)}
                          className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                            active ? opt.activeClass : opt.idleClass
                          }`}
                        >
                          {opt.labelFa}
                        </button>
                      );
                    })}
                  </div>
                </td>

                {/* Session Score or Descriptive Assessment */}
                <td className="py-2.5 px-3">
                  {evaluationMode === 'descriptive' ? (
                    <div className="space-y-1.5 min-w-[230px]">
                      <div className="flex flex-wrap items-center gap-1">
                        {DESCRIPTIVE_LEVELS.map((lvl) => {
                          const active = draft.descriptiveLevel === lvl;
                          const meta = DESCRIPTIVE_LEVEL_META[lvl];
                          return (
                            <button
                              key={lvl}
                              type="button"
                              disabled={disabled}
                              aria-pressed={active}
                              onClick={() => onDescriptiveLevelChange(st.id, lvl)}
                              className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap ${
                                active
                                  ? meta.activeButtonClass
                                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {meta.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        disabled={disabled}
                        aria-label={`بازخورد تشریحی ${st.fullName}`}
                        value={draft.descriptiveFeedback}
                        onChange={(e) => onDescriptiveFeedbackChange(st.id, e.target.value)}
                        placeholder="بازخورد تشریحی معلم (اختیاری)..."
                        className="w-full min-h-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  ) : (
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      disabled={disabled}
                      aria-label={`نمره کلاسی ${st.fullName}`}
                      value={draft.scoreStr}
                      onChange={(e) => onScoreChange(st.id, e.target.value)}
                      placeholder="۰-۲۰"
                      className="w-20 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-center text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  )}
                </td>

                {/* Previous Homework */}
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    {QUICK_HOMEWORK_OPTIONS.map((opt) => {
                      const active = draft.homeworkState === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() =>
                            onHomeworkChange(st.id, active ? 'unset' : opt.value)
                          }
                          className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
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
                </td>

                {/* Discipline Quick Action */}
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      title="ثبت تشویق کلاسی"
                      aria-pressed={draft.disciplineKind === 'reward'}
                      onClick={() =>
                        onDisciplineChange(
                          st.id,
                          draft.disciplineKind === 'reward' ? 'none' : 'reward'
                        )
                      }
                      className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                        draft.disciplineKind === 'reward'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span>تشویق</span>
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      title="ثبت تذکر انضباطی"
                      aria-pressed={draft.disciplineKind === 'infraction'}
                      onClick={() =>
                        onDisciplineChange(
                          st.id,
                          draft.disciplineKind === 'infraction' ? 'none' : 'infraction'
                        )
                      }
                      className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                        draft.disciplineKind === 'infraction'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>تذکر</span>
                    </button>
                    {draft.disciplineKind !== 'none' && (
                      <input
                        type="text"
                        disabled={disabled}
                        value={draft.disciplineNote}
                        onChange={(e) => onDisciplineNoteChange(st.id, e.target.value)}
                        placeholder="شرح کوتاه (اختیاری)..."
                        className="w-40 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
