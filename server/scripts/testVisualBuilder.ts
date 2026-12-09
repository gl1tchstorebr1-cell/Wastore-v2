import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { QueryResult, QueryResultRow } from 'pg';
import type { StoreBuilderDocument } from '../../packages/shared-types/index.ts';
import { validateAndSanitizeBuilderDocument } from '../../packages/validation/index.ts';
import {
  BUILDER_COLOR_PALETTES,
  BUILDER_ELEMENT_CATALOG,
  BUILDER_TYPOGRAPHY_PAIRINGS,
  createCustomBuilderPage,
  createElementNode,
  createSectionFromElement,
} from '../../src/builder/elementCatalog.ts';
import {
  TEMPLATE_DEMO_CATALOGS,
  getTemplateDemoCatalog,
} from '../../src/builder/templateCatalogs.ts';
import { BUILDER_TEMPLATES, getBuilderTemplateById } from '../../src/builder/templates.ts';
import { createApiApp } from '../app.ts';
import { validateServerEnv } from '../config/env.ts';
import type { SqlQueryable, VerifiedAuthUser } from '../services/authService.ts';
import type { BrandingStorageUploadInput } from '../services/storeBrandingService.ts';

const VALID_1X1_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

interface MockStoreRow {
  id: string;
  name: string;
  commercial_name: string | null;
  slug: string;
  status: string;
  owner_id: string;
  segment: string | null;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
}

