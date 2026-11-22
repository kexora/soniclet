import type { StaticPageId } from '../pages/routes';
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
  staticPage?: StaticPageId | null;
  theme: ThemeConfig;
  uiLocale: UiLocale;
  currentTrack?: TrackItem;
  selectedLanguage: string | 'all';
  selectedMood: MoodTag | 'all';
}

const STATIC_PAGE_SEO: Record<
  StaticPageId,
  {
    title: string;
    description: string;
    keywords: string;
    breadcrumbName: string;
    schemaType: 'AboutPage' | 'ContactPage' | 'WebPage';
  }
> = {
  about: {
    title: 'About Soniclet by Kexora — Free Indian Online Radio & Offline Music App',
    description:
      'Discover Soniclet by Kexora: free multi-theme Indian online radio for 90s Bollywood, Bhojpuri, Hindi classics & Lo-Fi with monsoon rain ambience, background playback, and the Soniclet offline Android player.',
    keywords:
      'About Soniclet, Soniclet by Kexora, free Indian online radio, Hindi online radio without login, 90s Bollywood radio online, Bhojpuri radio live, Lo-Fi Hindi radio, monsoon rain music player, background web radio India, Soniclet Android app, com.kexora.soniclet, Kexora',
    breadcrumbName: 'About',
    schemaType: 'AboutPage',
  },
  contact: {
    title: 'Contact Us — Soniclet by Kexora Support (soniclet@kexora.in)',
    description:
      'Contact Soniclet by Kexora at soniclet@kexora.in for new Hindi or Bhojpuri radio station requests, song suggestions, web or Android app support, copyright takedown notices, and partnerships.',
    keywords:
      'Contact Soniclet, soniclet@kexora.in, Soniclet support, Kexora contact, Indian online radio support, request Hindi radio station, Soniclet copyright removal, Soniclet Android app help, kexora.in',
    breadcrumbName: 'Contact Us',
    schemaType: 'ContactPage',
  },
  'privacy-policy': {
    title: 'Privacy Policy — Soniclet by Kexora (Web Radio & Android App)',
    description:
      'Read the Privacy Policy for Soniclet Android App (com.kexora.soniclet) and Soniclet Web Radio (soniclet.kexora.in) by Kexora — zero login, offline local audio processing, permissions, and data privacy.',
    keywords:
      'Soniclet privacy policy, com.kexora.soniclet privacy policy, Soniclet by Kexora privacy, offline Android music player privacy, Indian online radio no login, Kexora privacy, soniclet@kexora.in',
    breadcrumbName: 'Privacy Policy',
    schemaType: 'WebPage',
  },
};

export function syncDocumentSeo({
  isAdminRoute,
  staticPage = null,
  theme,
  uiLocale,
  currentTrack,
  selectedLanguage,
  selectedMood,
}: SyncSeoParams): void {
  if (typeof document === 'undefined') return;

  const pageUrl = getResolvedPageUrl();
  const ogImageUrl = getResolvedOgImageUrl();
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN;

  if (isAdminRoute) {
    document.title = 'Soniclet by Kexora';
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'googlebot', 'noindex, nofollow');
    upsertDynamicJsonLd(null);
    return;
  }

  if (staticPage) {
    const meta = STATIC_PAGE_SEO[staticPage];
    document.title = meta.title;
    upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    upsertMeta('name', 'googlebot', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'keywords', meta.keywords);
    upsertCanonical(pageUrl);

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'Soniclet by Kexora');
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', pageUrl);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('property', 'og:image:alt', meta.title);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', ogImageUrl);
    upsertMeta('name', 'twitter:image:alt', meta.title);

    const graphNodes: Record<string, unknown>[] = [
      {
        '@type': meta.schemaType,
        name: meta.title,
        description: meta.description,
        url: pageUrl,
        inLanguage: ['en-IN', 'hi-IN'],
        isPartOf: {
          '@type': 'WebSite',
          name: 'Soniclet by Kexora',
          url: `${origin}/`,
        },
        publisher: {
          '@type': 'Organization',
          name: 'Kexora',
          url: 'https://kexora.in',
          email: 'soniclet@kexora.in',
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'customer support',
              email: 'soniclet@kexora.in',
              availableLanguage: ['English', 'Hindi'],
            },
            {
              '@type': 'ContactPoint',
              contactType: 'copyright & legal inquiries',
              email: 'soniclet@kexora.in',
              availableLanguage: ['English', 'Hindi'],
            },
          ],
        },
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
            name: meta.breadcrumbName,
            item: pageUrl,
          },
        ],
      },
    ];

    if (staticPage === 'about') {
      graphNodes.push(
        {
          '@type': 'SoftwareApplication',
          name: 'Soniclet Offline Music Player',
          applicationCategory: 'MusicApplication',
          operatingSystem: 'Android',
          identifier: 'com.kexora.soniclet',
          author: { '@type': 'Organization', name: 'Kexora', url: 'https://kexora.in' },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Is Soniclet by Kexora free to listen without creating an account?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. Soniclet Web Radio is 100% free with zero signup walls, subscriptions, or personal data forms.',
              },
            },
            {
              '@type': 'Question',
              name: 'Does the radio keep playing when I explore About, Contact, or Privacy pages?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. Soniclet runs a persistent background audio engine so live radio keeps playing smoothly while you browse any page on the website.',
              },
            },
            {
              '@type': 'Question',
              name: 'What genres and languages are available on Soniclet online radio?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Soniclet streams 90s Bollywood romance, retro dance hits, Bhojpuri stage bangers, highway roadtrip songs, golden-era classics, morning chai hits, and late-night Lo-Fi beats in Hindi, Bhojpuri, Punjabi, and indie languages.',
              },
            },
          ],
        },
      );
    }

    upsertDynamicJsonLd({
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    });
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
  upsertMeta(
    'name',
    'keywords',
    `${theme.name}, ${theme.name} radio, Soniclet, Soniclet by Kexora, free Indian online radio, Hindi radio online, Bhojpuri radio, 90s Bollywood radio, Lo-Fi radio India, rain ambience music player`,
  );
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
