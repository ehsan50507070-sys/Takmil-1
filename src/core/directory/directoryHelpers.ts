// Pure helpers, constants, and print/export builders for SchoolDirectoryPage
import { buildUtf8BomCsv } from '../../lib/csv';
import { toPersianDigits } from '../../lib/digits';
import { getTodayJalali } from '../../lib/jalali';
import type { ClassRoom, Student, StudentTransferLog } from '../../types/domain';
import { ensureStudentDualCredentials } from '../auth/authService';
import { escapeHtml } from '../security/sanitize';
import {
  buildImportReportPrintHtml,
  type SmartImportSummary,
  type SmartStudentImportRow,
  type SmartTeacherImportRow,
} from './smartCsvImport';

export type DirectoryTab = 'students' | 'classes' | 'teachers';

export const GRADE_OPTIONS: Array<{ value: 2 | 3 | 4 | 5 | 6; label: string }> = [
  { value: 2, label: 'پایه دوم' },
  { value: 3, label: 'پایه سوم' },
  { value: 4, label: 'پایه چهارم' },
  { value: 5, label: 'پایه پنجم' },
  { value: 6, label: 'پایه ششم' },
];

export interface NewlyCreatedStudentCreds {
  studentName: string;
  className: string;
  studentUsername: string;
  studentPassword: string;
  parentUsername: string;
  parentPassword: string;
  nationalId: string;
}

export function buildDualCredentialCopyText(
  st: Student,
  schoolName: string,
  classMap: Map<string, ClassRoom>
): string {
  const normalized = ensureStudentDualCredentials(st);
  const clsName = classMap.get(st.classId)?.name ?? 'نامشخص';
  return [
    `مشخصات ورود به سامانه ${schoolName}`,
    `دانش‌آموز: ${normalized.fullName}`,
    `کلاس: ${clsName}`,
    `----------------`,
    `حساب کاربری دانش‌آموز (تکالیف، کلاس وارونه، آزمون و کلاس آنلاین):`,
    `نام کاربری دانش‌آموز: ${normalized.studentUsername}`,
    `رمز عبور: رمزگذاری‌شده و محرمانه (رمز اولیه: کد ملی دانش‌آموز)`,
    `----------------`,
    `حساب کاربری ولی (مشاهده کارنامه، حضور و گفت‌وگوی اختصاصی با معلم و مدیر):`,
    `نام کاربری ولی: ${normalized.parentUsername} (یا کد ملی: ${normalized.nationalId})`,
    `رمز عبور ولی: رمزگذاری‌شده و مجزا (ارائه‌شده هنگام ثبت‌نام)`,
  ].join('\n');
}

export function buildNewlyCreatedCredsCopyText(
  creds: NewlyCreatedStudentCreds,
  schoolName: string
): string {
  return [
    `مشخصات ورود به سامانه ${schoolName}`,
    `دانش‌آموز: ${creds.studentName}`,
    `کلاس: ${creds.className}`,
    `----------------`,
    `حساب کاربری دانش‌آموز:`,
    `نام کاربری: ${creds.studentUsername}`,
    `رمز عبور: ${creds.studentPassword}`,
    `----------------`,
    `حساب کاربری ولی (پدر / مادر):`,
    `نام کاربری: ${creds.parentUsername} (یا کد ملی ${creds.nationalId})`,
    `رمز عبور: ${creds.parentPassword}`,
  ].join('\n');
}

export function buildStudentsExportCsv(
  filteredStudents: Student[],
  classMap: Map<string, ClassRoom>
): string {
  const headers = [
    'نام و نام خانوادگی',
    'کد ملی',
    'کلاس',
    'نام ولی',
    'موبایل ولی',
    'تاریخ تولد شمسی',
    'نام کاربری دانش‌آموز',
    'وضعیت رمز دانش‌آموز',
    'نام کاربری ولی',
    'وضعیت رمز ولی',
    'یادداشت',
  ];
  const rows = filteredStudents.map((raw) => {
    const s = ensureStudentDualCredentials(raw);
    return [
      s.fullName,
      s.nationalId,
      classMap.get(s.classId)?.name ?? '',
      s.parentName,
      s.parentMobile,
      s.birthDateJalali ?? '',
      s.studentUsername ?? '',
      'رمزگذاری‌شده (محرمانه)',
      s.parentUsername ?? '',
      'رمزگذاری‌شده (محرمانه)',
      s.emergencyNotes ?? '',
    ];
  });
  return buildUtf8BomCsv(headers, rows);
}

