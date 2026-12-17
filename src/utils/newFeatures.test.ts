import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getCopyrightYearRange } from '../pages/info/InfoPages';
import { parseStaticPageFromLocation, parseThemeIdFromLocation, THEMES } from '../pages/routes';
import { normalizeCatalogThemes, normalizeCompactSongsForTheme } from '../songs';
import type { MoodTag, TrackItem } from '../types/radio';
import { mergePublicCatalog, VALID_MOODS } from './catalogEngine';
import { getMoodAdjustedPalette, getMoodOverlayTint } from './moodPalette';
import { evaluateNetworkSnapshot } from './networkMonitor';
import {
  detectDeviceForInstall,
  shouldShowInstallCta,
  SONICLET_PLAY_STORE_URL,
} from './deviceInstall';
import {
  buildSeoRoutesFromThemes,
  generateSitemapXml,
  PUBLIC_SITE_ORIGIN,
} from './sitemapGenerator';
import { getStationSeoContent } from './stationSeoContent';
import { searchSvgArtworks, SVG_ARTWORK_CATALOG } from './svgArtworkLibrary';
import { searchSvgIcons, SVG_ICON_CATALOG } from './svgIconLibrary';
import { getAvailableMoodsForTracks } from './themeEngine';

test('SVG icon library exposes 1,000+ unique searchable theme logos', () => {
  assert.ok(SVG_ICON_CATALOG.length >= 1000, `Expected >= 1000 icons, got ${SVG_ICON_CATALOG.length}`);
  const uniqueIds = new Set(SVG_ICON_CATALOG.map((item) => item.id));
  assert.equal(uniqueIds.size, SVG_ICON_CATALOG.length);

  const musicMatches = searchSvgIcons('music', 'All');
  assert.ok(musicMatches.length > 0);
});

test('SVG artwork library exposes 1,000+ unique searchable background scenes', () => {
  assert.ok(
    SVG_ARTWORK_CATALOG.length >= 1000,
    `Expected >= 1000 artworks, got ${SVG_ARTWORK_CATALOG.length}`,
  );
  const uniqueIds = new Set(SVG_ARTWORK_CATALOG.map((item) => item.id));
  assert.equal(uniqueIds.size, SVG_ARTWORK_CATALOG.length);

  const monsoonMatches = searchSvgArtworks('monsoon', 'All');
  assert.ok(monsoonMatches.length > 0);
});

test('getMoodAdjustedPalette transforms theme colors per mood and preserves base palette on all', () => {
  const basePalette = THEMES[0].palette;
  const resetPalette = getMoodAdjustedPalette(basePalette, 'all');
  assert.deepEqual(resetPalette, basePalette);
  assert.equal(getMoodOverlayTint('all'), null);

  const moods: MoodTag[] = [
    'happy',
    'romantic',
    'sad',
    'breakup',
    'party',
    'relaxed',
    'energetic',
    'flirty',
  ];
  const seenAccents = new Set<string>();
  for (const mood of moods) {
    const adjusted = getMoodAdjustedPalette(basePalette, mood);
    assert.notEqual(adjusted.bg, basePalette.bg, `Expected bg to change for mood ${mood}`);
    assert.notEqual(adjusted.accent, basePalette.accent, `Expected accent to change for mood ${mood}`);
    seenAccents.add(adjusted.accent);
    assert.ok(getMoodOverlayTint(mood), `Expected mood overlay tint for ${mood}`);
  }
  assert.equal(seenAccents.size, moods.length);
});

test('getAvailableMoodsForTracks strictly scopes moods to the active theme', () => {
  const themeMoods: MoodTag[] = ['romantic', 'sad'];
  const tracks: TrackItem[] = [
    {
      id: 't1',
      videoId: 'aaaaaaaaaaa',
      title: 'Romantic Track',
      artist: 'Artist',
      language: 'Hindi',
      durationSec: 210,
      durationLabel: '3:30',
      moods: ['romantic', 'party', 'energetic'],
    },
  ];
  const available = getAvailableMoodsForTracks(tracks, themeMoods);
  assert.deepEqual(
    available.map((item) => item.mood),
    ['romantic'],
  );
});

