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
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
  Lato: 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap',
};

const FONT_LINK_ELEMENT_ID = 'zapstore-dynamic-store-font';

export function ensureAllowedStoreFontLoaded(fontFamily: AllowedStoreFont): void {
  if (typeof document === 'undefined') return;
  const href = GOOGLE_FONT_STYLESHEETS[fontFamily];
  if (!href) return;

  let link = document.getElementById(FONT_LINK_ELEMENT_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = FONT_LINK_ELEMENT_ID;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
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
    if (existingFavicon) {
      if (createdFavicon) {
        existingFavicon.remove();
      } else if (previousFaviconHref) {
        existingFavicon.href = previousFaviconHref;
      }
    }
  };
}
