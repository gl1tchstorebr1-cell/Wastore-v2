/**
 * Fila segura de operações offline (IndexedDB) com idempotência e vínculo estrito a tenant + usuário.
 *
 * REGRA DE SEGURANÇA:
 * Apenas ações idempotentes e NÃO-FINANCEIRAS explicitamente autorizadas podem entrar na fila.
 * Pagamentos, alterações de estoque, pedidos financeiros ou mudanças administrativas irreversíveis
 * NUNCA são enfileirados nem simulados offline — exigem confirmação online do servidor.
 */

export type AllowedOfflineActionType = 'push_preferences_sync' | 'support_draft_retry';

const ALLOWED_OFFLINE_ACTION_TYPES = new Set<AllowedOfflineActionType>([
  'push_preferences_sync',
  'support_draft_retry',
]);

export interface QueuedOfflineOperation {
  id: string;
  idempotencyKey: string;
  type: AllowedOfflineActionType;
  tenantId: string;
  userId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
  lastError: string | null;
}

export interface OfflineFlushResult {
  processed: number;
  succeeded: number;
  failed: number;
}

const DB_NAME = 'zapstore_pwa_offline_queue_v1';
const STORE_NAME = 'operations';

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_tenant_user', ['tenantId', 'userId'], { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erro ao abrir IndexedDB.'));
  });
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function enqueueSafeOfflineOperation(input: {
  type: AllowedOfflineActionType;
  tenantId: string;
  userId: string;
  payload: Record<string, unknown>;
  idempotencyKey?: string;
}): Promise<QueuedOfflineOperation> {
  if (!ALLOWED_OFFLINE_ACTION_TYPES.has(input.type)) {
    throw new Error(
      'Operações financeiras, de estoque ou irreversíveis exigem conexão ativa com o servidor.'
    );
  }
  if (!input.tenantId.trim() || !input.userId.trim()) {
    throw new Error('Operação offline requer identificação válida de usuário e loja.');
  }

  const key = input.idempotencyKey?.trim() || generateIdempotencyKey();
  const record: QueuedOfflineOperation = {
    id: `${input.type}:${input.tenantId}:${input.userId}:${key}`,
    idempotencyKey: key,
    type: input.type,
    tenantId: input.tenantId.trim(),
    userId: input.userId.trim(),
    payload: input.payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
    lastError: null,
  };

  const db = await openQueueDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Falha ao salvar operação pendente.'));
    };
  });
}

export async function listPendingOfflineOperations(filter?: {
  tenantId?: string;
  userId?: string;
}): Promise<QueuedOfflineOperation[]> {
  try {
    const db = await openQueueDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const all = (req.result || []) as QueuedOfflineOperation[];
        const filtered = all.filter((item) => {
          if (filter?.tenantId && item.tenantId !== filter.tenantId) return false;
          if (filter?.userId && item.userId !== filter.userId) return false;
          return true;
        });
        resolve(filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      };
      req.onerror = () => {
        db.close();
        reject(req.error || new Error('Falha ao consultar fila offline.'));
      };
    });
  } catch {
    return [];
  }
}

export async function removeOfflineOperation(id: string): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignora
  }
}

export async function clearAllOfflineOperations(): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignora
  }
}

export async function flushOfflineOperations(
  scope: { tenantId: string; userId: string },
  executor: (operation: QueuedOfflineOperation) => Promise<void>
): Promise<OfflineFlushResult> {
  const pending = await listPendingOfflineOperations(scope);
  let succeeded = 0;
  let failed = 0;

  for (const op of pending) {
    try {
      await executor(op);
      await removeOfflineOperation(op.id);
      succeeded += 1;
    } catch (err) {
      failed += 1;
      const db = await openQueueDb().catch(() => null);
      if (db) {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({
            ...op,
            attempts: op.attempts + 1,
            lastError: err instanceof Error ? err.message : 'Erro ao sincronizar operação.',
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            resolve();
          };
        });
      }
    }
  }

  return {
    processed: pending.length,
    succeeded,
    failed,
  };
}
