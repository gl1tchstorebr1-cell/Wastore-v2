import type {
  QrCodeMode,
  QrCodeType,
  QrDesignConfig,
  QrPayloadConfig,
  StoreQrCodeRecord,
} from '../../../packages/shared-types/qrcode';
import { apiClient, ApiClientError } from '../api/httpClient';

export interface QrCodeMutationInput {
  name: string;
  qrType: QrCodeType;
  mode: QrCodeMode;
  isActive?: boolean;
  targetUrl?: string | null;
  encodedContent: string;
  payloadConfig: QrPayloadConfig;
  designConfig: QrDesignConfig;
  resourceType?: string | null;
  resourceId?: string | null;
  resourceLabel?: string | null;
  campaignTag?: string | null;
}

export interface QrServiceRequestContext {
  storeId: string;
  storeSlug?: string;
  accessToken?: string;
  actorId?: string;
  actorName?: string;
  useRemoteApi: boolean;
}

export interface PublicResolvedQrPayload {
  shortCode: string;
  targetUrl: string;
  name: string;
  qrType: QrCodeType;
  storeName: string;
  storeSlug: string;
}

const LOCAL_QR_PREFIX = 'zap_store_qrcodes_v1_';
const LOCAL_SHORTCODE_INDEX_KEY = 'zap_store_qrcodes_short_index_v1';

function getStorageKey(storeId: string): string {
  return `${LOCAL_QR_PREFIX}${storeId || 'default'}`;
}

function generateLocalShortCode(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  const values = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(values);
  } else {
    for (let i = 0; i < length; i++) values[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < length; i++) {
    out += alphabet[values[i] % alphabet.length];
  }
  return out;
}

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `qr-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readLocalQrList(storeId: string): StoreQrCodeRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey(storeId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoreQrCodeRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalQrList(storeId: string, list: StoreQrCodeRecord[], storeSlug = '', storeName = ''): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(storeId), JSON.stringify(list));
    // Atualiza índice global de shortCodes para que /q/:shortCode funcione mesmo no modo local
    const rawIndex = localStorage.getItem(LOCAL_SHORTCODE_INDEX_KEY);
    const index: Record<string, { storeId: string; storeSlug: string; storeName: string }> =
      rawIndex ? JSON.parse(rawIndex) : {};
    for (const item of list) {
      if (item.shortCode) {
        index[item.shortCode.toLowerCase()] = {
          storeId,
          storeSlug: storeSlug || index[item.shortCode.toLowerCase()]?.storeSlug || '',
          storeName: storeName || index[item.shortCode.toLowerCase()]?.storeName || 'Loja',
        };
      }
    }
    localStorage.setItem(LOCAL_SHORTCODE_INDEX_KEY, JSON.stringify(index));
  } catch {
    // Ignora quota errors sem quebrar a UI
  }
}

function isNetworkOrUnavailableError(err: unknown): boolean {
  if (err instanceof ApiClientError) {
    return err.status === 0 || err.status === 404 || err.status === 502 || err.status === 503;
  }
  return false;
}

export async function listStoreQrCodes(ctx: QrServiceRequestContext): Promise<StoreQrCodeRecord[]> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      const data = await apiClient.get<StoreQrCodeRecord[]>(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes`,
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
      if (Array.isArray(data)) {
        writeLocalQrList(ctx.storeId, data, ctx.storeSlug);
        return data;
      }
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }
  return readLocalQrList(ctx.storeId);
}

