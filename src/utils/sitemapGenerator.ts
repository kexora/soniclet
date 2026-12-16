import { getStationSeoContent } from './stationSeoContent';

export const PUBLIC_SITE_ORIGIN = 'https://soniclet.kexora.in';
export const SITE_BRAND_NAME = 'Soniclet';

export interface ThemeSitemapEntry {
  id: string;
  slug: string;
  name: string;
  hindiTitle?: string;
  subKicker?: string;
  description?: string;
  isBlocked?: boolean;
}

export interface SeoRouteDescriptor {
  slug: string;
  title: string;
  description: string;
  keywords?: string;
  alternateNames?: string[];
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  schemaType: 'RadioStation' | 'AboutPage' | 'ContactPage' | 'WebPage';
  breadcrumbName: string;
  hindiTitle?: string;
}

export const STATIC_SEO_ROUTES: SeoRouteDescriptor[] = [
  {
    slug: 'about',
    title: 'About Soniclet — Free Indian Online Radio & Audio App',
    description:
      'Discover Soniclet: free multi-theme Indian online radio for 90s Bollywood, Bhojpuri, Hindi classics & Lo-Fi with monsoon rain ambience and offline Android playback.',
    keywords:
      'About Soniclet, Soniclet Radio, free Indian online radio, Hindi online radio without login, 90s Bollywood radio online, Bhojpuri radio live, Lo-Fi Hindi radio, monsoon rain music player, Soniclet Android app, com.kexora.soniclet',
    changefreq: 'monthly',
    priority: '0.7',
    schemaType: 'AboutPage',
    breadcrumbName: 'About',
  },
  {
    slug: 'contact',
    title: 'Contact Us — Soniclet Support & Station Requests',
    description:
      'Contact the Soniclet team at soniclet@kexora.in for new Hindi or Bhojpuri radio station requests, song suggestions, web or Android app support, and copyright notices.',
    keywords:
      'Contact Soniclet, soniclet@kexora.in, Soniclet support, Indian online radio support, request Hindi radio station, Soniclet copyright removal, Soniclet Android app help',
    changefreq: 'monthly',
    priority: '0.7',
    schemaType: 'ContactPage',
    breadcrumbName: 'Contact Us',
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy — Soniclet Web Radio & Android App',
    description:
      'Read the Soniclet Privacy Policy for Soniclet Web Radio (soniclet.kexora.in) and Android App (com.kexora.soniclet) — zero login, local audio playback, and data privacy.',
    keywords:
      'Soniclet privacy policy, com.kexora.soniclet privacy policy, offline Android music player privacy, Indian online radio no login, soniclet@kexora.in',
    changefreq: 'monthly',
    priority: '0.6',
    schemaType: 'WebPage',
    breadcrumbName: 'Privacy Policy',
  },
  {
    slug: 'terms',
    title: 'Terms of Service — Soniclet Web Radio & Android App',
    description:
      'Read the official Terms of Service for Soniclet by Kexora covering Soniclet Web Radio (soniclet.kexora.in) and the Soniclet Android App (com.kexora.soniclet).',
    keywords:
      'Soniclet terms of service, com.kexora.soniclet terms, Soniclet by Kexora user agreement, Indian online radio terms, soniclet@kexora.in',
    changefreq: 'monthly',
    priority: '0.6',
    schemaType: 'WebPage',
    breadcrumbName: 'Terms of Service',
  },
];

const RESERVED_SLUGS = new Set(['admin', 'api', 'about', 'contact', 'privacy-policy', 'terms', 'terms-of-service']);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildThemeDescription(theme: ThemeSitemapEntry): string {
  const customDesc = (theme.description ?? '').trim();
  if (customDesc.length >= 40) {
    const raw = `Listen live to ${theme.name} Radio on Soniclet — ${customDesc} Free continuous Indian online radio with rain ambience.`;
    return raw.length > 160 ? `${raw.slice(0, 157).trimEnd()}...` : raw;
  }
  const sub = (theme.subKicker ?? '').trim();
  const detail = sub ? `${sub} — ` : '';
  return `Listen live to ${theme.name} Radio on Soniclet — ${detail}free non-stop Indian online radio with language & mood filters and rain ambience.`;
}

/**
 * Builds the full list of indexable SEO route descriptors directly from
 * `public/catalog/themes.json` + static info pages. Adding a new theme automatically
 * adds its route to both `sitemap.xml` and static SEO HTML entrypoints.
 */
export function buildSeoRoutesFromThemes(
  themes: ThemeSitemapEntry[],
  songsCountBySlug: Record<string, number> = {},
): SeoRouteDescriptor[] {
  const seenSlugs = new Set<string>();
  const stationRoutes: SeoRouteDescriptor[] = [];

  for (const theme of themes) {
    if (theme.isBlocked) continue;
    const slug = (theme.slug || theme.id || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    if (!slug || RESERVED_SLUGS.has(slug) || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const trackCount = songsCountBySlug[slug] ?? songsCountBySlug[theme.id] ?? 0;
    const seoContent = getStationSeoContent(theme);
    stationRoutes.push({
      slug,
      title: `${theme.name} Radio — Soniclet`,
      description: buildThemeDescription(theme),
      keywords: seoContent.metaKeywords,
      alternateNames: seoContent.phoneticAndTypoVariants,
      changefreq: 'daily',
      priority: trackCount > 0 ? '0.9' : '0.8',
      schemaType: 'RadioStation',
      breadcrumbName: theme.name,
      hindiTitle: theme.hindiTitle,
    });
  }

  return [...stationRoutes, ...STATIC_SEO_ROUTES];
}

/**
 * Generates a standards-compliant XML sitemap dynamically from active themes
 * and static pages, strictly excluding `/admin` and blocked themes.
 */
export function generateSitemapXml(
  themes: ThemeSitemapEntry[],
  options?: {
    origin?: string;
    lastmod?: string;
    songsCountBySlug?: Record<string, number>;
  },
): string {
  const origin = (options?.origin ?? PUBLIC_SITE_ORIGIN).replace(/\/+$/, '');
  const lastmod = options?.lastmod ?? new Date().toISOString().slice(0, 10);
  const routes = buildSeoRoutesFromThemes(themes, options?.songsCountBySlug);

  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    {
      loc: `${origin}/`,
      lastmod,
      changefreq: 'daily',
      priority: '1.0',
    },
    ...routes.map((route) => ({
      loc: `${origin}/${route.slug}`,
      lastmod,
      changefreq: route.changefreq,
      priority: route.priority,
    })),
  ];

  const urlsXml = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${escapeXml(entry.changefreq)}</changefreq>\n    <priority>${escapeXml(entry.priority)}</priority>\n  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

/**
 * Generates Schema.org ItemList JSON-LD elements from active themes for `<head>`.
 */
export function buildStationItemListElements(
  themes: ThemeSitemapEntry[],
  origin = PUBLIC_SITE_ORIGIN,
): Array<Record<string, unknown>> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return themes
    .filter((t) => !t.isBlocked && Boolean((t.slug || t.id || '').trim()))
    .map((theme, index) => {
      const slug = (theme.slug || theme.id).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'RadioStation',
          name: `${theme.name} Radio`,
          url: `${cleanOrigin}/${slug}`,
          description: buildThemeDescription(theme),
        },
      };
    });
}
