// Applicant Detail Overview: 5-Step Progress, Profile Summary & Uploaded Documents
import React from 'react';
import { FileText } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import type { Applicant } from '../../../types/domain';
import {
  APPLICANT_DOC_KIND_LABELS_FA,
  APPLICANT_STATUS_META,
  APPLICANT_WORKFLOW_STEPS,
  formatFileSizeFa,
} from '../admissionsHelpers';

interface ApplicantOverviewSectionProps {
  applicant: Applicant;
}

export const ApplicantOverviewSection: React.FC<ApplicantOverviewSectionProps> = ({
  applicant,
}) => {
  const currentStepIdx = APPLICANT_WORKFLOW_STEPS.indexOf(applicant.status);

  return (
    <div className="space-y-4">
      {/* 5-Step Progress Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300">مسیر پذیرش پرونده</span>
          <span className={`font-bold ${APPLICANT_STATUS_META[applicant.status].textClass}`}>
            {APPLICANT_STATUS_META[applicant.status].labelFa}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {APPLICANT_WORKFLOW_STEPS.map((step, idx) => {
            const reached = applicant.status !== 'rejected' && currentStepIdx >= idx;
            return (
              <div key={step} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full ${
                    applicant.status === 'rejected'
                      ? 'bg-rose-200 dark:bg-rose-900/60'
                      : reached
                        ? 'bg-indigo-600'
                        : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
                <div className="text-[10px] text-center text-slate-500 dark:text-slate-400 truncate">
                  {APPLICANT_STATUS_META[step].labelFa}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Profile Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-3.5 text-xs tabular-nums">
        <div>
          <span className="text-slate-500 dark:text-slate-400">نام ولی:</span>{' '}
          <strong className="text-slate-900 dark:text-slate-100">{applicant.parentName}</strong>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400">موبایل ولی:</span>{' '}
          <strong dir="ltr" className="text-slate-900 dark:text-slate-100">
            {toPersianDigits(applicant.parentMobile)}
          </strong>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400">مدرسه قبلی:</span>{' '}
          <strong className="text-slate-900 dark:text-slate-100">{applicant.previousSchool}</strong>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400">معدل سال قبل:</span>{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {toPersianDigits(applicant.previousGpa.toFixed(2))} از ۲۰
          </strong>
        </div>
      </div>

      {/* Uploaded Documents */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
          مدارک پیوست‌شده ({toPersianDigits(applicant.documents.length)} مورد)
        </h3>
        {applicant.documents.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            هنوز مدرکی برای این متقاضی بارگذاری نشده است.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {applicant.documents.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5 text-xs"
              >
                <div className="font-bold text-slate-800 dark:text-slate-200">
                  {APPLICANT_DOC_KIND_LABELS_FA[doc.kind]}
                </div>
                {doc.dataUrl && doc.mimeType.startsWith('image/') ? (
                  <img
                    src={doc.dataUrl}
                    alt={APPLICANT_DOC_KIND_LABELS_FA[doc.kind]}
                    className="h-20 w-full object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="truncate">{doc.fileName}</span>
                  </div>
                )}
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {toPersianDigits(formatFileSizeFa(doc.sizeBytes))} ·{' '}
                  {toPersianDigits(doc.uploadedAtJalali)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