export async function createStoreQrCode(
  ctx: QrServiceRequestContext,
  input: QrCodeMutationInput,
  storeName = ''
): Promise<StoreQrCodeRecord> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      const created = await apiClient.post<StoreQrCodeRecord>(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes`,
        input,
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
      const current = readLocalQrList(ctx.storeId).filter((i) => i.id !== created.id);
      writeLocalQrList(ctx.storeId, [created, ...current], ctx.storeSlug, storeName);
      return created;
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }

  const now = new Date().toISOString();
  const shortCode = input.mode === 'dynamic' ? generateLocalShortCode(8) : null;
  const record: StoreQrCodeRecord = {
    id: generateLocalId(),
    storeId: ctx.storeId,
    shortCode,
    name: input.name.trim(),
    qrType: input.qrType,
    mode: input.mode,
    isActive: input.isActive ?? true,
    targetUrl: input.targetUrl ?? null,
    encodedContent: input.encodedContent,
    payloadConfig: input.payloadConfig,
    designConfig: input.designConfig,
    resourceType: input.resourceType ?? null,
    resourceId: input.resourceId ?? null,
    resourceLabel: input.resourceLabel ?? null,
    campaignTag: input.campaignTag ?? null,
    scanCount: 0,
    downloadCount: 0,
    createdBy: ctx.actorId ?? null,
    createdByName: ctx.actorName ?? 'Administrador',
    updatedBy: ctx.actorId ?? null,
    updatedByName: ctx.actorName ?? 'Administrador',
    createdAt: now,
    updatedAt: now,
  };

  const next = [record, ...readLocalQrList(ctx.storeId)];
  writeLocalQrList(ctx.storeId, next, ctx.storeSlug, storeName);
  return record;
}

export async function updateStoreQrCode(
  ctx: QrServiceRequestContext,
  qrId: string,
  input: Partial<QrCodeMutationInput>,
  storeName = ''
): Promise<StoreQrCodeRecord> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      const updated = await apiClient.patch<StoreQrCodeRecord>(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes/${encodeURIComponent(qrId)}`,
        input,
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
      const list = readLocalQrList(ctx.storeId);
      const next = list.map((item) => (item.id === qrId ? updated : item));
      writeLocalQrList(ctx.storeId, next, ctx.storeSlug, storeName);
      return updated;
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }

  const list = readLocalQrList(ctx.storeId);
  const existing = list.find((item) => item.id === qrId);
  if (!existing) {
    throw new Error('QR Code não encontrado.');
  }

  const nextMode = input.mode ?? existing.mode;
  const updated: StoreQrCodeRecord = {
    ...existing,
    ...input,
    shortCode: nextMode === 'dynamic' ? existing.shortCode || generateLocalShortCode(8) : existing.shortCode,
    updatedBy: ctx.actorId ?? existing.updatedBy,
    updatedByName: ctx.actorName ?? existing.updatedByName,
    updatedAt: new Date().toISOString(),
  };

  const next = list.map((item) => (item.id === qrId ? updated : item));
  writeLocalQrList(ctx.storeId, next, ctx.storeSlug, storeName);
  return updated;
}

export async function duplicateStoreQrCode(
  ctx: QrServiceRequestContext,
  qrId: string,
  storeName = ''
): Promise<StoreQrCodeRecord> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      const duplicated = await apiClient.post<StoreQrCodeRecord>(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes/${encodeURIComponent(qrId)}/duplicate`,
        {},
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
      const current = readLocalQrList(ctx.storeId);
      writeLocalQrList(ctx.storeId, [duplicated, ...current], ctx.storeSlug, storeName);
      return duplicated;
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }

  const list = readLocalQrList(ctx.storeId);
  const source = list.find((item) => item.id === qrId);
  if (!source) {
    throw new Error('QR Code original não encontrado.');
  }

  const now = new Date().toISOString();
  const copy: StoreQrCodeRecord = {
    ...source,
    id: generateLocalId(),
    shortCode: source.mode === 'dynamic' ? generateLocalShortCode(8) : null,
    name: `${source.name} (Cópia)`.slice(0, 120),
    isActive: true,
    scanCount: 0,
    downloadCount: 0,
    createdBy: ctx.actorId ?? source.createdBy,
    createdByName: ctx.actorName ?? source.createdByName,
    updatedBy: ctx.actorId ?? source.updatedBy,
    updatedByName: ctx.actorName ?? source.updatedByName,
    createdAt: now,
    updatedAt: now,
  };

  writeLocalQrList(ctx.storeId, [copy, ...list], ctx.storeSlug, storeName);
  return copy;
}

export async function deleteStoreQrCode(
  ctx: QrServiceRequestContext,
  qrId: string
): Promise<void> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      await apiClient.delete(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes/${encodeURIComponent(qrId)}`,
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }

  const list = readLocalQrList(ctx.storeId).filter((item) => item.id !== qrId);
  writeLocalQrList(ctx.storeId, list, ctx.storeSlug);
}

