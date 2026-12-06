// System Data Slice — Auth, Training Sandbox, Theme, Branding, Plugins, Super Admin Governance, Security Audit, Panic Mode, Data Vault & Recycle Bin
import React, { createContext, useCallback, useContext, useMemo } from 'react';
import {
  getTodayJalali,
} from '../../../lib/jalali';
import type {
  AuthSession,
  BackupPayload,
  RoleId,
  School,
  SchoolBrandingConfig,
  SchoolPluginState,
  SecurityAuditEventType,
  SecurityAuditLogEntry,
  Student,
  Teacher,
  UserAppearancePreference,
  GlobalSystemConfig,
  ImpersonationState,
  LoginBackgroundConfig,
  ManagedAdminAccount,
  RoleGovernanceConfig,
  SuperAdminAuditEntry,
  RecoverySnapshotRecord,
  SelectiveResetModuleKey,
  CollectionName,
  DailyRollingSnapshot,
  MigrationBundleScope,
  MigrationBundleVerificationResult,
  MigrationVaultMeta,
  PanicModeScope,
  PanicModeState,
  ReferentialIntegrityReport,
  SealedMigrationBundle,
  SoftDeletedRecordEntry,
} from '../../../types/domain';
import {
  applyGranularBundleToDataset,
  buildDailyRollingSnapshot,
  createSealedMigrationBundle,
  DEFAULT_PANIC_MODE_STATE,
  isSchoolUnderPanicLock,
  runReferentialIntegrityCheck,
  verifyAndPreviewMigrationBundle,
} from '../../security/DataIntegrityGuard';
import {
  CURRENT_SCHEMA_VERSION,
  runChunkedMigration,
  type ChunkedMigrationResult,
  type MigrationProgressState,
} from '../../storage/MigrationEngine';
import {
  getSelectiveResetModuleMeta,
  parseModuleSnapshot,
  serializeModuleSnapshot,
} from '../../settings/recoveryHelpers';
import {
  authenticateUserAsync,
  ensureManagedAdminAccountHashed,
  saveStoredSession,
  updateUserPasswordAsync,
  verifyUserPasswordAsync,
  type LoginAttemptInput,
  type LoginResult,
} from '../../auth/authService';
import {
  authorizeBackupOperation,
  authorizeMutation,
} from '../../auth/policy';
import {
  ROLE_DEFINITIONS,
  type RoleDefinition,
} from '../../auth/rbac';
import {
  syncBrowserFaviconAndTitle,
} from '../../branding/BrandLogo';
import {
  hashPasswordSync,
} from '../../security/cryptoService';
import {
  generateUUID,
  sanitizeText,
  sanitizeUrl,
  validateNonPersianUsername,
  validateStrongPassword,
} from '../../security/sanitize';
import {
  deleteMediaBlob,
} from '../mediaBlobStore';
import {
  buildPluginRuntimeStatuses,
  createPluginStateTransition,
  type CollectionCountMap,
} from '../../plugins/pluginHelpers';
import type {
  PluginManifest,
  PluginRuntimeStatus,
} from '../../plugins/types';
import {
  buildDefaultRoleGovernanceConfigs,
  clampLoginBackgroundConfig,
  GLOBAL_TENANT_ID,
} from '../../super-admin/superAdminHelpers';
import {
  ALL_COLLECTIONS,
  productionRepository,
  sharedRepository,
} from '../LocalIndexedDBAdapter';
import type {
  StorageBackendMode,
} from '../repository';
import {
  type SeedDataset,
} from '../seedConstants';
import {
  trainingSandboxRepository,
} from '../../training-sandbox/TrainingSandboxRepository';
import {
  buildTrainingSandboxSession,
  saveTrainingSandboxSession,
  TRAINING_SANDBOX_SCHOOL_ID,
} from '../../training-sandbox/trainingSandboxConstants';
import type { MutationResult } from './types';
import { useDataBase, buildActiveViewDataset } from './sliceBase';


export interface SystemDataSliceValue {
  backendMode: StorageBackendMode;
  isOnline: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkModeDirect: (enabled: boolean) => void;
  changeOwnLocalPassword: (currentPassword: string, newPassword: string) => Promise<MutationResult>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<MutationResult>;
  session: AuthSession | null;
  realSession: AuthSession | null;
  impersonation: ImpersonationState | null;
  startImpersonation: (target: Omit<ImpersonationState, 'startedAt'>) => MutationResult;
  stopImpersonation: () => void;
  login: (input: LoginAttemptInput) => Promise<LoginResult>;
  logout: () => void;
  activeRole: RoleId;
  roleDef: RoleDefinition;
  managedAdminAccounts: ManagedAdminAccount[];
  roleGovernanceConfigs: RoleGovernanceConfig[];
  globalSystemConfig: GlobalSystemConfig;
  superAdminAuditLogs: SuperAdminAuditEntry[];
  securityAuditLogs: SecurityAuditLogEntry[];
  logSecurityEvent: (params: {
    eventType: SecurityAuditEventType;
    schoolId?: string;
    complexId?: string;
    username: string;
    displayName?: string;
    role?: RoleId;
    detailsFa: string;
  }) => void;
  updateSystemLogo: (logoDataUrl: string | undefined, fileName?: string) => MutationResult;
  pluginStates: SchoolPluginState[];
  collectionCounts: CollectionCountMap;
  userAppearancePref: UserAppearancePreference | null;
  schoolBrandingConfig: SchoolBrandingConfig | null;
  schoolBrandingConfigs: SchoolBrandingConfig[];
  allManifests: PluginManifest[];
  pluginStatuses: PluginRuntimeStatus[];
  isPluginEnabled: (pluginId: string) => boolean;
  getPluginStatusesForSchool: (schoolId: string) => PluginRuntimeStatus[];
  updatePluginState: (
    pluginId: string,
    action: 'enable' | 'disable' | 'uninstall' | 'install',
    applyToAllSchools?: boolean
  ) => Promise<MutationResult>;
  updatePluginStateForSchool: (
    schoolId: string,
    pluginId: string,
    action: 'enable' | 'disable' | 'uninstall' | 'install',
    applyToAllSchools?: boolean
  ) => Promise<MutationResult>;
  saveUserAppearancePreference: (pref: UserAppearancePreference) => MutationResult;
  saveSchoolBrandingConfig: (
    config: SchoolBrandingConfig,
    applyToAllSchools?: boolean
  ) => Promise<MutationResult>;
  saveSchoolPrintBranding: (input: {
    schoolId: string;
    schoolDisplayName: string;
    printSubtitle: string;
    logoDataUrl?: string | null;
    isArchivedYear?: boolean;
  }) => Promise<MutationResult & { config?: SchoolBrandingConfig }>;
  saveRoleGovernanceConfig: (config: RoleGovernanceConfig) => MutationResult;
  resetAllRoleGovernanceConfigs: () => MutationResult;
  updateGlobalLabels: (labels: Record<string, string>) => MutationResult;
  resetGlobalLabels: () => MutationResult;
  updateLoginBackgroundConfig: (config: LoginBackgroundConfig) => MutationResult;
  upsertManagedAdminAccount: (account: ManagedAdminAccount) => MutationResult;
  deleteManagedAdminAccount: (accountId: string) => MutationResult;
  toggleManagedAdminAccountActive: (accountId: string) => MutationResult;
  recoverySnapshots: RecoverySnapshotRecord[];
  createRecoverySnapshot: (
    moduleKey: SelectiveResetModuleKey | 'full_school',
    reasonFa: string
  ) => Promise<MutationResult & { snapshot?: RecoverySnapshotRecord }>;
  executeSelectiveSafeReset: (
    moduleKey: SelectiveResetModuleKey,
    reasonFa?: string
  ) => Promise<MutationResult & { snapshot?: RecoverySnapshotRecord; clearedCount?: number }>;
  restoreRecoverySnapshot: (snapshotId: string) => Promise<MutationResult>;
  exportSingleSchoolBackup: () => Promise<BackupPayload>;
  exportComplexBackup: () => Promise<BackupPayload>;
  restoreBackup: (payload: BackupPayload) => Promise<void>;
  resetAllData: () => Promise<void>;
  verifyCurrentUserPassword: (candidatePassword: string) => Promise<boolean>;
  panicModeState: PanicModeState;
  isActiveSchoolPanicLocked: boolean;
  antiWipeAlertFa: string | null;
  clearAntiWipeAlert: () => void;
  activatePanicMode: (
    scope: PanicModeScope,
    schoolIds: string[],
    reasonFa: string
  ) => Promise<MutationResult>;
  deactivatePanicMode: (passwordPlain: string, confirmPhrase: string) => Promise<MutationResult>;
  vaultMeta: MigrationVaultMeta;
  dailyRollingSnapshots: DailyRollingSnapshot[];
  lastUndoSnapshot: DailyRollingSnapshot | null;
  softDeletedItems: SoftDeletedRecordEntry[];
  refreshSoftDeletedItems: () => Promise<void>;
  restoreSoftDeletedRecord: (
    collection: CollectionName,
    schoolId: string,
    id: string
  ) => Promise<MutationResult>;
  runVaultChunkedMigration: (
    onProgress?: (progress: MigrationProgressState) => void,
    simulateError?: boolean
  ) => Promise<ChunkedMigrationResult>;
  runDataIntegrityCheck: (schoolId?: string) => ReferentialIntegrityReport;
  exportPhase10MigrationBundle: (
    scope: MigrationBundleScope,
    schoolId?: string,
    academicYearId?: string
  ) => Promise<SealedMigrationBundle>;
  verifyMigrationBundleFile: (rawJson: string) => Promise<MigrationBundleVerificationResult>;
  executeGranularBundleRestore: (
    bundle: SealedMigrationBundle,
    passwordPlain: string,
    confirmPhrase: string
  ) => Promise<MutationResult & { undoSnapshot?: DailyRollingSnapshot }>;
  undoLastBundleRestore: () => Promise<MutationResult>;
  createDailyRollingSnapshotNow: (
    labelFa?: string
  ) => Promise<MutationResult & { snapshot?: DailyRollingSnapshot }>;
  restoreDailyRollingSnapshot: (
    snapshotId: string,
    passwordPlain: string,
    confirmPhrase: string
  ) => Promise<MutationResult>;
  isTrainingSandbox: boolean;
  trainingSandboxEnabled: boolean;
  setTrainingSandboxEnabled: (enabled: boolean) => Promise<MutationResult>;
  enterTrainingSandbox: (role: RoleId) => Promise<MutationResult>;
  switchTrainingSandboxRole: (role: RoleId) => void;
  resetTrainingSandboxData: () => Promise<MutationResult>;
  exitTrainingSandbox: () => void;
}

