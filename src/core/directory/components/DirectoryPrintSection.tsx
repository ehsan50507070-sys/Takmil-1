// Print-Only A4/A5 Roster & Credentials Tables for SchoolDirectoryPage
import React from 'react';
import { toPersianDigits } from '../../../lib/digits';
import type { ClassRoom, Student, Teacher } from '../../../types/domain';
import { ensureStudentDualCredentials } from '../../auth/authService';
import type { DirectoryTab } from '../directoryHelpers';

interface DirectoryPrintSectionProps {
  activeTab: DirectoryTab;
  studentPrintMode: 'roster' | 'credentials';
  classes: ClassRoom[];
  students: Student[];
  filteredStudents: Student[];
  teachers: Teacher[];
  classMap: Map<string, ClassRoom>;
  teacherMap: Map<string, Teacher>;
}

export const DirectoryPrintSection: React.FC<DirectoryPrintSectionProps> = ({
  activeTab,
  studentPrintMode,
  classes,
  students,
  filteredStudents,
  teachers,
  classMap,
  teacherMap,
}) => (
  <div className="print-only">
    {activeTab === 'classes' ? (
      <table>
        <thead>
          <tr>
            <th>ردیف</th>
            <th>نام کلاس</th>
            <th>اتاق</th>
            <th>آموزگار راهنما</th>
            <th>تعداد دانش‌آموز / ظرفیت</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((cls, idx) => (
            <tr key={cls.id}>
              <td className="text-center tabular-nums">{toPersianDigits(idx + 1)}</td>
              <td className="font-semibold">{cls.name}</td>
              <td className="text-center tabular-nums">{toPersianDigits(cls.roomCode)}</td>
              <td>{teacherMap.get(cls.homeroomTeacherId)?.fullName ?? '—'}</td>
              <td className="text-center tabular-nums">
                {toPersianDigits(students.filter((s) => s.classId === cls.id && s.active).length)}{' '}
                / {toPersianDigits(cls.capacity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : activeTab === 'teachers' ? (
      <table>
        <thead>
          <tr>
            <th>ردیف</th>
            <th>نام و نام خانوادگی</th>
            <th>تخصص</th>
            <th>کد پرسنلی</th>
            <th>موبایل</th>
            <th>سقف زنگ هفتگی</th>
          </tr>
        </thead>
        <tbody>
          {teachers.map((t, idx) => (
            <tr key={t.id}>
              <td className="text-center tabular-nums">{toPersianDigits(idx + 1)}</td>
              <td className="font-semibold">{t.fullName}</td>
              <td>{t.specialty}</td>
              <td className="text-center tabular-nums">{toPersianDigits(t.personnelCode)}</td>
              <td className="text-center tabular-nums">{toPersianDigits(t.mobile)}</td>
              <td className="text-center tabular-nums">{toPersianDigits(t.weeklyQuotaPeriods)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : studentPrintMode === 'credentials' ? (
      <table>
        <thead>
          <tr>
            <th>ردیف</th>
            <th>دانش‌آموز / کلاس</th>
            <th>حساب دانش‌آموز (کاربری / رمز)</th>
            <th>حساب ولی (کاربری / رمز)</th>
          </tr>
        </thead>
        <tbody>
          {filteredStudents.map((rawSt, idx) => {
            const st = ensureStudentDualCredentials(rawSt);
            return (
              <tr key={st.id}>
                <td className="text-center tabular-nums">{toPersianDigits(idx + 1)}</td>
                <td>
                  <div className="font-semibold">{st.fullName}</div>
                  <div className="text-xs">{classMap.get(st.classId)?.name ?? ''}</div>
                </td>
                <td className="tabular-nums">
                  <div dir="ltr">{st.studentUsername}</div>
                  <div className="text-[11px] text-slate-500">رمز: محرمانه (هش‌شده)</div>
                </td>
                <td className="tabular-nums">
                  <div dir="ltr">{st.parentUsername}</div>
                  <div className="text-[11px] text-slate-500">رمز: محرمانه (هش‌شده و مجزا)</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    ) : (
      <table>
        <thead>
          <tr>
            <th style={{ width: '6%' }}>ردیف</th>
            <th style={{ width: '24%' }}>نام و نام خانوادگی</th>
            <th style={{ width: '16%' }}>کد ملی</th>
            <th style={{ width: '20%' }}>کلاس</th>
            <th style={{ width: '17%' }}>نام ولی</th>
            <th style={{ width: '17%' }}>موبایل ولی</th>
          </tr>
        </thead>
        <tbody>
          {filteredStudents.map((st, idx) => (
            <tr key={st.id}>
              <td className="text-center tabular-nums">{toPersianDigits(idx + 1)}</td>
              <td className="font-semibold">{st.fullName}</td>
              <td className="text-center tabular-nums">{toPersianDigits(st.nationalId)}</td>
              <td>{classMap.get(st.classId)?.name ?? ''}</td>
              <td>{st.parentName}</td>
              <td className="text-center tabular-nums">{toPersianDigits(st.parentMobile)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </div>
);
