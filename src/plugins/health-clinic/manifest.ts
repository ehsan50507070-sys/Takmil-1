// Plugin Manifest: Health Clinic & Student Medical Records («پرونده سلامت و اتاق بهداشت»)
import { lazy } from 'react';
import type { PluginManifest } from '../../core/plugins/types';

const HealthClinicPage = lazy(() =>
  import('./HealthClinicPage').then((m) => ({ default: m.HealthClinicPage }))
);

export const healthClinicManifest: PluginManifest = {
  id: 'health-clinic',
  nameFa: 'پرونده سلامت و اتاق بهداشت',
  shortNameFa: 'اتاق بهداشت و سلامت',
  descriptionFa:
    'مدیریت پرونده پزشکی دانش‌آموزان (گروه خونی، حساسیت‌ها، بیماری‌های زمینه‌ای و معافیت ورزش)، پایش رشد سالانه با محاسبه خودکار BMI و دفترچه مراجعات اتاق بهداشت.',
  version: '1.0.0',
  phase: 9,
  category: 'operations',
  categoryLabelFa: 'انضباطی و مشاوره',
  sidebarGroup: 'discipline_counseling',
  iconName: 'HeartPulse',
  isCore: false,
  defaultEnabled: true,
  route: '/health-clinic',
  allowedRoles: ['super_admin', 'complex_admin', 'principal', 'deputy', 'counselor'],
  dataStores: [
    'student_health_profiles',
    'health_screening_records',
    'clinic_visit_records',
    'students',
  ],
  implemented: true,
  component: HealthClinicPage,
};
