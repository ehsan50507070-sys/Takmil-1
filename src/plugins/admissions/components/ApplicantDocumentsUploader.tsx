// 3-Slot Document Upload Grid for Applicant Registration Modal
import React from 'react';
import { FileText, Trash2, Upload } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { getTodayJalali } from '../../../lib/jalali';
import type { ApplicantDocument, ApplicantDocumentKind } from '../../../types/domain';
import {
  APPLICANT_DOC_KIND_LABELS_FA,
  APPLICANT_DOC_KINDS,
  formatFileSizeFa,
  MAX_ADMISSION_DOC_BYTES,
  readFileAsDataUrl,
} from '../admissionsHelpers';

interface ApplicantDocumentsUploaderProps {
  documents: ApplicantDocument[];
  onChange: React.Dispatch<React.SetStateAction<ApplicantDocument[]>>;
  onError: (errors: string[]) => void;
}

export const ApplicantDocumentsUploader: React.FC<ApplicantDocumentsUploaderProps> = ({
  documents,
  onChange,
  onError,
}) => {
  const handleFileChange = async (kind: ApplicantDocumentKind, file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_ADMISSION_DOC_BYTES) {
      onError([`حجم فایل «${APPLICANT_DOC_KIND_LABELS_FA[kind]}» نباید بیشتر از ۱.۵ مگابایت باشد.`]);
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const nextDoc: ApplicantDocument = {
        id: `doc-${kind}-${Date.now()}`,
        kind,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl,
        uploadedAtJalali: getTodayJalali(),
      };
      onChange((prev) => [...prev.filter((d) => d.kind !== kind), nextDoc]);
      onError([]);
    } catch {
      onError(['خواندن فایل انتخاب‌شده ناموفق بود.']);
    }
  };

  return (
    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
        پیوست مدارک ثبت‌نام (شناسنامه، کارنامه، عکس — حداکثر ۱.۵ مگابایت برای هر فایل)
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {APPLICANT_DOC_KINDS.map((kind) => {
          const doc = documents.find((d) => d.kind === kind);
          return (
            <div
              key={kind}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex flex-col justify-between gap-2"
            >
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {APPLICANT_DOC_KIND_LABELS_FA[kind]}
              </div>
              {doc ? (
                <div className="space-y-1.5">
                  {doc.dataUrl && doc.mimeType.startsWith('image/') ? (
                    <img
                      src={doc.dataUrl}
                      alt={APPLICANT_DOC_KIND_LABELS_FA[kind]}
                      className="h-16 w-full object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      <FileText className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                      <span className="truncate">{doc.fileName}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{toPersianDigits(formatFileSizeFa(doc.sizeBytes))}</span>
                    <button
                      type="button"
                      onClick={() => onChange((prev) => prev.filter((d) => d.kind !== kind))}
                      aria-label={`حذف ${APPLICANT_DOC_KIND_LABELS_FA[kind]}`}
                      className="text-rose-600 hover:text-rose-700 inline-flex items-center gap-0.5 font-semibold"
                    >
                      <Trash2 className="w-3 h-3" />
                      حذف
                    </button>
                  </div>
                </div>
              ) : (
                <label className="min-h-[38px] cursor-pointer rounded-lg border border-dashed border-slate-300 dark:border-slate-600 hover:border-indigo-400 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-colors">
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>انتخاب فایل</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      void handleFileChange(kind, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
