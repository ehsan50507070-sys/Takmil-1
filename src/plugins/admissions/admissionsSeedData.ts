// Lazy-Loaded Seed Data for Online Admissions & Enrollment Plugin
// Loaded ONLY via dynamic import when admission_applicants / admission_grade_capacities are empty.
import type { Applicant, ClassRoom, GradeCapacity, School } from '../../types/domain';
import { buildValidIranianNationalId } from '../../core/validation/validators';
import { getGradeLabelFa, getSchoolRelevantGrades } from './admissionsHelpers';

interface AdmissionsSeedInput {
  schools: School[];
  classes: ClassRoom[];
  todayJalali: string;
}

export function generateAdmissionsSeedData(input: AdmissionsSeedInput): {
  admission_applicants: Applicant[];
  admission_grade_capacities: GradeCapacity[];
} {
  const { schools, classes, todayJalali } = input;
  const nowIso = new Date().toISOString();
  const admission_grade_capacities: GradeCapacity[] = [];
  const admission_applicants: Applicant[] = [];

  schools.forEach((school, sIdx) => {
    const schoolClasses = classes.filter((c) => c.schoolId === school.id);
    const grades = getSchoolRelevantGrades(school, schoolClasses);

    for (const gradeLevel of grades) {
      const classSum = schoolClasses
        .filter((c) => c.gradeLevel === gradeLevel)
        .reduce((acc, c) => acc + c.capacity, 0);
      admission_grade_capacities.push({
        id: `${school.id}:cap:grade-${gradeLevel}`,
        schoolId: school.id,
        gradeLevel,
        gradeTitleFa: getGradeLabelFa(gradeLevel),
        totalCapacity: classSum > 0 ? classSum + 6 : 30,
        updatedAtIso: nowIso,
      });
    }

    const g0 = grades[0] ?? 2;
    const g1 = grades[1] ?? g0;
    const g2 = grades[2] ?? g1;
    const g3 = grades[3] ?? g0;
    const seedPrefix = `${50 + sIdx}`;

    const sampleRows: Array<Omit<Applicant, 'id' | 'schoolId' | 'createdAtIso' | 'updatedAtIso'>> = [
      {
        fullName: sIdx === 1 ? 'رها محمدیان' : 'آرشام کرمی',
        nationalId: buildValidIranianNationalId(`${seedPrefix}1405001`),
        requestedGradeLevel: g0,
        parentName: sIdx === 1 ? 'مهدی محمدیان' : 'حسین کرمی',
        parentMobile: `09123450${sIdx}11`,
        previousSchool: 'دبستان فرهنگ دانش',
        previousGpa: 19.65,
        documents: [
          {
            id: `doc-${school.id}-1a`,
            kind: 'birth_certificate',
            fileName: 'shenasnameh-scan.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 184200,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-1b`,
            kind: 'report_card',
            fileName: 'karnameh-1404.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 245100,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
        ],
        registeredAtJalali: todayJalali,
        status: 'pending_review',
      },
      {
        fullName: sIdx === 1 ? 'یلدا شریفی' : 'کیانوش رضایی',
        nationalId: buildValidIranianNationalId(`${seedPrefix}1405002`),
        requestedGradeLevel: g1,
        parentName: sIdx === 1 ? 'زهرا شریفی' : 'رضا رضایی',
        parentMobile: `09123450${sIdx}22`,
        previousSchool: 'مدرسه غیرانتفاعی اندیشه نو',
        previousGpa: 19.25,
        documents: [
          {
            id: `doc-${school.id}-2a`,
            kind: 'birth_certificate',
            fileName: 'id-card.jpg',
            mimeType: 'image/jpeg',
            sizeBytes: 132000,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-2b`,
            kind: 'report_card',
            fileName: 'grades-prev.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 210400,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-2c`,
            kind: 'photo',
            fileName: 'portrait-3x4.jpg',
            mimeType: 'image/jpeg',
            sizeBytes: 68400,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
        ],
        registeredAtJalali: todayJalali,
        interviewDateJalali: todayJalali,
        interviewNotes: 'دعوت به جلسه ارزیابی و مصاحبه حضوری با حضور ولی و مشاور مدرسه.',
        status: 'interview_scheduled',
      },
      {
        fullName: sIdx === 1 ? 'سوگند حیدری' : 'پویا حسینی',
        nationalId: buildValidIranianNationalId(`${seedPrefix}1405003`),
        requestedGradeLevel: g2,
        parentName: sIdx === 1 ? 'کامران حیدری' : 'علی حسینی',
        parentMobile: `09123450${sIdx}33`,
        previousSchool: 'مدرسه نمونه پیشتازان',
        previousGpa: 19.85,
        documents: [
          {
            id: `doc-${school.id}-3a`,
            kind: 'birth_certificate',
            fileName: 'shenasnameh.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 176000,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-3b`,
            kind: 'report_card',
            fileName: 'karnameh.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 198500,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-3c`,
            kind: 'photo',
            fileName: 'photo.jpg',
            mimeType: 'image/jpeg',
            sizeBytes: 54000,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
        ],
        registeredAtJalali: todayJalali,
        interviewDateJalali: todayJalali,
        interviewNotes: 'عملکرد علمی و رفتاری ممتاز در مصاحبه علمی؛ مورد تأیید شورای پذیرش.',
        status: 'accepted',
      },
      {
        fullName: sIdx === 1 ? 'نیایش جعفری' : 'سپهر نوری',
        nationalId: buildValidIranianNationalId(`${seedPrefix}1405004`),
        requestedGradeLevel: g3,
        parentName: sIdx === 1 ? 'فرهاد جعفری' : 'مسعود نوری',
        parentMobile: `09123450${sIdx}44`,
        previousSchool: 'دبستان روشنگران',
        previousGpa: 18.9,
        documents: [
          {
            id: `doc-${school.id}-4a`,
            kind: 'birth_certificate',
            fileName: 'shenasnameh.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 162000,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
          {
            id: `doc-${school.id}-4b`,
            kind: 'report_card',
            fileName: 'karnameh.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 215000,
            dataUrl: '',
            uploadedAtJalali: todayJalali,
          },
        ],
        registeredAtJalali: todayJalali,
        interviewDateJalali: todayJalali,
        interviewNotes: 'پذیرش نهایی تأیید شد؛ ارجاع به امور مالی جهت تکمیل پیش‌پرداخت شهریه.',
        status: 'awaiting_tuition',
      },
    ];

    sampleRows.forEach((row, idx) => {
      admission_applicants.push({
        ...row,
        id: `${school.id}-app-seed-${idx + 1}`,
        schoolId: school.id,
        createdAtIso: new Date(Date.now() - (idx + 1) * 86_400_000).toISOString(),
        updatedAtIso: nowIso,
      });
    });
  });

  return { admission_applicants, admission_grade_capacities };
}
