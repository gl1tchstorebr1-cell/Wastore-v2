# Identidade Visual, Supabase Storage e Domínio Próprio

A identidade visual da loja é armazenada no PostgreSQL (`public.store_settings` + `public.stores.commercial_name`) e os arquivos de mídia (logo, favicon e assets do Editor Visual) ficam isolados no bucket `store-assets` do **Supabase Storage**.

---

## 1. Campos da Identidade Visual

- **Marca:** `commercialName`, `logoUrl`, `faviconUrl`, `appearance.tagline`.
- **Paleta (HEX `#RRGGBB`):** `primaryColor`, `secondaryColor`, `accentColor`, `backgroundColor`, `textColor`.
- **Tipografia permitida (allowlist no TypeScript e no PostgreSQL):** `DM Sans`, `Inter`, `Poppins`, `Roboto`, `Montserrat`, `Open Sans`, `Plus Jakarta Sans`, `Lato`, `Playfair Display`, `Cormorant Garamond`, `Space Grotesk`, `Manrope`, `Outfit`, `Sora` e `Jost` (migrations `0008`, `0011` e `0014`).
- **Aparência (`appearance_config`):** `headerStyle`, `cardRadius`, `buttonRadius`, `layoutType`, `showCategoryIcons`, `showStoreDescription`, `tagline`.

---

## 2. Segurança de Upload e Sanitização

1. **Bloqueio anti-XSS:** rejeita campos proibidos (`customHtml`, `customJs`, `script`, etc.) e strings com HTML/JS perigoso (`400 UNSAFE_VISUAL_CONTENT`).
2. **Validação binária de imagens:** `POST /api/stores/:storeId/branding/assets` valida MIME, limite de tamanho (`2 MB` logo, `512 KB` favicon, `4 MB` builder asset), bloqueia `image/svg+xml` e confere **magic bytes** reais de PNG, JPEG, WebP e ICO.
3. **Storage RLS:** arquivos são salvos em `stores/<store_id>/<categoria>/<arquivo>` sob políticas RLS baseadas em `public.extract_storage_store_id(object_name)`.

---

## 3. Resolução Pública e Domínio Próprio

No modelo de **loja única**, não existe verificação de domínio por registro DNS TXT na aplicação: o domínio personalizado da loja é apontado diretamente no provedor de deploy (Vercel/Netlify/Cloudflare) para esta instância.

- **Endpoint público principal:** `GET /api/public/stores/current` — resolve a loja única (`STORE_ID` → `STORE_SLUG` → registro único em `public.stores`), bloqueando lojas `suspended` ou `canceled`.
- **Manifesto PWA dinâmico:** `GET /api/public/stores/manifest` — gera `application/manifest+json` com nome, cores, ícone da loja e `start_url: "/"`.
- **Painel de marca:** `/admin/branding` (`views/AdminBranding.tsx`) para editar logo, favicon, paleta, tipografia e aparência com prévia ao vivo.
