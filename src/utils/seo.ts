import type { StaticPageId } from '../pages/routes';
import type { MoodTag, ThemeConfig, TrackItem } from '../types/radio';
import { getLocalizedMood, getLocalizedThemeCopy, localizeLanguageName, type UiLocale } from './i18n';
import { getStationSeoContent } from './stationSeoContent';

const DEFAULT_PUBLIC_ORIGIN = 'https://soniclet.kexora.in';
const SITE_NAME = 'Soniclet';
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
  if (typeof window === 'undefined') return `${DEFAULT_PUBLIC_ORIGIN}/src/assets/soniclet.png`;
  const origin = window.location.origin || DEFAULT_PUBLIC_ORIGIN;
  return `${origin}/src/assets/soniclet.png`;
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
    title: 'About Soniclet — Free Indian Online Radio & Audio App',
    description:
      'Discover Soniclet: free multi-theme Indian online radio for 90s Bollywood, Bhojpuri, Hindi classics & Lo-Fi with monsoon rain ambience and offline Android playback.',
    keywords:
      'About Soniclet, Soniclet Radio, free Indian online radio, Hindi online radio without login, 90s Bollywood radio online, Bhojpuri radio live, Lo-Fi Hindi radio, monsoon rain music player, Soniclet Android app, com.kexora.soniclet',
    breadcrumbName: 'About',
    schemaType: 'AboutPage',
  },
  contact: {
    title: 'Contact Us — Soniclet Support & Station Requests',
    description:
      'Contact the Soniclet team at soniclet@kexora.in for new Hindi or Bhojpuri radio station requests, song suggestions, web or Android app support, and copyright notices.',
    keywords:
      'Contact Soniclet, soniclet@kexora.in, Soniclet support, Indian online radio support, request Hindi radio station, Soniclet copyright removal, Soniclet Android app help',
    breadcrumbName: 'Contact Us',
    schemaType: 'ContactPage',
  },
  'privacy-policy': {
    title: 'Privacy Policy — Soniclet Web Radio & Android App',
    description:
      'Read the Soniclet Privacy Policy for Soniclet Web Radio (soniclet.kexora.in) and Android App (com.kexora.soniclet) — zero login, local audio playback, and data privacy.',
    keywords:
      'Soniclet privacy policy, com.kexora.soniclet privacy policy, offline Android music player privacy, Indian online radio no login, soniclet@kexora.in',
    breadcrumbName: 'Privacy Policy',
    schemaType: 'WebPage',
  },
  terms: {
    title: 'Terms of Service — Soniclet Web Radio & Android App',
    description:
      'Read the official Terms of Service for Soniclet by Kexora covering Soniclet Web Radio (soniclet.kexora.in) and the Soniclet Android App (com.kexora.soniclet).',
    keywords:
      'Soniclet terms of service, com.kexora.soniclet terms, Soniclet by Kexora user agreement, Indian online radio terms, soniclet@kexora.in',
    breadcrumbName: 'Terms of Service',
    schemaType: 'WebPage',
  },
};

const UNIFIED_FAVICON_HREF = '/src/assets/soniclet.png';

