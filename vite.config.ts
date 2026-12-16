import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  PUBLIC_SITE_ORIGIN,
  SITE_BRAND_NAME,
  buildSeoRoutesFromThemes,
  buildStationItemListElements,
  generateSitemapXml,
  type ThemeSitemapEntry,
} from './src/utils/sitemapGenerator';

function loadCatalogThemesFromDisk(rootDir: string): {
  themes: ThemeSitemapEntry[];
  songsCountBySlug: Record<string, number>;
} {
  const themesFile = path.join(rootDir, 'public/catalog/themes.json');
  let themes: ThemeSitemapEntry[] = [];
  if (fs.existsSync(themesFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(themesFile, 'utf8'));
      if (Array.isArray(parsed)) {
        themes = parsed as ThemeSitemapEntry[];
      }
    } catch {
      themes = [];
    }
  }

  const songsCountBySlug: Record<string, number> = {};
  for (const theme of themes) {
    const slug = (theme.slug || theme.id || '').trim().toLowerCase();
    if (!slug) continue;
    const songsPath = path.join(rootDir, 'public/catalog/songs', `${slug}.json`);
    if (fs.existsSync(songsPath)) {
      try {
        const list = JSON.parse(fs.readFileSync(songsPath, 'utf8'));
        songsCountBySlug[slug] = Array.isArray(list) ? list.length : 0;
      } catch {
        songsCountBySlug[slug] = 0;
      }
    }
  }

  return { themes, songsCountBySlug };
}

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function normalizeBasePath(raw?: string): string {
  if (!raw || raw.trim() === '' || raw.trim() === '/') {
    return '/';
  }
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '');
  return `/${trimmed}/`;
}

function updateStationsInGraphJsonLd(html: string, themes: ThemeSitemapEntry[]): string {
  const regex =
    /(<script\s+type="application\/ld\+json"\s+id="soniclet-graph-schema">)([\s\S]*?)(<\/script>)/;
  const match = html.match(regex);
  if (!match) return html;

  try {
    const parsed = JSON.parse(match[2]) as { '@graph'?: Array<Record<string, unknown>> };
    if (Array.isArray(parsed['@graph'])) {
      const stationsNode = parsed['@graph'].find((node) => node['@type'] === 'ItemList');
      if (stationsNode) {
        stationsNode.itemListElement = buildStationItemListElements(themes, PUBLIC_SITE_ORIGIN);
      }
    }
    return html.replace(regex, `$1\n${JSON.stringify(parsed, null, 2)}\n    $3`);
  } catch {
    return html;
  }
}

