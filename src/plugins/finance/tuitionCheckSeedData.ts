// Realistic Iranian Sayad Tuition Check Seed Data Generator (per school)
import { addDaysToJalali } from '../../lib/jalali';
import type { School, Student, TuitionCheck, TuitionCheckStatus } from '../../types/domain';

interface CheckTemplate {
  bankName: string;
  amountToman: number;
  dayOffset: number;
  status: TuitionCheckStatus;
  notes: string;
}

const CHECK_TEMPLATES: CheckTemplate[] = [
  {
    bankName: 'بانک ملت',
    amountToman: 4_500_000,
    dayOffset: 3,
    status: 'in_safe',
    notes: 'بابت قسط چهارم شهریه سال تحصیلی (ثبت‌شده در سامانه صیاد)',
  },
  {
    bankName: 'بانک ملی ایران',
    amountToman: 5_000_000,
    dayOffset: 5,
    status: 'deposited',
    notes: 'واگذار شده به حساب مدرسه جهت وصول در سررسید',
  },
  {
    bankName: 'بانک صادرات ایران',
    amountToman: 4_800_000,
    dayOffset: -18,
    status: 'cleared',
    notes: 'وصول کامل و تسویه قسط سوم شهریه',
  },
  {
    bankName: 'بانک پاسارگاد',
    amountToman: 4_200_000,
    dayOffset: -4,
    status: 'bounced',
    notes: 'برگشت‌خورده به علت کسری موجودی — در حال پیگیری با ولی دانش‌آموز',
  },
  {
    bankName: 'بانک تجارت',
    amountToman: 5_200_000,
    dayOffset: 24,
    status: 'in_safe',
    notes: 'چک قسط پنجم شهریه — نگهداری در صندوق امن مدرسه',
  },
  {
    bankName: 'بانک سامان',
    amountToman: 3_600_000,
    dayOffset: -12,
    status: 'cleared',
    notes: 'وصول کامل بابت فوق‌برنامه و شهریه پاییز',
  },
];

export function generateTuitionChecksSeedData(params: {
  schools: School[];
  students: Student[];
  todayJalali: string;
}): TuitionCheck[] {
  const { schools, students, todayJalali } = params;
  const nowIso = new Date().toISOString();
  const checks: TuitionCheck[] = [];

  schools.forEach((school, sIdx) => {
    const schoolStudents = students.filter((st) => st.schoolId === school.id && st.active);
    if (schoolStudents.length === 0) return;

    CHECK_TEMPLATES.forEach((tpl, idx) => {
      const student = schoolStudents[idx % schoolStudents.length];
      const seqNum = (sIdx + 1) * 100 + idx + 1;
      const sayadTail = String(100000 + seqNum * 137).slice(0, 6);
      const sayadId = `4050091284${sayadTail}`;
      const checkNumber = `84${String(2100 + seqNum)}`;

      checks.push({
        id: `${school.id}:chk:${seqNum}`,
        schoolId: school.id,
        studentId: student.id,
        classId: student.classId,
        checkNumber,
        sayadId,
        bankName: tpl.bankName,
        amountToman: tpl.amountToman,
        dueDateJalali: addDaysToJalali(todayJalali, tpl.dayOffset),
        issuerName: student.parentName || `ولی ${student.fullName}`,
        status: tpl.status,
        receiptSerial: `SR-1405-${String(3000 + seqNum)}`,
        trackingCode: `CHK-${String(540000 + seqNum * 19)}`,
        receivedDateJalali: addDaysToJalali(todayJalali, Math.min(-10, tpl.dayOffset - 25)),
        notes: tpl.notes,
        recordedBy: 'امور مالی مدرسه',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    });
  });

  return checks;
}
