import type {
  CollectionName,
  DailyRollingSnapshot,
  MigrationVaultMeta,
  PanicModeState,
} from '../../types/domain';
import type { SeedDataset } from './seedConstants';

const DEFAULT_CHABOKAN_API_BASE = 'https://nodejs-55ff5e17f5.chbkn.dev';
const REQUEST_TIMEOUT_MS = 6000;

export interface RemoteVaultBundle {
  vaultMeta: MigrationVaultMeta;
  panicModeState: PanicModeState;
  preMigrationSnapshot: string | null;
  dailyRollingSnapshots: DailyRollingSnapshot[];
}

interface SnapshotResponse {
  ok: boolean;
  skipped?: boolean;
  revision?: number;
  updatedAt?: string;
  dataset?: SeedDataset | null;
  vaultBundle?: RemoteVaultBundle | null;
}

interface HealthResponse {
  ok: boolean;
  revision?: number;
  hasData?: boolean;
  updatedAt?: string;
}

function resolveApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host.endsWith('.chbkn.dev') || host.endsWith('.chabokan.net')) {
      return '';
    }
  }
  return DEFAULT_CHABOKAN_API_BASE;
}

async function fetchWithTimeout(
  url: string,
  options?: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export class ChabokanRemoteSyncClient {
  private readonly baseUrl: string;
  private serverRevision = 0;
  private inFlightMutations = 0;

  constructor() {
    this.baseUrl = resolveApiBaseUrl();
  }

  public getRevision(): number {
    return this.serverRevision;
  }

  public isBusy(): boolean {
    return this.inFlightMutations > 0;
  }

  public async checkHealth(): Promise<HealthResponse | null> {
    try {
      const res = await fetchWithTimeout(`${this.baseUrl}/api/health`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      return (await res.json()) as HealthResponse;
    } catch {
      return null;
    }
  }

  public async pullSnapshot(): Promise<SnapshotResponse | null> {
    try {
      const res = await fetchWithTimeout(
        `${this.baseUrl}/api/snapshot`,
        { method: 'GET', cache: 'no-store' },
        12000
      );
      if (!res.ok) return null;
      const data = (await res.json()) as SnapshotResponse;
      if (data.ok && typeof data.revision === 'number') {
        this.serverRevision = Math.max(this.serverRevision, data.revision);
      }
      return data;
    } catch {
      return null;
    }
  }

  public async pushSnapshot(params: {
    dataset: SeedDataset;
    vaultBundle: RemoteVaultBundle;
    onlyIfEmpty?: boolean;
  }): Promise<SnapshotResponse | null> {
    this.inFlightMutations += 1;
    try {
      const res = await fetchWithTimeout(
        `${this.baseUrl}/api/snapshot`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        },
        15000
      );
      if (!res.ok) return null;
      const data = (await res.json()) as SnapshotResponse;
      if (data.ok && typeof data.revision === 'number') {
        this.serverRevision = Math.max(this.serverRevision, data.revision);
      }
      return data;
    } catch {
      return null;
    } finally {
      this.inFlightMutations = Math.max(0, this.inFlightMutations - 1);
    }
  }

  public async pushUpsert(collection: CollectionName, items: unknown[]): Promise<void> {
    if (items.length === 0) return;
    this.inFlightMutations += 1;
    try {
      const res = await fetchWithTimeout(`${this.baseUrl}/api/mutate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'upsert', collection, items }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; revision?: number };
        if (data.ok && typeof data.revision === 'number') {
          this.serverRevision = Math.max(this.serverRevision, data.revision);
        }
      }
    } catch {
      // Ignore transient offline errors
    } finally {
      this.inFlightMutations = Math.max(0, this.inFlightMutations - 1);
    }
  }

  public async pushSoftDelete(
    collection: CollectionName,
    schoolId: string,
    id: string,
    record: unknown,
    restore = false
  ): Promise<void> {
    this.inFlightMutations += 1;
    try {
      const res = await fetchWithTimeout(`${this.baseUrl}/api/mutate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: restore ? 'restore_soft_delete' : 'soft_delete',
          collection,
          schoolId,
          id,
          record,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; revision?: number };
        if (data.ok && typeof data.revision === 'number') {
          this.serverRevision = Math.max(this.serverRevision, data.revision);
        }
      }
    } catch {
      // Ignore transient offline errors
    } finally {
      this.inFlightMutations = Math.max(0, this.inFlightMutations - 1);
    }
  }

  public async pushVaultBundle(vaultBundle: RemoteVaultBundle): Promise<void> {
    this.inFlightMutations += 1;
    try {
      const res = await fetchWithTimeout(`${this.baseUrl}/api/mutate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'vault', vaultBundle }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; revision?: number };
        if (data.ok && typeof data.revision === 'number') {
          this.serverRevision = Math.max(this.serverRevision, data.revision);
        }
      }
    } catch {
      // Ignore transient offline errors
    } finally {
      this.inFlightMutations = Math.max(0, this.inFlightMutations - 1);
    }
  }
}

export const chabokanSyncClient = new ChabokanRemoteSyncClient();
