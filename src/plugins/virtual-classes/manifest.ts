// Plugin Manifest: Virtual Class Hub & Smart Click-to-Join Attendance (Phase 9-C)
import { lazy } from 'react';
import type { PluginManifest } from '../../core/plugins/types';

const VirtualClassesPage = lazy(() =>
  import('./VirtualClassesPage').then((m) => ({ default: m.VirtualClassesPage }))
);

export const virtualClassesManifest: PluginManifest = {
  id: 'virtual-classes',
  nameFa: 'کلاس‌های مجازی',
  shortNameFa: 'کلاس‌های مجازی',
  descriptionFa:
    'مدیریت یکپارچه کلاس‌های مجازی (اسکای‌روم، ادوبی کانکت، بیگ‌بلوباتن، شاد، گوگل میت)، ثبت حضور خودکار با ساعت دقیق ورود، ویرایش و کنترل حضور و غیاب توسط معلم و آرشیو فیلم و جزوه در صفحه هر درس.',
  version: '9.3.0',
  phase: 9,
  category: 'digital_learning',
  categoryLabelFa: 'آموزش دیجیتال و کلاس مجازی',
  iconName: 'Radio',
  isCore: false,
  defaultEnabled: true,
  route: '/virtual-classes',
  allowedRoles: [
    'super_admin',
    'complex_admin',
    'principal',
    'deputy',
    'teacher',
    'parent',
    'student',
  ],
  dataStores: ['virtual_class_sessions', 'virtual_class_attendance'],
  implemented: true,
  component: VirtualClassesPage,
};
