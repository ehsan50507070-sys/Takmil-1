// Internal Shared Base Store & Multi-Tenant Session/Repository Lifecycle for the 5 Domain Data Slices
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getNearestActiveWorkday, getTodayJalali } from '../../../lib/jalali';
import type {
  AuthSession,
  CollectionName,
  DailyRollingSnapshot,
  GlobalSystemConfig,
  ImpersonationState,
  MigrationVaultMeta,
  PanicModeState,
  RoleId,
  School,
  SecurityAuditEventType,
  SecurityAuditLogEntry,
  SoftDeletedRecordEntry,
  Student,
  SuperAdminAuditCategory,
  SuperAdminAuditEntry,
  Teacher,
} from '../../../types/domain';
import { loadStoredSession, saveStoredSession } from '../../auth/authService';
import type { AuthGuardContext } from '../../auth/policy';
import { ROLE_DEFINITIONS, type RoleDefinition } from '../../auth/rbac';
import type { PluginManifest } from '../../plugins/types';
import {
  buildDailyRollingSnapshot,
  isRecordSoftDeleted,
  isSchoolUnderPanicLock,
  sharedAntiWipeBreaker,
} from '../../security/DataIntegrityGuard';
import { generateUUID, sanitizeText } from '../../security/sanitize';
import {
  createAuditEntry,
  createDefaultLoginBackgroundConfig,
  getVisibleSchoolsForSession,
  GLOBAL_TENANT_ID,
} from '../../super-admin/superAdminHelpers';
import { loadTrainingSandboxSession } from '../../training-sandbox/trainingSandboxConstants';
import { ALL_COLLECTIONS, productionRepository, sharedRepository } from '../LocalIndexedDBAdapter';
import type { StorageBackendMode } from '../repository';
import type { SeedDataset } from '../seedConstants';
import type { SearchFocusTarget } from './types';

const UI_PREFS_KEY = 'smart_school_ui_prefs_v1';

interface UiPrefs {
  activeSchoolId: string;
  darkMode: boolean;
}

function loadUiPrefs(): UiPrefs {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UiPrefs>;
      return {
        activeSchoolId: parsed.activeSchoolId || 'school-1',
        darkMode: Boolean(parsed.darkMode),
      };
    }
  } catch {
    // fallback
  }
  return {
    activeSchoolId: 'school-1',
    darkMode: false,
  };
}

function saveUiPrefs(prefs: UiPrefs): void {
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota
  }
}

export const FALLBACK_BOOT_SCHOOL: School = {
  id: 'school-1',
  schoolId: 'school-1',
  complexId: 'complex-1',
  name: 'سامانه هوشمند مدارس گلستان راه روشن',
  subtitle: 'در حال آماده‌سازی اطلاعات',
  gradeLevel: 'elementary',
  accent: 'indigo',
  principalName: 'مدیریت مدرسه',
  phone: '',
  address: '',
  academicYear: '1404-1405',
  activeWorkdays: [3, 4, 5, 6],
  holidays: [],
  periodDurationMinutes: 45,
  isActive: true,
  letterheadTitle: 'سامانه هوشمند مدارس گلستان راه روشن',
  letterheadSubtitle: '',
  signatureFooter: '',
  createdAt: '2025-09-23T00:00:00.000Z',
  updatedAt: '2025-09-23T00:00:00.000Z',
};

/**
 * Produces the active (non-soft-deleted) view of the repository dataset
 * so normal UI views never show soft-deleted items while Recycle Bin & Backups keep them intact.
 */
export function buildActiveViewDataset(raw: SeedDataset): SeedDataset {
  const next = { ...raw };
  for (const col of ALL_COLLECTIONS) {
    if (col === 'security_audit_logs' || col === 'recovery_snapshots') continue;
    const list = raw[col] as unknown[];
    if (Array.isArray(list)) {
      (next as unknown as Record<CollectionName, unknown[]>)[col] = list.filter(
        (item) => !isRecordSoftDeleted(item)
      );
    }
  }
  return next;
}

