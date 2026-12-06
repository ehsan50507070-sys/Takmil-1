// Lightweight Reusable Medical Alert Badge with Accessible Tooltip (used in Health Clinic & Attendance)
import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { toPersianDigits } from '../../lib/digits';
import type { StudentHealthProfile } from '../../types/domain';
import { ALERT_LEVEL_META, buildMedicalAlertSummaryLines } from './healthClinicHelpers';

interface MedicalAlertBadgeProps {
  profile?: StudentHealthProfile;
  compact?: boolean;
}

export const MedicalAlertBadge: React.FC<MedicalAlertBadgeProps> = ({
  profile,
  compact = false,
}) => {
  if (!profile || profile.alertLevel === 'normal') return null;

  const isCritical = profile.alertLevel === 'critical';
  const meta = ALERT_LEVEL_META[profile.alertLevel];
  const lines = buildMedicalAlertSummaryLines(profile);
  const nativeTitle = `${meta.labelFa} — ${lines.join(' | ')}`;

  return (
    <span className="relative inline-flex items-center group/medalert align-middle">
      <button
        type="button"
        title={nativeTitle}
        aria-label={nativeTitle}
        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
          isCritical
            ? 'bg-rose-50 dark:bg-rose-950/70 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 focus-visible:ring-rose-500'
            : 'bg-amber-50 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 focus-visible:ring-amber-500'
        }`}
      >
        {isCritical ? (
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{compact ? (isCritical ? 'بحرانی' : 'هشدار') : meta.shortLabelFa}</span>
      </button>

      {/* Hover / Focus Rich Tooltip */}
      <span
        role="tooltip"
        className="pointer-events-none invisible opacity-0 group-hover/medalert:visible group-hover/medalert:opacity-100 group-focus-within/medalert:visible group-focus-within/medalert:opacity-100 transition-opacity duration-150 absolute z-40 bottom-full right-0 mb-2 w-64 rounded-xl bg-slate-900 dark:bg-slate-800 text-slate-50 border border-slate-700 p-3 text-right shadow-xl"
      >
        <span className="block text-xs font-bold mb-1.5 text-white">
          {meta.labelFa}
        </span>
        <span className="block space-y-1 text-[11px] leading-relaxed text-slate-200">
          {lines.map((line, idx) => (
            <span key={idx} className="block">
              • {line}
            </span>
          ))}
        </span>
        {profile.emergencyContactPhone && (
          <span className="block mt-2 pt-1.5 border-t border-slate-700 text-[11px] text-slate-300 tabular-nums">
            تماس اضطراری: {profile.emergencyContactName ? `${profile.emergencyContactName} — ` : ''}
            <span dir="ltr">{toPersianDigits(profile.emergencyContactPhone)}</span>
          </span>
        )}
      </span>
    </span>
  );
};
