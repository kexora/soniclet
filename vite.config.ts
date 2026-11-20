import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const STATION_PAGES: Array<{slug: string; title: string}> = [
  {slug: 'deluxe-salon', title: 'Deluxe Salon — Soniclet by Kexora'},
  {slug: 'bus-driver', title: 'Bus Driver — Soniclet by Kexora'},
  {slug: 'bhojpuri-bangers', title: 'Bhojpuri Bangers — Soniclet by Kexora'},
  {slug: 'bartan-time', title: 'Bartan Time — Soniclet by Kexora'},
  {slug: 'raju-mistri', title: 'Raju Mistri — Soniclet by Kexora'},
  {slug: 'papa-ke-gaane', title: 'Papa Ke Gaane — Soniclet by Kexora'},
  {slug: 'corporate-majdoor', title: 'Corporate Majdoor — Soniclet by Kexora'},
];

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
      // Optimizes dist/ output for static hosting on GitHub Pages (custom domain or project subpath):
      // - Strips temporary AI Studio chat screenshots from dist/assets/aistudio
      // - Emits .nojekyll, 404.html SPA fallback, and per-station HTTP-200 HTML entrypoints
      // - Emits CNAME if GITHUB_PAGES_CNAME env var is set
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

          // Pre-create HTTP 200 entrypoints for every theme route (e.g. /raju-mistri, /deluxe-salon)
          for (const page of STATION_PAGES) {
            const pageDir = path.join(distDir, page.slug);
            fs.mkdirSync(pageDir, {recursive: true});
            const localizedHtml = indexHtml
              .replace(/<title>[^<]*<\/title>/, `<title>${page.title}</title>`)
              .replace(
                /<meta property="og:title" content="[^"]*"\s*\/?>/,
                `<meta property="og:title" content="${page.title}" />`,
              );
            fs.writeFileSync(path.join(pageDir, 'index.html'), localizedHtml);
          }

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
