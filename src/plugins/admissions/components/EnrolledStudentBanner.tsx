// Newly Enrolled Student Dual-Credentials Banner (One-Time Copy Callout)
import React from 'react';
import { Copy, KeyRound, X } from 'lucide-react';
import { toPersianDigits } from '../../../lib/digits';
import { copyTextToClipboard } from '../../../lib/messenger';
import type { EnrolledCredentialsBanner } from '../admissionsHelpers';

interface EnrolledStudentBannerProps {
  banner: EnrolledCredentialsBanner | null;
  schoolName: string;
  onDismiss: () => void;
  showToast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const EnrolledStudentBanner: React.FC<EnrolledStudentBannerProps> = ({
  banner,
  schoolName,
  onDismiss,
  showToast,
}) => {
  if (!banner) return null;

  const handleCopy = async () => {
    const text = [
      `مشخصات ورود به سامانه ${schoolName}`,
      `دانش‌آموز: ${banner.studentName}`,
      `کلاس: ${banner.className}`,
      `----------------`,
      `حساب کاربری دانش‌آموز:`,
      `نام کاربری: ${banner.studentUsername}`,
      `رمز عبور اولیه: ${banner.studentPassword}`,
      `----------------`,
      `حساب کاربری ولی:`,
      `نام کاربری: ${banner.parentUsername} (یا کد ملی ${banner.nationalId})`,
      `رمز عبور اولیه: ${banner.parentPassword}`,
    ].join('\n');
    await copyTextToClipboard(text);
    showToast('مشخصات هر دو حساب (دانش‌آموز و ولی) کپی شد.');
  };

  return (
    <div
      role="status"
      className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm">
          <div className="font-bold text-emerald-900 dark:text-emerald-200">
            «{banner.studentName}» به دانش‌آموز فعال ({banner.className}) تبدیل شد
          </div>
          <div className="text-xs text-emerald-800 dark:text-emerald-300 tabular-nums space-y-0.5">
            <div>
              <strong>حساب دانش‌آموز:</strong> نام کاربری{' '}
              <strong dir="ltr" className="font-mono">
                {banner.studentUsername}
              </strong>{' '}
              · رمز اولیه{' '}
              <strong dir="ltr" className="font-mono">
                {toPersianDigits(banner.studentPassword)}
              </strong>
            </div>
            <div>
              <strong>حساب ولی:</strong> نام کاربری{' '}
              <strong dir="ltr" className="font-mono">
                {banner.parentUsername}
              </strong>{' '}
              (یا کد ملی {toPersianDigits(banner.nationalId)}) · رمز اولیه{' '}
              <strong dir="ltr" className="font-mono">
                {toPersianDigits(banner.parentPassword)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Copy className="w-3.5 h-3.5" />
          کپی مشخصات ورود
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="بستن اعلان"
          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