const SystemDataContext = createContext<SystemDataSliceValue | null>(null);

export const SystemDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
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
    setComplexSelectedSchoolId,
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
    activeRole,
    roleDef,
    resolvedSchoolId,
    activeSchool,
    globalSystemConfig,
    teacherAssignedClassIds,
    authGuardContext,
    isActiveSchoolPanicLocked,
    refreshSoftDeletedItems,
    logSecurityEvent,
    appendAudit,
  } = useDataBase();


  const managedAdminAccounts = dataset.managed_admin_accounts;

  const roleGovernanceConfigs = useMemo(() => {
    return dataset.role_governance_configs.length > 0
      ? dataset.role_governance_configs
      : buildDefaultRoleGovernanceConfigs(manifests);
  }, [dataset.role_governance_configs, manifests]);

  const superAdminAuditLogs = useMemo(() => {
    const seen = new Set<string>();
    const unique: SuperAdminAuditEntry[] = [];
    for (const item of dataset.super_admin_audit_logs) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        unique.push(item);
      }
    }
    return unique.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
  }, [dataset.super_admin_audit_logs]);

  const clearAntiWipeAlert = useCallback(() => {
    setAntiWipeAlertFa(null);
  }, []);

  const securityAuditLogs = useMemo<SecurityAuditLogEntry[]>(() => {
    if (!session) return [];
    const list = dataset.security_audit_logs ?? [];
    const sorted = [...list].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    if (session.role === 'super_admin') {
      return sorted;
    }
    if (session.role === 'principal') {
      return sorted.filter((entry) => entry.schoolId === resolvedSchoolId);
    }
    return [];
  }, [dataset.security_audit_logs, session, resolvedSchoolId]);

  const login = useCallback(
    async (input: LoginAttemptInput): Promise<LoginResult> => {
      if (sharedRepository.isSandboxMode()) {
        saveTrainingSandboxSession(null);
        sharedRepository.setSandboxMode(false);
      }
      const result = await authenticateUserAsync(
        input,
        dataset.schools,
        dataset.students,
        dataset.teachers,
        dataset.managed_admin_accounts
      );
      if (result.ok && result.session) {
        saveTrainingSandboxSession(null);
        saveStoredSession(result.session);
        setRealSession(result.session);
        setImpersonation(null);
        setComplexSelectedSchoolId(result.session.schoolId);
        // Immediately sync repository guard before any subsequent UI interaction
        const teacherObj = result.session.linkedTeacherId
          ? dataset.teachers.find((t) => t.id === result.session?.linkedTeacherId)
          : undefined;
        sharedRepository.setAuthContext({
          session: result.session,
          teacherAssignedClassIds: teacherObj?.assignedClassIds ?? [],
        });
        logSecurityEvent({
          eventType: 'login_success',
          schoolId: result.session.schoolId,
          complexId: result.session.complexId,
          username: result.session.username,
          displayName: result.session.displayName,
          role: result.session.role,
          detailsFa: `ورود موفق کاربر «${result.session.displayName}» (${ROLE_DEFINITIONS[result.session.role].labelFa})`,
        });
      } else {
        logSecurityEvent({
          eventType: result.lockedNow ? 'account_locked' : 'login_failed',
          schoolId:
            input.selectedScope && input.selectedScope !== 'complex'
              ? input.selectedScope
              : GLOBAL_TENANT_ID,
          username: input.username.trim() || 'empty',
          detailsFa:
            result.errorFa ??
            (result.lockedNow
              ? 'قفل موقت حساب به دلیل ۵ بار خطای متوالی ورود'
              : 'تلاش ناموفق برای ورود به سامانه'),
        });
      }
      return result;
    },
    [dataset.schools, dataset.students, dataset.teachers, dataset.managed_admin_accounts, logSecurityEvent]
  );

  const exitTrainingSandbox = useCallback(() => {
    saveTrainingSandboxSession(null);
    sharedRepository.setSandboxMode(false);
    setRealSession(null);
    setImpersonation(null);
    setSearchFocusTarget(null);
    productionRepository.setAuthContext({ session: null, teacherAssignedClassIds: [] });
    const prodSnap = productionRepository.getSyncSnapshot();
    if (prodSnap.schools.length === 0) {
      void productionRepository.init().then((mode) => {
        setBackendMode(mode);
        const hydrated = productionRepository.getSyncSnapshot();
        setDataset(buildActiveViewDataset(hydrated));
        setTrainingSandboxEnabledState(
          Boolean(hydrated.global_system_configs[0]?.trainingSandboxEnabled)
        );
      });
    }
    setDataset(buildActiveViewDataset(prodSnap));
    setBackendMode(productionRepository.backendMode);
    setPanicModeState(productionRepository.getPanicModeState());
    setVaultMeta(productionRepository.getVaultMeta());
    setDailyRollingSnapshots(productionRepository.getDailyRollingSnapshots());
    setTrainingSandboxEnabledState(
      Boolean(prodSnap.global_system_configs[0]?.trainingSandboxEnabled)
    );
    void productionRepository.getSoftDeletedItems().then(setSoftDeletedItems).catch(() => {});
  }, []);

  const enterTrainingSandbox = useCallback(
    async (role: RoleId): Promise<MutationResult> => {
      const prodAllowed = Boolean(
        productionRepository.getSyncSnapshot().global_system_configs[0]?.trainingSandboxEnabled
      );
      if (!prodAllowed) {
        return {
          ok: false,
          errorFa: 'محیط آموزشی در حال حاضر توسط راهبر ارشد غیرفعال است.',
        };
      }
      // Switch active repository to 100% isolated sessionStorage sandbox (zero access to production)
      sharedRepository.setSandboxMode(true);
      await trainingSandboxRepository.init();
      const sandboxSession = buildTrainingSandboxSession(role);
      saveTrainingSandboxSession(sandboxSession);
      const snap = trainingSandboxRepository.getSyncSnapshot();
      const teacherObj = sandboxSession.linkedTeacherId
        ? snap.teachers.find((t) => t.id === sandboxSession.linkedTeacherId)
        : undefined;
      trainingSandboxRepository.setAuthContext({
        session: sandboxSession,
        teacherAssignedClassIds: teacherObj?.assignedClassIds ?? [],
      });
      setImpersonation(null);
      setSearchFocusTarget(null);
      setRealSession(sandboxSession);
      setComplexSelectedSchoolId(TRAINING_SANDBOX_SCHOOL_ID);
      setDataset(buildActiveViewDataset(snap));
      setBackendMode(trainingSandboxRepository.backendMode);
      setPanicModeState(trainingSandboxRepository.getPanicModeState());
      setVaultMeta(trainingSandboxRepository.getVaultMeta());
      setDailyRollingSnapshots(trainingSandboxRepository.getDailyRollingSnapshots());
      const deleted = await trainingSandboxRepository.getSoftDeletedItems();
      setSoftDeletedItems(deleted);
      return { ok: true };
    },
    []
  );

  const switchTrainingSandboxRole = useCallback(
    (role: RoleId) => {
      if (!realSession?.isTrainingSandbox || !sharedRepository.isSandboxMode()) return;
      const nextSession = buildTrainingSandboxSession(role);
      saveTrainingSandboxSession(nextSession);
      const snap = trainingSandboxRepository.getSyncSnapshot();
      const teacherObj = nextSession.linkedTeacherId
        ? snap.teachers.find((t) => t.id === nextSession.linkedTeacherId)
        : undefined;
      trainingSandboxRepository.setAuthContext({
        session: nextSession,
        teacherAssignedClassIds: teacherObj?.assignedClassIds ?? [],
      });
      setImpersonation(null);
      setRealSession(nextSession);
      setComplexSelectedSchoolId(TRAINING_SANDBOX_SCHOOL_ID);
    },
    [realSession]
  );

  const resetTrainingSandboxData = useCallback(async (): Promise<MutationResult> => {
    if (!realSession?.isTrainingSandbox || !sharedRepository.isSandboxMode()) {
      return { ok: false, errorFa: 'این عملیات فقط در محیط آموزشی ایزوله قابل اجرا است.' };
    }
    await trainingSandboxRepository.resetToSeed();
    const snap = trainingSandboxRepository.getSyncSnapshot();
    setDataset(buildActiveViewDataset(snap));
    setPanicModeState(trainingSandboxRepository.getPanicModeState());
    const deleted = await trainingSandboxRepository.getSoftDeletedItems();
    setSoftDeletedItems(deleted);
    return { ok: true };
  }, [realSession]);

  const setTrainingSandboxEnabled = useCallback(
    async (enabled: boolean): Promise<MutationResult> => {
      if (
        realSession?.isTrainingSandbox ||
        sharedRepository.isSandboxMode() ||
        !realSession ||
        realSession.role !== 'super_admin'
      ) {
        return {
          ok: false,
          errorFa: 'تغییر وضعیت حالت آموزش صرفاً توسط راهبر ارشد در محیط واقعی مجاز است.',
        };
      }
      const nowIso = new Date().toISOString();
      const todayJalali = getTodayJalali();
      const existing = productionRepository.getSyncSnapshot().global_system_configs[0] ?? globalSystemConfig;
      const updatedConfig: GlobalSystemConfig = {
        ...existing,
        id: existing.id || 'global-system-config',
        schoolId: GLOBAL_TENANT_ID,
        trainingSandboxEnabled: enabled,
        trainingSandboxUpdatedAt: todayJalali,
        trainingSandboxUpdatedByName: realSession.displayName,
        updatedBy: realSession.userId,
        updatedByName: realSession.displayName,
        updatedAt: nowIso,
      };
      try {
        await productionRepository.putItem('global_system_configs', updatedConfig);
        setTrainingSandboxEnabledState(enabled);
        setDataset(buildActiveViewDataset(productionRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: enabled ? 'training_sandbox_enabled' : 'training_sandbox_disabled',
          schoolId: GLOBAL_TENANT_ID,
          complexId: realSession.complexId ?? 'complex-1',
          username: realSession.username,
          displayName: realSession.displayName,
          role: realSession.role,
          detailsFa: enabled
            ? 'فعال‌سازی حالت آموزش (محیط تمرینی ایزوله در صفحه ورود) توسط راهبر ارشد سامانه'
            : 'غیرفعال‌سازی حالت آموزش (محیط تمرینی ایزوله در صفحه ورود) توسط راهبر ارشد سامانه',
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ذخیره وضعیت حالت آموزش.',
        };
      }
    },
    [realSession, globalSystemConfig, logSecurityEvent]
  );

  const logout = useCallback(() => {
    if (realSession?.isTrainingSandbox || sharedRepository.isSandboxMode()) {
      exitTrainingSandbox();
      return;
    }
    saveStoredSession(null);
    setRealSession(null);
    setImpersonation(null);
    setSearchFocusTarget(null);
    sharedRepository.setAuthContext({ session: null, teacherAssignedClassIds: [] });
  }, [realSession, exitTrainingSandbox]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const setDarkModeDirect = useCallback((enabled: boolean) => {
    setDarkMode(enabled);
  }, []);

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<MutationResult> => {
      const targetSession = realSession ?? session;
      if (!targetSession) return { ok: false, errorFa: 'لطفاً ابتدا وارد حساب کاربری شوید.' };
      const res = await updateUserPasswordAsync({
        userId: targetSession.userId,
        currentPassword,
        newPassword,
        schools: dataset.schools,
        students: dataset.students,
        teachers: dataset.teachers,
        managedAdminAccounts: dataset.managed_admin_accounts,
      });
      if (!res.ok || !res.passwordHash || !res.passwordSalt) {
        return { ok: false, errorFa: res.errorFa ?? 'تغییر رمز عبور ناموفق بود.' };
      }

      const nowIso = new Date().toISOString();
      // Persist updated PBKDF2 hash directly onto the backing user record & clear mustChangePassword
      const adminIdx = dataset.managed_admin_accounts.findIndex(
        (a) => a.id === targetSession.userId
      );
      if (adminIdx >= 0) {
        const updatedAdmin: ManagedAdminAccount = {
          ...dataset.managed_admin_accounts[adminIdx],
          passwordHash: res.passwordHash,
          passwordSalt: res.passwordSalt,
          mustChangePassword: false,
          updatedAt: nowIso,
        };
        delete updatedAdmin.password;
        setDataset((prev) => ({
          ...prev,
          managed_admin_accounts: prev.managed_admin_accounts.map((a) =>
            a.id === updatedAdmin.id ? updatedAdmin : a
          ),
        }));
        void sharedRepository.putItem('managed_admin_accounts', updatedAdmin).catch(() => {});
      } else if (targetSession.role === 'teacher' && targetSession.linkedTeacherId) {
        const teacherObj = dataset.teachers.find((t) => t.id === targetSession.linkedTeacherId);
        if (teacherObj) {
          const updatedTeacher: Teacher = {
            ...teacherObj,
            passwordHash: res.passwordHash,
            passwordSalt: res.passwordSalt,
            mustChangePassword: false,
          };
          setDataset((prev) => ({
            ...prev,
            teachers: prev.teachers.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t)),
          }));
          void sharedRepository.putItem('teachers', updatedTeacher).catch(() => {});
        }
      } else if (
        (targetSession.role === 'student' || targetSession.role === 'parent') &&
        targetSession.linkedStudentId
      ) {
        const stObj = dataset.students.find((s) => s.id === targetSession.linkedStudentId);
        if (stObj) {
          const updatedStudent: Student =
            targetSession.role === 'student'
              ? {
                  ...stObj,
                  studentPasswordHash: res.passwordHash,
                  studentPasswordSalt: res.passwordSalt,
                  studentMustChangePassword: false,
                }
              : {
                  ...stObj,
                  parentPasswordHash: res.passwordHash,
                  parentPasswordSalt: res.passwordSalt,
                  parentMustChangePassword: false,
                };
          delete updatedStudent.studentPassword;
          delete updatedStudent.parentPassword;
          setDataset((prev) => ({
            ...prev,
            students: prev.students.map((s) => (s.id === updatedStudent.id ? updatedStudent : s)),
          }));
          void sharedRepository.putItem('students', updatedStudent).catch(() => {});
        }
      }

      if (targetSession.mustChangePassword) {
        const clearedSession: AuthSession = {
          ...targetSession,
          mustChangePassword: false,
        };
        saveStoredSession(clearedSession);
        setRealSession(clearedSession);
      }

      logSecurityEvent({
        eventType: 'password_changed',
        schoolId: targetSession.schoolId,
        complexId: targetSession.complexId,
        username: targetSession.username,
        displayName: targetSession.displayName,
        role: targetSession.role,
        detailsFa: `تغییر امن رمز عبور حساب کاربری «${targetSession.displayName}»`,
      });
      return { ok: true };
    },
    [
      realSession,
      session,
      dataset.schools,
      dataset.students,
      dataset.teachers,
      dataset.managed_admin_accounts,
      logSecurityEvent,
    ]
  );

  const changeOwnLocalPassword = changeOwnPassword;

  const userAppearancePref = useMemo<UserAppearancePreference | null>(() => {
    if (!session) return null;
    return (
      dataset.user_appearance_prefs.find(
        (p) => p.schoolId === resolvedSchoolId && p.userId === session.userId
      ) ?? null
    );
  }, [dataset.user_appearance_prefs, resolvedSchoolId, session]);

  const schoolBrandingConfig = useMemo<SchoolBrandingConfig | null>(() => {
    return (
      dataset.school_branding_configs.find((c) => c.schoolId === resolvedSchoolId) ?? null
    );
  }, [dataset.school_branding_configs, resolvedSchoolId]);

  const schoolBrandingConfigs = useMemo<SchoolBrandingConfig[]>(() => {
    if (!session) return [];
    if (activeRole === 'super_admin') {
      return dataset.school_branding_configs;
    }
    if (activeRole === 'complex_admin') {
      const allowedIds = new Set(schools.map((s) => s.id));
      return dataset.school_branding_configs.filter((c) => allowedIds.has(c.schoolId));
    }
    // Strictly isolated to current schoolId for principal and all other roles
    return dataset.school_branding_configs.filter((c) => c.schoolId === resolvedSchoolId);
  }, [activeRole, dataset.school_branding_configs, resolvedSchoolId, schools, session]);

  const pluginStates = useMemo(
    () => dataset.school_plugin_states.filter((p) => p.schoolId === resolvedSchoolId),
    [dataset.school_plugin_states, resolvedSchoolId]
  );

  const collectionCounts = useMemo<CollectionCountMap>(() => {
    const counts: CollectionCountMap = {};
    for (const col of ALL_COLLECTIONS) {
      if (col === 'mock_exams') {
        counts[col] = dataset.mock_exams.filter(
          (item) => item.schoolId === resolvedSchoolId || item.scope === 'complex'
        ).length;
      } else {
        counts[col] = dataset[col].filter((item) => item.schoolId === resolvedSchoolId).length;
      }
    }
    return counts;
  }, [dataset, resolvedSchoolId]);

  const pluginStatuses = useMemo(
    () => buildPluginRuntimeStatuses(manifests, pluginStates, collectionCounts),
    [manifests, pluginStates, collectionCounts]
  );

  const isPluginEnabled = useCallback(
    (pluginId: string): boolean => {
      const status = pluginStatuses.find((p) => p.manifest.id === pluginId);
      return status ? status.installed && status.enabled : false;
    },
    [pluginStatuses]
  );

  const getPluginStatusesForSchool = useCallback(
    (schoolId: string): PluginRuntimeStatus[] => {
      const targetStates = dataset.school_plugin_states.filter((p) => p.schoolId === schoolId);
      const targetCounts: CollectionCountMap = {};
      for (const col of ALL_COLLECTIONS) {
        if (col === 'mock_exams') {
          targetCounts[col] = dataset.mock_exams.filter(
            (item) => item.schoolId === schoolId || item.scope === 'complex'
          ).length;
        } else {
          targetCounts[col] = dataset[col].filter((item) => item.schoolId === schoolId).length;
        }
      }
      return buildPluginRuntimeStatuses(manifests, targetStates, targetCounts);
    },
    [dataset, manifests]
  );

  const updatePluginStateForSchool = useCallback(
    async (
      schoolId: string,
      pluginId: string,
      action: 'enable' | 'disable' | 'uninstall' | 'install',
      applyToAllSchools = false
    ): Promise<MutationResult> => {
      if (activeRole !== 'super_admin' || !roleDef.canManageAddons) {
        return {
          ok: false,
          errorFa: 'مدیریت، نصب و تغییر وضعیت بسته‌های الحاقی منحصراً در اختیار راهبر ارشد سامانه است.',
        };
      }

      const targetSchoolIds =
        applyToAllSchools && roleDef.canBatchManageAllSchoolsAddons
          ? allSchools.map((s) => s.id)
          : [schoolId];

      for (const sid of targetSchoolIds) {
        const decision = authorizeMutation(authGuardContext, 'school_plugin_states', 'write', {
          schoolId: sid,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      const transitions = targetSchoolIds.map((sid) =>
        createPluginStateTransition({
          schoolId: sid,
          pluginId,
          action,
          updatedBy: session?.displayName ?? roleDef.labelFa,
        })
      );

      // Optimistic state update (NON-DESTRUCTIVE: only updates school_plugin_states!)
      setDataset((prev) => {
        const nextStates = [...prev.school_plugin_states];
        for (const tr of transitions) {
          const idx = nextStates.findIndex((s) => s.id === tr.id);
          if (idx >= 0) nextStates[idx] = tr;
          else nextStates.push(tr);
        }
        return { ...prev, school_plugin_states: nextStates };
      });

      await sharedRepository.putMany('school_plugin_states', transitions);

      const actionLabelFa =
        action === 'enable'
          ? 'فعال‌سازی'
          : action === 'disable'
            ? 'غیرفعال‌سازی'
            : action === 'install'
              ? 'نصب'
              : 'حذف نمایشی (با حفظ داده‌ها)';
      const manifestName = manifests.find((m) => m.id === pluginId)?.nameFa ?? pluginId;
      const scopeName = applyToAllSchools
        ? 'تمامی مدارس مجموعه'
        : (allSchools.find((s) => s.id === schoolId)?.name ?? schoolId);

      logSecurityEvent({
        eventType: 'plugin_toggled',
        schoolId: applyToAllSchools ? GLOBAL_TENANT_ID : schoolId,
        username: session?.username ?? 'super_admin',
        displayName: session?.displayName,
        role: activeRole,
        detailsFa: `${actionLabelFa} بسته «${manifestName}» برای ${scopeName}`,
      });

      return { ok: true };
    },
    [activeRole, roleDef, allSchools, authGuardContext, session, manifests, logSecurityEvent]
  );

  const updatePluginState = useCallback(
    async (
      pluginId: string,
      action: 'enable' | 'disable' | 'uninstall' | 'install',
      applyToAllSchools = false
    ): Promise<MutationResult> => {
      return updatePluginStateForSchool(resolvedSchoolId, pluginId, action, applyToAllSchools);
    },
    [resolvedSchoolId, updatePluginStateForSchool]
  );

  const saveUserAppearancePreference = useCallback(
    (pref: UserAppearancePreference): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً ابتدا وارد سامانه شوید.' };
      const normalized: UserAppearancePreference = {
        ...pref,
        id: `${resolvedSchoolId}:uap:${session.userId}`,
        schoolId: resolvedSchoolId,
        userId: session.userId,
        updatedAt: new Date().toISOString(),
      };
      const dec = authorizeMutation(authGuardContext, 'user_appearance_prefs', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!dec.allowed) return { ok: false, errorFa: dec.reasonFa };

      setDataset((prev) => {
        const exists = prev.user_appearance_prefs.some((p) => p.id === normalized.id);
        return {
          ...prev,
          user_appearance_prefs: exists
            ? prev.user_appearance_prefs.map((p) => (p.id === normalized.id ? normalized : p))
            : [...prev.user_appearance_prefs, normalized],
        };
      });
      void sharedRepository.putItem('user_appearance_prefs', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, session]
  );

  const saveSchoolBrandingConfig = useCallback(
    async (
      config: SchoolBrandingConfig,
      applyToAllSchools = false
    ): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'لطفاً ابتدا وارد سامانه شوید.' };
      const targetSchoolIds =
        applyToAllSchools && roleDef.canBatchManageAllSchoolsAddons
          ? schools.map((s) => s.id)
          : [resolvedSchoolId];

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const nowIso = new Date().toISOString();
      const nextItems: SchoolBrandingConfig[] = targetSchoolIds.map((sid) => {
        const existing = dataset.school_branding_configs.find((c) => c.schoolId === sid);
        const schoolRec = dataset.schools.find((s) => s.id === sid);
        const id = existing && uuidRegex.test(existing.id) ? existing.id : generateUUID();
        const createdAtIso = existing?.createdAtIso ?? existing?.updatedAt ?? nowIso;
        return {
          ...existing,
          ...config,
          id,
          complexId: schoolRec?.complexId ?? existing?.complexId ?? 'complex-1',
          schoolId: sid,
          // When cloning across multiple schools, keep each school's own display name & logo unless explicitly set for single school
          schoolDisplayName:
            applyToAllSchools && sid !== resolvedSchoolId
              ? existing?.schoolDisplayName
              : config.schoolDisplayName,
          logoDataUrl:
            applyToAllSchools && sid !== resolvedSchoolId
              ? existing?.logoDataUrl
              : config.logoDataUrl ?? existing?.logoDataUrl,
          updatedByName: session.displayName,
          updatedByRole: activeRole,
          updatedAt: nowIso,
          createdAtIso,
          updatedAtIso: nowIso,
        };
      });

      for (const item of nextItems) {
        const dec = authorizeMutation(authGuardContext, 'school_branding_configs', 'write', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!dec.allowed) return { ok: false, errorFa: dec.reasonFa };
      }

      const updatedSchoolIds = new Set(nextItems.map((i) => i.schoolId));
      setDataset((prev) => {
        const kept = prev.school_branding_configs.filter((c) => !updatedSchoolIds.has(c.schoolId));
        return {
          ...prev,
          school_branding_configs: [...kept, ...nextItems],
        };
      });

      await sharedRepository.putMany('school_branding_configs', nextItems).catch(() => {});
      return { ok: true };
    },
    [
      activeRole,
      authGuardContext,
      dataset.school_branding_configs,
      dataset.schools,
      resolvedSchoolId,
      roleDef.canBatchManageAllSchoolsAddons,
      schools,
      session,
    ]
  );

  const saveSchoolPrintBranding = useCallback(
    async (input: {
      schoolId: string;
      schoolDisplayName: string;
      printSubtitle: string;
      logoDataUrl?: string | null;
      isArchivedYear?: boolean;
    }): Promise<MutationResult & { config?: SchoolBrandingConfig }> => {
      if (!session) return { ok: false, errorFa: 'لطفاً ابتدا وارد سامانه شوید.' };

      if (input.isArchivedYear) {
        return {
          ok: false,
          errorFa: 'در حالت مشاهده سال تحصیلی آرشیو، امکان ویرایش لوگو و سربرگ چاپی مدرسه وجود ندارد.',
        };
      }

      // Strict RBAC & multi-tenant schoolId isolation
      const targetSchoolId = input.schoolId.trim();
      if (activeRole === 'principal') {
        if (targetSchoolId !== session.schoolId) {
          return {
            ok: false,
            errorFa:
              'تخلف ایزوله‌سازی مدرسه: مدیر مدرسه فقط مجاز به مشاهده و ویرایش لوگو و سربرگ مدرسه خود است.',
          };
        }
      } else if (activeRole === 'complex_admin') {
        if (!schools.some((s) => s.id === targetSchoolId)) {
          return {
            ok: false,
            errorFa: 'شما فقط مجاز به مدیریت مدارس زیرمجموعه خود هستید.',
          };
        }
      } else if (activeRole !== 'super_admin') {
        return {
          ok: false,
          errorFa: 'تغییر لوگو و سربرگ چاپی مدرسه صرفاً در اختیار مدیر مدرسه و راهبر ارشد سامانه است.',
        };
      }

      const targetSchool = dataset.schools.find((s) => s.id === targetSchoolId);
      if (!targetSchool) {
        return { ok: false, errorFa: 'مدرسه انتخاب‌شده در سامانه یافت نشد.' };
      }

      if (isSchoolUnderPanicLock(panicModeState, targetSchool.id)) {
        return {
          ok: false,
          errorFa:
            'سامانه برای این مدرسه در حالت «قفل اضطراری (فقط‌خواندنی)» قرار دارد؛ ویرایش لوگو و سربرگ تا رفع قفل مسدود است.',
        };
      }

      const existing = dataset.school_branding_configs.find((c) => c.schoolId === targetSchool.id);
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const recordId = existing && uuidRegex.test(existing.id) ? existing.id : generateUUID();
      const nowIso = new Date().toISOString();
      const createdAtIso = existing?.createdAtIso ?? existing?.updatedAt ?? nowIso;
      const complexId = targetSchool.complexId ?? existing?.complexId ?? 'complex-1';

      const cleanDisplayName = sanitizeText(input.schoolDisplayName, 140);
      const cleanPrintSubtitle = sanitizeText(input.printSubtitle, 200);

      let nextLogoDataUrl: string | undefined;
      if (input.logoDataUrl === null || input.logoDataUrl === '') {
        nextLogoDataUrl = undefined;
      } else if (typeof input.logoDataUrl === 'string') {
        const safeUrl = sanitizeUrl(input.logoDataUrl);
        if (!safeUrl || !/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(safeUrl)) {
          return {
            ok: false,
            errorFa: 'فرمت تصویر لوگوی مدرسه نامعتبر است. لطفاً تصویر PNG، JPG یا WebP انتخاب کنید.',
          };
        }
        nextLogoDataUrl = safeUrl;
      } else {
        nextLogoDataUrl = existing?.logoDataUrl ?? targetSchool.logoDataUrl;
      }

      const nextConfig: SchoolBrandingConfig = {
        ...existing,
        id: recordId,
        complexId,
        schoolId: targetSchool.id,
        schoolDisplayName: cleanDisplayName || undefined,
        printSubtitle: cleanPrintSubtitle || undefined,
        logoDataUrl: nextLogoDataUrl,
        logoMediaId: undefined,
        sectionLabels: existing?.sectionLabels ?? {},
        updatedByName: session.displayName,
        updatedByRole: activeRole,
        updatedAt: nowIso,
        createdAtIso,
        updatedAtIso: nowIso,
      };

      const brandingDecision = authorizeMutation(
        authGuardContext,
        'school_branding_configs',
        'write',
        {
          schoolId: targetSchool.id,
          record: nextConfig,
        }
      );
      if (!brandingDecision.allowed) {
        return { ok: false, errorFa: brandingDecision.reasonFa };
      }

      const updatedSchool: School = {
        ...targetSchool,
        logoDataUrl: nextLogoDataUrl,
        letterheadTitle: cleanDisplayName || targetSchool.letterheadTitle,
        letterheadSubtitle: cleanPrintSubtitle || targetSchool.letterheadSubtitle,
        updatedAt: nowIso,
      };

      const schoolDecision = authorizeMutation(authGuardContext, 'schools', 'write', {
        schoolId: targetSchool.id,
        record: updatedSchool,
      });
      if (!schoolDecision.allowed) {
        return { ok: false, errorFa: schoolDecision.reasonFa };
      }

      if (existing?.logoMediaId) {
        void deleteMediaBlob(existing.logoMediaId).catch(() => {});
      }

      setDataset((prev) => ({
        ...prev,
        school_branding_configs: [
          ...prev.school_branding_configs.filter((c) => c.schoolId !== targetSchool.id),
          nextConfig,
        ],
        schools: prev.schools.map((s) => (s.id === targetSchool.id ? updatedSchool : s)),
      }));

      try {
        await sharedRepository.putItem('school_branding_configs', nextConfig);
        await sharedRepository.saveSchool(updatedSchool);
      } catch (err) {
        return {
          ok: false,
          errorFa:
            err instanceof Error
              ? err.message
              : 'خطا در ذخیره‌سازی لوگو و سربرگ مدرسه در مخزن داده.',
        };
      }

      const changedParts: string[] = [];
      const prevLogo = existing?.logoDataUrl ?? targetSchool.logoDataUrl ?? '';
      if ((nextLogoDataUrl ?? '') !== prevLogo) {
        changedParts.push(nextLogoDataUrl ? 'بارگذاری/تغییر لوگوی مدرسه' : 'حذف لوگوی مدرسه');
      }
      if ((cleanDisplayName || '') !== (existing?.schoolDisplayName ?? '')) {
        changedParts.push(`نام نمایشی سربرگ («${cleanDisplayName || targetSchool.name}»)`);
      }
      if ((cleanPrintSubtitle || '') !== (existing?.printSubtitle ?? '')) {
        changedParts.push(`زیرعنوان چاپی («${cleanPrintSubtitle || targetSchool.letterheadSubtitle}»)`);
      }
      const changeSummary =
        changedParts.length > 0 ? changedParts.join('، ') : 'به‌روزرسانی تنظیمات لوگو و سربرگ چاپی';

      logSecurityEvent({
        eventType: 'school_branding_updated',
        schoolId: targetSchool.id,
        complexId,
        username: session.username,
        displayName: session.displayName,
        role: activeRole,
        detailsFa: `ویرایش لوگو و سربرگ چاپی مدرسه «${targetSchool.name}» توسط ${session.displayName} (${ROLE_DEFINITIONS[activeRole].labelFa}): ${changeSummary}`,
      });

      return { ok: true, config: nextConfig };
    },
    [
      activeRole,
      authGuardContext,
      dataset.school_branding_configs,
      dataset.schools,
      logSecurityEvent,
      panicModeState,
      schools,
      session,
    ]
  );

  const startImpersonation = useCallback(
    (target: Omit<ImpersonationState, 'startedAt'>): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد سامانه مجاز به استفاده از حالت پیش‌نمایش نقش است.' };
      }
      const nextState: ImpersonationState = {
        ...target,
        startedAt: new Date().toISOString(),
      };
      setImpersonation(nextState);
      if (target.targetSchoolId) {
        setComplexSelectedSchoolId(target.targetSchoolId);
      }
      appendAudit(
        'impersonation',
        `ورود به پیش‌نمایش دید نقش «${ROLE_DEFINITIONS[target.targetRole].labelFa}» (${target.targetDisplayName})`
      );
      if (typeof window !== 'undefined') {
        window.location.hash = '#/';
      }
      return { ok: true };
    },
    [realSession, appendAudit]
  );

  const stopImpersonation = useCallback(() => {
    setImpersonation(null);
    if (typeof window !== 'undefined') {
      window.location.hash = '#/super-admin';
    }
  }, []);

  const saveRoleGovernanceConfig = useCallback(
    (config: RoleGovernanceConfig): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const normalized: RoleGovernanceConfig = {
        ...config,
        id: `role-gov:${config.roleId}`,
        schoolId: GLOBAL_TENANT_ID,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => {
        const list = prev.role_governance_configs.length > 0
          ? [...prev.role_governance_configs]
          : buildDefaultRoleGovernanceConfigs(manifests);
        const idx = list.findIndex((r) => r.roleId === normalized.roleId);
        if (idx >= 0) list[idx] = normalized;
        else list.push(normalized);
        return { ...prev, role_governance_configs: list };
      });
      void sharedRepository.putItem('role_governance_configs', normalized).catch(() => {});
      appendAudit(
        'permissions',
        `به‌روزرسانی دسترسی‌ها و عنوان نقش «${normalized.displayTitleFa}»`
      );
      return { ok: true };
    },
    [realSession, manifests, appendAudit]
  );

  const resetAllRoleGovernanceConfigs = useCallback((): MutationResult => {
    if (!realSession || realSession.role !== 'super_admin') {
      return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
    }
    const defaults = buildDefaultRoleGovernanceConfigs(manifests);
    setDataset((prev) => ({ ...prev, role_governance_configs: defaults }));
    void sharedRepository.putMany('role_governance_configs', defaults).catch(() => {});
    appendAudit('permissions', 'بازگردانی کامل ماتریس دسترسی‌ها و عناوین نقش‌ها به تنظیمات پیشفرض');
    return { ok: true };
  }, [realSession, manifests, appendAudit]);

  const updateGlobalLabels = useCallback(
    (labels: Record<string, string>): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const cleaned: Record<string, string> = {};
      for (const [k, v] of Object.entries(labels)) {
        if (typeof v === 'string' && v.trim().length > 0) {
          cleaned[k] = v.trim();
        }
      }
      const nextCfg: GlobalSystemConfig = {
        ...globalSystemConfig,
        id: 'global-system-config',
        schoolId: GLOBAL_TENANT_ID,
        labels: cleaned,
        updatedAt: new Date().toISOString(),
        updatedBy: realSession.displayName,
      };
      setDataset((prev) => ({ ...prev, global_system_configs: [nextCfg] }));
      void sharedRepository.putItem('global_system_configs', nextCfg).catch(() => {});
      appendAudit(
        'labels',
        `ذخیره واژگان و عناوین سراسری سامانه (${Object.keys(cleaned).length} برچسب سفارشی)`
      );
      return { ok: true };
    },
    [realSession, globalSystemConfig, appendAudit]
  );

  const resetGlobalLabels = useCallback((): MutationResult => {
    if (!realSession || realSession.role !== 'super_admin') {
      return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
    }
    const nextCfg: GlobalSystemConfig = {
      ...globalSystemConfig,
      id: 'global-system-config',
      schoolId: GLOBAL_TENANT_ID,
      labels: {},
      updatedAt: new Date().toISOString(),
      updatedBy: realSession.displayName,
    };
    setDataset((prev) => ({ ...prev, global_system_configs: [nextCfg] }));
    void sharedRepository.putItem('global_system_configs', nextCfg).catch(() => {});
    appendAudit('labels', 'بازگردانی تمامی عناوین منوها و واژگان کلیدی به پیشفرض');
    return { ok: true };
  }, [realSession, globalSystemConfig, appendAudit]);

  const updateLoginBackgroundConfig = useCallback(
    (config: LoginBackgroundConfig): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const safeBg = clampLoginBackgroundConfig(config);
      const nextCfg: GlobalSystemConfig = {
        ...globalSystemConfig,
        id: 'global-system-config',
        schoolId: GLOBAL_TENANT_ID,
        loginBackground: safeBg,
        updatedAt: new Date().toISOString(),
        updatedBy: realSession.displayName,
      };
      setDataset((prev) => ({ ...prev, global_system_configs: [nextCfg] }));
      void sharedRepository.putItem('global_system_configs', nextCfg).catch(() => {});
      appendAudit(
        'login_studio',
        `به‌روزرسانی پس‌زمینه و ظاهر صفحه ورود (${safeBg.mode === 'custom_image' ? 'تصویر اختصاصی' : `قالب ${safeBg.presetId}`})`
      );
      return { ok: true };
    },
    [realSession, globalSystemConfig, appendAudit]
  );

  const updateSystemLogo = useCallback(
    (logoDataUrl: string | undefined, fileName?: string): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — تغییر لوگوی اصلی سامانه ویژه راهبر ارشد است.' };
      }
      const nowIso = new Date().toISOString();
      const nextCfg: GlobalSystemConfig = {
        ...globalSystemConfig,
        id: 'global-system-config',
        schoolId: GLOBAL_TENANT_ID,
        systemLogoDataUrl: logoDataUrl,
        systemLogoFileName: fileName,
        updatedAt: nowIso,
        updatedBy: realSession.displayName,
      };
      setDataset((prev) => ({ ...prev, global_system_configs: [nextCfg] }));
      void sharedRepository.putItem('global_system_configs', nextCfg).catch(() => {});
      syncBrowserFaviconAndTitle(logoDataUrl);
      appendAudit(
        'login_studio',
        logoDataUrl
          ? `به‌روزرسانی لوگو و فاوآیکون رسمی سامانه (${fileName ?? 'تصویر جدید'})`
          : 'بازگردانی لوگو و فاوآیکون سامانه به نشان پیش‌فرض گلستان راه روشن'
      );
      return { ok: true };
    },
    [realSession, globalSystemConfig, appendAudit]
  );

  const upsertManagedAdminAccount = useCallback(
    (account: ManagedAdminAccount): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const userCheck = validateNonPersianUsername(account.username);
      if (!userCheck.valid) {
        return { ok: false, errorFa: userCheck.errorFa };
      }
      const cleanUser = userCheck.normalized;
      const existing = dataset.managed_admin_accounts.find((a) => a.id === account.id);
      const rawPassword = (account.password ?? '').trim();

      if (!existing) {
        const pwCheck = validateStrongPassword(rawPassword);
        if (!pwCheck.valid) {
          return { ok: false, errorFa: pwCheck.errorFa };
        }
      } else if (rawPassword.length > 0) {
        const pwCheck = validateStrongPassword(rawPassword);
        if (!pwCheck.valid) {
          return { ok: false, errorFa: pwCheck.errorFa };
        }
      }

      const duplicate = dataset.managed_admin_accounts.find(
        (a) => a.id !== account.id && a.username.trim().toLowerCase() === cleanUser
      );
      if (duplicate) {
        return { ok: false, errorFa: `نام کاربری «${cleanUser}» قبلاً برای حساب دیگری ثبت شده است.` };
      }

      let passwordHash = existing?.passwordHash ?? account.passwordHash;
      let passwordSalt = existing?.passwordSalt ?? account.passwordSalt;
      if (rawPassword.length > 0) {
        const hashed = hashPasswordSync(rawPassword);
        passwordHash = hashed.passwordHash;
        passwordSalt = hashed.passwordSalt;
      }

      const nowIso = new Date().toISOString();
      const baseNormalized: ManagedAdminAccount = {
        ...account,
        schoolId:
          account.role === 'super_admin' || account.role === 'complex_admin'
            ? GLOBAL_TENANT_ID
            : account.schoolId || dataset.schools[0]?.id || 'school-1',
        username: cleanUser,
        passwordHash,
        passwordSalt,
        fullName: sanitizeText(account.fullName, 120),
        updatedAt: nowIso,
      };
      delete baseNormalized.password;
      const normalized = ensureManagedAdminAccountHashed(baseNormalized);

      setDataset((prev) => {
        const list = [...prev.managed_admin_accounts];
        const idx = list.findIndex((a) => a.id === normalized.id);
        if (idx >= 0) list[idx] = normalized;
        else list.push(normalized);
        return { ...prev, managed_admin_accounts: list };
      });
      void sharedRepository.putItem('managed_admin_accounts', normalized).catch(() => {});
      appendAudit(
        'accounts',
        `ثبت/ویرایش حساب مدیریتی «${normalized.fullName}» (${ROLE_DEFINITIONS[normalized.role].labelFa})`,
        `نام کاربری: ${normalized.username}`
      );
      if (!existing) {
        logSecurityEvent({
          eventType: 'user_created',
          schoolId: normalized.schoolId,
          complexId: normalized.complexId,
          username: normalized.username,
          displayName: normalized.fullName,
          role: normalized.role,
          detailsFa: `ایجاد حساب مدیریتی جدید (${ROLE_DEFINITIONS[normalized.role].labelFa}) توسط ${realSession.displayName}`,
        });
      }
      return { ok: true };
    },
    [realSession, dataset.managed_admin_accounts, dataset.schools, appendAudit, logSecurityEvent]
  );

  const deleteManagedAdminAccount = useCallback(
    (accountId: string): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const target = dataset.managed_admin_accounts.find((a) => a.id === accountId);
      if (!target) return { ok: false, errorFa: 'حساب موردنظر یافت نشد.' };
      if (target.role === 'super_admin') {
        const activeSuperCount = dataset.managed_admin_accounts.filter(
          (a) => a.role === 'super_admin' && a.isActive
        ).length;
        if (activeSuperCount <= 1) {
          return { ok: false, errorFa: 'حذف آخرین حساب فعال راهبر ارشد سامانه مجاز نیست.' };
        }
      }
      setDataset((prev) => ({
        ...prev,
        managed_admin_accounts: prev.managed_admin_accounts.filter((a) => a.id !== accountId),
      }));
      void sharedRepository.deleteItem('managed_admin_accounts', target.schoolId, accountId).catch(() => {});
      appendAudit('accounts', `حذف حساب مدیریتی «${target.fullName}» (${target.username})`);
      return { ok: true };
    },
    [realSession, dataset.managed_admin_accounts, appendAudit]
  );

  const toggleManagedAdminAccountActive = useCallback(
    (accountId: string): MutationResult => {
      if (!realSession || realSession.role !== 'super_admin') {
        return { ok: false, errorFa: 'دسترسی غیرمجاز — ویژه راهبر ارشد سامانه.' };
      }
      const target = dataset.managed_admin_accounts.find((a) => a.id === accountId);
      if (!target) return { ok: false, errorFa: 'حساب موردنظر یافت نشد.' };
      if (target.role === 'super_admin' && target.isActive) {
        const activeSuperCount = dataset.managed_admin_accounts.filter(
          (a) => a.role === 'super_admin' && a.isActive
        ).length;
        if (activeSuperCount <= 1) {
          return { ok: false, errorFa: 'غیرفعال کردن آخرین حساب فعال راهبر ارشد مجاز نیست.' };
        }
      }
      const updated: ManagedAdminAccount = {
        ...target,
        isActive: !target.isActive,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        managed_admin_accounts: prev.managed_admin_accounts.map((a) =>
          a.id === accountId ? updated : a
        ),
      }));
      void sharedRepository.putItem('managed_admin_accounts', updated).catch(() => {});
      appendAudit(
        'accounts',
        `${updated.isActive ? 'فعال‌سازی' : 'تعلیق موقت'} حساب «${updated.fullName}» (${updated.username})`
      );
      return { ok: true };
    },
    [realSession, dataset.managed_admin_accounts, appendAudit]
  );

  const exportSingleSchoolBackup = useCallback(async () => {
    const decision = authorizeBackupOperation(authGuardContext, 'single_school', resolvedSchoolId);
    if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی');
    return sharedRepository.exportSchoolBackup(resolvedSchoolId);
  }, [authGuardContext, resolvedSchoolId]);

  const exportComplexBackup = useCallback(async () => {
    const decision = authorizeBackupOperation(authGuardContext, 'complex_wide');
    if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی');
    return sharedRepository.exportComplexBackup();
  }, [authGuardContext]);

  const restoreBackup = useCallback(
    async (payload: BackupPayload) => {
      const decision = authorizeBackupOperation(authGuardContext, payload.scope, payload.schoolId);
      if (!decision.allowed) throw new Error(decision.reasonFa ?? 'عدم دسترسی');
      await sharedRepository.restoreBackup(payload);
      setDataset({ ...sharedRepository.getSyncSnapshot() });
    },
    [authGuardContext]
  );

  const resetAllData = useCallback(async () => {
    await sharedRepository.resetToSeed();
    setDataset({ ...sharedRepository.getSyncSnapshot() });
  }, []);

  const recoverySnapshots = useMemo(() => {
    if (!session || (session.role !== 'super_admin' && session.role !== 'complex_admin' && session.role !== 'principal')) {
      return [];
    }
    return (dataset.recovery_snapshots ?? [])
      .filter((snap) => snap.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [dataset.recovery_snapshots, resolvedSchoolId, session]);

  const createRecoverySnapshot = useCallback(
    async (
      moduleKey: SelectiveResetModuleKey | 'full_school',
      reasonFa: string
    ): Promise<MutationResult & { snapshot?: RecoverySnapshotRecord }> => {
      const dec = authorizeMutation(authGuardContext, 'recovery_snapshots', 'write', {
        schoolId: resolvedSchoolId,
      });
      if (!dec.allowed || !session) {
        return { ok: false, errorFa: dec.reasonFa ?? 'دسترسی ذخیره نقطه بازگشت مجاز نیست.' };
      }
      const collectionsToCapture: CollectionName[] =
        moduleKey === 'full_school'
          ? [
              'homework_assignments',
              'homework_submissions',
              'student_attendance',
              'staff_attendance',
              'parent_staff_messages',
              'class_chat_messages',
              'smart_content_archive',
              'school_announcements',
              'school_branding_configs',
            ]
          : getSelectiveResetModuleMeta(moduleKey).collections;

      const capturedCollections: Partial<Record<CollectionName, unknown[]>> = {};
      let affectedCount = 0;
      for (const col of collectionsToCapture) {
        const rows = (dataset[col] as Array<{ schoolId: string }>).filter(
          (row) => row.schoolId === resolvedSchoolId
        );
        capturedCollections[col] = rows;
        affectedCount += rows.length;
      }

      const nowIso = new Date().toISOString();
      const snapshot: RecoverySnapshotRecord = {
        id: generateUUID(),
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdByUserId: session.userId,
        moduleKey,
        moduleLabelFa:
          moduleKey === 'full_school'
            ? 'کل ماژول‌های عملیاتی مدرسه'
            : getSelectiveResetModuleMeta(moduleKey).labelFa,
        reasonFa: sanitizeText(reasonFa, 240),
        createdByName: session.displayName,
        createdByRole: session.role,
        createdAtJalali: getTodayJalali(),
        affectedCount,
        payloadJson: serializeModuleSnapshot({
          version: 1,
          schoolId: resolvedSchoolId,
          moduleKey,
          collections: capturedCollections,
        }),
      };

      setDataset((prev) => ({
        ...prev,
        recovery_snapshots: [snapshot, ...(prev.recovery_snapshots ?? [])].slice(0, 20),
      }));
      await sharedRepository.putItem('recovery_snapshots', snapshot).catch(() => {});
      return { ok: true, snapshot };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext, dataset, resolvedSchoolId, session]
  );

  const executeSelectiveSafeReset = useCallback(
    async (
      moduleKey: SelectiveResetModuleKey,
      reasonFa?: string
    ): Promise<MutationResult & { snapshot?: RecoverySnapshotRecord; clearedCount?: number }> => {
      const meta = getSelectiveResetModuleMeta(moduleKey);
      // Step 1: ALWAYS capture automatic emergency backup BEFORE resetting anything!
      const snapRes = await createRecoverySnapshot(
        moduleKey,
        reasonFa || `بکاپ اضطراری خودکار پیش از ریست امن بخش «${meta.labelFa}»`
      );
      if (!snapRes.ok || !snapRes.snapshot) {
        return { ok: false, errorFa: snapRes.errorFa ?? 'ایجاد بکاپ اضطراری پیش از ریست ناموفق بود.' };
      }

      let clearedCount = 0;
      const idsToDeleteByCol: Array<{ col: CollectionName; ids: string[] }> = [];
      for (const col of meta.collections) {
        const rows = (dataset[col] as Array<{ id: string; schoolId: string }>).filter(
          (row) => row.schoolId === resolvedSchoolId
        );
        clearedCount += rows.length;
        idsToDeleteByCol.push({ col, ids: rows.map((r) => r.id) });
      }

      setDataset((prev) => {
        const next = { ...prev } as SeedDataset;
        for (const col of meta.collections) {
          const existing = next[col] as Array<{ schoolId: string }>;
          (next as unknown as Record<CollectionName, unknown[]>)[col] = existing.filter(
            (row) => row.schoolId !== resolvedSchoolId
          );
        }
        return next;
      });

      for (const entry of idsToDeleteByCol) {
        for (const id of entry.ids) {
          await sharedRepository.deleteItem(entry.col, resolvedSchoolId, id).catch(() => {});
        }
      }

      return { ok: true, snapshot: snapRes.snapshot, clearedCount };
    },
    [createRecoverySnapshot, dataset, resolvedSchoolId]
  );

  const restoreRecoverySnapshot = useCallback(
    async (snapshotId: string): Promise<MutationResult> => {
      const dec = authorizeMutation(authGuardContext, 'recovery_snapshots', 'write', {
        schoolId: resolvedSchoolId,
      });
      if (!dec.allowed) return { ok: false, errorFa: dec.reasonFa };

      const target = (dataset.recovery_snapshots ?? []).find(
        (s) => s.id === snapshotId && s.schoolId === resolvedSchoolId
      );
      if (!target) {
        return { ok: false, errorFa: 'نقطه بازگشت انتخاب‌شده یافت نشد.' };
      }
      const parsed = parseModuleSnapshot(target.payloadJson);
      if (!parsed || parsed.schoolId !== resolvedSchoolId) {
        return { ok: false, errorFa: 'ساختار فایل پشتیبان اضطراری معتبر نیست.' };
      }

      const entries = Object.entries(parsed.collections) as Array<[CollectionName, unknown[]]>;
      // First clear current school rows in those collections, then restore snapshot rows
      setDataset((prev) => {
        const next = { ...prev } as SeedDataset;
        for (const [col, restoredRows] of entries) {
          const existingOther = (next[col] as Array<{ schoolId: string }>).filter(
            (row) => row.schoolId !== resolvedSchoolId
          );
          (next as unknown as Record<CollectionName, unknown[]>)[col] = [
            ...existingOther,
            ...restoredRows,
          ];
        }
        return next;
      });

      for (const [col, restoredRows] of entries) {
        const currentIds = (dataset[col] as Array<{ id: string; schoolId: string }>)
          .filter((row) => row.schoolId === resolvedSchoolId)
          .map((row) => row.id);
        for (const id of currentIds) {
          await sharedRepository.deleteItem(col, resolvedSchoolId, id).catch(() => {});
        }
        if (restoredRows.length > 0) {
          await sharedRepository
            .putMany(col, restoredRows as never[])
            .catch(() => {});
        }
      }

      return { ok: true };
    },
    [authGuardContext, dataset, resolvedSchoolId]
  );

  const verifyCurrentUserPassword = useCallback(
    async (candidatePassword: string): Promise<boolean> => {
      const targetSession = realSession ?? session;
      if (!targetSession) return false;
      const rawSnapshot = sharedRepository.getSyncSnapshot();
      return verifyUserPasswordAsync({
        userId: targetSession.userId,
        candidatePassword,
        schools: rawSnapshot.schools,
        students: rawSnapshot.students,
        teachers: rawSnapshot.teachers,
        managedAdminAccounts: rawSnapshot.managed_admin_accounts,
      });
    },
    [realSession, session]
  );

  const activatePanicMode = useCallback(
    async (
      scope: PanicModeScope,
      schoolIds: string[],
      reasonFa: string
    ): Promise<MutationResult> => {
      const actor = realSession ?? session;
      if (!actor || actor.role !== 'super_admin') {
        return {
          ok: false,
          errorFa: 'فقط راهبر ارشد سامانه مجاز به فعال‌سازی حالت اضطراری (قفل فقط‌خواندنی) است.',
        };
      }
      const cleanReason =
        sanitizeText(reasonFa, 240) || 'فعال‌سازی قفل اضطراری محافظتی جهت بررسی امنیت داده‌ها';
      const lockedIds =
        scope === 'all_schools'
          ? dataset.schools.map((s) => s.id)
          : schoolIds.filter((id) => dataset.schools.some((s) => s.id === id));

      if (scope === 'selected_schools' && lockedIds.length === 0) {
        return { ok: false, errorFa: 'حداقل یک مدرسه را برای قفل اضطراری انتخاب کنید.' };
      }

      const nextState: PanicModeState = {
        enabled: true,
        scope,
        lockedSchoolIds: lockedIds,
        reasonFa: cleanReason,
        activatedByUserId: actor.userId,
        activatedByName: actor.displayName,
        activatedAtJalali: getTodayJalali(),
        activatedAtIso: new Date().toISOString(),
      };
      await sharedRepository.savePanicModeState(nextState);
      setPanicModeState(nextState);

      logSecurityEvent({
        eventType: 'panic_mode_enabled',
        schoolId: scope === 'selected_schools' && lockedIds.length === 1 ? lockedIds[0] : GLOBAL_TENANT_ID,
        complexId: actor.complexId ?? 'complex-1',
        username: actor.username,
        displayName: actor.displayName,
        role: actor.role,
        detailsFa: `فعال‌سازی قفل اضطراری (${
          scope === 'all_schools' ? 'هر ۳ مدرسه مجتمع' : `${lockedIds.length} مدرسه منتخب`
        }) — دلیل: ${cleanReason}`,
      });
      return { ok: true };
    },
    [realSession, session, dataset.schools, logSecurityEvent]
  );

  const deactivatePanicMode = useCallback(
    async (passwordPlain: string, confirmPhrase: string): Promise<MutationResult> => {
      const actor = realSession ?? session;
      if (!actor || actor.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد مجاز به غیرفعال‌سازی قفل اضطراری است.' };
      }
      if (confirmPhrase.trim() !== 'تایید بازگشایی') {
        return { ok: false, errorFa: 'عبارت تایید «تایید بازگشایی» باید دقیقاً وارد شود.' };
      }
      const passwordOk = await verifyCurrentUserPassword(passwordPlain);
      if (!passwordOk) {
        return { ok: false, errorFa: 'رمز عبور راهبر ارشد نادرست است.' };
      }

      const nextState: PanicModeState = { ...DEFAULT_PANIC_MODE_STATE };
      await sharedRepository.savePanicModeState(nextState);
      setPanicModeState(nextState);

      logSecurityEvent({
        eventType: 'panic_mode_disabled',
        schoolId: GLOBAL_TENANT_ID,
        complexId: actor.complexId ?? 'complex-1',
        username: actor.username,
        displayName: actor.displayName,
        role: actor.role,
        detailsFa: `رفع قفل اضطراری سامانه پس از احراز هویت دومرحله‌ای توسط «${actor.displayName}»`,
      });
      return { ok: true };
    },
    [realSession, session, verifyCurrentUserPassword, logSecurityEvent]
  );

  const restoreSoftDeletedRecord = useCallback(
    async (collection: CollectionName, schoolId: string, id: string): Promise<MutationResult> => {
      if (!session || (session.role !== 'super_admin' && session.role !== 'principal')) {
        return { ok: false, errorFa: 'فقط راهبر ارشد یا مدیر مدرسه مجاز به بازیابی رکوردهای حذف‌شده است.' };
      }
      if (session.role === 'principal' && schoolId !== resolvedSchoolId) {
        return { ok: false, errorFa: 'مدیر مدرسه فقط مجاز به بازیابی رکوردهای مدرسه خود است.' };
      }
      if (isSchoolUnderPanicLock(panicModeState, schoolId)) {
        return {
          ok: false,
          errorFa: 'در وضعیت قفل اضطراری (فقط‌خواندنی)، بازیابی اطلاعات تا رفع قفل ممکن نیست.',
        };
      }

      try {
        const restored = await sharedRepository.restoreSoftDeletedItem(collection, schoolId, id);
        if (!restored) {
          return { ok: false, errorFa: 'رکورد مورد نظر در سطل بازیابی یافت نشد.' };
        }
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();

        logSecurityEvent({
          eventType: 'soft_delete_restored',
          schoolId,
          complexId: session.complexId ?? 'complex-1',
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `بازیابی فوری رکورد (${id}) از بخش «${collection}» در سطل بازیابی امن`,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در بازیابی رکورد از سطل بازیابی.',
        };
      }
    },
    [session, resolvedSchoolId, panicModeState, refreshSoftDeletedItems, logSecurityEvent]
  );

  const runVaultChunkedMigration = useCallback(
    async (
      onProgress?: (progress: MigrationProgressState) => void,
      simulateError = false
    ): Promise<ChunkedMigrationResult> => {
      const actor = realSession ?? session;
      const currentMeta = sharedRepository.getVaultMeta();
      const rawDataset = sharedRepository.getSyncSnapshot();

      const result = await runChunkedMigration({
        dataset: rawDataset,
        fromVersion: currentMeta.schemaVersion,
        toVersion: CURRENT_SCHEMA_VERSION,
        chunkSize: 50,
        executedByName: actor?.displayName ?? 'راهبر ارشد سامانه',
        savePreSnapshot: async (json) => {
          await sharedRepository.savePreMigrationSnapshot(json);
        },
        onProgress,
        simulateErrorAtChunk: simulateError ? 2 : undefined,
      });

      await sharedRepository.replaceEntireDataset(result.dataset);
      setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));

      const updatedMeta: MigrationVaultMeta = {
        ...sharedRepository.getVaultMeta(),
        schemaVersion: result.schemaVersion,
        lastMigratedAtIso: result.historyEntry.executedAtIso,
        lastMigratedAtJalali: result.historyEntry.executedAtJalali,
        history: [result.historyEntry, ...currentMeta.history].slice(0, 30),
      };
      await sharedRepository.saveVaultMeta(updatedMeta);
      setVaultMeta(updatedMeta);

      logSecurityEvent({
        eventType: 'migration_executed',
        schoolId: GLOBAL_TENANT_ID,
        complexId: actor?.complexId ?? 'complex-1',
        username: actor?.username ?? 'superadmin',
        displayName: actor?.displayName ?? 'راهبر ارشد',
        role: actor?.role ?? 'super_admin',
        detailsFa: result.historyEntry.summaryFa,
      });

      return result;
    },
    [realSession, session, logSecurityEvent]
  );

  const runDataIntegrityCheck = useCallback((schoolId?: string): ReferentialIntegrityReport => {
    return runReferentialIntegrityCheck(sharedRepository.getSyncSnapshot(), schoolId);
  }, []);

  const exportPhase10MigrationBundle = useCallback(
    async (
      scope: MigrationBundleScope,
      schoolId?: string,
      academicYearId?: string
    ): Promise<SealedMigrationBundle> => {
      const actor = realSession ?? session;
      const rawDataset = sharedRepository.getSyncSnapshot();
      const targetSchool = schoolId ? rawDataset.schools.find((s) => s.id === schoolId) : undefined;
      return createSealedMigrationBundle({
        dataset: rawDataset,
        scope,
        schoolId,
        schoolName: targetSchool?.name,
        academicYearId,
        exportedByName: actor?.displayName ?? 'راهبر ارشد',
        schemaVersion: sharedRepository.getVaultMeta().schemaVersion,
      });
    },
    [realSession, session]
  );

  const verifyMigrationBundleFile = useCallback(
    async (rawJson: string): Promise<MigrationBundleVerificationResult> => {
      return verifyAndPreviewMigrationBundle(rawJson);
    },
    []
  );

  const executeGranularBundleRestore = useCallback(
    async (
      bundle: SealedMigrationBundle,
      passwordPlain: string,
      confirmPhrase: string
    ): Promise<MutationResult & { undoSnapshot?: DailyRollingSnapshot }> => {
      const actor = realSession ?? session;
      if (!actor || actor.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد مجاز به بازگردانی بسته‌های مهاجرت است.' };
      }
      if (confirmPhrase.trim() !== 'تایید بازگردانی') {
        return { ok: false, errorFa: 'عبارت تایید «تایید بازگردانی» باید دقیقاً وارد شود.' };
      }
      const passwordOk = await verifyCurrentUserPassword(passwordPlain);
      if (!passwordOk) {
        return { ok: false, errorFa: 'رمز عبور واردشده صحیح نیست.' };
      }

      // Auto-capture emergency Undo snapshot BEFORE touching current data
      const currentRaw = sharedRepository.getSyncSnapshot();
      const undoSnapshot = await buildDailyRollingSnapshot({
        dataset: currentRaw,
        trigger: 'pre_restore_undo',
        labelFa: `نقطه بازگشت اضطراری پیش از بازگردانی (${bundle.scope === 'single_school' ? bundle.schoolName ?? bundle.schoolId : bundle.scope === 'academic_year' ? bundle.academicYearId : 'کل مجتمع'})`,
        schemaVersion: sharedRepository.getVaultMeta().schemaVersion,
      });
      setLastUndoSnapshot(undoSnapshot);
      await sharedRepository.saveDailyRollingSnapshot(undoSnapshot);
      setDailyRollingSnapshots(sharedRepository.getDailyRollingSnapshots());

      const merged = applyGranularBundleToDataset(currentRaw, bundle);
      await sharedRepository.replaceEntireDataset(merged);
      setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
      await refreshSoftDeletedItems();

      logSecurityEvent({
        eventType: 'backup_restored',
        schoolId: bundle.schoolId ?? GLOBAL_TENANT_ID,
        complexId: actor.complexId ?? 'complex-1',
        username: actor.username,
        displayName: actor.displayName,
        role: actor.role,
        detailsFa: `بازگردانی امضاشده (${bundle.scope}) شامل ${bundle.totalRecords} رکورد با تایید دومرحله‌ای`,
      });

      return { ok: true, undoSnapshot };
    },
    [realSession, session, verifyCurrentUserPassword, refreshSoftDeletedItems, logSecurityEvent]
  );

  const undoLastBundleRestore = useCallback(async (): Promise<MutationResult> => {
    const actor = realSession ?? session;
    if (!actor || actor.role !== 'super_admin') {
      return { ok: false, errorFa: 'فقط راهبر ارشد مجاز به اجرای بازگشت فوری است.' };
    }
    if (!lastUndoSnapshot) {
      return { ok: false, errorFa: 'نقطه بازگشت فوری فعالی در این نشست وجود ندارد.' };
    }
    try {
      const parsed = JSON.parse(lastUndoSnapshot.payloadJson) as SeedDataset;
      await sharedRepository.replaceEntireDataset(parsed);
      setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
      await refreshSoftDeletedItems();

      logSecurityEvent({
        eventType: 'backup_restored',
        schoolId: GLOBAL_TENANT_ID,
        complexId: actor.complexId ?? 'complex-1',
        username: actor.username,
        displayName: actor.displayName,
        role: actor.role,
        detailsFa: `اجرای بازگشت فوری (Undo) به وضعیت قبل از آخرین بازگردانی (${lastUndoSnapshot.jalaliDate})`,
      });
      setLastUndoSnapshot(null);
      return { ok: true };
    } catch {
      return { ok: false, errorFa: 'خطا در خواندن نقطه بازگشت فوری.' };
    }
  }, [realSession, session, lastUndoSnapshot, refreshSoftDeletedItems, logSecurityEvent]);

  const createDailyRollingSnapshotNow = useCallback(
    async (
      labelFa?: string
    ): Promise<MutationResult & { snapshot?: DailyRollingSnapshot }> => {
      const actor = realSession ?? session;
      if (!actor || actor.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد مجاز به ایجاد نقطه پشتیبان فوری است.' };
      }
      const snapshot = await buildDailyRollingSnapshot({
        dataset: sharedRepository.getSyncSnapshot(),
        trigger: 'manual',
        labelFa: labelFa?.trim() || `پشتیبان دستی راهبر ارشد (${getTodayJalali()})`,
        schemaVersion: sharedRepository.getVaultMeta().schemaVersion,
      });
      await sharedRepository.saveDailyRollingSnapshot(snapshot);
      setDailyRollingSnapshots(sharedRepository.getDailyRollingSnapshots());
      return { ok: true, snapshot };
    },
    [realSession, session]
  );

  const restoreDailyRollingSnapshot = useCallback(
    async (
      snapshotId: string,
      passwordPlain: string,
      confirmPhrase: string
    ): Promise<MutationResult> => {
      const actor = realSession ?? session;
      if (!actor || actor.role !== 'super_admin') {
        return { ok: false, errorFa: 'فقط راهبر ارشد مجاز به بازگردانی نقاط پشتیبان روزانه است.' };
      }
      if (confirmPhrase.trim() !== 'تایید بازگردانی') {
        return { ok: false, errorFa: 'عبارت تایید «تایید بازگردانی» باید دقیقاً وارد شود.' };
      }
      const passwordOk = await verifyCurrentUserPassword(passwordPlain);
      if (!passwordOk) {
        return { ok: false, errorFa: 'رمز عبور واردشده صحیح نیست.' };
      }

      const target = sharedRepository
        .getDailyRollingSnapshots()
        .find((item) => item.id === snapshotId);
      if (!target) {
        return { ok: false, errorFa: 'نقطه پشتیبان انتخاب‌شده یافت نشد.' };
      }

      try {
        const parsed = JSON.parse(target.payloadJson) as SeedDataset;
        // Capture undo snapshot first
        const undoSnap = await buildDailyRollingSnapshot({
          dataset: sharedRepository.getSyncSnapshot(),
          trigger: 'pre_restore_undo',
          labelFa: `بازگشت فوری پیش از بازیابی نقطه ${target.jalaliDate}`,
          schemaVersion: sharedRepository.getVaultMeta().schemaVersion,
        });
        setLastUndoSnapshot(undoSnap);

        await sharedRepository.replaceEntireDataset(parsed);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();

        logSecurityEvent({
          eventType: 'backup_restored',
          schoolId: GLOBAL_TENANT_ID,
          complexId: actor.complexId ?? 'complex-1',
          username: actor.username,
          displayName: actor.displayName,
          role: actor.role,
          detailsFa: `بازگردانی نقطه پشتیبان «${target.labelFa}» مورخ ${target.jalaliDate}`,
        });
        return { ok: true };
      } catch {
        return { ok: false, errorFa: 'ساختار نقطه پشتیبان انتخاب‌شده معتبر نیست.' };
      }
    },
    [realSession, session, verifyCurrentUserPassword, refreshSoftDeletedItems, logSecurityEvent]
  );

  const value = useMemo<SystemDataSliceValue>(
    () => ({
      backendMode,
      isOnline,
      darkMode,
      toggleDarkMode,
      setDarkModeDirect,
      changeOwnLocalPassword,
      changeOwnPassword,
      session,
      realSession,
      impersonation,
      startImpersonation,
      stopImpersonation,
      login,
      logout,
      activeRole,
      roleDef,
      managedAdminAccounts,
      roleGovernanceConfigs,
      globalSystemConfig,
      superAdminAuditLogs,
      securityAuditLogs,
      logSecurityEvent,
      updateSystemLogo,
      pluginStates,
      collectionCounts,
      userAppearancePref,
      schoolBrandingConfig,
      schoolBrandingConfigs,
      allManifests: manifests,
      pluginStatuses,
      isPluginEnabled,
      getPluginStatusesForSchool,
      updatePluginState,
      updatePluginStateForSchool,
      saveUserAppearancePreference,
      saveSchoolBrandingConfig,
      saveSchoolPrintBranding,
      saveRoleGovernanceConfig,
      resetAllRoleGovernanceConfigs,
      updateGlobalLabels,
      resetGlobalLabels,
      updateLoginBackgroundConfig,
      upsertManagedAdminAccount,
      deleteManagedAdminAccount,
      toggleManagedAdminAccountActive,
      recoverySnapshots,
      createRecoverySnapshot,
      executeSelectiveSafeReset,
      restoreRecoverySnapshot,
      exportSingleSchoolBackup,
      exportComplexBackup,
      restoreBackup,
      resetAllData,
      verifyCurrentUserPassword,
      panicModeState,
      isActiveSchoolPanicLocked,
      antiWipeAlertFa,
      clearAntiWipeAlert,
      activatePanicMode,
      deactivatePanicMode,
      vaultMeta,
      dailyRollingSnapshots,
      lastUndoSnapshot,
      softDeletedItems,
      refreshSoftDeletedItems,
      restoreSoftDeletedRecord,
      runVaultChunkedMigration,
      runDataIntegrityCheck,
      exportPhase10MigrationBundle,
      verifyMigrationBundleFile,
      executeGranularBundleRestore,
      undoLastBundleRestore,
      createDailyRollingSnapshotNow,
      restoreDailyRollingSnapshot,
      isTrainingSandbox,
      trainingSandboxEnabled,
      setTrainingSandboxEnabled,
      enterTrainingSandbox,
      switchTrainingSandboxRole,
      resetTrainingSandboxData,
      exitTrainingSandbox,
    }),
    [
      backendMode,
      isOnline,
      darkMode,
      toggleDarkMode,
      setDarkModeDirect,
      changeOwnLocalPassword,
      changeOwnPassword,
      session,
      realSession,
      impersonation,
      startImpersonation,
      stopImpersonation,
      login,
      logout,
      activeRole,
      roleDef,
      managedAdminAccounts,
      roleGovernanceConfigs,
      globalSystemConfig,
      superAdminAuditLogs,
      securityAuditLogs,
      logSecurityEvent,
      updateSystemLogo,
      pluginStates,
      collectionCounts,
      userAppearancePref,
      schoolBrandingConfig,
      schoolBrandingConfigs,
      manifests,
      pluginStatuses,
      isPluginEnabled,
      getPluginStatusesForSchool,
      updatePluginState,
      updatePluginStateForSchool,
      saveUserAppearancePreference,
      saveSchoolBrandingConfig,
      saveSchoolPrintBranding,
      saveRoleGovernanceConfig,
      resetAllRoleGovernanceConfigs,
      updateGlobalLabels,
      resetGlobalLabels,
      updateLoginBackgroundConfig,
      upsertManagedAdminAccount,
      deleteManagedAdminAccount,
      toggleManagedAdminAccountActive,
      recoverySnapshots,
      createRecoverySnapshot,
      executeSelectiveSafeReset,
      restoreRecoverySnapshot,
      exportSingleSchoolBackup,
      exportComplexBackup,
      restoreBackup,
      resetAllData,
      verifyCurrentUserPassword,
      panicModeState,
      isActiveSchoolPanicLocked,
      antiWipeAlertFa,
      clearAntiWipeAlert,
      activatePanicMode,
      deactivatePanicMode,
      vaultMeta,
      dailyRollingSnapshots,
      lastUndoSnapshot,
      softDeletedItems,
      refreshSoftDeletedItems,
      restoreSoftDeletedRecord,
      runVaultChunkedMigration,
      runDataIntegrityCheck,
      exportPhase10MigrationBundle,
      verifyMigrationBundleFile,
      executeGranularBundleRestore,
      undoLastBundleRestore,
      createDailyRollingSnapshotNow,
      restoreDailyRollingSnapshot,
      isTrainingSandbox,
      trainingSandboxEnabled,
      setTrainingSandboxEnabled,
      enterTrainingSandbox,
      switchTrainingSandboxRole,
      resetTrainingSandboxData,
      exitTrainingSandbox,
    ]
  );

  return <SystemDataContext.Provider value={value}>{children}</SystemDataContext.Provider>;
};

export function useSystemData(): SystemDataSliceValue {
  const ctx = useContext(SystemDataContext);
  if (!ctx) {
    throw new Error('useSystemData must be used inside SystemDataProvider');
  }
  return ctx;
}
