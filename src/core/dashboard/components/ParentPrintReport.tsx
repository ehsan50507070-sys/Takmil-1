// Print-Only Comprehensive Child Performance Report (A4 & A5) for Parent Dashboard
import React from 'react';
import { formatPersianPercent, toPersianDigits } from '../../../lib/digits';
import type { Student } from '../../../types/domain';
import type { ParentDashboardMetrics } from '../dashboardHelpers';

interface ParentPrintReportProps {
  linkedStudent: Student;
  gradebookCount: number;
  onlineExamSubmissionsCount: number;
  parentMetrics: ParentDashboardMetrics;
}

export const ParentPrintReport: React.FC<ParentPrintReportProps> = ({
  linkedStudent,
  gradebookCount,
  onlineExamSubmissionsCount,
  parentMetrics,
}) => {
  const {
    childClass,
    todayMeta,
    absentTotal,
    lateTotal,
    excusedTotal,
    avgGrade20,
    latestGrade,
    avgExamScore20,
    linkedVirtualSessionsCount,
    onlinePresentCount,
    hwSubmittedCount,
    hwTotalCount,
    flippedCompletedCount,
    avgFlippedWatchPct,
    studentRewards,
  } = parentMetrics;

  return (
    <div className="print-only space-y-3">
      <table>
        <thead>
          <tr>
            <th>بخش ارزیابی</th>
            <th>خلاصه وضعیت ثبت‌شده</th>
            <th>جزئیات تکمیلی</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="font-bold">مشخصات دانش‌آموز</td>
            <td>{linkedStudent.fullName}</td>
            <td>
              کلاس {childClass?.name ?? '—'} · کد ملی {toPersianDigits(linkedStudent.nationalId)}
            </td>
          </tr>
          <tr>
            <td className="font-bold">حضور و غیاب حضوری</td>
            <td>امروز زنگ اول: {todayMeta.label}</td>
            <td>
              کل سوابق: {toPersianDigits(absentTotal)} غیبت · {toPersianDigits(lateTotal)} تاخیر ·{' '}
              {toPersianDigits(excusedTotal)} موجه
            </td>
          </tr>
          <tr>
            <td className="font-bold">حضور در کلاس‌های مجازی</td>
            <td>
              {toPersianDigits(onlinePresentCount)} از{' '}
              {toPersianDigits(linkedVirtualSessionsCount)} جلسه
            </td>
            <td>بر اساس ثبت ورود خودکار و تأیید/ویرایش معلم در کلاس‌های مجازی</td>
          </tr>
          <tr>
            <td className="font-bold">نمرات و کارنامه توصیفی</td>
            <td>
              {avgGrade20 !== null
                ? `میانگین ${toPersianDigits(avgGrade20)} از ۲۰`
                : latestGrade?.descriptiveLevel ?? 'ثبت‌شده'}
            </td>
            <td>تعداد رکورد ارزشیابی: {toPersianDigits(gradebookCount)}</td>
          </tr>
          <tr>
            <td className="font-bold">آزمون‌های آنلاین</td>
            <td>{toPersianDigits(onlineExamSubmissionsCount)} کارنامه ثبت‌شده</td>
            <td>
              {avgExamScore20 !== null
                ? `میانگین نمره آزمون‌ها: ${toPersianDigits(avgExamScore20)} از ۲۰`
                : 'هنوز آزمونی ثبت نشده است'}
            </td>
          </tr>
          <tr>
            <td className="font-bold">تکالیف آنلاین و کلاس وارونه</td>
            <td>
              تکالیف: {toPersianDigits(hwSubmittedCount)} از {toPersianDigits(hwTotalCount)}
            </td>
            <td>
              میانگین تماشای ویدئو: {formatPersianPercent(avgFlippedWatchPct)} · میکروآزمون:{' '}
              {toPersianDigits(flippedCompletedCount)} مورد
            </td>
          </tr>
          <tr>
            <td className="font-bold">تشویق‌ها و لوح‌های تقدیر</td>
            <td>{toPersianDigits(studentRewards.length)} مورد</td>
            <td>
              {studentRewards.length > 0
                ? studentRewards
                    .slice(0, 3)
                    .map((r) => r.badgeTitle)
                    .join('، ')
                : '—'}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