interface MockSettingsRow {
  id: string;
  store_id: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  font_family: string;
  appearance_config: Record<string, unknown>;
  general_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

interface MockBuilderConfigRow {
  store_id: string;
  active_template_id: string;
  template_version: string;
  draft_config: StoreBuilderDocument | null;
  published_config: StoreBuilderDocument | null;
  draft_version: number;
  published_version: number;
  draft_updated_at: string | null;
  published_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

interface MockBuilderVersionRow {
  id: string;
  store_id: string;
  version_number: number;
  source: 'publish' | 'template_apply' | 'restore' | 'manual_snapshot';
  label: string;
  template_id: string;
  config: StoreBuilderDocument;
  created_by: string | null;
  created_at: string;
}

/**
 * In-memory PostgreSQL query harness simulating Multi-Tenant RLS scopes for
 * auth, store context, branding/assets, public resolution, and Visual Store Builder.
 */
function createInMemoryBuilderDb() {
  const now = () => new Date().toISOString();

  const profiles = new Map<string, { id: string; full_name: string; phone: string | null }>();
  const platformRoles = new Map<string, { user_id: string; role: string; status: string }>();
  const stores = new Map<string, MockStoreRow>();
  const storeMembers: Array<{
    id: string;
    store_id: string;
    user_id: string;
    role: string;
    status: string;
  }> = [];
  const storeSettings = new Map<string, MockSettingsRow>();
  const builderConfigs = new Map<string, MockBuilderConfigRow>();
  const builderVersions: MockBuilderVersionRow[] = [];

  let activeRlsRole: string | null = null;
  let activeRlsUserId: string | null = null;

  const hasRlsAccess = (storeId: string, write: boolean): boolean => {
    if (activeRlsRole !== 'authenticated') return true;
    if (!activeRlsUserId) return false;
    const pRole = platformRoles.get(activeRlsUserId);
    if (pRole?.status === 'active' && pRole.role === 'platform_owner') return true;
    const store = stores.get(storeId);
    if (!store || store.status === 'suspended' || store.status === 'canceled') return false;
    const membership = storeMembers.find(
      (m) => m.store_id === storeId && m.user_id === activeRlsUserId && m.status === 'active'
    );
    if (!membership) return false;
    const allowedRoles = write
      ? ['store_owner', 'store_admin']
      : ['store_owner', 'store_admin', 'manager'];
    return allowedRoles.includes(membership.role);
  };

  const makeResult = <R extends QueryResultRow>(rows: R[]): QueryResult<R> =>
    ({
      rows,
      rowCount: rows.length,
      command: 'SELECT',
      oid: 0,
      fields: [],
    }) as QueryResult<R>;

  const db: SqlQueryable = {
    async query<R extends QueryResultRow = QueryResultRow>(
      text: string,
      values: unknown[] = []
    ): Promise<QueryResult<R>> {
      const sql = text.replace(/\s+/g, ' ').trim();

      // Savepoint / RLS session directives
      if (/^ROLLBACK TO SAVEPOINT /i.test(sql)) {
        activeRlsRole = null;
        activeRlsUserId = null;
        return makeResult([] as R[]);
      }
      if (/^SAVEPOINT /i.test(sql) || /^RELEASE SAVEPOINT /i.test(sql)) {
        return makeResult([] as R[]);
      }
      if (/^SET LOCAL ROLE authenticated/i.test(sql)) {
        activeRlsRole = 'authenticated';
        return makeResult([] as R[]);
      }
      if (/^RESET ROLE/i.test(sql)) {
        activeRlsRole = null;
        return makeResult([] as R[]);
      }
      if (/set_config\('request\.jwt\.claim\.sub'/i.test(sql)) {
        activeRlsUserId = typeof values[0] === 'string' && values[0] ? values[0] : null;
        return makeResult([] as R[]);
      }
      if (/set_config\('request\.jwt\.claim\.role'/i.test(sql)) {
        return makeResult([] as R[]);
      }

      // Profiles
      if (/SELECT id, full_name, phone FROM public\.profiles/i.test(sql)) {
        const row = profiles.get(String(values[0]));
        return makeResult((row ? [row] : []) as unknown as R[]);
      }
      if (/SELECT full_name, phone FROM public\.profiles/i.test(sql)) {
        const row = profiles.get(String(values[0]));
        return makeResult((row ? [{ full_name: row.full_name, phone: row.phone }] : []) as unknown as R[]);
      }
      if (/INSERT INTO public\.profiles/i.test(sql)) {
        const row = {
          id: String(values[0]),
          full_name: String(values[1]),
          phone: (values[2] as string | null) ?? null,
        };
        if (!profiles.has(row.id)) profiles.set(row.id, row);
        return makeResult([profiles.get(row.id)!] as unknown as R[]);
      }

      // Platform roles
      if (/FROM public\.platform_roles/i.test(sql)) {
        const row = platformRoles.get(String(values[0]));
        return makeResult((row && row.status === 'active' ? [{ role: row.role }] : []) as unknown as R[]);
      }

      // Store memberships (join stores)
      if (/FROM public\.store_members sm INNER JOIN public\.stores s/i.test(sql)) {
        const userId = String(values[0]);
        const rows = storeMembers
          .filter((m) => m.user_id === userId && m.status === 'active')
          .map((m) => {
            const s = stores.get(m.store_id)!;
            return {
              membership_id: m.id,
              store_id: s.id,
              store_name: s.name,
              store_slug: s.slug,
              store_status: s.status,
              role: m.role,
              status: m.status,
            };
          });
        return makeResult(rows as unknown as R[]);
      }

      // Store membership single check
      if (/SELECT role, status FROM public\.store_members WHERE store_id = \$1 AND user_id = \$2/i.test(sql)) {
        const m = storeMembers.find(
          (row) => row.store_id === String(values[0]) && row.user_id === String(values[1]) && row.status === 'active'
        );
        return makeResult((m ? [{ role: m.role, status: m.status }] : []) as unknown as R[]);
      }

      // Public store resolution by slug (LEFT JOIN store_settings + store_builder_configs)
      if (/FROM public\.stores s LEFT JOIN public\.store_settings ss.*LEFT JOIN public\.store_builder_configs sbc/i.test(sql)) {
        const slugOrId = String(values[0]).toLowerCase();
        const store = Array.from(stores.values()).find(
          (s) => s.slug.toLowerCase() === slugOrId || s.id.toLowerCase() === slugOrId
        );
        if (!store) return makeResult([] as R[]);
        const ss = storeSettings.get(store.id);
        const sbc = builderConfigs.get(store.id);
        return makeResult([
          {
            store_id: store.id,
            store_name: store.name,
            commercial_name: store.commercial_name,
            slug: store.slug,
            status: store.status,
            segment: store.segment,
            contact_phone: store.contact_phone,
            logo_url: ss?.logo_url ?? null,
            favicon_url: ss?.favicon_url ?? null,
            primary_color: ss?.primary_color ?? '#0012d5',
            secondary_color: ss?.secondary_color ?? '#1e293b',
            accent_color: ss?.accent_color ?? '#10b981',
            background_color: ss?.background_color ?? '#ffffff',
            text_color: ss?.text_color ?? '#0f172a',
            font_family: ss?.font_family ?? 'DM Sans',
            appearance_config: ss?.appearance_config ?? {},
            general_config: ss?.general_config ?? {},
            published_builder_config: sbc?.published_config ?? null,
          },
        ] as unknown as R[]);
      }

      // Store + settings meta inside applyTemplate
      if (/SELECT s\.name, s\.commercial_name, ss\.logo_url FROM public\.stores s LEFT JOIN public\.store_settings ss/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const s = stores.get(storeId);
        if (!s) return makeResult([] as R[]);
        const ss = storeSettings.get(storeId);
        return makeResult([
          { name: s.name, commercial_name: s.commercial_name, logo_url: ss?.logo_url ?? null },
        ] as unknown as R[]);
      }

      // Stores lookup by id or slug
      if (/FROM public\.stores WHERE id = \$1/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const s = stores.get(storeId);
        return makeResult((s ? [s] : []) as unknown as R[]);
      }
      if (/FROM public\.stores WHERE lower\(slug\) = lower\(\$1\)/i.test(sql)) {
        const slug = String(values[0]).toLowerCase();
        const s = Array.from(stores.values()).find((row) => row.slug.toLowerCase() === slug);
        return makeResult((s ? [s] : []) as unknown as R[]);
      }

      // store_builder_configs SELECT
      if (/FROM public\.store_builder_configs WHERE store_id = \$1/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const row = builderConfigs.get(storeId);
        return makeResult((row ? [row] : []) as unknown as R[]);
      }

      // store_builder_configs INSERT / UPSERT (publish vs draft)
      if (/INSERT INTO public\.store_builder_configs/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, true)) {
          throw new Error('new row violates row-level security policy for table "store_builder_configs"');
        }
        const templateId = String(values[1]);
        const templateVersion = String(values[2]);
        const doc = JSON.parse(String(values[3])) as StoreBuilderDocument;
        const actorUserId = String(values[4]);
        const isPublish = /published_config/i.test(sql);
        const existing = builderConfigs.get(storeId);
        const ts = now();

        if (!existing) {
          builderConfigs.set(storeId, {
            store_id: storeId,
            active_template_id: templateId,
            template_version: templateVersion,
            draft_config: doc,
            published_config: isPublish ? doc : null,
            draft_version: 1,
            published_version: isPublish ? 1 : 0,
            draft_updated_at: ts,
            published_at: isPublish ? ts : null,
            updated_by: actorUserId,
            created_at: ts,
            updated_at: ts,
          });
        } else {
          existing.active_template_id = templateId;
          existing.template_version = templateVersion;
          existing.draft_config = doc;
          existing.draft_version += 1;
          existing.draft_updated_at = ts;
          if (isPublish) {
            existing.published_config = doc;
            existing.published_version += 1;
            existing.published_at = ts;
          }
          existing.updated_by = actorUserId;
          existing.updated_at = ts;
        }
        return makeResult([] as R[]);
      }

      // store_builder_versions MAX(version_number)
      if (/SELECT COALESCE\(MAX\(version_number\), 0\) \+ 1 AS next_num FROM public\.store_builder_versions/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([{ next_num: 1 }] as unknown as R[]);
        const maxNum = builderVersions
          .filter((v) => v.store_id === storeId)
          .reduce((acc, v) => Math.max(acc, v.version_number), 0);
        return makeResult([{ next_num: maxNum + 1 }] as unknown as R[]);
      }

      // store_builder_versions INSERT
      if (/INSERT INTO public\.store_builder_versions/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, true)) {
          throw new Error('new row violates row-level security policy for table "store_builder_versions"');
        }
        const row: MockBuilderVersionRow = {
          id: crypto.randomUUID(),
          store_id: storeId,
          version_number: Number(values[1]),
          source: values[2] as MockBuilderVersionRow['source'],
          label: String(values[3]),
          template_id: String(values[4]),
          config: JSON.parse(String(values[5])) as StoreBuilderDocument,
          created_by: values[6] ? String(values[6]) : null,
          created_at: now(),
        };
        builderVersions.push(row);
        return makeResult([row] as unknown as R[]);
      }

      // store_builder_versions SELECT by id AND store_id
      if (/FROM public\.store_builder_versions WHERE id = \$1 AND store_id = \$2/i.test(sql)) {
        const id = String(values[0]);
        const storeId = String(values[1]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const found = builderVersions.find((v) => v.id === id && v.store_id === storeId);
        return makeResult((found ? [found] : []) as unknown as R[]);
      }

      // store_builder_versions LIST by store_id
      if (/FROM public\.store_builder_versions WHERE store_id = \$1/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const list = builderVersions
          .filter((v) => v.store_id === storeId)
          .sort((a, b) => b.version_number - a.version_number);
        return makeResult(list as unknown as R[]);
      }

      // store_settings INSERT / UPDATE / SELECT
      if (/INSERT INTO public\.store_settings \(store_id\)/i.test(sql)) {
        const storeId = String(values[0]);
        if (!storeSettings.has(storeId)) {
          storeSettings.set(storeId, {
            id: crypto.randomUUID(),
            store_id: storeId,
            logo_url: null,
            favicon_url: null,
            primary_color: '#0012d5',
            secondary_color: '#1e293b',
            accent_color: '#10b981',
            background_color: '#ffffff',
            text_color: '#0f172a',
            font_family: 'DM Sans',
            appearance_config: {},
            general_config: {},
            created_at: now(),
            updated_at: now(),
          });
        }
        return makeResult([] as R[]);
      }
      if (/UPDATE public\.store_settings SET primary_color = \$2/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, true)) return makeResult([] as R[]);
        const ss = storeSettings.get(storeId);
        if (ss) {
          ss.primary_color = String(values[1]);
          ss.secondary_color = String(values[2]);
          ss.accent_color = String(values[3]);
          ss.background_color = String(values[4]);
          ss.text_color = String(values[5]);
          ss.font_family = String(values[6]);
          ss.updated_at = now();
        }
        return makeResult([] as R[]);
      }
      if (/FROM public\.store_settings WHERE store_id = \$1/i.test(sql)) {
        const storeId = String(values[0]);
        if (!hasRlsAccess(storeId, false)) return makeResult([] as R[]);
        const ss = storeSettings.get(storeId);
        return makeResult((ss ? [ss] : []) as unknown as R[]);
      }