export function buildSmartImportPrintHtml(params: {
  csvModalMode: null | 'students' | 'teachers';
  studentImportSummary: SmartImportSummary<SmartStudentImportRow> | null;
  teacherImportSummary: SmartImportSummary<SmartTeacherImportRow> | null;
  schoolName: string;
}): string {
  const { csvModalMode, studentImportSummary, teacherImportSummary, schoolName } = params;
  if (csvModalMode === 'students' && studentImportSummary) {
    return buildImportReportPrintHtml({
      title: 'گزارش ورود گروهی دانش‌آموزان از اکسل',
      schoolName,
      jalaliDate: getTodayJalali(),
      validCount: studentImportSummary.validCount,
      incompleteCount: studentImportSummary.incompleteCount,
      duplicateCount: studentImportSummary.duplicateCount,
      rows: studentImportSummary.rows.map((r) => ({
        rowNumber: r.rowNumber,
        fullName: r.fullName,
        nationalId: r.nationalId,
        extraInfo: `${r.className} · ولی: ${r.parentName} (${toPersianDigits(r.parentMobile || '—')})`,
        status: r.status,
        reasons: r.reasons,
      })),
    });
  }
  if (csvModalMode === 'teachers' && teacherImportSummary) {
    return buildImportReportPrintHtml({
      title: 'گزارش ورود گروهی معلمان و کادر از اکسل',
      schoolName,
      jalaliDate: getTodayJalali(),
      validCount: teacherImportSummary.validCount,
      incompleteCount: teacherImportSummary.incompleteCount,
      duplicateCount: teacherImportSummary.duplicateCount,
      rows: teacherImportSummary.rows.map((r) => ({
        rowNumber: r.rowNumber,
        fullName: r.fullName,
        nationalId: r.nationalId,
        extraInfo: `${r.specialty} · موبایل: ${toPersianDigits(r.mobile || '—')}`,
        status: r.status,
        reasons: r.reasons,
      })),
    });
  }
  return '';
}

export function buildTransferLogsPrintHtml(
  studentTransferLogs: StudentTransferLog[],
  schoolName: string
): string {
  const rows = studentTransferLogs
    .map(
      (log, i) => `
      <tr>
        <td style="text-align:center;">${toPersianDigits(i + 1)}</td>
        <td>${escapeHtml(log.studentName)}</td>
        <td>${escapeHtml(log.fromClassName)}</td>
        <td>${escapeHtml(log.toClassName)}</td>
        <td style="text-align:center;">${escapeHtml(toPersianDigits(log.transferDateJalali))}</td>
        <td style="text-align:center;">${toPersianDigits(log.preservedGradesCount)} نمره / ${toPersianDigits(log.preservedAttendanceCount)} حضور</td>
        <td>${escapeHtml(log.reason || '—')}</td>
      </tr>`
    )
    .join('');
  return `
      <div dir="rtl" style="font-family:Vazirmatn,Tahoma,sans-serif;color:#0f172a;">
        <h2 style="margin:0 0 6px;font-size:16px;">تاریخچه انتقال امن کلاس دانش‌آموزان — ${escapeHtml(schoolName)}</h2>
        <p style="margin:0 0 12px;font-size:12px;color:#475569;">تاریخ چاپ: ${escapeHtml(toPersianDigits(getTodayJalali()))}</p>
        <table style="width:100%;border-collapse:collapse;font-size:11px;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #cbd5e1;padding:6px;">ردیف</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">نام دانش‌آموز</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">کلاس مبدأ</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">کلاس مقصد</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">تاریخ انتقال</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">سوابق حفظ‌شده</th>
              <th style="border:1px solid #cbd5e1;padding:6px;">علت</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
}
