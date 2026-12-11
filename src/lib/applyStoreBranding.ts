import type { AllowedStoreFont, StoreVisualIdentity } from '@shared';
import { isSafeHttpUrl } from '@validation';

const GOOGLE_FONT_STYLESHEETS: Record<AllowedStoreFont, string> = {
  'DM Sans': 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
  Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  Poppins: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
  Roboto: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap',
  Montserrat:
    'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap',
  'Open Sans':
    'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap',
  'Plus Jakarta Sans':
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
  Lato: 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap',
  Outfit: 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap',
  Manrope: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap',
  'Playfair Display':
    'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&display=swap',
  Lora: 'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap',
  'Space Grotesk':
    'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap',
  'Cormorant Garamond':
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&display=swap',
  Jost: 'https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600;700&display=swap',
};

export function ensureAllowedStoreFontLoaded(fontFamily: AllowedStoreFont): void {
  if (typeof document === 'undefined') return;
  const href = GOOGLE_FONT_STYLESHEETS[fontFamily];
  if (!href) return;

  const linkId = `zapstore-font-${fontFamily.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  let link = document.getElementById(linkId) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }
}

export interface DocumentScrollbarThemeOptions {
  /** Cor personalizada escolhida explicitamente pelo usuário (opcional). */
  thumbColor?: string | null;
  /** Cor de fundo da página/template para evitar faixa branca na trilha da barra em temas escuros. */
  backgroundColor?: string | null;
  /** Define se o tema da página é escuro para escolher um tom neutro discreto e color-scheme correto. */
  isDark?: boolean;
}

function isHexColor(value?: string | null): value is string {
  return Boolean(value && /^#[0-9A-Fa-f]{6}$/.test(value));
}

export function applyDocumentScrollbarColor(
  options?: string | DocumentScrollbarThemeOptions | null
): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  const normalized: DocumentScrollbarThemeOptions =
    typeof options === 'string' ? { thumbColor: options } : options || {};

  const root = document.documentElement;
  const body = document.body;
  const prevThumb = root.style.getPropertyValue('--scrollbar-thumb');
  const prevHover = root.style.getPropertyValue('--scrollbar-thumb-hover');
  const prevTrack = root.style.getPropertyValue('--scrollbar-track');
  const prevRootBg = root.style.backgroundColor;
  const prevBodyBg = body?.style.backgroundColor ?? '';
  const prevColorScheme = root.style.colorScheme;

  const isDark = Boolean(normalized.isDark);
  const customThumb = isHexColor(normalized.thumbColor) ? normalized.thumbColor : null;
  const surfaceBg = isHexColor(normalized.backgroundColor) ? normalized.backgroundColor : null;

  const thumbValue = customThumb
    ? customThumb
    : isDark
      ? 'rgba(255, 255, 255, 0.22)'
      : 'rgba(15, 23, 42, 0.22)';
  const hoverValue = customThumb
    ? customThumb
    : isDark
      ? 'rgba(255, 255, 255, 0.38)'
      : 'rgba(15, 23, 42, 0.4)';

  root.style.setProperty('--scrollbar-thumb', thumbValue);
  root.style.setProperty('--scrollbar-thumb-hover', hoverValue);
  root.style.setProperty('--scrollbar-track', surfaceBg || 'transparent');

  if (surfaceBg) {
    root.style.backgroundColor = surfaceBg;
    if (body) body.style.backgroundColor = surfaceBg;
  }
  root.style.colorScheme = isDark ? 'dark' : 'light';

  return () => {
    if (prevThumb) root.style.setProperty('--scrollbar-thumb', prevThumb);
    else root.style.removeProperty('--scrollbar-thumb');
    if (prevHover) root.style.setProperty('--scrollbar-thumb-hover', prevHover);
    else root.style.removeProperty('--scrollbar-thumb-hover');
    if (prevTrack) root.style.setProperty('--scrollbar-track', prevTrack);
    else root.style.removeProperty('--scrollbar-track');
    root.style.backgroundColor = prevRootBg;
    if (body) body.style.backgroundColor = prevBodyBg;
    root.style.colorScheme = prevColorScheme;
  };
}

function isSafeFaviconUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (isSafeHttpUrl(trimmed)) return true;
  return /^data:image\/(png|webp|x-icon|vnd\.microsoft\.icon|jpeg);base64,[A-Za-z0-9+/=\s]+$/i.test(
    trimmed
  );
}

function inferFaviconMimeType(url: string): string | null {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('data:image/')) {
    const match = /^data:(image\/[a-z0-9.+-]+);/i.exec(trimmed);
    return match?.[1] ?? null;
  }
  try {
    const pathname = new URL(trimmed).pathname.toLowerCase();
    if (pathname.endsWith('.png')) return 'image/png';
    if (pathname.endsWith('.webp')) return 'image/webp';
    if (pathname.endsWith('.ico')) return 'image/x-icon';
    if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) return 'image/jpeg';
  } catch {
    // ignore URL parsing errors
  }
  return null;
}

/**
 * Atualiza o favicon da aba do navegador substituindo todas as tags `<link rel="icon">`
 * e `<link rel="shortcut icon">` existentes (evitando conflito com `type="image/svg+xml"`
 * ou ícones padrão do `index.html`). Quando `faviconUrl` é nulo/vazio, restaura os padrões.
 */
export function applyDocumentFavicon(faviconUrl: string | null | undefined): void {
  if (typeof document === 'undefined' || !document.head) return;

  const head = document.head;
  const existingIcons = head.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"]'
  );
  existingIcons.forEach((node) => node.remove());

  const appleTouchIcon = head.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleTouchIcon && !appleTouchIcon.dataset.defaultHref) {
    appleTouchIcon.dataset.defaultHref =
      appleTouchIcon.getAttribute('href') || '/apple-touch-icon.png';
  }

  const trimmed = typeof faviconUrl === 'string' ? faviconUrl.trim() : '';
  if (trimmed && isSafeFaviconUrl(trimmed)) {
    const inferredType = inferFaviconMimeType(trimmed);

    const iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    if (inferredType) iconLink.type = inferredType;
    iconLink.href = trimmed;
    iconLink.dataset.storeFavicon = 'true';
    head.appendChild(iconLink);

    const shortcutLink = document.createElement('link');
    shortcutLink.rel = 'shortcut icon';
    if (inferredType) shortcutLink.type = inferredType;
    shortcutLink.href = trimmed;
    shortcutLink.dataset.storeFavicon = 'true';
    head.appendChild(shortcutLink);

    if (appleTouchIcon && inferredType !== 'image/x-icon') {
      appleTouchIcon.href = trimmed;
    }
    return;
  }

  // Restaura os ícones padrão do aplicativo quando o favicon personalizado for removido
  const defaultSvg = document.createElement('link');
  defaultSvg.rel = 'icon';
  defaultSvg.type = 'image/svg+xml';
  defaultSvg.href = '/icon.svg';
  head.appendChild(defaultSvg);

  const defaultPng = document.createElement('link');
  defaultPng.rel = 'icon';
  defaultPng.type = 'image/png';
  defaultPng.sizes = '32x32';
  defaultPng.href = '/favicon-32x32.png';
  head.appendChild(defaultPng);

  if (appleTouchIcon && appleTouchIcon.dataset.defaultHref) {
    appleTouchIcon.href = appleTouchIcon.dataset.defaultHref;
  }
}

/**
 * Aplica dinamicamente a identidade visual de uma loja ao documento (CSS variables,
 * fonte permitida, título e favicon validado) sem permitir CSS/JS arbitrário.
 * Retorna função de limpeza para restaurar o estado anterior ao sair da loja.
 */
export function applyStoreVisualIdentityToDocument(identity: StoreVisualIdentity): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  const root = document.documentElement;
  const previousTitle = document.title;
  const cssVars = [
    '--primary-color',
    '--store-primary',
    '--store-secondary',
    '--store-accent',
    '--store-bg',
    '--store-text',
    '--store-font',
  ] as const;

  const previousVars = new Map<string, string>();
  for (const name of cssVars) {
    previousVars.set(name, root.style.getPropertyValue(name));
  }

  root.style.setProperty('--primary-color', identity.primaryColor);
  root.style.setProperty('--store-primary', identity.primaryColor);
  root.style.setProperty('--store-secondary', identity.secondaryColor);
  root.style.setProperty('--store-accent', identity.accentColor);
  root.style.setProperty('--store-bg', identity.backgroundColor);
  root.style.setProperty('--store-text', identity.textColor);
  root.style.setProperty('--store-font', `'${identity.fontFamily}', sans-serif`);

  ensureAllowedStoreFontLoaded(identity.fontFamily);
  document.title = identity.commercialName || identity.storeName;

  // Sincroniza meta theme-color, título iOS e manifest dinâmico para identidade PWA da loja
  let themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const previousThemeColor = themeColorMeta?.content ?? null;
  let createdThemeColor = false;
  if (identity.primaryColor && /^#[0-9A-Fa-f]{6}$/.test(identity.primaryColor)) {
    if (!themeColorMeta) {
      themeColorMeta = document.createElement('meta');
      themeColorMeta.name = 'theme-color';
      document.head.appendChild(themeColorMeta);
      createdThemeColor = true;
    }
    themeColorMeta.content = identity.primaryColor;
  }

  const appleTitleMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-title"]'
  );
  const previousAppleTitle = appleTitleMeta?.content ?? null;
  if (appleTitleMeta) {
    appleTitleMeta.content = (identity.commercialName || identity.storeName).slice(0, 24);
  }

  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const previousManifestHref = manifestLink?.getAttribute('href') ?? null;
  let createdManifestLink = false;
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    document.head.appendChild(manifestLink);
    createdManifestLink = true;
  }
  manifestLink.href = '/api/public/stores/manifest';

  if (identity.faviconUrl && isSafeFaviconUrl(identity.faviconUrl)) {
    applyDocumentFavicon(identity.faviconUrl);
  }

  return () => {
    document.title = previousTitle;
    for (const [name, value] of previousVars.entries()) {
      if (value) {
        root.style.setProperty(name, value);
      } else {
        root.style.removeProperty(name);
      }
    }
    if (themeColorMeta) {
      if (createdThemeColor) themeColorMeta.remove();
      else if (previousThemeColor !== null) themeColorMeta.content = previousThemeColor;
    }
    if (appleTitleMeta && previousAppleTitle !== null) {
      appleTitleMeta.content = previousAppleTitle;
    }
    if (manifestLink) {
      if (createdManifestLink) manifestLink.remove();
      else if (previousManifestHref) manifestLink.href = previousManifestHref;
    }
  };
}