      // store_domains SELECT (for storeContext)
      if (/FROM public\.store_domains WHERE store_id = \$1/i.test(sql)) {
        return makeResult([] as R[]);
      }

      throw new Error(`Unhandled mock SQL query: ${sql}`);
    },
  };

  return {
    db,
    profiles,
    platformRoles,
    stores,
    storeMembers,
    storeSettings,
    builderConfigs,
    builderVersions,
  };
}

async function run(): Promise<void> {
  const checksPassed: string[] = [];

  // ---------------------------------------------------------------------------
  // 1. Catálogo de Elementos, Paletas, Tipografias e 7 Templates Completos
  // ---------------------------------------------------------------------------
  assert.ok(
    BUILDER_ELEMENT_CATALOG.length >= 30,
    `Catálogo deve oferecer biblioteca rica de componentes (encontrados: ${BUILDER_ELEMENT_CATALOG.length})`
  );
  const categories = new Set(BUILDER_ELEMENT_CATALOG.map((item) => item.category));
  assert.deepEqual(
    [...categories].sort(),
    ['commerce', 'content', 'marketing', 'organization', 'structure']
  );
  assert.ok(BUILDER_COLOR_PALETTES.length >= 5, 'Deve haver pelo menos 5 paletas de cores');
  assert.ok(BUILDER_TYPOGRAPHY_PAIRINGS.length >= 4, 'Deve haver combinações de tipografia');

  // Todos os elementos do catálogo devem gerar nós e seções válidos
  for (const def of BUILDER_ELEMENT_CATALOG) {
    const el = createElementNode(def.type);
    const sec = createSectionFromElement(def.type);
    assert.equal(el.type, def.type);
    assert.equal(sec.elements[0]?.type, def.type);
  }

  // Verifica 14 templates completos multi-nicho (Template Padrão + 13 modelos de nichos reais: Sushi & Japonesa, Tênis, Suplementos, Roupas, Autopeças, Pet Shop, Pizzaria, etc.)
  assert.equal(
    BUILDER_TEMPLATES.length,
    14,
    'Devem existir 14 templates completos multi-nicho (padrão + 13 modelos)'
  );
  const defaultTemplate = getBuilderTemplateById('default-zapstore');
  assert.ok(defaultTemplate, 'Template Padrão — Atual (default-zapstore) deve existir');
  assert.match(defaultTemplate.name, /Template Padrão/i);

  const shopifyTemplate = getBuilderTemplateById('shopify-commerce-pro');
  assert.ok(shopifyTemplate, 'Template NutriForce Suplementos (Estilo Shopify) deve existir');
  const shopifyDoc = validateAndSanitizeBuilderDocument(
    shopifyTemplate.createDocument({ storeName: 'NutriForce Suplementos', logoUrl: null })
  );
  assert.equal(shopifyDoc.tokens.layout.headerVariant, 'shopify');
  assert.equal(shopifyDoc.tokens.layout.footerVariant, 'shopify');
  assert.ok(shopifyDoc.pages[0].sections.length >= 10, 'Template Shopify deve ter estrutura completa da home');

  const fashionTemplate = getBuilderTemplateById('fashion-lookbook-d2c');
  assert.ok(fashionTemplate, 'Template Atelier Urbano — Roupas & Moda D2C deve existir');
  const fashionDoc = validateAndSanitizeBuilderDocument(
    fashionTemplate.createDocument({ storeName: 'Atelier Urbano', logoUrl: null })
  );
  assert.equal(fashionDoc.tokens.layout.headerVariant, 'shopify');

  for (const nicheId of ['sneaker-drop-pro', 'autoparts-pro', 'petshop-care', 'pizzaria-forno'] as const) {
    const nicheTpl = getBuilderTemplateById(nicheId);
    assert.ok(nicheTpl, `Template de nicho ${nicheId} deve existir`);
    assert.ok(nicheTpl.previewImageUrl, `Template ${nicheId} deve ter imagem hero de prévia`);
    const nicheDoc = validateAndSanitizeBuilderDocument(
      nicheTpl.createDocument({ storeName: `Loja ${nicheId}`, logoUrl: null })
    );
    assert.equal(nicheDoc.tokens.layout.headerVariant, 'shopify');
    assert.equal(nicheDoc.tokens.layout.footerVariant, 'shopify');
  }

  const sushiTemplate = getBuilderTemplateById('kim-sushi-izakaya');
  assert.ok(sushiTemplate, 'Template Kim Sushi — Izakaya Noir (kim-sushi-izakaya) deve existir');
  assert.ok(sushiTemplate.previewImageUrl, 'Template Kim Sushi deve ter foto hero de estúdio');
  const sushiDoc = validateAndSanitizeBuilderDocument(
    sushiTemplate.createDocument({ storeName: 'Kim Sushi', logoUrl: null })
  );
  assert.equal(sushiDoc.tokens.layout.headerVariant, 'izakaya');
  assert.equal(sushiDoc.tokens.layout.footerVariant, 'izakaya');
  assert.equal(sushiDoc.tokens.typography.headingFont, 'Jost');
  assert.equal(sushiDoc.tokens.typography.bodyFont, 'Jost');
  assert.equal(sushiDoc.tokens.colors.background, '#0A0A0A');
  assert.equal(sushiDoc.tokens.colors.surface, '#121212');
  assert.equal(sushiDoc.tokens.colors.primary, '#B8461A');
  assert.equal(sushiDoc.tokens.layout.productColumnsDesktop, 5);
  const sushiCatalog = getTemplateDemoCatalog('kim-sushi-izakaya');
  assert.ok(sushiCatalog.categories.length >= 7, 'Catálogo Kim Sushi deve conter 7 categorias japonesas');
  assert.ok(sushiCatalog.products.length >= 15, 'Catálogo Kim Sushi deve conter cardápio japonês completo');

  const distinctPrimaryColors = new Set<string>();
  const distinctHeadingFonts = new Set<string>();
  const distinctNiches = new Set<string>();
  for (const tpl of BUILDER_TEMPLATES) {
    const doc = tpl.createDocument({ storeName: 'Loja Teste', logoUrl: null });
    const sanitized = validateAndSanitizeBuilderDocument(doc);
    assert.equal(sanitized.templateId, tpl.id);
    assert.ok(
      sanitized.pages.some((p) => p.systemKey === 'home' && p.isSystem),
      `Template ${tpl.id} deve possuir página obrigatória home`
    );
    assert.ok(
      sanitized.pages[0].sections.length >= 4,
      `Template ${tpl.id} deve ter estrutura completa com múltiplas seções`
    );
    const demoCatalog = getTemplateDemoCatalog(tpl.id);
    assert.ok(
      TEMPLATE_DEMO_CATALOGS[tpl.id],
      `Template ${tpl.id} deve possuir catálogo de demonstração dedicado em TEMPLATE_DEMO_CATALOGS`
    );
    assert.ok(
      demoCatalog.categories.length >= 3 && demoCatalog.products.length >= 4,
      `Catálogo de demonstração de ${tpl.id} deve conter categorias e produtos completos`
    );
    distinctPrimaryColors.add(sanitized.tokens.colors.primary);
    distinctHeadingFonts.add(sanitized.tokens.typography.headingFont);
    if (tpl.niche) distinctNiches.add(tpl.niche);
  }
  assert.ok(distinctPrimaryColors.size >= 10, 'Templates devem possuir identidades cromáticas distintas');
  assert.ok(distinctHeadingFonts.size >= 6, 'Templates devem possuir tipografias distintas');
  assert.ok(distinctNiches.size >= 10, 'Templates devem cobrir múltiplos nichos distintos');

  // Clonagem independente (editar um documento clonado nunca altera o template original)
  const cloneA = defaultTemplate.createDocument({ storeName: 'Loja Alfa' });
  const cloneB = defaultTemplate.createDocument({ storeName: 'Loja Beta' });
  cloneA.tokens.colors.primary = '#E11D48';
  cloneA.pages.push(createCustomBuilderPage('Promoções Relâmpago', 'promocoes-relampago'));
  assert.notEqual(cloneA.tokens.colors.primary, cloneB.tokens.colors.primary);
  assert.notEqual(cloneA.pages.length, cloneB.pages.length);
  checksPassed.push('1_element_catalog_and_14_multiniche_templates_verified');

  // ---------------------------------------------------------------------------
  // 2. Validação de Segurança do Documento JSON (Anti-XSS / HTML / JS / Fontes)
  // ---------------------------------------------------------------------------
  const validDoc = defaultTemplate.createDocument({ storeName: 'Loja Segura' });

  // Bloqueio de tag <script>
  const withScript = structuredClone(validDoc);
  withScript.pages[0].sections[0].elements[0].props.title = '<script>alert(1)</script>';
  assert.throws(() => validateAndSanitizeBuilderDocument(withScript), /não é permitido|HTML/i);

  // Bloqueio de URL javascript:
  const withJsUrl = structuredClone(validDoc);
  withJsUrl.pages[0].sections[0].elements[0].props.ctaLink = 'javascript:alert(1)';
  assert.throws(() => validateAndSanitizeBuilderDocument(withJsUrl), /não é permitido|URL|segur/i);

  // Bloqueio de handler inline onclick=
  const withEventHandler = structuredClone(validDoc);
  withEventHandler.pages[0].sections[0].name = 'Hero onclick=alert(1)';
  assert.throws(() => validateAndSanitizeBuilderDocument(withEventHandler), /não é permitido|HTML/i);

  // Bloqueio de chaves proibidas (customHtml / dangerouslySetInnerHTML)
  const withForbiddenKey = structuredClone(validDoc) as unknown as Record<string, unknown>;
  withForbiddenKey.customHtml = '<div>injetado</div>';
  assert.throws(() => validateAndSanitizeBuilderDocument(withForbiddenKey), /não é permitido|segurança/i);

  // Sanitização de fonte não autorizada (nunca permite fonte arbitrária)
  const withBadFont = structuredClone(validDoc);
  (withBadFont.tokens.typography as { headingFont: string }).headingFont = 'Comic Sans MS';
  const sanitizedBadFont = validateAndSanitizeBuilderDocument(withBadFont);
  assert.notEqual(sanitizedBadFont.tokens.typography.headingFont, 'Comic Sans MS');

  // Bloqueio de cor com payload javascript: e fallback seguro para cor malformada
  const withXssColor = structuredClone(validDoc);
  withXssColor.tokens.colors.primary = 'red; background:url(javascript:alert(1))';
  assert.throws(() => validateAndSanitizeBuilderDocument(withXssColor), /não é permitido|HTML/i);
  const withMalformedColor = structuredClone(validDoc);
  withMalformedColor.tokens.colors.primary = 'not-a-hex';
  const sanitizedColorDoc = validateAndSanitizeBuilderDocument(withMalformedColor);
  assert.match(sanitizedColorDoc.tokens.colors.primary, /^#[0-9A-F]{6}$/);

  // Bloqueio de página obrigatória home ausente
  const withoutHome = structuredClone(validDoc);
  withoutHome.pages = withoutHome.pages.filter(
    (p) => p.systemKey !== 'home' && p.slug !== 'inicio' && p.slug !== 'home'
  );
  assert.throws(() => validateAndSanitizeBuilderDocument(withoutHome), /Inicial|home/i);

  // Bloqueio de slugs duplicados
  const withDupSlug = structuredClone(validDoc);
  withDupSlug.pages.push({
    ...createCustomBuilderPage('Home 2', validDoc.pages[0].slug),
    isSystem: false,
  });
  assert.throws(() => validateAndSanitizeBuilderDocument(withDupSlug), /duplicado/i);

  checksPassed.push('2_security_validation_blocks_xss_html_js_bad_fonts_and_broken_pages');

  // ---------------------------------------------------------------------------
  // 3. Integração HTTP Express + Multi-Tenant + RBAC + Draft/Publish/Versions
  // ---------------------------------------------------------------------------
  const mock = createInMemoryBuilderDb();
  const uploadedObjects: BrandingStorageUploadInput[] = [];

  const makeActor = (label: string): { token: string; user: VerifiedAuthUser } => {
    const id = crypto.randomUUID();
    const user: VerifiedAuthUser = {
      id,
      email: `${label}@builder.zapstore.local`,
      fullName: `Usuário ${label}`,
      phone: '(11) 99999-0000',
    };
    mock.profiles.set(id, { id, full_name: user.fullName, phone: user.phone });
    return { token: `token-${label}-${id}`, user };
  };

  const ownerA = makeActor('ownerA');
  const attendantA = makeActor('attendantA');
  const ownerB = makeActor('ownerB');
  const superAdmin = makeActor('superAdmin');

  mock.platformRoles.set(superAdmin.user.id, {
    user_id: superAdmin.user.id,
    role: 'platform_owner',
    status: 'active',
  });

  const storeAId = crypto.randomUUID();
  const storeBId = crypto.randomUUID();
  const slugA = 'studio-alfa';
  const slugB = 'boutique-beta';
  const nowIso = new Date().toISOString();

  mock.stores.set(storeAId, {
    id: storeAId,
    name: 'Studio Alfa',
    commercial_name: 'Studio Alfa',
    slug: slugA,
    status: 'active',
    owner_id: ownerA.user.id,
    segment: 'Moda',
    contact_phone: '11999991111',
    created_at: nowIso,
    updated_at: nowIso,
  });
  mock.stores.set(storeBId, {
    id: storeBId,
    name: 'Boutique Beta',
    commercial_name: 'Boutique Beta',
    slug: slugB,
    status: 'active',
    owner_id: ownerB.user.id,
    segment: 'Alimentação',
    contact_phone: '11999992222',
    created_at: nowIso,
    updated_at: nowIso,
  });

  mock.storeMembers.push(
    { id: crypto.randomUUID(), store_id: storeAId, user_id: ownerA.user.id, role: 'store_owner', status: 'active' },
    { id: crypto.randomUUID(), store_id: storeAId, user_id: attendantA.user.id, role: 'attendant', status: 'active' },
    { id: crypto.randomUUID(), store_id: storeBId, user_id: ownerB.user.id, role: 'store_owner', status: 'active' }
  );

  const actorsByToken = new Map<string, VerifiedAuthUser>([
    [ownerA.token, ownerA.user],
    [attendantA.token, attendantA.user],
    [ownerB.token, ownerB.user],
    [superAdmin.token, superAdmin.user],
  ]);

  const testEnv = validateServerEnv({
    NODE_ENV: 'test',
    PORT: '3000',
    APP_URL: 'http://localhost:3000',
    APP_ROOT_DOMAIN: 'zapstore.app',
    CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
    LOG_LEVEL: 'silent',
  });

  const { app } = createApiApp({
    env: testEnv,
    db: mock.db,
    tokenVerifier: async (token) => actorsByToken.get(token) ?? null,
    brandingOptions: {
      storageUploader: async (input) => {
        uploadedObjects.push(input);
        return {
          publicUrl: `https://storage.zapstore.test/object/public/${input.bucket}/${input.storagePath}`,
        };
      },
    },
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const apiFetch = async (
    path: string,
    opts: { method?: string; token?: string; body?: unknown } = {}
  ) => {
    const headers: Record<string, string> = {};
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const json = (await res.json()) as {
      ok: boolean;
      data?: Record<string, unknown>;
      error?: { code: string; message: string };
    };
    return { status: res.status, json };
  };

  try {
    // 3.1 Rascunho salvo NÃO vaza para a vitrine pública
    const draftDocA = getBuilderTemplateById('modern-studio')!.createDocument({
      storeName: 'Studio Alfa',
    });
    draftDocA.tokens.colors.primary = '#7C3AED';

    const saveDraftRes = await apiFetch(`/api/stores/${storeAId}/builder/draft`, {
      method: 'PUT',
      token: ownerA.token,
      body: { config: draftDocA },
    });
    assert.equal(saveDraftRes.status, 200);
    assert.equal(saveDraftRes.json.data?.hasUnpublishedChanges, true);
    assert.equal(saveDraftRes.json.data?.publishedConfig, null);

    const publicBeforePublish = await apiFetch(`/api/public/stores/by-slug/${slugA}`);
    assert.equal(publicBeforePublish.status, 200);
    assert.equal(
      publicBeforePublish.json.data?.publishedBuilderConfig,
      null,
      'Rascunho nunca pode aparecer na vitrine pública antes de publicar'
    );
    checksPassed.push('3_draft_saved_without_leaking_to_public_storefront');

    // 3.2 Publicação disponibiliza layout ao público, cria versão e sincroniza store_settings
    const publishRes = await apiFetch(`/api/stores/${storeAId}/builder/publish`, {
      method: 'POST',
      token: ownerA.token,
      body: { config: draftDocA, label: 'Lançamento Coleção Studio' },
    });
    assert.equal(publishRes.status, 200);
    assert.equal(publishRes.json.data?.hasUnpublishedChanges, false);
    assert.equal(publishRes.json.data?.publishedVersion, 1);

    const publicAfterPublish = await apiFetch(`/api/public/stores/by-slug/${slugA}`);
    assert.equal(publicAfterPublish.status, 200);
    const publishedDoc = publicAfterPublish.json.data?.publishedBuilderConfig as StoreBuilderDocument;
    assert.ok(publishedDoc, 'Vitrine pública deve receber publishedBuilderConfig após publicação');
    assert.equal(publishedDoc.templateId, 'modern-studio');
    assert.equal(publishedDoc.tokens.colors.primary, '#7C3AED');

    // Verifica sincronização com store_settings
    const syncedSettings = mock.storeSettings.get(storeAId);
    assert.equal(syncedSettings?.primary_color, '#7C3AED');
    assert.equal(syncedSettings?.font_family, draftDocA.tokens.typography.bodyFont);
    checksPassed.push('4_publish_exposes_layout_creates_version_and_syncs_store_settings');

    // 3.3 Aplicar novo template cria backup automático do layout anterior e preserva Store B intacta
    const applyTemplateRes = await apiFetch(`/api/stores/${storeAId}/builder/apply-template`, {
      method: 'POST',
      token: ownerA.token,
      body: { templateId: 'noir-premium', publishImmediately: true },
    });
    assert.equal(applyTemplateRes.status, 200);
    assert.equal(applyTemplateRes.json.data?.activeTemplateId, 'noir-premium');

    const versionsRes = await apiFetch(`/api/stores/${storeAId}/builder/versions`, {
      token: ownerA.token,
    });
    assert.equal(versionsRes.status, 200);
    const versions = (Array.isArray(versionsRes.json.data)
      ? versionsRes.json.data
      : []) as Array<{
      id: string;
      versionNumber: number;
      source: string;
      templateId: string;
    }>;
    assert.equal(versions.length, 3, 'Deve conter publicação v1, backup automático pré-template e publicação noir');
    assert.ok(versions.some((v) => v.source === 'template_apply'), 'Deve gerar backup automático antes de trocar template');

    // Confirma que Store B não foi afetada
    const publicB = await apiFetch(`/api/public/stores/by-slug/${slugB}`);
    assert.equal(publicB.status, 200);
    assert.equal(publicB.json.data?.publishedBuilderConfig, null);
    checksPassed.push('5_template_apply_creates_backup_snapshot_and_isolates_tenants');

    // 3.4 Restauração de versão anterior (Rollback seguro)
    const v1 = versions.find((v) => v.versionNumber === 1)!;
    const restoreRes = await apiFetch(
      `/api/stores/${storeAId}/builder/versions/${v1.id}/restore`,
      {
        method: 'POST',
        token: ownerA.token,
        body: { publishImmediately: true },
      }
    );
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.json.data?.activeTemplateId, 'modern-studio');
    const publicAfterRestore = await apiFetch(`/api/public/stores/by-slug/${slugA}`);
    assert.equal(
      (publicAfterRestore.json.data?.publishedBuilderConfig as StoreBuilderDocument).templateId,
      'modern-studio'
    );
    checksPassed.push('6_version_history_and_rollback_restore_verified');

    // 3.5 Isolamento Multi-Tenant e RBAC (Cross-tenant bloqueado + Attendant bloqueado + Platform Owner autorizado)
    const crossRead = await apiFetch(`/api/stores/${storeBId}/builder`, {
      token: ownerA.token,
    });
    assert.equal(crossRead.status, 403);

    const crossDraft = await apiFetch(`/api/stores/${storeBId}/builder/draft`, {
      method: 'PUT',
      token: ownerA.token,
      body: { config: draftDocA },
    });
    assert.equal(crossDraft.status, 403);

    const crossRestore = await apiFetch(
      `/api/stores/${storeBId}/builder/versions/${v1.id}/restore`,
      {
        method: 'POST',
        token: ownerB.token,
        body: { publishImmediately: false },
      }
    );
    assert.equal(crossRestore.status, 404, 'Owner B não pode restaurar versão pertencente à Loja A');

    const attendantWrite = await apiFetch(`/api/stores/${storeAId}/builder/draft`, {
      method: 'PUT',
      token: attendantA.token,
      body: { config: draftDocA },
    });
    assert.equal(attendantWrite.status, 403, 'Atendente sem settings:write não pode editar o builder');

    const superAdminRead = await apiFetch(`/api/stores/${storeAId}/builder`, {
      token: superAdmin.token,
    });
    assert.equal(superAdminRead.status, 200, 'Platform owner pode inspecionar o builder');
    checksPassed.push('7_multi_tenant_isolation_and_rbac_enforced');

    // 3.6 Upload de imagem de ativo do editor (kind: 'builder_asset') e bloqueio de SVG
    const validUpload = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'builder_asset',
        mimeType: 'image/png',
        fileName: 'hero-banner.png',
        dataBase64: `data:image/png;base64,${VALID_1X1_PNG_BASE64}`,
      },
    });
    assert.equal(validUpload.status, 201);
    const assetPath = String((validUpload.json.data?.asset as Record<string, unknown>).storagePath);
    assert.match(assetPath, new RegExp(`^stores/${storeAId}/builder/builder_asset-.*\\.png$`));
    assert.equal(uploadedObjects.length, 1);

    const svgBlocked = await apiFetch(`/api/stores/${storeAId}/branding/assets`, {
      method: 'POST',
      token: ownerA.token,
      body: {
        kind: 'builder_asset',
        mimeType: 'image/svg+xml',
        dataBase64: Buffer.from('<svg onload="alert(1)"></svg>').toString('base64'),
      },
    });
    assert.equal(svgBlocked.status, 400);
    assert.equal(svgBlocked.json.error?.code, 'INVALID_IMAGE_FORMAT');
    checksPassed.push('8_builder_asset_upload_isolated_and_svg_blocked');

    console.log(
      JSON.stringify(
        {
          ok: true,
          checksPassed,
          totalPassed: checksPassed.length,
        },
        null,
        2
      )
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      null,
      2
    )
  );
  process.exit(1);
});