test('public/catalog compact JSON files preserve all 138 migrated songs across 10 always-active category files with valid moods', () => {
  const catalogDir = path.resolve(process.cwd(), 'public', 'catalog');
  const rawThemesJson = JSON.parse(
    fs.readFileSync(path.join(catalogDir, 'themes.json'), 'utf8'),
  ) as unknown;
  assert.ok(Array.isArray(rawThemesJson));
  for (const rawTheme of rawThemesJson as Array<Record<string, unknown>>) {
    assert.equal('isBlocked' in rawTheme, false, 'themes.json must not contain isBlocked');
  }
  const catalogThemes = normalizeCatalogThemes(rawThemesJson);
  assert.equal(catalogThemes.length, 10);

  const songsByTheme: Record<string, ReturnType<typeof normalizeCompactSongsForTheme>> = {};
  for (const t of catalogThemes) {
    const slug = t.slug || t.id;
    const rawSongsJson = JSON.parse(
      fs.readFileSync(path.join(catalogDir, 'songs', `${slug}.json`), 'utf8'),
    ) as unknown;
    songsByTheme[slug] = normalizeCompactSongsForTheme(slug, rawSongsJson);
  }

  const allSongs = Object.values(songsByTheme).flat();
  assert.equal(allSongs.length, 138);
  assert.equal(songsByTheme['salon-and-chill'].length, 77);
  assert.equal(songsByTheme['party-and-dance'].length, 41);
  assert.equal(songsByTheme['desi-and-bhojpuri-tadka'].length, 20);
  assert.equal(songsByTheme['bus-and-safar'].length, 0);
  assert.equal(songsByTheme['gym-and-josh'].length, 0);

  const validMoodSet = new Set<string>(VALID_MOODS);
  for (const song of allSongs) {
    assert.ok(song.moods.length > 0, `Song ${song.id} missing moods`);
    for (const m of song.moods) {
      assert.ok(validMoodSet.has(m), `Song ${song.id} has invalid mood "${m}"`);
    }
  }

  const mergedThemes = mergePublicCatalog(THEMES, catalogThemes, allSongs).themes;
  assert.equal(mergedThemes.length, 10);
  const party = mergedThemes.find((t) => t.id === 'party-and-dance');
  assert.ok(party, 'Expected party-and-dance theme in public catalog');
  assert.equal(party.seedTracks.length, 41);
  const gym = mergedThemes.find((t) => t.id === 'gym-and-josh');
  assert.ok(gym, 'Expected 0-song gym-and-josh theme to stay active in public catalog');
  assert.equal(gym.seedTracks.length, 0);
});

test('Static info routes (/about, /contact, /privacy-policy) resolve cleanly without colliding with themes', () => {
  assert.equal(parseStaticPageFromLocation('/about'), 'about');
  assert.equal(parseStaticPageFromLocation('/contact/'), 'contact');
  assert.equal(parseStaticPageFromLocation('/privacy-policy'), 'privacy-policy');
  assert.equal(parseStaticPageFromLocation('/privacy'), 'privacy-policy');
  assert.equal(parseStaticPageFromLocation('/salon-and-chill'), null);

  assert.equal(parseThemeIdFromLocation('/about', ''), null);
  assert.equal(parseThemeIdFromLocation('/contact', ''), null);
  assert.equal(parseThemeIdFromLocation('/privacy-policy', ''), null);
});

test('Copyright year range starts at 2025 and auto-updates with current year', () => {
  const range = getCopyrightYearRange();
  assert.ok(range.startsWith('2025'), `Expected range to start with 2025, got ${range}`);
  const currentYear = Math.max(2025, new Date().getFullYear());
  if (currentYear > 2025) {
    assert.equal(range, `2025–${currentYear}`);
  }
});

test('evaluateNetworkSnapshot accurately classifies offline, slow, and online states', () => {
  assert.equal(evaluateNetworkSnapshot({ onLine: false }).kind, 'offline');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, effectiveType: '2g' }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, effectiveType: 'slow-2g' }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, downlinkMbps: 0.4 }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, rttMs: 900 }).kind, 'slow');
  assert.equal(evaluateNetworkSnapshot({ onLine: true, sustainedBuffering: true }).kind, 'slow');
  assert.equal(
    evaluateNetworkSnapshot({ onLine: true, effectiveType: '4g', downlinkMbps: 12, rttMs: 45 }).kind,
    'online',
  );
});

