import type {
  StoreBuilderDocument,
  StoreBuilderStateResponse,
  StoreBuilderVersionSummary,
  UploadedBrandingAssetResult,
} from '@shared';
import { validateAndSanitizeBuilderDocument } from '@validation';
import { getBuilderTemplateById } from '../../builder/templates';
import { apiClient } from '../api/httpClient';
import { frontendBrandingService } from '../branding/brandingService';

const LOCAL_DRAFT_KEY = 'zap_builder_draft_v1';
const LOCAL_PUBLISHED_KEY = 'zap_builder_published_v1';
const LOCAL_VERSIONS_KEY = 'zap_builder_versions_v1';

interface LocalVersionItem extends StoreBuilderVersionSummary {
  config: StoreBuilderDocument;
}

function safeReadLocal<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeWriteLocal(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora quota errors no modo local
  }
}

export const localBuilderStorage = {
  getPublishedDocument(): StoreBuilderDocument | null {
    return safeReadLocal<StoreBuilderDocument>(LOCAL_PUBLISHED_KEY);
  },

  getState(storeId: string): StoreBuilderStateResponse {
    const draft = safeReadLocal<StoreBuilderDocument>(LOCAL_DRAFT_KEY);
    const published = safeReadLocal<StoreBuilderDocument>(LOCAL_PUBLISHED_KEY);
    const versions = safeReadLocal<LocalVersionItem[]>(LOCAL_VERSIONS_KEY) ?? [];
    const activeDoc = draft ?? published;

    return {
      storeId,
      activeTemplateId: activeDoc?.templateId ?? 'default-zapstore',
      templateVersion: activeDoc?.templateVersion ?? '1.0.0',
      draftConfig: draft,
      publishedConfig: published,
      draftVersion: draft ? versions.length + 1 : 0,
      publishedVersion: published ? Math.max(1, versions.filter((v) => v.source === 'publish').length) : 0,
      draftUpdatedAt: draft?.updatedAt ?? null,
      publishedAt: published?.updatedAt ?? null,
      hasUnpublishedChanges:
        Boolean(draft) && (!published || JSON.stringify(draft) !== JSON.stringify(published)),
      versions: versions.map(({ config: _cfg, ...summary }) => summary),
    };
  },

  saveDraft(storeId: string, config: StoreBuilderDocument): StoreBuilderStateResponse {
    const sanitized = validateAndSanitizeBuilderDocument(config);
    safeWriteLocal(LOCAL_DRAFT_KEY, sanitized);
    return this.getState(storeId);
  },

  publish(storeId: string, config: StoreBuilderDocument, label?: string): StoreBuilderStateResponse {
    const sanitized = validateAndSanitizeBuilderDocument(config);
    safeWriteLocal(LOCAL_DRAFT_KEY, sanitized);
    safeWriteLocal(LOCAL_PUBLISHED_KEY, sanitized);

    const existing = safeReadLocal<LocalVersionItem[]>(LOCAL_VERSIONS_KEY) ?? [];
    const nextNum = existing.length > 0 ? Math.max(...existing.map((v) => v.versionNumber)) + 1 : 1;
    const snapshot: LocalVersionItem = {
      id: `local-v-${Date.now()}`,
      storeId,
      versionNumber: nextNum,
      source: 'publish',
      label: label || `Publicação — ${sanitized.templateName}`,
      templateId: sanitized.templateId,
      createdBy: 'local-admin',
      createdAt: new Date().toISOString(),
      config: sanitized,
    };
    safeWriteLocal(LOCAL_VERSIONS_KEY, [snapshot, ...existing].slice(0, 20));
    return this.getState(storeId);
  },

  applyTemplate(
    storeId: string,
    templateId: string,
    storeName: string,
    publishImmediately = false
  ): StoreBuilderStateResponse {
    const template = getBuilderTemplateById(templateId);
    if (!template) {
      throw new Error('Template não encontrado.');
    }

    const current =
      safeReadLocal<StoreBuilderDocument>(LOCAL_PUBLISHED_KEY) ??
      safeReadLocal<StoreBuilderDocument>(LOCAL_DRAFT_KEY);

    if (current) {
      const existing = safeReadLocal<LocalVersionItem[]>(LOCAL_VERSIONS_KEY) ?? [];
      const nextNum =
        existing.length > 0 ? Math.max(...existing.map((v) => v.versionNumber)) + 1 : 1;
      const backup: LocalVersionItem = {
        id: `local-bkp-${Date.now()}`,
        storeId,
        versionNumber: nextNum,
        source: 'template_apply',
        label: `Backup automático antes de "${template.name}"`,
        templateId: current.templateId,
        createdBy: 'local-admin',
        createdAt: new Date().toISOString(),
        config: current,
      };
      safeWriteLocal(LOCAL_VERSIONS_KEY, [backup, ...existing].slice(0, 20));
    }

    const doc = validateAndSanitizeBuilderDocument(template.createDocument({ storeName }));
    if (publishImmediately) {
      return this.publish(storeId, doc, `Template aplicado — ${template.name}`);
    }
    return this.saveDraft(storeId, doc);
  },

  restoreVersion(
    storeId: string,
    versionId: string,
    publishImmediately = false
  ): StoreBuilderStateResponse {
    const existing = safeReadLocal<LocalVersionItem[]>(LOCAL_VERSIONS_KEY) ?? [];
    const target = existing.find((v) => v.id === versionId);
    if (!target) {
      throw new Error('Versão não encontrada.');
    }
    if (publishImmediately) {
      return this.publish(storeId, target.config, `Restaurada versão #${target.versionNumber}`);
    }
    return this.saveDraft(storeId, target.config);
  },
};

