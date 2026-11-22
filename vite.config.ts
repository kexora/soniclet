import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const PUBLIC_SITE_ORIGIN = 'https://soniclet.kexora.in';

const STATION_PAGES: Array<{
  slug: string;
  title: string;
  description: string;
  keywords?: string;
}> = [
  {
    slug: 'deluxe-salon',
    title: 'Deluxe Salon Radio — Soniclet by Kexora',
    description:
      'Listen live to Deluxe Salon on Soniclet by Kexora — 90s Bollywood romance, Kumar Sanu, Alka Yagnik & barbershop classics with rain ambience.',
  },
  {
    slug: 'bhojpuri-bangers',
    title: 'Bhojpuri Bangers Radio — Soniclet by Kexora',
    description:
      'Stream non-stop Bhojpuri Bangers on Soniclet by Kexora — high-energy stage hits, dholak beats & Bhojpuri party anthems free online.',
  },
  {
    slug: '90s-dance',
    title: '90s Dance Radio — Soniclet by Kexora',
    description:
      'Listen to 90s Dance Radio on Soniclet by Kexora — non-stop retro Bollywood dance hits and classic party tracks free online.',
  },
  {
    slug: 'bus-driver',
    title: 'Bus Driver Radio — Soniclet by Kexora',
    description:
      'Cruise NH 48 late at night with Bus Driver Radio on Soniclet by Kexora — evergreen highway Bollywood & Punjabi roadtrip hits.',
  },
  {
    slug: 'bartan-time',
    title: 'Bartan Time Radio — Soniclet by Kexora',
    description:
      'Start your morning with Bartan Time Radio on Soniclet by Kexora — chai, cooker whistle vibes & evergreen Hindi kitchen classics.',
  },
  {
    slug: 'raju-mistri',
    title: 'Raju Mistri Radio — Soniclet by Kexora',
    description:
      'Tune in to Raju Mistri Radio on Soniclet by Kexora — desi hustle anthems, workday beats & non-stop Indian hits.',
  },
  {
    slug: 'papa-ke-gaane',
    title: 'Papa Ke Gaane Radio — Soniclet by Kexora',
    description:
      'Listen to Papa Ke Gaane on Soniclet by Kexora — Kishore Kumar, Mohammed Rafi, Lata Mangeshkar & golden-era vintage Indian melodies.',
  },
  {
    slug: 'corporate-majdoor',
    title: 'Corporate Majdoor Radio — Soniclet by Kexora',
    description:
      'Deep focus late-night lo-fi beats & chill indie radio on Corporate Majdoor by Soniclet Kexora with optional monsoon rain ambience.',
  },
  {
    slug: 'about',
    title: 'About Soniclet by Kexora — Free Indian Online Radio & Offline Music App',
    description:
      'Discover Soniclet by Kexora: free multi-theme Indian online radio for 90s Bollywood, Bhojpuri, Hindi classics & Lo-Fi with monsoon rain ambience, background playback, and the Soniclet offline Android player.',
    keywords:
      'About Soniclet, Soniclet by Kexora, free Indian online radio, Hindi online radio without login, 90s Bollywood radio online, Bhojpuri radio live, Lo-Fi Hindi radio, monsoon rain music player, Soniclet Android app, com.kexora.soniclet, Kexora',
  },
  {
    slug: 'contact',
    title: 'Contact Us — Soniclet by Kexora Support (soniclet@kexora.in)',
    description:
      'Contact Soniclet by Kexora at soniclet@kexora.in for new Hindi or Bhojpuri radio station requests, song suggestions, web or Android app support, copyright takedown notices, and partnerships.',
    keywords:
      'Contact Soniclet, soniclet@kexora.in, Soniclet support, Kexora contact, Indian online radio support, request Hindi radio station, Soniclet copyright removal, Soniclet Android app help, kexora.in',
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy — Soniclet by Kexora (Web Radio & Android App)',
    description:
      'Read the Privacy Policy for Soniclet Android App (com.kexora.soniclet) and Soniclet Web Radio (soniclet.kexora.in) by Kexora — zero login, offline local audio processing, permissions, and data privacy.',
    keywords:
      'Soniclet privacy policy, com.kexora.soniclet privacy policy, Soniclet by Kexora privacy, offline Android music player privacy, Indian online radio no login, Kexora privacy, soniclet@kexora.in',
  },
];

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

export default defineConfig(() => {
  const base = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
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
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Optimizes dist/ output for static hosting (Cloudflare Pages / GitHub Pages):
      // - Strips temporary AI Studio chat screenshots from dist/assets/aistudio
      // - Emits .nojekyll, 404.html SPA fallback, and SEO-rich HTTP-200 HTML entrypoints per station
      // - Emits noindex /admin entrypoint so crawlers never index the admin console
      {
        name: 'github-pages-static-optimizer',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexHtmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(distDir) || !fs.existsSync(indexHtmlPath)) {
            return;
          }

          // Exclude chat attachment screenshots from the deployed bundle
          const unusedUploadsDir = path.join(distDir, 'assets', 'aistudio');
          if (fs.existsSync(unusedUploadsDir)) {
            fs.rmSync(unusedUploadsDir, {recursive: true, force: true});
          }

          const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

          // Disable Jekyll on GitHub Pages
          fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

          // SPA fallback for aliases or arbitrary deep links
          fs.writeFileSync(path.join(distDir, '404.html'), indexHtml);

          // Pre-create SEO-rich HTTP 200 entrypoints for every station route (e.g. /deluxe-salon, /bhojpuri-bangers)
          for (const page of STATION_PAGES) {
            const pageDir = path.join(distDir, page.slug);
            fs.mkdirSync(pageDir, {recursive: true});
            const pageUrl = `${PUBLIC_SITE_ORIGIN}/${page.slug}`;
            const safeTitle = escapeHtmlAttr(page.title);
            const safeDesc = escapeHtmlAttr(page.description);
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
          fs.mkdirSync(adminDir, {recursive: true});
          const adminHtml = indexHtml
            .replace(/<title>[\s\S]*?<\/title>/, '<title>Admin Console — Soniclet by Kexora</title>')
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
