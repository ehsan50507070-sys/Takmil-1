// Structured Tuition Discounts & Live Final Amount Calculator (for FinanceSetupTab)
import React from 'react';
import { Percent, Trash2 } from 'lucide-react';
import { formatToman, toPersianDigits } from '../../../lib/digits';
import type {
  FinanceDiscountItem,
  FinanceDiscountMode,
  FinanceDiscountType,
  FinanceStudentLedger,
} from '../../../types/domain';
import {
  computeTotalDiscountToman,
  DISCOUNT_TYPE_LABELS,
  STRUCTURED_DISCOUNT_PRESETS,
} from '../financeHelpers';

interface StructuredDiscountEditorProps {
  ledger: FinanceStudentLedger;
  canEditPlans: boolean;
  discountType: FinanceDiscountType;
  discountMode: FinanceDiscountMode;
  discountValue: string;
  installmentCountInput: number;
  onDiscountTypeChange: (type: FinanceDiscountType) => void;
  onDiscountModeChange: (mode: FinanceDiscountMode) => void;
  onDiscountValueChange: (val: string) => void;
  onInstallmentCountChange: (count: number) => void;
  onRemoveDiscount: (discountId: string) => void;
  onApplyDiscountAndRegenerate: () => void;
}

export const StructuredDiscountEditor: React.FC<StructuredDiscountEditorProps> = ({
  ledger,
  canEditPlans,
  discountType,
  discountMode,
  discountValue,
  installmentCountInput,
  onDiscountTypeChange,
  onDiscountModeChange,
  onDiscountValueChange,
  onInstallmentCountChange,
  onRemoveDiscount,
  onApplyDiscountAndRegenerate,
}) => {
  const extrasTotal = ledger.selectedExtras.reduce((s, e) => s + Math.max(0, e.amountToman), 0);
  const grossToman = Math.max(0, ledger.baseTuitionToman) + extrasTotal;
  const currentDiscountToman = computeTotalDiscountToman(grossToman, ledger.discounts);

  const pendingVal = Math.max(0, Number(discountValue) || 0);
  const previewDiscounts: FinanceDiscountItem[] =
    pendingVal > 0
      ? [
          ...ledger.discounts,
          {
            id: 'preview',
            type: discountType,
            title: DISCOUNT_TYPE_LABELS[discountType],
            mode: discountMode,
            value: discountMode === 'percent' ? Math.min(100, pendingVal) : pendingVal,
          },
        ]
      : ledger.discounts;
  const projectedTotalDiscount = computeTotalDiscountToman(grossToman, previewDiscounts);
  const projectedFinalTuition = Math.max(0, grossToman - projectedTotalDiscount);
  const projectedInstallmentChunk =
    installmentCountInput > 0 ? Math.round(projectedFinalTuition / installmentCountInput) : 0;

  return (
    <div className="space-y-3 text-xs">
      {/* 4 Structured Quick-Select Discount Presets */}
      <div>
        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          <Percent className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>تخفیف‌های ساختاریافته شهریه (انتخاب سریع)</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STRUCTURED_DISCOUNT_PRESETS.map((preset) => {
            const active = discountType === preset.type;
            return (
              <button
                key={preset.type}
                type="button"
                disabled={!canEditPlans}
                onClick={() => {
                  onDiscountTypeChange(preset.type);
                  onDiscountModeChange(preset.defaultMode);
                  onDiscountValueChange(String(preset.defaultValue));
                }}
                className={`text-right rounded-xl border p-2.5 transition-colors disabled:opacity-60 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {preset.labelFa}
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {toPersianDigits(preset.defaultValue)}٪
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {preset.descriptionFa}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Discount Type, Mode, Value & Installment Count */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            نوع تخفیف
          </label>
          <select
            disabled={!canEditPlans}
            value={discountType}
            onChange={(e) => onDiscountTypeChange(e.target.value as FinanceDiscountType)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 disabled:opacity-60"
          >
            {(Object.entries(DISCOUNT_TYPE_LABELS) as Array<[FinanceDiscountType, string]>).map(
              ([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            نحوه محاسبه
          </label>
          <select
            disabled={!canEditPlans}
            value={discountMode}
            onChange={(e) => onDiscountModeChange(e.target.value as FinanceDiscountMode)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 disabled:opacity-60"
          >
            <option value="percent">درصدی (٪)</option>
            <option value="fixed">مبلغ ثابت (تومان)</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {discountMode === 'percent' ? 'درصد تخفیف (۰ تا ۱۰۰)' : 'مبلغ تخفیف (تومان)'}
          </label>
          <input
            type="number"
            min={0}
            disabled={!canEditPlans}
            value={discountValue}
            onChange={(e) => onDiscountValueChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 tabular-nums disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            تعداد اقساط (۱ تا ۱۰)
          </label>
          <input
            type="number"
            min={1}
            max={10}
            disabled={!canEditPlans}
            value={installmentCountInput}
            onChange={(e) =>
              onInstallmentCountChange(Math.max(1, Math.min(10, Number(e.target.value) || 6)))
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 tabular-nums disabled:opacity-60"
          />
        </div>
      </div>

      {/* Currently Applied Discounts List */}
      {ledger.discounts.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-slate-500">تخفیف‌های ثبت‌شده پرونده:</div>
          <div className="flex flex-wrap gap-1.5">
            {ledger.discounts.map((d) => (
              <span
                key={d.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums"
              >
                <span>
                  {d.title} (
                  {d.mode === 'percent' ? `${toPersianDigits(d.value)}٪` : formatToman(d.value)})
                </span>
                {canEditPlans && (
                  <button
                    type="button"
                    aria-label={`حذف ${d.title}`}
                    onClick={() => onRemoveDiscount(d.id)}
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Automatic Final Amount Live Calculation Box */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1.5 tabular-nums">
        <div className="flex justify-between">
          <span className="text-slate-500">شهریه پایه + خدمات فوق‌برنامه:</span>
          <strong className="text-slate-800 dark:text-slate-200">{formatToman(grossToman)}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">تخفیف فعلی ← با اعمال جدید:</span>
          <strong className="text-emerald-700 dark:text-emerald-400">
            {formatToman(currentDiscountToman)} ← {formatToman(projectedTotalDiscount)}
          </strong>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-700 text-sm">
          <span className="font-bold text-slate-900 dark:text-slate-100">
            مبلغ نهایی قابل پرداخت:
          </span>
          <strong className="font-extrabold text-indigo-700 dark:text-indigo-400">
            {formatToman(projectedFinalTuition)}
          </strong>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          تقسیط در {toPersianDigits(installmentCountInput)} قسط شمسی (حدود{' '}
          {formatToman(projectedInstallmentChunk)} هر قسط)
        </div>
      </div>

      {canEditPlans && (
        <button
          type="button"
          onClick={onApplyDiscountAndRegenerate}
          className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 font-bold transition-colors"
        >
          اعمال تخفیف و تولید مجدد جدول اقساط شمسی
        </button>
      )}
    </div>
  );
};