export default defineConfig(() => {
  const base = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: base,
          name: 'Soniclet',
          short_name: 'Soniclet',
          description:
            'Free multi-theme Indian online radio featuring 90s Bollywood, Bhojpuri, Lo-Fi, and monsoon rain ambience.',
          theme_color: '#0F0B0A',
          background_color: '#0F0B0A',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: base,
          scope: base,
          icons: [
            {
              src: `${base}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          related_applications: [
            {
              platform: 'play',
              url: 'https://play.google.com/store/apps/details?id=com.kexora.soniclet',
              id: 'com.kexora.soniclet',
            },
            {
              platform: 'webapp',
              url: `${PUBLIC_SITE_ORIGIN}/manifest.webmanifest`,
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/src/assets/soniclet.png', '**/favicon.ico', '**/admin/**'],
          navigateFallback: `${base}index.html`,
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/catalog\//,
            /^\/admin(\/|$)/,
            /^\/sitemap\.xml$/,
            /^\/robots\.txt$/,
          ],
          runtimeCaching: [
            {
              urlPattern: /\/catalog\/.*\.json$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'soniclet-catalog-json',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 64,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Serve auto-generated /sitemap.xml and /catalog/*.json dynamically in dev server
      {
        name: 'dynamic-sitemap-dev-middleware',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const reqPath = (req.url ?? '').split('?')[0];
            if (reqPath === '/sitemap.xml') {
              const { themes, songsCountBySlug } = loadCatalogThemesFromDisk(__dirname);
              const xml = generateSitemapXml(themes, { songsCountBySlug });
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/xml; charset=utf-8');
              res.end(xml);
              return;
            }
            if (reqPath.startsWith('/catalog/')) {
              const rel = reqPath.slice('/catalog/'.length);
              const catalogRoot = path.resolve(__dirname, 'public/catalog');
              const resolved = path.resolve(catalogRoot, rel);
              if (
                resolved.startsWith(`${catalogRoot}${path.sep}`) &&
                resolved.endsWith('.json') &&
                fs.existsSync(resolved)
              ) {
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.setHeader('Cache-Control', 'no-store');
                res.end(fs.readFileSync(resolved, 'utf8'));
                return;
              }
              res.statusCode = 404;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ error: 'Catalog file not found.' }));
              return;
            }
            next();
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/soniclet.png" still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
            const compactIcon = path.resolve(__dirname, 'public/apple-touch-icon.png');
            if (fs.existsSync(compactIcon)) {
              fs.cpSync(compactIcon, path.resolve(distDir, 'favicon.ico'), { force: true });
            }
          }
        },
      },
      // Auto-generates sitemap.xml + per-route SEO HTML entrypoints dynamically from public/catalog/themes.json:
      // - Auto-updates dist/sitemap.xml AND public/sitemap.xml whenever any theme/page is added
      // - Emits .nojekyll, 404.html SPA fallback, and SEO-rich HTTP-200 HTML entrypoints per station/static route
      // - Emits noindex /admin entrypoint so crawlers never index the admin console
      {
        name: 'soniclet-auto-seo-and-sitemap',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const publicDir = path.resolve(__dirname, 'public');
          const indexHtmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(distDir) || !fs.existsSync(indexHtmlPath)) {
            return;
          }

          // Never ship temporary chat upload screenshots in production dist/
          const unusedUploadsDir = path.join(distDir, 'assets', 'aistudio');
          if (fs.existsSync(unusedUploadsDir)) {
            fs.rmSync(unusedUploadsDir, { recursive: true, force: true });
          }

          const { themes, songsCountBySlug } = loadCatalogThemesFromDisk(__dirname);
          const seoRoutes = buildSeoRoutesFromThemes(themes, songsCountBySlug);

          // 1. Automatically regenerate sitemap.xml in both dist/ and public/
          const sitemapXml = generateSitemapXml(themes, { songsCountBySlug });
          fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
          if (fs.existsSync(publicDir)) {
            fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
          }

          // 2. Keep index.html stations JSON-LD in sync with public/catalog/themes.json
          const rawIndexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
          const indexHtml = updateStationsInGraphJsonLd(rawIndexHtml, themes);
          if (indexHtml !== rawIndexHtml) {
            fs.writeFileSync(indexHtmlPath, indexHtml, 'utf8');
          }

          // Disable Jekyll on GitHub Pages
          fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

          // SPA fallback for aliases or arbitrary deep links
          fs.writeFileSync(path.join(distDir, '404.html'), indexHtml);

          // 3. Auto-create SEO-rich HTTP 200 entrypoints for every theme in themes.json + static pages
          for (const page of seoRoutes) {
            const pageDir = path.join(distDir, page.slug);
            fs.mkdirSync(pageDir, { recursive: true });
            const pageUrl = `${PUBLIC_SITE_ORIGIN}/${page.slug}`;
            const safeTitle = escapeHtmlAttr(page.title);
            const safeDesc = escapeHtmlAttr(page.description);
            const routeSchema = {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': page.schemaType,
                  name: page.title,
                  ...(page.alternateNames && page.alternateNames.length > 0
                    ? { alternateName: page.alternateNames }
                    : {}),
                  description: page.description,
                  ...(page.keywords ? { keywords: page.keywords } : {}),
                  url: pageUrl,
                  inLanguage: ['en-IN', 'hi-IN'],
                  isPartOf: {
                    '@type': 'WebSite',
                    '@id': `${PUBLIC_SITE_ORIGIN}/#website`,
                    name: SITE_BRAND_NAME,
                    url: `${PUBLIC_SITE_ORIGIN}/`,
                  },
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    {
                      '@type': 'ListItem',
                      position: 1,
                      name: SITE_BRAND_NAME,
                      item: `${PUBLIC_SITE_ORIGIN}/`,
                    },
                    {
                      '@type': 'ListItem',
                      position: 2,
                      name: page.breadcrumbName,
                      item: pageUrl,
                    },
                  ],
                },
              ],
            };

            let localizedHtml = indexHtml
              .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
              .replace(
                /<meta\s+name="description"[\s\S]*?\/>/,
                `<meta name="description" content="${safeDesc}" />`,
              )
              .replace(
                /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
                `<link rel="canonical" href="${pageUrl}" />`,
              )
              .replace(
                /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:url" content="${pageUrl}" />`,
              )
              .replace(
                /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:title" content="${safeTitle}" />`,
              )
              .replace(
                /<meta\s+property="og:description"[\s\S]*?\/>/,
                `<meta property="og:description" content="${safeDesc}" />`,
              )
              .replace(
                /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
                `<meta name="twitter:title" content="${safeTitle}" />`,
              )
              .replace(
                /<meta\s+name="twitter:description"[\s\S]*?\/>/,
                `<meta name="twitter:description" content="${safeDesc}" />`,
              )
              .replace(
                /<\/head>/,
                `    <script type="application/ld+json" id="soniclet-route-schema">${JSON.stringify(routeSchema)}</script>\n  </head>`,
              );

            if (page.keywords) {
              const safeKeywords = escapeHtmlAttr(page.keywords);
              localizedHtml = localizedHtml.replace(
                /<meta\s+name="keywords"[\s\S]*?\/>/,
                `<meta name="keywords" content="${safeKeywords}" />`,
              );
            }
            fs.writeFileSync(path.join(pageDir, 'index.html'), localizedHtml);
          }

          // Pre-create /admin/index.html with strict noindex so crawlers never list /admin
          const adminDir = path.join(distDir, 'admin');
          fs.mkdirSync(adminDir, { recursive: true });
          const adminHtml = indexHtml
            .replace(/<title>[\s\S]*?<\/title>/, `<title>Admin — ${SITE_BRAND_NAME}</title>`)
            .replace(
              /<meta\s+name="robots"[\s\S]*?\/>/,
              '<meta name="robots" content="noindex, nofollow" />',
            )
            .replace(
              /<meta\s+name="googlebot"[\s\S]*?\/>/,
              '<meta name="googlebot" content="noindex, nofollow" />',
            );
          fs.writeFileSync(path.join(adminDir, 'index.html'), adminHtml);

          // Optional custom domain CNAME (e.g. GITHUB_PAGES_CNAME=soniclet.kexora.in)
          const cname = (process.env.GITHUB_PAGES_CNAME ?? '').trim();
          if (cname) {
            fs.writeFileSync(path.join(distDir, 'CNAME'), `${cname}\n`);
          }
        },
      },
    ],
    build: {
      target: 'es2020',
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react-dom/') || id.includes('/react/')) {
              return 'react-vendor';
            }
            if (id.includes('/motion/') || id.includes('/framer-motion/')) {
              return 'motion-vendor';
            }
            if (id.includes('/lucide-react/')) {
              return 'icons-vendor';
            }
            return 'vendor';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
