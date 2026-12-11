import type { Pool, PoolClient } from 'pg';
import type {
  AuthAccessContext,
  StoreBuilderDocument,
  StoreBuilderStateResponse,
  StoreBuilderVersionSummary,
} from '../../packages/shared-types/index.ts';
import {
  isValidUuid,
  validateAndSanitizeBuilderDocument,
} from '../../packages/validation/index.ts';
import { getBuilderTemplateById } from '../../src/builder/templates.ts';
import { getServerEnv, type ServerEnvConfig } from '../config/env.ts';
import { requirePostgresPool } from '../db/postgres.ts';
import { withAuthenticatedRlsScope } from '../db/rlsContext.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { SqlQueryable } from './authService.ts';

export interface StoreBuilderServiceOptions {
  env?: ServerEnvConfig;
  db?: SqlQueryable;
}

interface BuilderConfigRow {
  store_id: string;
  active_template_id: string;
  template_version: string;
  draft_config: StoreBuilderDocument | null;
  published_config: StoreBuilderDocument | null;
  draft_version: number;
  published_version: number;
  draft_updated_at: string | null;
  published_at: string | null;
}

interface BuilderVersionRow {
  id: string;
  store_id: string;
  version_number: number;
  source: 'publish' | 'template_apply' | 'restore' | 'manual_snapshot';
  label: string;
  template_id: string;
  config?: StoreBuilderDocument;
  created_by: string | null;
  created_at: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function mapVersionRow(row: BuilderVersionRow): StoreBuilderVersionSummary {
  return {
    id: row.id,
    storeId: row.store_id,
    versionNumber: row.version_number,
    source: row.source,
    label: row.label,
    templateId: row.template_id,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function validateDocumentOrThrow(raw: unknown): StoreBuilderDocument {
  try {
    return validateAndSanitizeBuilderDocument(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Configuração do editor inválida.';
    throw new HttpError(400, 'INVALID_BUILDER_CONFIG', message);
  }
}

export function createStoreBuilderService(options: StoreBuilderServiceOptions = {}) {
  const getEnv = () => options.env ?? getServerEnv();
  const getDb = (): SqlQueryable =>
    options.db ?? (requirePostgresPool(getEnv()) as Pool | PoolClient);

  async function fetchStateWithinScope(
    scopedDb: SqlQueryable,
    storeId: string
  ): Promise<StoreBuilderStateResponse> {
    const configRes = await scopedDb.query<BuilderConfigRow>(
      `SELECT store_id,
              active_template_id,
              template_version,
              draft_config,
              published_config,
              draft_version,
              published_version,
              draft_updated_at::text,
              published_at::text
       FROM public.store_builder_configs
       WHERE store_id = $1
       LIMIT 1`,
      [storeId]
    );

    const versionsRes = await scopedDb.query<BuilderVersionRow>(
      `SELECT id,
              store_id,
              version_number,
              source,
              label,
              template_id,
              created_by,
              created_at::text
       FROM public.store_builder_versions
       WHERE store_id = $1
       ORDER BY version_number DESC
       LIMIT 25`,
      [storeId]
    );

    const row = configRes.rows[0];
    if (!row) {
      return {
        storeId,
        activeTemplateId: 'default-zapstore',
        templateVersion: '1.0.0',
        draftConfig: null,
        publishedConfig: null,
        draftVersion: 0,
        publishedVersion: 0,
        draftUpdatedAt: null,
        publishedAt: null,
        hasUnpublishedChanges: false,
        versions: versionsRes.rows.map(mapVersionRow),
      };
    }

    const hasUnpublishedChanges =
      Boolean(row.draft_config) &&
      (!row.published_config ||
        JSON.stringify(row.draft_config) !== JSON.stringify(row.published_config));

    return {
      storeId: row.store_id,
      activeTemplateId: row.active_template_id,
      templateVersion: row.template_version,
      draftConfig: row.draft_config,
      publishedConfig: row.published_config,
      draftVersion: row.draft_version,
      publishedVersion: row.published_version,
      draftUpdatedAt: row.draft_updated_at,
      publishedAt: row.published_at,
      hasUnpublishedChanges,
      versions: versionsRes.rows.map(mapVersionRow),
    };
  }

  async function insertVersionSnapshot(
    scopedDb: SqlQueryable,
    params: {
      storeId: string;
      source: 'publish' | 'template_apply' | 'restore' | 'manual_snapshot';
      label: string;
      templateId: string;
      config: StoreBuilderDocument;
      actorUserId: string;
    }
  ): Promise<StoreBuilderVersionSummary> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const nextNumRes = await scopedDb.query<{ next_num: number }>(
        `SELECT COALESCE(MAX(version_number), 0) + 1 AS next_num
         FROM public.store_builder_versions
         WHERE store_id = $1`,
        [params.storeId]
      );
      const nextNumber = Number(nextNumRes.rows[0]?.next_num ?? 1);

      const spName = `sp_builder_ver_${attempt}`;
      await scopedDb.query(`SAVEPOINT ${spName}`);
      try {
        const inserted = await scopedDb.query<BuilderVersionRow>(
          `INSERT INTO public.store_builder_versions (
             store_id,
             version_number,
             source,
             label,
             template_id,
             config,
             created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
           RETURNING id, store_id, version_number, source, label, template_id, created_by, created_at::text`,
          [
            params.storeId,
            nextNumber,
            params.source,
            params.label.slice(0, 140),
            params.templateId,
            JSON.stringify(params.config),
            params.actorUserId,
          ]
        );
        await scopedDb.query(`RELEASE SAVEPOINT ${spName}`);
        return mapVersionRow(inserted.rows[0]);
      } catch (err) {
        const pgErr = err as { code?: string };
        await scopedDb.query(`ROLLBACK TO SAVEPOINT ${spName}`).catch(() => undefined);
        await scopedDb.query(`RELEASE SAVEPOINT ${spName}`).catch(() => undefined);
        if (pgErr?.code === '23505' && attempt === 0) {
          continue;
        }
        throw err;
      }
    }

    throw new HttpError(409, 'VERSION_CONFLICT', 'Conflito ao registrar versão. Tente publicar novamente.');
  }

  async function syncPublishedTokensToStoreSettings(
    scopedDb: SqlQueryable,
    storeId: string,
    doc: StoreBuilderDocument
  ): Promise<void> {
    const { colors, typography } = doc.tokens;
    await scopedDb.query(
      `INSERT INTO public.store_settings (store_id)
       VALUES ($1)
       ON CONFLICT (store_id) DO NOTHING`,
      [storeId]
    );

    const spName = 'sp_builder_sync_settings';
    await scopedDb.query(`SAVEPOINT ${spName}`);
    try {
      await scopedDb.query(
        `UPDATE public.store_settings
         SET primary_color = $2,
             secondary_color = $3,
             accent_color = $4,
             background_color = $5,
             text_color = $6,
             font_family = $7,
             updated_at = NOW()
         WHERE store_id = $1`,
        [
          storeId,
          colors.primary,
          colors.secondary,
          colors.accent,
          colors.background,
          colors.textPrimary,
          typography.bodyFont,
        ]
      );
      await scopedDb.query(`RELEASE SAVEPOINT ${spName}`);
    } catch (err) {
      const pgErr = err as { code?: string; constraint?: string; message?: string };
      await scopedDb.query(`ROLLBACK TO SAVEPOINT ${spName}`).catch(() => undefined);
      await scopedDb.query(`RELEASE SAVEPOINT ${spName}`).catch(() => undefined);

      // Se a constraint chk_store_settings_font_family_allowed do banco ainda não tiver
      // a fonte do novo template (ex.: Jost antes da migration 0014), sincroniza as cores
      // sem abortar a publicação — o layout publicado já mantém a fonte correta em JSONB.
      if (pgErr?.code === '23514' || pgErr?.code === '42703') {
        const spFallback = 'sp_builder_sync_colors_only';
        await scopedDb.query(`SAVEPOINT ${spFallback}`);
        try {
          await scopedDb.query(
            `UPDATE public.store_settings
             SET primary_color = $2,
                 secondary_color = $3,
                 accent_color = $4,
                 background_color = $5,
                 text_color = $6,
                 updated_at = NOW()
             WHERE store_id = $1`,
            [
              storeId,
              colors.primary,
              colors.secondary,
              colors.accent,
              colors.background,
              colors.textPrimary,
            ]
          );
          await scopedDb.query(`RELEASE SAVEPOINT ${spFallback}`);
          return;
        } catch {
          await scopedDb.query(`ROLLBACK TO SAVEPOINT ${spFallback}`).catch(() => undefined);
          await scopedDb.query(`RELEASE SAVEPOINT ${spFallback}`).catch(() => undefined);
          return;
        }
      }

      throw err;
    }
  }

  /**
   * Retorna estado completo do Visual Store Builder (rascunho, publicado e histórico) sob RLS.
   */
  const getStoreBuilderState = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<StoreBuilderStateResponse> => {
    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => fetchStateWithinScope(scopedDb, storeId)
    );
  };

  /**
   * Salva rascunho validado do Visual Store Builder sem alterar a versão publicada ao público.
   */
  const saveStoreBuilderDraft = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<StoreBuilderStateResponse> => {
    if (!isPlainObject(rawBody)) {
      throw new HttpError(400, 'INVALID_PAYLOAD', 'Payload de rascunho inválido.');
    }

    const doc = validateDocumentOrThrow(rawBody.config ?? rawBody.draftConfig ?? rawBody);

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        await scopedDb.query(
          `INSERT INTO public.store_builder_configs (
             store_id,
             active_template_id,
             template_version,
             draft_config,
             draft_version,
             draft_updated_at,
             updated_by,
             updated_at
           )
           VALUES ($1, $2, $3, $4::jsonb, 1, NOW(), $5, NOW())
           ON CONFLICT (store_id) DO UPDATE
           SET active_template_id = EXCLUDED.active_template_id,
               template_version = EXCLUDED.template_version,
               draft_config = EXCLUDED.draft_config,
               draft_version = public.store_builder_configs.draft_version + 1,
               draft_updated_at = NOW(),
               updated_by = EXCLUDED.updated_by,
               updated_at = NOW()`,
          [storeId, doc.templateId, doc.templateVersion, JSON.stringify(doc), actor.user.id]
        );

        return fetchStateWithinScope(scopedDb, storeId);
      }
    );
  };

  /**
   * Publica o layout validado para a vitrine pública, registra versão no histórico
   * e sincroniza os tokens principais em public.store_settings.
   */
  const publishStoreBuilder = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<StoreBuilderStateResponse> => {
    const body = isPlainObject(rawBody) ? rawBody : {};
    const customLabel =
      typeof body.label === 'string' && body.label.trim().length > 0
        ? body.label.trim().slice(0, 120)
        : null;

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        let docToPublish: StoreBuilderDocument;

        if (body.config !== undefined) {
          docToPublish = validateDocumentOrThrow(body.config);
        } else {
          const existing = await scopedDb.query<{ draft_config: StoreBuilderDocument | null }>(
            `SELECT draft_config FROM public.store_builder_configs WHERE store_id = $1 LIMIT 1`,
            [storeId]
          );
          if (!existing.rows[0]?.draft_config) {
            throw new HttpError(
              400,
              'NO_DRAFT_TO_PUBLISH',
              'Nenhum rascunho salvo encontrado para publicação.'
            );
          }
          docToPublish = validateDocumentOrThrow(existing.rows[0].draft_config);
        }

        await scopedDb.query(
          `INSERT INTO public.store_builder_configs (
             store_id,
             active_template_id,
             template_version,
             draft_config,
             published_config,
             draft_version,
             published_version,
             draft_updated_at,
             published_at,
             updated_by,
             updated_at
           )
           VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, 1, 1, NOW(), NOW(), $5, NOW())
           ON CONFLICT (store_id) DO UPDATE
           SET active_template_id = EXCLUDED.active_template_id,
               template_version = EXCLUDED.template_version,
               draft_config = EXCLUDED.draft_config,
               published_config = EXCLUDED.published_config,
               draft_version = public.store_builder_configs.draft_version + 1,
               published_version = public.store_builder_configs.published_version + 1,
               draft_updated_at = NOW(),
               published_at = NOW(),
               updated_by = EXCLUDED.updated_by,
               updated_at = NOW()`,
          [
            storeId,
            docToPublish.templateId,
            docToPublish.templateVersion,
            JSON.stringify(docToPublish),
            actor.user.id,
          ]
        );

        await insertVersionSnapshot(scopedDb, {
          storeId,
          source: 'publish',
          label: customLabel || `Publicação — ${docToPublish.templateName}`,
          templateId: docToPublish.templateId,
          config: docToPublish,
          actorUserId: actor.user.id,
        });

        await syncPublishedTokensToStoreSettings(scopedDb, storeId, docToPublish);

        return fetchStateWithinScope(scopedDb, storeId);
      }
    );
  };

  /**
   * Aplica um template completo de forma independente para esta loja:
   * - Cria snapshot automático do layout anterior para rollback seguro
   * - Nunca altera produtos, categorias, pedidos, clientes ou dados comerciais
   * - Nunca altera o template original nem outras lojas
   */
  const applyStoreBuilderTemplate = async (
    actor: AuthAccessContext,
    storeId: string,
    rawBody: unknown
  ): Promise<StoreBuilderStateResponse> => {
    if (!isPlainObject(rawBody)) {
      throw new HttpError(400, 'INVALID_PAYLOAD', 'Payload de aplicação de template inválido.');
    }

    const templateId = typeof rawBody.templateId === 'string' ? rawBody.templateId.trim() : '';
    const template = getBuilderTemplateById(templateId);
    if (!template) {
      throw new HttpError(404, 'TEMPLATE_NOT_FOUND', 'Template solicitado não encontrado.');
    }

    const publishImmediately = rawBody.publishImmediately === true;

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        // Carrega dados básicos reais da loja para personalizar o documento clonado
        const storeRes = await scopedDb.query<{
          name: string;
          commercial_name: string | null;
          logo_url: string | null;
        }>(
          `SELECT s.name, s.commercial_name, ss.logo_url
           FROM public.stores s
           LEFT JOIN public.store_settings ss ON ss.store_id = s.id
           WHERE s.id = $1
           LIMIT 1`,
          [storeId]
        );
        const storeMeta = storeRes.rows[0];
        if (!storeMeta) {
          throw new HttpError(403, 'STORE_ACCESS_DENIED', 'Acesso negado ao estabelecimento.');
        }

        // Snapshot automático do layout anterior (se houver) antes de trocar de template
        const currentRes = await scopedDb.query<BuilderConfigRow>(
          `SELECT store_id, active_template_id, template_version, draft_config, published_config,
                  draft_version, published_version, draft_updated_at::text, published_at::text
           FROM public.store_builder_configs
           WHERE store_id = $1
           LIMIT 1`,
          [storeId]
        );
        const previousDoc =
          currentRes.rows[0]?.published_config ?? currentRes.rows[0]?.draft_config ?? null;
        if (previousDoc) {
          await insertVersionSnapshot(scopedDb, {
            storeId,
            source: 'template_apply',
            label: `Backup automático antes de "${template.name}"`,
            templateId: previousDoc.templateId || currentRes.rows[0].active_template_id,
            config: previousDoc,
            actorUserId: actor.user.id,
          });
        }

        const freshDoc = validateDocumentOrThrow(
          template.createDocument({
            storeName: storeMeta.commercial_name || storeMeta.name,
            logoUrl: storeMeta.logo_url,
          })
        );

        if (publishImmediately) {
          await scopedDb.query(
            `INSERT INTO public.store_builder_configs (
               store_id, active_template_id, template_version, draft_config, published_config,
               draft_version, published_version, draft_updated_at, published_at, updated_by, updated_at
             )
             VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, 1, 1, NOW(), NOW(), $5, NOW())
             ON CONFLICT (store_id) DO UPDATE
             SET active_template_id = EXCLUDED.active_template_id,
                 template_version = EXCLUDED.template_version,
                 draft_config = EXCLUDED.draft_config,
                 published_config = EXCLUDED.published_config,
                 draft_version = public.store_builder_configs.draft_version + 1,
                 published_version = public.store_builder_configs.published_version + 1,
                 draft_updated_at = NOW(),
                 published_at = NOW(),
                 updated_by = EXCLUDED.updated_by,
                 updated_at = NOW()`,
            [storeId, template.id, template.version, JSON.stringify(freshDoc), actor.user.id]
          );

          await insertVersionSnapshot(scopedDb, {
            storeId,
            source: 'publish',
            label: `Template aplicado e publicado — ${template.name}`,
            templateId: template.id,
            config: freshDoc,
            actorUserId: actor.user.id,
          });

          await syncPublishedTokensToStoreSettings(scopedDb, storeId, freshDoc);
        } else {
          await scopedDb.query(
            `INSERT INTO public.store_builder_configs (
               store_id, active_template_id, template_version, draft_config,
               draft_version, draft_updated_at, updated_by, updated_at
             )
             VALUES ($1, $2, $3, $4::jsonb, 1, NOW(), $5, NOW())
             ON CONFLICT (store_id) DO UPDATE
             SET active_template_id = EXCLUDED.active_template_id,
                 template_version = EXCLUDED.template_version,
                 draft_config = EXCLUDED.draft_config,
                 draft_version = public.store_builder_configs.draft_version + 1,
                 draft_updated_at = NOW(),
                 updated_by = EXCLUDED.updated_by,
                 updated_at = NOW()`,
            [storeId, template.id, template.version, JSON.stringify(freshDoc), actor.user.id]
          );
        }

        return fetchStateWithinScope(scopedDb, storeId);
      }
    );
  };

  /**
   * Lista o histórico de versões salvas do Visual Store Builder desta loja.
   */
  const listStoreBuilderVersions = async (
    actor: AuthAccessContext,
    storeId: string
  ): Promise<StoreBuilderVersionSummary[]> => {
    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const res = await scopedDb.query<BuilderVersionRow>(
          `SELECT id, store_id, version_number, source, label, template_id, created_by, created_at::text
           FROM public.store_builder_versions
           WHERE store_id = $1
           ORDER BY version_number DESC
           LIMIT 30`,
          [storeId]
        );
        return res.rows.map(mapVersionRow);
      }
    );
  };

  /**
   * Restaura uma versão anterior (estritamente pertencente ao mesmo store_id sob RLS).
   */
  const restoreStoreBuilderVersion = async (
    actor: AuthAccessContext,
    storeId: string,
    versionId: string,
    rawBody?: unknown
  ): Promise<StoreBuilderStateResponse> => {
    if (!isValidUuid(versionId)) {
      throw new HttpError(400, 'INVALID_VERSION_ID', 'Identificador de versão inválido.');
    }

    const body = isPlainObject(rawBody) ? rawBody : {};
    const publishImmediately = body.publishImmediately === true;

    return withAuthenticatedRlsScope(
      { actorUserId: actor.user.id, db: getDb(), env: getEnv() },
      async (scopedDb) => {
        const versionRes = await scopedDb.query<BuilderVersionRow>(
          `SELECT id, store_id, version_number, source, label, template_id, config, created_by, created_at::text
           FROM public.store_builder_versions
           WHERE id = $1 AND store_id = $2
           LIMIT 1`,
          [versionId, storeId]
        );

        const targetVersion = versionRes.rows[0];
        if (!targetVersion || !targetVersion.config) {
          throw new HttpError(
            404,
            'VERSION_NOT_FOUND',
            'Versão solicitada não encontrada neste estabelecimento.'
          );
        }

        const restoredDoc = validateDocumentOrThrow(targetVersion.config);

        if (publishImmediately) {
          await scopedDb.query(
            `INSERT INTO public.store_builder_configs (
               store_id, active_template_id, template_version, draft_config, published_config,
               draft_version, published_version, draft_updated_at, published_at, updated_by, updated_at
             )
             VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, 1, 1, NOW(), NOW(), $5, NOW())
             ON CONFLICT (store_id) DO UPDATE
             SET active_template_id = EXCLUDED.active_template_id,
                 template_version = EXCLUDED.template_version,
                 draft_config = EXCLUDED.draft_config,
                 published_config = EXCLUDED.published_config,
                 draft_version = public.store_builder_configs.draft_version + 1,
                 published_version = public.store_builder_configs.published_version + 1,
                 draft_updated_at = NOW(),
                 published_at = NOW(),
                 updated_by = EXCLUDED.updated_by,
                 updated_at = NOW()`,
            [
              storeId,
              restoredDoc.templateId,
              restoredDoc.templateVersion,
              JSON.stringify(restoredDoc),
              actor.user.id,
            ]
          );

          await insertVersionSnapshot(scopedDb, {
            storeId,
            source: 'restore',
            label: `Restaurada versão #${targetVersion.version_number} (${targetVersion.label})`,
            templateId: restoredDoc.templateId,
            config: restoredDoc,
            actorUserId: actor.user.id,
          });

          await syncPublishedTokensToStoreSettings(scopedDb, storeId, restoredDoc);
        } else {
          await scopedDb.query(
            `INSERT INTO public.store_builder_configs (
               store_id, active_template_id, template_version, draft_config,
               draft_version, draft_updated_at, updated_by, updated_at
             )
             VALUES ($1, $2, $3, $4::jsonb, 1, NOW(), $5, NOW())
             ON CONFLICT (store_id) DO UPDATE
             SET active_template_id = EXCLUDED.active_template_id,
                 template_version = EXCLUDED.template_version,
                 draft_config = EXCLUDED.draft_config,
                 draft_version = public.store_builder_configs.draft_version + 1,
                 draft_updated_at = NOW(),
                 updated_by = EXCLUDED.updated_by,
                 updated_at = NOW()`,
            [
              storeId,
              restoredDoc.templateId,
              restoredDoc.templateVersion,
              JSON.stringify(restoredDoc),
              actor.user.id,
            ]
          );
        }

        return fetchStateWithinScope(scopedDb, storeId);
      }
    );
  };

  return {
    getStoreBuilderState,
    saveStoreBuilderDraft,
    publishStoreBuilder,
    applyStoreBuilderTemplate,
    listStoreBuilderVersions,
    restoreStoreBuilderVersion,
  };
}

export type StoreBuilderService = ReturnType<typeof createStoreBuilderService>;