export interface DataBaseContextValue {
  manifests: PluginManifest[];
  dataset: SeedDataset;
  setDataset: React.Dispatch<React.SetStateAction<SeedDataset>>;
  backendMode: StorageBackendMode;
  setBackendMode: React.Dispatch<React.SetStateAction<StorageBackendMode>>;
  isOnline: boolean;
  darkMode: boolean;
  setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  realSession: AuthSession | null;
  setRealSession: React.Dispatch<React.SetStateAction<AuthSession | null>>;
  trainingSandboxEnabled: boolean;
  setTrainingSandboxEnabledState: React.Dispatch<React.SetStateAction<boolean>>;
  impersonation: ImpersonationState | null;
  setImpersonation: React.Dispatch<React.SetStateAction<ImpersonationState | null>>;
  complexSelectedSchoolId: string;
  setComplexSelectedSchoolId: React.Dispatch<React.SetStateAction<string>>;
  searchFocusTarget: SearchFocusTarget | null;
  setSearchFocusTarget: React.Dispatch<React.SetStateAction<SearchFocusTarget | null>>;
  panicModeState: PanicModeState;
  setPanicModeState: React.Dispatch<React.SetStateAction<PanicModeState>>;
  vaultMeta: MigrationVaultMeta;
  setVaultMeta: React.Dispatch<React.SetStateAction<MigrationVaultMeta>>;
  dailyRollingSnapshots: DailyRollingSnapshot[];
  setDailyRollingSnapshots: React.Dispatch<React.SetStateAction<DailyRollingSnapshot[]>>;
  softDeletedItems: SoftDeletedRecordEntry[];
  setSoftDeletedItems: React.Dispatch<React.SetStateAction<SoftDeletedRecordEntry[]>>;
  lastUndoSnapshot: DailyRollingSnapshot | null;
  setLastUndoSnapshot: React.Dispatch<React.SetStateAction<DailyRollingSnapshot | null>>;
  antiWipeAlertFa: string | null;
  setAntiWipeAlertFa: React.Dispatch<React.SetStateAction<string | null>>;
  isTrainingSandbox: boolean;
  session: AuthSession | null;
  allSchools: School[];
  schools: School[];
  visibleSchoolIdSet: Set<string>;
  activeRole: RoleId;
  roleDef: RoleDefinition;
  resolvedSchoolId: string;
  activeSchool: School;
  globalSystemConfig: GlobalSystemConfig;
  defaultWorkdayJalali: string;
  isParentOrStudent: boolean;
  linkedStudent: Student | null;
  linkedTeacher: Teacher | null;
  teacherAssignedClassIds: string[];
  authGuardContext: AuthGuardContext;
  isActiveSchoolPanicLocked: boolean;
  refreshSoftDeletedItems: () => Promise<void>;
  logSecurityEvent: (params: {
    eventType: SecurityAuditEventType;
    schoolId?: string;
    complexId?: string;
    username: string;
    displayName?: string;
    role?: RoleId;
    detailsFa: string;
  }) => void;
  appendAudit: (
    category: SuperAdminAuditCategory,
    summaryFa: string,
    detailsFa?: string
  ) => SuperAdminAuditEntry | null;
}

const DataBaseContext = createContext<DataBaseContextValue | null>(null);

