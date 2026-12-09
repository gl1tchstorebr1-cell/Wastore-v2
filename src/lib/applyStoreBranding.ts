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

export function applyDocumentScrollbarColor(colorHex?: string): () => void {
  if (typeof document === 'undefined' || !colorHex || !/^#[0-9A-Fa-f]{6}$/.test(colorHex)) {
    return () => {};
  }
  const root = document.documentElement;
  const prevThumb = root.style.getPropertyValue('--scrollbar-thumb');
  const prevHover = root.style.getPropertyValue('--scrollbar-thumb-hover');
  root.style.setProperty('--scrollbar-thumb', colorHex);
  root.style.setProperty('--scrollbar-thumb-hover', colorHex);

  return () => {
    if (prevThumb) root.style.setProperty('--scrollbar-thumb', prevThumb);
    else root.style.removeProperty('--scrollbar-thumb');
    if (prevHover) root.style.setProperty('--scrollbar-thumb-hover', prevHover);
    else root.style.removeProperty('--scrollbar-thumb-hover');
  };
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
    '--scrollbar-thumb',
    '--scrollbar-thumb-hover',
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
  root.style.setProperty('--scrollbar-thumb', identity.primaryColor);
  root.style.setProperty('--scrollbar-thumb-hover', identity.primaryColor);

  ensureAllowedStoreFontLoaded(identity.fontFamily);
  document.title = identity.commercialName || identity.storeName;

  // Sincroniza meta theme-color, título iOS e manifest dinâmico para identidade PWA por tenant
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
  if (identity.slug) {
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
      createdManifestLink = true;
    }
    manifestLink.href = `/api/public/stores/manifest?slug=${encodeURIComponent(identity.slug)}`;
  }

  let existingFavicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const previousFaviconHref = existingFavicon?.href ?? null;
  let createdFavicon = false;

  if (identity.faviconUrl && isSafeHttpUrl(identity.faviconUrl)) {
    if (!existingFavicon) {
      existingFavicon = document.createElement('link');
      existingFavicon.rel = 'icon';
      document.head.appendChild(existingFavicon);
      createdFavicon = true;
    }
    existingFavicon.href = identity.faviconUrl;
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
    if (existingFavicon) {
      if (createdFavicon) {
        existingFavicon.remove();
      } else if (previousFaviconHref) {
        existingFavicon.href = previousFaviconHref;
      }
    }
  };
}
