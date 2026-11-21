import type { MoodTag, ThemeConfig, TrackItem } from '../types/radio';
import { getLocalizedMood, getLocalizedThemeCopy, localizeLanguageName, type UiLocale } from './i18n';

const DEFAULT_PUBLIC_ORIGIN = 'https://soniclet.kexora.in';
const DYNAMIC_LD_SCRIPT_ID = 'soniclet-dynamic-jsonld';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertDynamicJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(DYNAMIC_LD_SCRIPT_ID);
  if (!payload) {
    existing?.remove();
    return;
  }
  const script =
    existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = DYNAMIC_LD_SCRIPT_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function getResolvedPageUrl(): string {
  if (typeof window === 'undefined') return `${DEFAULT_PUBLIC_ORIGIN}/`;
  const origin = window.location.origin || DEFAULT_PUBLIC_ORIGIN;
  return `${origin}${window.location.pathname}`;
}

export function getResolvedOgImageUrl(): string {
  if (typeof window === 'undefined') return `${DEFAULT_PUBLIC_ORIGIN}/og-card.jpg`;
  const origin = window.location.origin || DEFAULT_PUBLIC_ORIGIN;
  return `${origin}/og-card.jpg`;
}

export interface SyncSeoParams {
  isAdminRoute: boolean;
  theme: ThemeConfig;
  uiLocale: UiLocale;
  currentTrack?: TrackItem;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
}

export function syncDocumentSeo({
  isAdminRoute,
  theme,
  uiLocale,
  currentTrack,
  selectedLanguage,
  selectedMood,
}: SyncSeoParams): void {
  if (typeof document === 'undefined') return;

  const pageUrl = getResolvedPageUrl();
  const ogImageUrl = getResolvedOgImageUrl();

  if (isAdminRoute) {
    document.title = 'Admin Console — Soniclet by Kexora';
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'googlebot', 'noindex, nofollow');
    upsertMeta(
      'name',
      'description',
      'Protected administrator console for Soniclet by Kexora.',
    );
    upsertDynamicJsonLd(null);
    return;
  }

  const copy = getLocalizedThemeCopy(theme, uiLocale);
  const title =
    uiLocale === 'hi'
      ? `${copy.displayName} — सॉनिकलेट ऑनलाइन रेडियो | Kexora`
      : `${theme.name} Radio — Soniclet by Kexora`;

  const subtitle = copy.dropdownSubtitle || theme.subKicker || 'Non-stop Indian music radio';
  const langSegment =
    selectedLanguage !== 'all'
      ? uiLocale === 'hi'
        ? ` (${localizeLanguageName(selectedLanguage, 'hi')})`
        : ` (${selectedLanguage})`
      : '';
  const moodSegment =
    selectedMood !== 'all'
      ? uiLocale === 'hi'
        ? ` · ${getLocalizedMood(selectedMood, 'hi').label}`
        : ` · ${getLocalizedMood(selectedMood, 'en').label}`
      : '';

  const description =
    uiLocale === 'hi'
      ? `Soniclet by Kexora पर ${copy.displayName}${langSegment}${moodSegment} सुनें — ${subtitle}। नॉन-स्टॉप ऑनलाइन रेडियो, बारिश का माहौल और शानदार साउंड इफ़ेक्ट्स के साथ।`
      : `Listen live to ${theme.name}${langSegment}${moodSegment} on Soniclet by Kexora — ${subtitle}. Free continuous Indian online radio with rain ambience & sound effects.`;

  document.title = title;
  upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  upsertMeta('name', 'googlebot', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  upsertMeta('name', 'description', description);
  upsertCanonical(pageUrl);

  upsertMeta('property', 'og:type', 'music.radio_station');
  upsertMeta('property', 'og:site_name', 'Soniclet by Kexora');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', pageUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:alt', `${theme.name} — Soniclet by Kexora Online Radio`);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImageUrl);
  upsertMeta('name', 'twitter:image:alt', `${theme.name} — Soniclet by Kexora Online Radio`);

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN;

  upsertDynamicJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'RadioStation',
        name: `${theme.name} — Soniclet by Kexora`,
        alternateName: theme.hindiTitle || theme.name,
        description,
        url: pageUrl,
        image: ogImageUrl,
        inLanguage: ['en-IN', 'hi-IN'],
        broadcastDisplayName: theme.name,
        genre: ['Indian Music', 'Bollywood', 'Desi Radio', theme.name],
        ...(currentTrack
          ? {
              track: {
                '@type': 'MusicRecording',
                name: currentTrack.title,
                byArtist: {
                  '@type': 'MusicGroup',
                  name: currentTrack.artist || 'Soniclet Radio',
                },
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Soniclet by Kexora',
            item: `${origin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: theme.name,
            item: pageUrl,
          },
        ],
      },
    ],
  });
}

export interface ShareStationPayload {
  title: string;
  text: string;
  url: string;
  clipboardText: string;
}

export function buildShareStationPayload(params: {
  theme: ThemeConfig;
  uiLocale: UiLocale;
  currentTrack?: TrackItem;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
}): ShareStationPayload {
  const { theme, uiLocale, currentTrack, selectedLanguage, selectedMood } = params;
  const url = getResolvedPageUrl();
  const copy = getLocalizedThemeCopy(theme, uiLocale);
  const subtitle = copy.dropdownSubtitle || theme.subKicker || '';

  const filterBits: string[] = [];
  if (selectedLanguage !== 'all') {
    filterBits.push(localizeLanguageName(selectedLanguage, uiLocale));
  }
  if (selectedMood !== 'all') {
    filterBits.push(getLocalizedMood(selectedMood, uiLocale).label);
  }
  const filterNote = filterBits.length > 0 ? ` [${filterBits.join(' · ')}]` : '';

  if (uiLocale === 'hi') {
    const title = `${copy.displayName} — सॉनिकलेट रेडियो (Kexora)`;
    const nowPlaying = currentTrack?.title ? `अभी चल रहा है: "${currentTrack.title}"। ` : '';
    const vibePart = subtitle ? `${subtitle} — ` : '';
    const text = `Soniclet by Kexora पर ${copy.displayName}${filterNote} सुनें! ${nowPlaying}${vibePart}मुफ़्त नॉन-स्टॉप ऑनलाइन रेडियो और बारिश का सुकून भरा माहौल।`;
    return {
      title,
      text,
      url,
      clipboardText: `${title}\n${text}\n${url}`,
    };
  }

  const title = `${theme.name} — Soniclet by Kexora`;
  const nowPlaying = currentTrack?.title ? `Now playing: "${currentTrack.title}". ` : '';
  const vibePart = subtitle ? `${subtitle} — ` : '';
  const text = `Tune in to ${theme.name}${filterNote} on Soniclet by Kexora! ${nowPlaying}${vibePart}Free non-stop multi-theme online radio with rain ambience.`;
  return {
    title,
    text,
    url,
    clipboardText: `${title}\n${text}\n${url}`,
  };
}

export async function shareStationLink(
  payload: ShareStationPayload,
): Promise<'shared' | 'copied' | 'cancelled'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return 'shared';
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if Web Share is disallowed in iframe/desktop
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(payload.clipboardText);
      return 'copied';
    } catch {
      // Fall through to legacy copy
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = payload.clipboardText;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
  }
  return 'copied';
}
