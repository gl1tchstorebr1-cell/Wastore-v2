# Identidade Visual, Supabase Storage e Resolução de Domínios (Etapa 3.3)

## 1. Visão Geral

Cada estabelecimento do **ZapStore SaaS** possui identidade visual própria, armazenada no PostgreSQL (`public.store_settings` + `public.stores.commercial_name`) e com ativos de mídia isolados no **Supabase Storage** (`store-assets`), servidos pela mesma aplicação principal.

## 2. Campos da Identidade Visual

- **Marca:** `commercialName`, `logoUrl`, `faviconUrl`, `appearance.tagline`.
- **Paleta completa (hex `#RRGGBB`):** `primaryColor`, `secondaryColor`, `accentColor`, `backgroundColor`, `textColor`.
- **Tipografia permitida (allowlist no TypeScript e no PostgreSQL):** `DM Sans`, `Inter`, `Poppins`, `Roboto`, `Montserrat`, `Open Sans`, `Plus Jakarta Sans`, `Lato`.
- **Configurações visuais seguras (`appearance_config`):** `headerStyle` (`solid` | `minimal` | `banner`), `cardRadius` (`sm` | `md` | `lg` | `xl`), `buttonRadius` (`sm` | `md` | `lg` | `full`), `layoutType` (`grid` | `list`), `showCategoryIcons`, `showStoreDescription`, `tagline`.

## 3. Segurança e Isolamento

1. **Bloqueio de HTML/JS arbitrário:** o backend rejeita campos proibidos (`customHtml`, `additionalHtml`, `customJs`, `script`, etc.) e qualquer string contendo tags HTML, `javascript:`, `vbscript:`, `data:text/html` ou manipuladores `on*=` com erro `400 UNSAFE_VISUAL_CONTENT`.
2. **Validação real de imagens:** o upload (`POST /api/stores/:storeId/branding/assets`) valida MIME, tamanho máximo (`2 MB` para logo, `512 KB` para favicon), bloqueia `image/svg+xml` e confere a assinatura binária (**magic bytes**) de PNG, JPEG, WebP e ICO.
3. **Isolamento no Supabase Storage:** cada arquivo é gravado estritamente sob `stores/<store_id>/branding/<tipo>-<timestamp>-<random>.<ext>`. A migration `0008_visual_identity_and_storage_rls.sql` cria `public.extract_storage_store_id(object_name)` e políticas RLS em `storage.objects` permitindo escrita/exclusão apenas para `store_owner` e `store_admin` daquela loja ativa (ou `platform_owner`).
4. **Isolamento no PostgreSQL (RLS):** leitura/gravação de branding e domínios sempre executam via `withAuthenticatedRlsScope`, além dos middlewares `requireAuth -> requireStoreContext -> requirePermission`.

## 4. Resolução Multi-Método do Estabelecimento

| Método | Exemplo | Endpoint Público | Comportamento |
|---|---|---|---|
| **Rota por slug** | `/#/loja/mercado-silva` | `GET /api/public/stores/by-slug/:slug` | Valida slug no PostgreSQL e bloqueia lojas `suspended`/`canceled` (`404 STORE_INACTIVE`). |
| **Subdomínio gerenciado** | `mercado-silva.zapstore.app` | `GET /api/public/stores/resolve` | Valida `X-Forwarded-Host` / `Host` no servidor usando `APP_ROOT_DOMAIN`. |
| **Domínio próprio** | `pedidos.minhaloja.com.br` | `GET /api/public/stores/resolve` | Exige registro em `public.store_domains` com `verification_status = 'verified'`. |

- Um mesmo hostname nunca pode pertencer a duas lojas (`UNIQUE` case-insensitive no banco + validação `409 DOMAIN_ALREADY_IN_USE`).
- Domínios não encontrados ou ainda `pending` retornam `404 DOMAIN_NOT_FOUND`.

## 5. Rotas da API e Frontend

- **API Pública:** `GET /api/public/stores/by-slug/:slug` e `GET /api/public/stores/resolve`.
- **API Autenticada (por tenant):** `GET /api/stores/:storeId/branding`, `PATCH /api/stores/:storeId/branding`, `POST /api/stores/:storeId/branding/assets`, `GET /api/stores/:storeId/domains`, `POST /api/stores/:storeId/domains`, `DELETE /api/stores/:storeId/domains/:domainId`.
- **Frontend:**
  - `/admin/branding` (`views/AdminBranding.tsx`): editor completo com upload de logo/favicon, preview em tempo real e gestão de domínios.
  - `/loja/:slug` (`views/TenantStorefront.tsx`): carregamento dinâmico da identidade visual no documento (`src/lib/applyStoreBranding.ts`).

## 6. Testes Automatizados

```bash
npm run db:migrate
npm run test:branding
```

A suíte `server/scripts/testBrandingAndDomains.ts` executa dentro de uma transação SQL reversível (`BEGIN ... ROLLBACK`) e comprova identidade independente entre duas lojas, upload isolado, bloqueio de HTML/JS/SVG/spoofing, resolução por slug/subdomínio/domínio verificado, bloqueio de domínio duplicado (`409`) e isolamento cross-tenant via API + RLS + `extract_storage_store_id`.
