// Drop-in Plugin Manifest for Online Admissions & Enrollment («ثبت‌نام و پذیرش آنلاین»)
import { lazy } from 'react';
import type { PluginManifest } from '../../core/plugins/types';

const AdmissionsPage = lazy(() =>
  import('./AdmissionsPage').then((m) => ({ default: m.AdmissionsPage }))
);

export const admissionsManifest: PluginManifest = {
  id: 'admissions',
  nameFa: 'ثبت‌نام و پذیرش آنلاین',
  shortNameFa: 'ثبت‌نام و پذیرش',
  descriptionFa:
    'مدیریت کامل متقاضیان ثبت‌نام، پایش ظرفیت پذیرش هر پایه، آپلود مدارک، برنامه‌ریزی و ثبت نتیجه مصاحبه و تبدیل یک‌کلیکی متقاضی پذیرفته‌شده به دانش‌آموز فعال.',
  version: '1.0.0',
  phase: 9,
  category: 'operations',
  categoryLabelFa: 'اداری و مالی',
  sidebarGroup: 'admin_finance',
  iconName: 'UserPlus',
  isCore: false,
  defaultEnabled: true,
  route: '/admissions',
  allowedRoles: ['super_admin', 'complex_admin', 'principal', 'deputy', 'counselor'],
  dataStores: ['admission_applicants', 'admission_grade_capacities', 'students'],
  implemented: true,
  component: AdmissionsPage,
};