export const frontendBuilderService = {
  getState(accessToken: string, storeId: string): Promise<StoreBuilderStateResponse> {
    return apiClient.get<StoreBuilderStateResponse>(
      `/stores/${encodeURIComponent(storeId)}/builder`,
      { accessToken }
    );
  },

  saveDraft(
    accessToken: string,
    storeId: string,
    config: StoreBuilderDocument
  ): Promise<StoreBuilderStateResponse> {
    return apiClient.put<StoreBuilderStateResponse>(
      `/stores/${encodeURIComponent(storeId)}/builder/draft`,
      { config },
      { accessToken }
    );
  },

  publish(
    accessToken: string,
    storeId: string,
    config: StoreBuilderDocument,
    label?: string
  ): Promise<StoreBuilderStateResponse> {
    return apiClient.post<StoreBuilderStateResponse>(
      `/stores/${encodeURIComponent(storeId)}/builder/publish`,
      { config, label },
      { accessToken }
    );
  },

  applyTemplate(
    accessToken: string,
    storeId: string,
    templateId: string,
    publishImmediately = false
  ): Promise<StoreBuilderStateResponse> {
    return apiClient.post<StoreBuilderStateResponse>(
      `/stores/${encodeURIComponent(storeId)}/builder/apply-template`,
      { templateId, publishImmediately },
      { accessToken }
    );
  },

  listVersions(accessToken: string, storeId: string): Promise<StoreBuilderVersionSummary[]> {
    return apiClient.get<StoreBuilderVersionSummary[]>(
      `/stores/${encodeURIComponent(storeId)}/builder/versions`,
      { accessToken }
    );
  },

  restoreVersion(
    accessToken: string,
    storeId: string,
    versionId: string,
    publishImmediately = false
  ): Promise<StoreBuilderStateResponse> {
    return apiClient.post<StoreBuilderStateResponse>(
      `/stores/${encodeURIComponent(storeId)}/builder/versions/${encodeURIComponent(versionId)}/restore`,
      { publishImmediately },
      { accessToken }
    );
  },

  async uploadBuilderImage(
    accessToken: string,
    storeId: string,
    file: File
  ): Promise<UploadedBrandingAssetResult> {
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
      reader.readAsDataURL(file);
    });

    const result = await frontendBrandingService.uploadStoreBrandingAsset(accessToken, storeId, {
      kind: 'builder_asset',
      mimeType: file.type,
      fileName: file.name,
      dataBase64,
    });
    return result.asset;
  },
};