test('generateSitemapXml automatically includes all active themes, static pages, and excludes admin routes', () => {
  const catalogThemes = normalizeCatalogThemes(
    JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public', 'catalog', 'themes.json'), 'utf8'),
    ),
  );
  const mockThemes = [
    ...catalogThemes,
    {
      id: 'chai-tapri',
      slug: 'chai-tapri',
      name: 'Chai Tapri',
      description: 'Evening cutting chai and retro monsoon hits.',
    },
  ];

  const xml = generateSitemapXml(mockThemes, { lastmod: '2026-11-25' });
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/salon-and-chill</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/desi-and-bhojpuri-tadka</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/chai-tapri</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/about</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/contact</loc>`));
  assert.ok(xml.includes(`<loc>${PUBLIC_SITE_ORIGIN}/privacy-policy</loc>`));
  assert.ok(!xml.includes('/admin'), 'Admin route must never appear in sitemap');

  const routes = buildSeoRoutesFromThemes(mockThemes);
  assert.ok(routes.some((r) => r.slug === 'chai-tapri' && r.title === 'Chai Tapri Radio — Soniclet'));
});

test('index.html head structured data and meta tags declare Soniclet as primary subdomain site name', () => {
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<meta property="og:site_name" content="Soniclet" />'));
  assert.ok(indexHtml.includes('<meta name="application-name" content="Soniclet" />'));

  const websiteSchemaMatch = indexHtml.match(
    /<script type="application\/ld\+json" id="soniclet-website-schema">([\s\S]*?)<\/script>/,
  );
  assert.ok(websiteSchemaMatch, 'Expected standalone WebSite JSON-LD script in index.html head');
  const websiteSchema = JSON.parse(websiteSchemaMatch[1]) as {
    '@type': string;
    name: string;
    url: string;
    alternateName?: string[];
  };
  assert.equal(websiteSchema['@type'], 'WebSite');
  assert.equal(websiteSchema.name, 'Soniclet');
  assert.equal(websiteSchema.url, 'https://soniclet.kexora.in/');
  assert.ok(Array.isArray(websiteSchema.alternateName) && websiteSchema.alternateName.length > 0);
});

test('detectDeviceForInstall shows Play Store on Android phones and auto-detected device PWA CTA elsewhere', () => {
  assert.equal(
    SONICLET_PLAY_STORE_URL,
    'https://play.google.com/store/apps/details?id=com.kexora.soniclet',
  );

  const androidPhone = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
    viewportWidth: 412,
  });
  assert.equal(androidPhone.mode, 'playstore');
  assert.equal(androidPhone.isAndroidPhone, true);

  const windowsPc = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
    platform: 'Win32',
    viewportWidth: 1440,
  });
  assert.equal(windowsPc.mode, 'pwa');
  assert.equal(windowsPc.deviceName, 'Windows PC');

  const macBook = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
    platform: 'MacIntel',
    maxTouchPoints: 0,
    viewportWidth: 1440,
  });
  assert.equal(macBook.mode, 'pwa');
  assert.equal(macBook.deviceName, 'Mac');

  const iPhone = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
    viewportWidth: 390,
  });
  assert.equal(iPhone.mode, 'pwa');
  assert.equal(iPhone.deviceName, 'iPhone');
  assert.equal(iPhone.isIOS, true);

  const iPadDesktopUa = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
    maxTouchPoints: 5,
    viewportWidth: 1024,
  });
  assert.equal(iPadDesktopUa.mode, 'pwa');
  assert.equal(iPadDesktopUa.deviceName, 'iPad');
  assert.equal(iPadDesktopUa.isIOS, true);

  const androidTablet = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X910) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
    viewportWidth: 1280,
  });
  assert.equal(androidTablet.mode, 'pwa');
  assert.equal(androidTablet.deviceName, 'Tablet');
});

test('shouldShowInstallCta never displays when already installed, in WebView, dismissed, or when Chromium suppresses beforeinstallprompt', () => {
  const windowsChrome = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
    platform: 'Win32',
    viewportWidth: 1440,
  });
  const macSafari = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15',
    platform: 'MacIntel',
    maxTouchPoints: 0,
    viewportWidth: 1440,
  });
  const androidChrome = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
    viewportWidth: 412,
  });
  const androidWebView = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Version/4.0 Chrome/126.0 Mobile Safari/537.36',
    viewportWidth: 412,
  });

  // 1. Desktop Chrome where app IS already installed -> Chrome does NOT fire beforeinstallprompt -> MUST NOT SHOW
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: windowsChrome,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );

  // 2. Desktop Chrome where app is NOT installed -> Chrome fires beforeinstallprompt -> SHOW
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: windowsChrome,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: true,
      isEmbeddedPreview: false,
    }),
    true,
  );

  // 3. Already installed (standalone / getInstalledRelatedApps / localStorage) -> NEVER SHOW on any platform
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: windowsChrome,
      isCheckingInstallState: false,
      isInstalled: true,
      isDismissed: false,
      isInstallable: true,
      isEmbeddedPreview: false,
    }),
    false,
  );
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: androidChrome,
      isCheckingInstallState: false,
      isInstalled: true,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );

  // 4. Still checking navigator.getInstalledRelatedApps() -> DO NOT FLICKER
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: androidChrome,
      isCheckingInstallState: true,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );

  // 5. Running inside Android app WebView -> NEVER SHOW Play Store CTA
  assert.equal(androidWebView.isInAppWebView, true);
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: androidWebView,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );
  const customSonicletApp = detectDeviceForInstall({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Version/4.0 Chrome/126.0 Mobile Safari/537.36 SonicletApp/1.0',
    viewportWidth: 412,
  });
  assert.equal(customSonicletApp.isInAppWebView, true);
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: customSonicletApp,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );

  // 6. Android phone browser when NOT installed -> SHOW Play Store CTA
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: androidChrome,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    true,
  );

  // 7. macOS Safari when NOT installed -> SHOW guided CTA; when dismissed -> HIDE
  assert.equal(macSafari.isSafari, true);
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: macSafari,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: false,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    true,
  );
  assert.equal(
    shouldShowInstallCta({
      deviceInfo: macSafari,
      isCheckingInstallState: false,
      isInstalled: false,
      isDismissed: true,
      isInstallable: false,
      isEmbeddedPreview: false,
    }),
    false,
  );
});

test('getStationSeoContent provides rich English, Hindi, Hinglish, and phonetic/typo variant coverage for all themes', () => {
  for (const theme of THEMES) {
    const content = getStationSeoContent(theme);
    assert.ok(content.heroTitleEn.length > 20, `Expected English heroTitle for ${theme.id}`);
    assert.ok(content.heroTitleHi.length > 10, `Expected Hindi heroTitle for ${theme.id}`);
    assert.ok(content.leadSummaryEn.length > 80, `Expected detailed English summary for ${theme.id}`);
    assert.ok(content.leadSummaryHi.length > 40, `Expected detailed Hindi summary for ${theme.id}`);
    assert.ok(content.hinglishIntro.length > 20, `Expected Hinglish intro for ${theme.id}`);
    assert.ok(
      content.phoneticAndTypoVariants.length >= 6,
      `Expected >= 6 phonetic/typo variants for ${theme.id}`,
    );
    assert.ok(content.sections.length >= 1, `Expected editorial sections for ${theme.id}`);
    assert.ok(content.faqs.length >= 1, `Expected FAQs for ${theme.id}`);
    assert.ok(content.metaKeywords.includes('Soniclet'), `Expected metaKeywords for ${theme.id}`);
  }

  const salon = getStationSeoContent(THEMES[0]);
  assert.ok(salon.phoneticAndTypoVariants.includes('Salon & Chill'));
  assert.ok(salon.phoneticAndTypoVariants.includes('Salon and Chill'));
  assert.ok(salon.phoneticAndTypoVariants.includes('Saloon and Chill'));
  assert.ok(salon.phoneticAndTypoVariants.includes('सैलून एंड चिल'));
  assert.ok(salon.phoneticAndTypoVariants.includes('सैलून रेडियो'));

  const customFallback = getStationSeoContent({
    id: 'midnight-tapri',
    slug: 'midnight-tapri',
    name: 'Midnight Tapri',
    hindiTitle: 'मिडनाइट टपरी',
    subKicker: 'Late night chai and acoustic classics',
  });
  assert.equal(customFallback.slug, 'midnight-tapri');
  assert.ok(customFallback.metaKeywords.includes('Midnight Tapri'));
  assert.ok(customFallback.metaKeywords.includes('मिडनाइट टपरी'));
});