export const DataBaseProvider: React.FC<{
  manifests: PluginManifest[];
  children: React.ReactNode;
}> = ({ manifests, children }) => {
  const initialPrefs = useMemo(() => loadUiPrefs(), []);

  const [dataset, setDataset] = useState<SeedDataset>(() =>
    buildActiveViewDataset(sharedRepository.getSyncSnapshot())
  );
  const [bootFinished, setBootFinished] = useState<boolean>(
    () => sharedRepository.getSyncSnapshot().schools.length > 0
  );
  const [backendMode, setBackendMode] = useState<StorageBackendMode>(sharedRepository.backendMode);
  const [realSession, setRealSession] = useState<AuthSession | null>(() => {
    const trainingSess = loadTrainingSandboxSession();
    if (trainingSess) {
      sharedRepository.setSandboxMode(true);
      return trainingSess;
    }
    sharedRepository.setSandboxMode(false);
    return loadStoredSession();
  });
  const [trainingSandboxEnabled, setTrainingSandboxEnabledState] = useState<boolean>(() =>
    Boolean(productionRepository.getSyncSnapshot().global_system_configs[0]?.trainingSandboxEnabled)
  );
  const [impersonation, setImpersonation] = useState<ImpersonationState | null>(null);
  const [complexSelectedSchoolId, setComplexSelectedSchoolId] = useState<string>(
    initialPrefs.activeSchoolId
  );
  const [darkMode, setDarkMode] = useState<boolean>(initialPrefs.darkMode);
  const [searchFocusTarget, setSearchFocusTarget] = useState<SearchFocusTarget | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [panicModeState, setPanicModeState] = useState<PanicModeState>(() =>
    sharedRepository.getPanicModeState()
  );
  const [vaultMeta, setVaultMeta] = useState<MigrationVaultMeta>(() =>
    sharedRepository.getVaultMeta()
  );
  const [dailyRollingSnapshots, setDailyRollingSnapshots] = useState<DailyRollingSnapshot[]>(() =>
    sharedRepository.getDailyRollingSnapshots()
  );
  const [softDeletedItems, setSoftDeletedItems] = useState<SoftDeletedRecordEntry[]>([]);
  const [lastUndoSnapshot, setLastUndoSnapshot] = useState<DailyRollingSnapshot | null>(null);
  const [antiWipeAlertFa, setAntiWipeAlertFa] = useState<string | null>(null);

  const refreshSoftDeletedItems = useCallback(async () => {
    const items = await sharedRepository.getSoftDeletedItems();
    setSoftDeletedItems(items);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    saveUiPrefs({ activeSchoolId: complexSelectedSchoolId, darkMode });
  }, [complexSelectedSchoolId, darkMode]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Background IndexedDB / Lazy Seed boot with 3s timeout protection + Live Cross-Tab Sync
  useEffect(() => {
    let mounted = true;
    const bootedInSandbox = sharedRepository.isSandboxMode();
    sharedRepository
      .init()
      .then(async (mode) => {
        if (!mounted) return;
        setBackendMode(mode);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        setBootFinished(true);
        setPanicModeState(sharedRepository.getPanicModeState());
        setVaultMeta(sharedRepository.getVaultMeta());
        const existingSnapshots = sharedRepository.getDailyRollingSnapshots();
        setDailyRollingSnapshots(existingSnapshots);
        const deletedList = await sharedRepository.getSoftDeletedItems();
        if (mounted) setSoftDeletedItems(deletedList);

        if (!bootedInSandbox) {
          setTrainingSandboxEnabledState(
            Boolean(
              productionRepository.getSyncSnapshot().global_system_configs[0]?.trainingSandboxEnabled
            )
          );
          const today = getTodayJalali();
          const hasTodayAuto = existingSnapshots.some(
            (s) => s.trigger === 'auto_daily' && s.jalaliDate === today
          );
          if (!hasTodayAuto) {
            try {
              const snap = await buildDailyRollingSnapshot({
                dataset: sharedRepository.getSyncSnapshot(),
                trigger: 'auto_daily',
                labelFa: `پشتیبان خودکار روزانه (${today})`,
                schemaVersion: sharedRepository.getVaultMeta().schemaVersion,
              });
              await sharedRepository.saveDailyRollingSnapshot(snap);
              if (mounted) {
                setDailyRollingSnapshots(sharedRepository.getDailyRollingSnapshots());
              }
            } catch {
              // Non-blocking background snapshot
            }
          }
        }
      })
      .catch(() => {
        if (mounted) setBootFinished(true);
      });

    const unsubscribe = sharedRepository.subscribe((event) => {
      if (!mounted) return;
      if (event.type === 'external_sync' || event.type === 'restore' || event.type === 'reset') {
        const snap = sharedRepository.getSyncSnapshot();
        setDataset(buildActiveViewDataset(snap));
        if (snap.schools.length > 0) setBootFinished(true);
        if (!sharedRepository.isSandboxMode()) {
          setTrainingSandboxEnabledState(
            Boolean(
              productionRepository.getSyncSnapshot().global_system_configs[0]?.trainingSandboxEnabled
            )
          );
        }
      }
      if (
        event.type === 'delete' ||
        event.type === 'restore_soft_delete' ||
        event.type === 'restore' ||
        event.type === 'reset' ||
        event.type === 'external_sync'
      ) {
        void sharedRepository.getSoftDeletedItems().then((items) => {
          if (mounted) setSoftDeletedItems(items);
        });
      }
      if (
        event.type === 'panic_mode_changed' ||
        event.type === 'vault_updated' ||
        event.type === 'external_sync'
      ) {
        setPanicModeState(sharedRepository.getPanicModeState());
        setVaultMeta(sharedRepository.getVaultMeta());
        setDailyRollingSnapshots(sharedRepository.getDailyRollingSnapshots());
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const isTrainingSandbox = Boolean(realSession?.isTrainingSandbox);

  const session = useMemo<AuthSession | null>(() => {
    if (!realSession) return null;
    if (realSession.role === 'super_admin' && impersonation) {
      const impSchoolId =
        impersonation.targetSchoolId ||
        dataset.schools.find((s) => (s.complexId ?? 'complex-1') === impersonation.targetComplexId)
          ?.id ||
        dataset.schools[0]?.id ||
        'school-1';
      const impTeacher =
        impersonation.targetRole === 'teacher'
          ? dataset.teachers.find((t) => t.schoolId === impSchoolId && t.active)
          : undefined;
      const impStudent =
        impersonation.targetRole === 'parent' || impersonation.targetRole === 'student'
          ? dataset.students.find((s) => s.schoolId === impSchoolId && s.active)
          : undefined;
      return {
        userId: impersonation.targetUserId ?? `impersonated-${impersonation.targetRole}-${impSchoolId}`,
        username: `preview-${impersonation.targetRole}`,
        displayName: impersonation.targetDisplayName,
        role: impersonation.targetRole,
        schoolId: impSchoolId,
        complexId:
          impersonation.targetComplexId ??
          dataset.schools.find((s) => s.id === impSchoolId)?.complexId ??
          'complex-1',
        isComplexWide: impersonation.targetRole === 'complex_admin',
        isSuperAdmin: false,
        linkedTeacherId: impTeacher?.id,
        linkedStudentId: impStudent?.id,
        loggedInAt: impersonation.startedAt,
      };
    }
    return realSession;
  }, [realSession, impersonation, dataset.schools, dataset.teachers, dataset.students]);

  const allSchools = dataset.schools;
  const schools = useMemo(
    () => getVisibleSchoolsForSession(session, allSchools),
    [session, allSchools]
  );
  const visibleSchoolIdSet = useMemo(() => new Set(schools.map((s) => s.id)), [schools]);

  const activeRole: RoleId = session?.role ?? 'parent';
  const roleDef = ROLE_DEFINITIONS[activeRole];

  const resolvedSchoolId = useMemo(() => {
    if (!session) return allSchools[0]?.id ?? 'school-1';
    if (roleDef.canSwitchSchool) {
      if (schools.some((s) => s.id === complexSelectedSchoolId)) {
        return complexSelectedSchoolId;
      }
      if (schools.some((s) => s.id === session.schoolId)) {
        return session.schoolId;
      }
      return schools[0]?.id ?? allSchools[0]?.id ?? 'school-1';
    }
    return session.schoolId;
  }, [session, roleDef.canSwitchSchool, complexSelectedSchoolId, schools, allSchools]);

  const activeSchool = useMemo<School>(() => {
    return (
      schools.find((s) => s.id === resolvedSchoolId) ??
      allSchools.find((s) => s.id === resolvedSchoolId) ??
      schools[0] ??
      allSchools[0] ??
      FALLBACK_BOOT_SCHOOL
    );
  }, [schools, allSchools, resolvedSchoolId]);

  const globalSystemConfig = useMemo<GlobalSystemConfig>(() => {
    const found = dataset.global_system_configs[0];
    if (found) return found;
    return {
      id: 'global-system-config',
      schoolId: GLOBAL_TENANT_ID,
      labels: {},
      loginBackground: createDefaultLoginBackgroundConfig(),
      updatedAt: new Date().toISOString(),
    };
  }, [dataset.global_system_configs]);

  const defaultWorkdayJalali = useMemo(() => {
    return getNearestActiveWorkday(
      getTodayJalali(),
      activeSchool?.activeWorkdays ?? [3, 4, 5, 6]
    );
  }, [activeSchool?.activeWorkdays]);

  const isParentOrStudent = session?.role === 'parent' || session?.role === 'student';

  const linkedStudent = useMemo<Student | null>(() => {
    if (
      !session ||
      (session.role !== 'parent' && session.role !== 'student') ||
      !session.linkedStudentId
    ) {
      return null;
    }
    return (
      dataset.students.find(
        (s) => s.id === session.linkedStudentId && s.schoolId === session.schoolId
      ) ?? null
    );
  }, [session, dataset.students]);

  const linkedTeacher = useMemo<Teacher | null>(() => {
    if (!session || session.role !== 'teacher' || !session.linkedTeacherId) return null;
    return (
      dataset.teachers.find(
        (t) => t.id === session.linkedTeacherId && t.schoolId === session.schoolId
      ) ?? null
    );
  }, [session, dataset.teachers]);

  const teacherAssignedClassIds = useMemo<string[]>(() => {
    if (!linkedTeacher) return [];
    return linkedTeacher.assignedClassIds;
  }, [linkedTeacher]);

  const logSecurityEvent = useCallback(
    (params: {
      eventType: SecurityAuditEventType;
      schoolId?: string;
      complexId?: string;
      username: string;
      displayName?: string;
      role?: RoleId;
      detailsFa: string;
    }) => {
      const now = new Date();
      const nowIso = now.toISOString();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const targetSchoolId = params.schoolId || resolvedSchoolId || GLOBAL_TENANT_ID;
      const targetSchool = dataset.schools.find((s) => s.id === targetSchoolId);
      const cleanUser = sanitizeText(params.username, 80) || 'unknown';
      const cleanName = params.displayName ? sanitizeText(params.displayName, 120) : cleanUser;
      const cleanDetails = sanitizeText(params.detailsFa, 400);
      const entry: SecurityAuditLogEntry = {
        id: generateUUID(),
        complexId: params.complexId ?? targetSchool?.complexId ?? 'complex-1',
        schoolId: targetSchoolId,
        academicYearId: targetSchool?.academicYear ?? '1404-1405',
        createdByUserId: cleanUser,
        eventType: params.eventType,
        actorUsername: cleanUser,
        actorName: cleanName,
        actorRole: params.role,
        summaryFa: cleanDetails,
        detailsFa: cleanDetails,
        timestampJalali: getTodayJalali(),
        timeHm,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      void sharedRepository.appendSecurityAuditLog(entry).catch(() => {});
      const sealedTop = sharedRepository.getSyncSnapshot().security_audit_logs[0] ?? entry;
      setDataset((prev) => ({
        ...prev,
        security_audit_logs: [
          sealedTop,
          ...(prev.security_audit_logs ?? []).filter((e) => e.id !== sealedTop.id),
        ].slice(0, 600),
      }));
    },
    [dataset.schools, resolvedSchoolId]
  );

  const appendAudit = useCallback(
    (
      category: SuperAdminAuditCategory,
      summaryFa: string,
      detailsFa?: string
    ): SuperAdminAuditEntry | null => {
      if (!realSession || realSession.role !== 'super_admin') return null;
      const entry = createAuditEntry({
        actorName: realSession.displayName,
        category,
        summaryFa,
        detailsFa,
      });
      setDataset((prev) => ({
        ...prev,
        super_admin_audit_logs: [
          entry,
          ...prev.super_admin_audit_logs.filter((x) => x.id !== entry.id),
        ].slice(0, 200),
      }));
      void sharedRepository.putItem('super_admin_audit_logs', entry).catch(() => {});
      return entry;
    },
    [realSession]
  );

  const handleDestructiveAttempt = useCallback(
    (userId: string, collection: CollectionName, schoolId: string) => {
      const evaluation = sharedAntiWipeBreaker.recordAndEvaluate(userId);
      if (evaluation.allowed) {
        return { allowed: true };
      }

      const actorName = session?.displayName ?? 'کاربر سامانه';
      const actorUsername = session?.username ?? userId;
      const msg =
        'سپر ضدحمله فعال شد: بیش از ۵ عملیات حذف در کمتر از یک دقیقه شناسایی و مسدود گردید. جهت حفظ سلامت داده‌ها نشست کاربری قفل شد.';

      logSecurityEvent({
        eventType: 'anti_wipe_triggered',
        schoolId,
        complexId: session?.complexId ?? 'complex-1',
        username: actorUsername,
        displayName: actorName,
        role: session?.role,
        detailsFa: `مسدودسازی حذف گروهی مشکوک روی بخش «${collection}» توسط «${actorName}» (${evaluation.recentCount} تلاش حذف در کمتر از ۶۰ ثانیه)`,
      });

      setAntiWipeAlertFa(msg);

      if (session && session.role !== 'super_admin') {
        saveStoredSession(null);
        setRealSession(null);
        setImpersonation(null);
        sharedRepository.setAuthContext({ session: null, teacherAssignedClassIds: [] });
      }

      return { allowed: false, reasonFa: msg };
    },
    [session, logSecurityEvent]
  );

  const authGuardContext = useMemo<AuthGuardContext>(
    () => ({
      session,
      teacherAssignedClassIds,
      panicModeState,
      onDestructiveAttempt: handleDestructiveAttempt,
    }),
    [session, teacherAssignedClassIds, panicModeState, handleDestructiveAttempt]
  );

  useEffect(() => {
    sharedRepository.setAuthContext(authGuardContext);
  }, [authGuardContext]);

  const isActiveSchoolPanicLocked = useMemo(
    () => isSchoolUnderPanicLock(panicModeState, resolvedSchoolId),
    [panicModeState, resolvedSchoolId]
  );

  const baseValue = useMemo<DataBaseContextValue>(
    () => ({
      manifests,
      dataset,
      setDataset,
      backendMode,
      setBackendMode,
      isOnline,
      darkMode,
      setDarkMode,
      realSession,
      setRealSession,
      trainingSandboxEnabled,
      setTrainingSandboxEnabledState,
      impersonation,
      setImpersonation,
      complexSelectedSchoolId,
      setComplexSelectedSchoolId,
      searchFocusTarget,
      setSearchFocusTarget,
      panicModeState,
      setPanicModeState,
      vaultMeta,
      setVaultMeta,
      dailyRollingSnapshots,
      setDailyRollingSnapshots,
      softDeletedItems,
      setSoftDeletedItems,
      lastUndoSnapshot,
      setLastUndoSnapshot,
      antiWipeAlertFa,
      setAntiWipeAlertFa,
      isTrainingSandbox,
      session,
      allSchools,
      schools,
      visibleSchoolIdSet,
      activeRole,
      roleDef,
      resolvedSchoolId,
      activeSchool,
      globalSystemConfig,
      defaultWorkdayJalali,
      isParentOrStudent,
      linkedStudent,
      linkedTeacher,
      teacherAssignedClassIds,
      authGuardContext,
      isActiveSchoolPanicLocked,
      refreshSoftDeletedItems,
      logSecurityEvent,
      appendAudit,
    }),
    [
      manifests,
      dataset,
      backendMode,
      isOnline,
      darkMode,
      realSession,
      trainingSandboxEnabled,
      impersonation,
      complexSelectedSchoolId,
      searchFocusTarget,
      panicModeState,
      vaultMeta,
      dailyRollingSnapshots,
      softDeletedItems,
      lastUndoSnapshot,
      antiWipeAlertFa,
      isTrainingSandbox,
      session,
      allSchools,
      schools,
      visibleSchoolIdSet,
      activeRole,
      roleDef,
      resolvedSchoolId,
      activeSchool,
      globalSystemConfig,
      defaultWorkdayJalali,
      isParentOrStudent,
      linkedStudent,
      linkedTeacher,
      teacherAssignedClassIds,
      authGuardContext,
      isActiveSchoolPanicLocked,
      refreshSoftDeletedItems,
      logSecurityEvent,
      appendAudit,
    ]
  );

  // Brief RTL loader ONLY when database is completely empty and lazy seed chunk is being fetched
  if (!bootFinished && dataset.schools.length === 0) {
    return (
      <div
        dir="rtl"
        className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 px-4"
      >
        <div className="flex flex-col items-center gap-3 max-w-sm text-center">
          <div className="h-9 w-9 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm font-semibold">در حال آماده‌سازی داده‌های سامانه...</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            بارگذاری اولیه پایگاه داده محلی مدارس گلستان راه روشن
          </p>
        </div>
      </div>
    );
  }

  return <DataBaseContext.Provider value={baseValue}>{children}</DataBaseContext.Provider>;
};

export function useDataBase(): DataBaseContextValue {
  const ctx = useContext(DataBaseContext);
  if (!ctx) {
    throw new Error('useDataBase must be used inside DataBaseProvider');
  }
  return ctx;
}