export async function recordQrCodeDownload(
  ctx: QrServiceRequestContext,
  qrId: string
): Promise<number> {
  if (ctx.useRemoteApi && ctx.accessToken && ctx.storeId) {
    try {
      const res = await apiClient.post<{ id: string; downloadCount: number }>(
        `/api/stores/${encodeURIComponent(ctx.storeId)}/qrcodes/${encodeURIComponent(qrId)}/download`,
        {},
        { accessToken: ctx.accessToken, storeSlug: ctx.storeSlug }
      );
      const list = readLocalQrList(ctx.storeId).map((item) =>
        item.id === qrId ? { ...item, downloadCount: res.downloadCount } : item
      );
      writeLocalQrList(ctx.storeId, list, ctx.storeSlug);
      return res.downloadCount;
    } catch (err) {
      if (!isNetworkOrUnavailableError(err)) throw err;
    }
  }

  const list = readLocalQrList(ctx.storeId);
  let nextCount = 1;
  const next = list.map((item) => {
    if (item.id === qrId) {
      nextCount = (item.downloadCount || 0) + 1;
      return { ...item, downloadCount: nextCount };
    }
    return item;
  });
  writeLocalQrList(ctx.storeId, next, ctx.storeSlug);
  return nextCount;
}

export async function resolvePublicDynamicQr(shortCode: string): Promise<PublicResolvedQrPayload> {
  const cleanCode = shortCode.trim().toLowerCase();
  try {
    return await apiClient.get<PublicResolvedQrPayload>(
      `/api/public/qrcodes/${encodeURIComponent(cleanCode)}`
    );
  } catch (err) {
    // Fallback local apenas para prévia offline/localStorage
    if (typeof window !== 'undefined' && isNetworkOrUnavailableError(err)) {
      try {
        const rawIndex = localStorage.getItem(LOCAL_SHORTCODE_INDEX_KEY);
        const index = rawIndex
          ? (JSON.parse(rawIndex) as Record<
              string,
              { storeId: string; storeSlug: string; storeName: string }
            >)
          : {};
        const entry = index[cleanCode];
        if (entry) {
          const list = readLocalQrList(entry.storeId);
          const match = list.find(
            (item) => item.shortCode && item.shortCode.toLowerCase() === cleanCode
          );
          if (match) {
            if (!match.isActive) {
              throw new ApiClientError({
                status: 410,
                code: 'QR_CODE_INACTIVE',
                message: 'Este QR Code está pausado no momento.',
              });
            }
            if (!match.targetUrl) {
              throw new ApiClientError({
                status: 410,
                code: 'QR_INVALID_DESTINATION',
                message: 'Destino do QR Code indisponível.',
              });
            }
            const updated = list.map((item) =>
              item.id === match.id ? { ...item, scanCount: (item.scanCount || 0) + 1 } : item
            );
            writeLocalQrList(entry.storeId, updated, entry.storeSlug, entry.storeName);
            return {
              shortCode: match.shortCode!,
              targetUrl: match.targetUrl,
              name: match.name,
              qrType: match.qrType,
              storeName: entry.storeName || 'Loja',
              storeSlug: entry.storeSlug || '',
            };
          }
        }
      } catch (localErr) {
        if (localErr instanceof ApiClientError) throw localErr;
      }
    }
    throw err;
  }
}
