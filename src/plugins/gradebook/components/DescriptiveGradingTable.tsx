// Elementary Descriptive Grading Table (4 Ministry Levels + Teacher Narrative Feedback, Zero Numeric Inputs)
import React from 'react';
import { Sparkles } from 'lucide-react';
import type { DescriptiveLevel, GradebookEntry, Student } from '../../../types/domain';
import {
  DESCRIPTIVE_LEVEL_META,
  DESCRIPTIVE_LEVELS,
  generateElementaryDescriptiveFeedback,
  type SmartContinuousScoreBreakdown,
} from '../gradebookHelpers';

interface DescriptiveGradingTableProps {
  students: Student[];
  subject: string;
  getEntry: (studentId: string) => GradebookEntry | undefined;
  breakdownByStudentId: Map<string, SmartContinuousScoreBreakdown>;
  canManage: boolean;
  onUpdateField: (studentId: string, patch: Partial<GradebookEntry>) => void;
}

export const DescriptiveGradingTable: React.FC<DescriptiveGradingTableProps> = ({
  students,
  subject,
  getEntry,
  breakdownByStudentId,
  canManage,
  onUpdateField,
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs sm:text-sm border-collapse">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">
            <th className="py-3 px-3 whitespace-nowrap">دانش‌آموز</th>
            <th className="py-3 px-2 whitespace-nowrap">سطح ارزشیابی توصیفی (آموزش و پرورش)</th>
            <th className="py-3 px-2 min-w-[260px]">بازخورد تشریحی معلم (درج در کارنامه اولیا)</th>
            <th className="py-3 px-3 min-w-[180px]">یادداشت محرمانه دبیر</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {students.map((st) => {
            const entry = getEntry(st.id);
            const activeLevel: DescriptiveLevel = entry?.descriptiveLevel ?? 'خیلی خوب';
            const breakdown = breakdownByStudentId.get(st.id);

            const handleSuggestFeedback = () => {
              const suggestion = generateElementaryDescriptiveFeedback({
                studentName: st.fullName,
                subject,
                level: activeLevel,
                attendanceRatePercent: breakdown?.attendanceRatePercent,
                homeworkCompletionPercent: breakdown?.homeworkCompletionPercent,
              });
              onUpdateField(st.id, {
                descriptiveLevel: activeLevel,
                descriptiveFeedback: suggestion,
              });
            };

            return (
              <tr key={st.id} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {st.fullName}
                </td>

                <td className="py-3 px-2">
                  <div
                    role="group"
                    aria-label={`انتخاب سطح توصیفی ${st.fullName}`}
                    className="grid grid-cols-2 sm:inline-flex items-center gap-1"
                  >
                    {DESCRIPTIVE_LEVELS.map((lvl) => {
                      const active = activeLevel === lvl;
                      const meta = DESCRIPTIVE_LEVEL_META[lvl];
                      return (
                        <button
                          key={lvl}
                          type="button"
                          disabled={!canManage}
                          aria-pressed={active}
                          onClick={() => onUpdateField(st.id, { descriptiveLevel: lvl })}
                          className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? meta.activeButtonClass
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </td>

                <td className="py-3 px-2">
                  <div className="space-y-1.5">
                    <textarea
                      rows={2}
                      disabled={!canManage}
                      aria-label={`بازخورد تشریحی معلم برای ${st.fullName}`}
                      value={entry?.descriptiveFeedback ?? ''}
                      onChange={(e) =>
                        onUpdateField(st.id, {
                          descriptiveLevel: activeLevel,
                          descriptiveFeedback: e.target.value,
                        })
                      }
                      placeholder="نقاط قوت، میزان تحقق اهداف آموزشی و توصیه تمرین در منزل..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs leading-5 text-slate-800 dark:text-slate-100"
                    />
                    {canManage && (
                      <button
                        type="button"
                        onClick={handleSuggestFeedback}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>پیشنهاد خودکار بازخورد تشریحی</span>
                      </button>
                    )}
                  </div>
                </td>

                <td className="py-3 px-3">
                  <input
                    type="text"
                    disabled={!canManage}
                    aria-label={`یادداشت محرمانه دبیر برای ${st.fullName}`}
                    value={entry?.privateTeacherNote ?? ''}
                    onChange={(e) =>
                      onUpdateField(st.id, { privateTeacherNote: e.target.value })
                    }
                    placeholder="یادداشت خصوصی معلم..."
                    className="w-full min-h-[38px] rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
