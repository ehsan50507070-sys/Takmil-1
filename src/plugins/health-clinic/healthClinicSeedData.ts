// Lazy-loaded sample seed data for Health Clinic & Student Medical Records Plugin
// Loaded ONLY via dynamic import when health collections are empty.
import { addDaysToJalali } from '../../lib/jalali';
import type {
  ClinicVisitRecord,
  HealthScreeningRecord,
  School,
  Student,
  StudentHealthProfile,
} from '../../types/domain';
import { calculateBmi } from './healthClinicHelpers';

export interface HealthClinicSeedOutput {
  student_health_profiles: StudentHealthProfile[];
  health_screening_records: HealthScreeningRecord[];
  clinic_visit_records: ClinicVisitRecord[];
}

export function generateHealthClinicSeedData(params: {
  schools: School[];
  students: Student[];
  todayJalali: string;
}): HealthClinicSeedOutput {
  const { schools, students, todayJalali } = params;
  const nowIso = new Date().toISOString();
  const student_health_profiles: StudentHealthProfile[] = [];
  const health_screening_records: HealthScreeningRecord[] = [];
  const clinic_visit_records: ClinicVisitRecord[] = [];

  for (const school of schools) {
    const schoolStudents = students.filter((s) => s.schoolId === school.id && s.active);
    if (schoolStudents.length === 0) continue;

    const sampleProfiles: Array<
      Omit<
        StudentHealthProfile,
        'id' | 'schoolId' | 'studentId' | 'emergencyContactName' | 'emergencyContactPhone' | 'updatedAtJalali' | 'updatedAtIso'
      >
    > = [
      {
        bloodType: 'A+',
        allergies: 'حساسیت شدید به بادام‌زمینی و پنی‌سیلین',
        chronicConditions: 'آسم خفیف ورزشی',
        medications: 'اسپری سالبوتامول (همراه دانش‌آموز در کیف)',
        exemptFromHeavySports: true,
        alertLevel: 'critical',
        notes: 'در صورت تنگی نفس یا واکنش آلرژیک، فوراً با اورژانس و ولی تماس گرفته شود.',
      },
      {
        bloodType: 'O+',
        allergies: 'حساسیت فصلی به گرده گیاهان (آلرژی تنفسی)',
        chronicConditions: '—',
        medications: 'قرص سیتریزین در فصل بهار',
        exemptFromHeavySports: false,
        alertLevel: 'warning',
        notes: 'نیاز به پرهیز از فعالیت طولانی در هوای غبارآلود.',
      },
      {
        bloodType: 'B+',
        allergies: 'عدم حساسیت شناخته‌شده',
        chronicConditions: 'دیابت نوع ۱ (تحت کنترل)',
        medications: 'انسولین طبق برنامه + آبمیوه شیرین اضطراری در اتاق بهداشت',
        exemptFromHeavySports: true,
        alertLevel: 'critical',
        notes: 'مجاز به مصرف میان‌وعده در کلاس در صورت احساس افت قند خون.',
      },
      {
        bloodType: 'AB+',
        allergies: 'حساسیت خفیف به لبنیات (عدم تحمل لاکتوز)',
        chronicConditions: 'نزدیک‌بینی خفیف (عینکی)',
        medications: 'ندارد',
        exemptFromHeavySports: false,
        alertLevel: 'warning',
        notes: 'نشستن در ردیف‌های اول کلاس توصیه شده است.',
      },
      {
        bloodType: 'O-',
        allergies: 'ندارد',
        chronicConditions: 'ندارد',
        medications: 'ندارد',
        exemptFromHeavySports: false,
        alertLevel: 'normal',
        notes: 'وضعیت عمومی کاملاً سالم.',
      },
    ];

    const picked = schoolStudents.slice(0, Math.min(5, schoolStudents.length));
    picked.forEach((student, idx) => {
      const tpl = sampleProfiles[idx % sampleProfiles.length];
      student_health_profiles.push({
        id: `${school.id}:health:${student.id}`,
        schoolId: school.id,
        studentId: student.id,
        bloodType: tpl.bloodType,
        allergies: tpl.allergies === 'ندارد' || tpl.allergies === 'عدم حساسیت شناخته‌شده' ? '' : tpl.allergies,
        chronicConditions: tpl.chronicConditions === 'ندارد' || tpl.chronicConditions === '—' ? '' : tpl.chronicConditions,
        medications: tpl.medications === 'ندارد' ? '' : tpl.medications,
        exemptFromHeavySports: tpl.exemptFromHeavySports,
        emergencyContactName: student.parentName,
        emergencyContactPhone: student.parentMobile,
        alertLevel: tpl.alertLevel,
        notes: tpl.notes,
        updatedAtJalali: addDaysToJalali(todayJalali, -(idx + 2)),
        updatedAtIso: nowIso,
      });

      const heightCm = 148 + idx * 6;
      const weightKg = [37, 46, 58, 66, 52][idx % 5];
      const bmiRes = calculateBmi(heightCm, weightKg) ?? { bmi: 20.5, bmiStatus: 'normal' as const };
      health_screening_records.push({
        id: `${school.id}-scr-${idx + 1}`,
        schoolId: school.id,
        studentId: student.id,
        academicYear: school.academicYear || '1404-1405',
        jalaliDate: addDaysToJalali(todayJalali, -(15 + idx * 3)),
        heightCm,
        weightKg,
        bmi: bmiRes.bmi,
        bmiStatus: bmiRes.bmiStatus,
        visionStatus: idx === 3 ? 'followup' : 'normal',
        hearingStatus: 'normal',
        dentalStatus: idx === 1 ? 'referred' : idx === 2 ? 'followup' : 'normal',
        notes:
          idx === 3
            ? 'نیاز به بررسی مجدد نمره عینک توسط اپتومتریست.'
            : idx === 1
              ? 'پوسیدگی دندان آسیاب؛ برگه ارجاع دندانپزشکی تحویل ولی شد.'
              : 'پایش سالانه انجام شد و نتایج در پرونده ثبت گردید.',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      });
    });

    // 3 Realistic Clinic Visits per school
    const visitsSpec = [
      {
        student: picked[0],
        daysAgo: 0,
        visitTime: '10:25',
        reason: 'تنگی نفس خفیف پس از زنگ ورزش',
        actionTaken: 'استراحت ۱۵ دقیقه‌ای در اتاق بهداشت، استفاده از اسپری سالبوتامول و پایش تنفس',
        parentNotified: true,
        description: 'وضعیت پس از ۲۰ دقیقه کاملاً پایدار شد و با تأیید ولی به کلاس بازگشت.',
      },
      {
        student: picked[1] ?? picked[0],
        daysAgo: 1,
        visitTime: '11:40',
        reason: 'سردرد و خستگی',
        actionTaken: 'اندازه‌گیری تب (نرمال)، استراحت کوتاه و مصرف آب',
        parentNotified: false,
        description: 'نیازمند اطلاع به ولی برای بررسی کیفیت خواب شبانه.',
      },
      {
        student: picked[2] ?? picked[0],
        daysAgo: 3,
        visitTime: '09:15',
        reason: 'آسیب ورزشی (پیچ‌خوردگی مچ پا)',
        actionTaken: 'کمپرس سرد، بستن باند کشی و استراحت اندام',
        parentNotified: true,
        description: 'ولی جهت بررسی تکمیلی در مدرسه حضور یافتند.',
      },
    ];

    visitsSpec.forEach((v, idx) => {
      if (!v.student) return;
      const dateStr = addDaysToJalali(todayJalali, -v.daysAgo);
      clinic_visit_records.push({
        id: `${school.id}-cv-${idx + 1}`,
        schoolId: school.id,
        studentId: v.student.id,
        jalaliDate: dateStr,
        visitTime: v.visitTime,
        reason: v.reason,
        actionTaken: v.actionTaken,
        parentNotified: v.parentNotified,
        parentNotifiedAtJalali: v.parentNotified ? dateStr : undefined,
        description: v.description,
        recordedByName: 'مربی بهداشت مدرسه',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      });
    });
  }

  return {
    student_health_profiles,
    health_screening_records,
    clinic_visit_records,
  };
}