function upsertFaviconLinks(): void {
  if (typeof document === 'undefined') return;
  const defs: Array<{ rel: string; type?: string; sizes?: string }> = [
    { rel: 'icon', type: 'image/png' },
    { rel: 'shortcut icon', type: 'image/png' },
    { rel: 'apple-touch-icon', sizes: '180x180' },
  ];
  for (const def of defs) {
    let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${def.rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', def.rel);
      document.head.appendChild(link);
    }
    if (def.type) {
      link.setAttribute('type', def.type);
    }
    if (def.sizes) {
      link.setAttribute('sizes', def.sizes);
    }
    link.setAttribute('href', UNIFIED_FAVICON_HREF);
  }
}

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

  upsertFaviconLinks();

  const pageUrl = getResolvedPageUrl();
  const ogImageUrl = getResolvedOgImageUrl();
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN;

  if (isAdminRoute) {
    document.title = `Admin — ${SITE_NAME}`;
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'googlebot', 'noindex, nofollow');
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('name', 'twitter:image', ogImageUrl);
    upsertDynamicJsonLd(null);
    return;
  }

  upsertMeta('name', 'application-name', SITE_NAME);
  upsertMeta('property', 'og:site_name', SITE_NAME);

  if (staticPage) {
    const meta = STATIC_PAGE_SEO[staticPage];
    document.title = meta.title;
    upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    upsertMeta('name', 'googlebot', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'keywords', meta.keywords);
    upsertCanonical(pageUrl);

    upsertMeta('property', 'og:type', 'website');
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
          '@id': `${origin}/#website`,
          name: SITE_NAME,
          url: `${origin}/`,
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: SITE_NAME,
          url: `${origin}/`,
          email: 'soniclet@kexora.in',
          parentOrganization: {
            '@type': 'Organization',
            name: 'Kexora',
            url: 'https://kexora.in',
          },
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
            name: SITE_NAME,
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
          author: { '@type': 'Organization', name: SITE_NAME, url: `${origin}/` },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Is Soniclet free to listen without creating an account?',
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
      ? `${copy.displayName} रेडियो — सॉनिकलेट`
      : `${theme.name} Radio — ${SITE_NAME}`;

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
      ? `Soniclet पर ${copy.displayName}${langSegment}${moodSegment} सुनें — ${subtitle}। मुफ़्त नॉन-स्टॉप ऑनलाइन रेडियो, बारिश का माहौल और साउंड इफ़ेक्ट्स के साथ।`
      : `Listen live to ${theme.name}${langSegment}${moodSegment} on Soniclet — ${subtitle}. Free continuous Indian online radio with rain ambience & sound effects.`;

  const stationSeo = getStationSeoContent(theme);
  document.title = title;
  upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  upsertMeta('name', 'googlebot', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', stationSeo.metaKeywords);
  upsertCanonical(pageUrl);

  upsertMeta('property', 'og:type', 'music.radio_station');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', pageUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:alt', `${theme.name} Radio — ${SITE_NAME}`);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImageUrl);
  upsertMeta('name', 'twitter:image:alt', `${theme.name} Radio — ${SITE_NAME}`);

  const stationGraph: Record<string, unknown>[] = [
    {
      '@type': 'RadioStation',
      name: `${theme.name} Radio — ${SITE_NAME}`,
      alternateName: stationSeo.phoneticAndTypoVariants,
      description,
      url: pageUrl,
      image: ogImageUrl,
      inLanguage: ['en-IN', 'hi-IN'],
      broadcastDisplayName: theme.name,
      genre: ['Indian Music', 'Bollywood', 'Desi Radio', theme.name],
      keywords: stationSeo.metaKeywords,
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: SITE_NAME,
        url: `${origin}/`,
      },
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
          name: SITE_NAME,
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
  ];

  if (stationSeo.faqs.length > 0) {
    stationGraph.push({
      '@type': 'FAQPage',
      mainEntity: stationSeo.faqs.map((faq) => ({
        '@type': 'Question',
        name: `${faq.questionEn} (${faq.questionHi})`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${faq.answerEn} ${faq.answerHi}`,
        },
      })),
    });
  }

  upsertDynamicJsonLd({
    '@context': 'https://schema.org',
    '@graph': stationGraph,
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
    const title = `${copy.displayName} — सॉनिकलेट रेडियो`;
    const nowPlaying = currentTrack?.title ? `अभी चल रहा है: "${currentTrack.title}"। ` : '';
    const vibePart = subtitle ? `${subtitle} — ` : '';
    const text = `Soniclet पर ${copy.displayName}${filterNote} सुनें! ${nowPlaying}${vibePart}मुफ़्त नॉन-स्टॉप ऑनलाइन रेडियो और बारिश का सुकून भरा माहौल।`;
    return {
      title,
      text,
      url,
      clipboardText: `${title}\n${text}\n${url}`,
    };
  }

  const title = `${theme.name} Radio — ${SITE_NAME}`;
  const nowPlaying = currentTrack?.title ? `Now playing: "${currentTrack.title}". ` : '';
  const vibePart = subtitle ? `${subtitle} — ` : '';
  const text = `Tune in to ${theme.name}${filterNote} on Soniclet! ${nowPlaying}${vibePart}Free non-stop multi-theme online radio with rain ambience.`;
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
