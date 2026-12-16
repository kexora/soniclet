import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  Pause,
  Play,
  Radio,
  SkipForward,
} from 'lucide-react';
import type { ThemeConfig, ThemeId, TrackItem } from '../../types/radio';
import { getStaticPageRoutePath, getThemeRoutePath, type StaticPageId } from '../routes';

const SONICLET_WATERMARK_SVG = `${(
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
).replace(/\/+$/, '/')}src/assets/soniclet.svg`;

export interface InfoPageViewProps {
  page: StaticPageId;
  themes: ThemeConfig[];
  activeTheme: ThemeConfig;
  currentTrack?: TrackItem;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onNavigateStatic: (page: StaticPageId) => void;
  onBackToRadio: (themeId?: ThemeId) => void;
}

const CONTACT_EMAIL = 'soniclet@kexora.in';

export function getCopyrightYearRange(): string {
  const year = Math.max(2025, new Date().getFullYear());
  return year > 2025 ? `2025–${year}` : '2025';
}

const ABOUT_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Is Soniclet by Kexora free to listen without creating an account?',
    a: 'Yes. Soniclet Web Radio is 100% free with zero signup walls, subscriptions, or personal data forms. Open any station URL on mobile or desktop and start streaming immediately.',
  },
  {
    q: 'Does the radio keep playing when I explore About, Contact, or Privacy pages?',
    a: 'Yes. Soniclet runs a persistent background audio engine inside the website, so your live station continues playing seamlessly while you browse any page, check station listings, or read our privacy policy. You can pause, resume, or skip tracks directly from the mini-player bar.',
  },
  {
    q: 'What genres, eras, and Indian languages can I listen to on Soniclet?',
    a: 'Soniclet curates iconic Indian listening vibes—including 90s Bollywood romance, retro Bollywood dance hits, Bhojpuri stage bangers, late-night NH 48 highway melodies, Kishore Kumar and Mohammed Rafi golden-era classics, morning chai kitchen hits, desi hustle beats, and late-night Lo-Fi focus playlists across Hindi, Bhojpuri, Punjabi, and indie languages.',
  },
  {
    q: 'How do Mood-Reactive Themes and Monsoon Rain Ambience work?',
    a: 'Every station lets you filter tracks by language and by moods specific to that station. Selecting a mood transforms the radio backdrop and accent palette live to match the vibe, and you can layer realistic monsoon rain soundscapes or station sound effects on top of your music anytime.',
  },
  {
    q: 'Why does every listener hear a different song order?',
    a: 'Instead of playing a static repetitive loop, Soniclet creates an independent randomized Fisher-Yates shuffle queue for each listener strictly inside their chosen station theme, language, and mood—with zero unexpected auto-switching.',
  },
  {
    q: 'What is the Soniclet Android App (com.kexora.soniclet)?',
    a: 'Alongside our web radio at soniclet.kexora.in, Kexora builds the Soniclet offline-first Android audio player (com.kexora.soniclet). It scans and plays local music saved on your phone using on-device Room Database storage, custom equalizer presets, a private hidden audio vault, lock-screen media controls, and optional hands-free air-motion gestures.',
  },
];

const CONTACT_CHANNELS: Array<{
  num: string;
  title: string;
  summary: string;
  subject: string;
  cta: string;
}> = [
  {
    num: '01',
    title: 'New Station Themes, Songs & Playlist Suggestions',
    summary:
      'Want a dedicated radio theme for a regional vibe, 80s/90s Bollywood nostalgia, Bhojpuri hits, Punjabi roadtrips, devotional mornings, or late-night study Lo-Fi? Send your station concept, preferred language, and favorite track names so our curation team can review and add them.',
    subject: 'Station or Song Request — Soniclet by Kexora',
    cta: 'Suggest a Station',
  },
  {
    num: '02',
    title: 'Web Radio & Android App Technical Support',
    summary:
      'Experiencing playback interruption, background audio issues, mobile browser quirks on soniclet.kexora.in, or questions about the Soniclet Android app (com.kexora.soniclet)? Include your device model, Android/browser version, and the station name so our engineers can diagnose and fix it quickly.',
    subject: 'Technical Support — Soniclet by Kexora',
    cta: 'Report an Issue',
  },
  {
    num: '03',
    title: 'Copyright, Licensing & Fast Content Removal',
    summary:
      'Soniclet Web Radio streams publicly accessible audio strictly through official embedded media players (YouTube IFrame Player API) without hosting or redistributing MP3 files. If you are a copyright owner or authorized representative requesting immediate removal of a specific track link, email the track title, station URL, and YouTube link for priority action.',
    subject: 'Copyright / Content Removal Request — Soniclet',
    cta: 'Submit Copyright Notice',
  },
  {
    num: '04',
    title: 'Privacy & Data Protection Questions',
    summary:
      'Have questions regarding local device permissions on Android (READ_MEDIA_AUDIO, foreground playback, optional motion sensors), browser preferences on soniclet.kexora.in, or our data minimization commitment? Reach out directly for a clear human response.',
    subject: 'Privacy Inquiry — Soniclet by Kexora',
    cta: 'Ask About Privacy',
  },
  {
    num: '05',
    title: 'Brand Collaborations, Press & Kexora Studio',
    summary:
      'Interested in editorial coverage, independent music features, creator collaborations, or digital product partnerships with Kexora? Write to our studio team directly or explore our wider portfolio at kexora.in.',
    subject: 'Partnership & Press Inquiry — Soniclet by Kexora',
    cta: 'Start a Conversation',
  },
];

export function InfoPageView({
  page,
  themes,
  activeTheme,
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNextTrack,
  onNavigateStatic,
  onBackToRadio,
}: InfoPageViewProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const copyrightYears = getCopyrightYearRange();

  // Scroll smoothly to top when switching between About, Contact, and Privacy
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [page]);

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
      }
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      setCopiedEmail(false);
    }
  };

  const navTabs: Array<{ id: StaticPageId; label: string; shortLabel: string }> = [
    { id: 'about', label: 'About', shortLabel: 'About' },
    { id: 'contact', label: 'Contact', shortLabel: 'Contact' },
    { id: 'privacy-policy', label: 'Privacy Policy', shortLabel: 'Privacy' },
    { id: 'terms', label: 'Terms of Service', shortLabel: 'Terms' },
  ];

  const accentColor = activeTheme.palette.accent;

  return (
    <div
      ref={scrollContainerRef}
      className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain bg-[#0B0908] text-[#FAF6F0]"
      data-testid={`info-page-${page}`}
    >
      {/* Compact Single-Row Editorial Top Navigation (Zero Pills, Mobile-First Touch Targets) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0908]/92 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="inline-flex items-center gap-1.5 min-h-[44px] pr-2 text-xs sm:text-sm font-medium text-stone-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Radio</span>
            </button>
            <span
              className="hidden sm:inline-flex items-center gap-2 text-sm font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0"
              aria-label="Soniclet by Kexora"
            >
              <img
                src={SONICLET_WATERMARK_SVG}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-5 h-5 object-contain shrink-0"
              />
              <span>Soniclet</span>
            </span>
          </div>

          <nav
            aria-label="Information pages"
            className="flex items-center gap-3.5 sm:gap-7 shrink-0"
          >
            {navTabs.map((tab) => {
              const active = tab.id === page;
              return (
                <a
                  key={tab.id}
                  href={getStaticPageRoutePath(tab.id)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateStatic(tab.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex items-center min-h-[44px] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  {active && (
                    <span
                      className="absolute left-0 right-0 bottom-0 h-[2px]"
                      style={{ backgroundColor: accentColor }}
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Box-Free Editorial Reading Canvas */}
      <main className="max-w-5xl mx-auto px-5 sm:px-8 pt-8 sm:pt-14 pb-28 sm:pb-32">
        {/* ======================== ABOUT PAGE ======================== */}
        {page === 'about' && (
          <article className="space-y-14 sm:space-y-20">
            {/* Editorial Hero */}
            <header className="space-y-5 max-w-3xl">
              <p className="text-xs font-mono-tabular tracking-[0.14em] text-amber-400">
                Soniclet by Kexora · Indian Online Radio &amp; Audio Experience
              </p>
              <h1
                className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                India&apos;s Everyday Soundtracks, Reimagined as Living Online Radio.
              </h1>
              <p className="text-base sm:text-lg text-stone-300 leading-relaxed">
                <strong className="text-white font-semibold">Soniclet</strong> is a free,
                instant-play multi-theme Indian online radio platform crafted by{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:text-amber-200 underline underline-offset-4"
                >
                  Kexora
                </a>
                . Instead of endless algorithm scrolling or cluttered playlists, Soniclet captures
                authentic Indian listening spaces—from 90s Bollywood romance at a neighborhood
                barbershop and midnight NH 48 highway bus drives to Sunday-morning Kishore Kumar
                transistors, high-energy Bhojpuri stage hits, morning chai kitchen classics, and
                late-night Lo-Fi focus sessions.
              </p>
              <p className="text-sm sm:text-base text-stone-400 leading-relaxed">
                Whether you tune in on the web at{' '}
                <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span> or
                play your offline collection on the{' '}
                <strong className="text-stone-200 font-medium">
                  Soniclet Android Music Player
                </strong>{' '}
                (<span className="font-mono-tabular text-stone-200">com.kexora.soniclet</span>),
                every detail is built for effortless listening, low distraction, and privacy-first
                speed.
              </p>
            </header>

            {/* Section 01: Core Capabilities (Box-Free Editorial Rows) */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">01 · Core Experience</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  Designed Around Real Listening Moments
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Every station combines curated Indian music culture with live atmospheric visuals
                  and zero-friction controls.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-white/[0.08]">
                <div className="pb-7 space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    Fresh Randomized Shuffle for Every Listener
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    No two listeners are locked into the same predictable playlist order. Soniclet
                    generates an independent Fisher-Yates randomized track sequence strictly inside
                    your selected station theme, song language, and mood—with zero surprise station
                    auto-switching.
                  </p>
                </div>

                <div className="py-7 space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    Mood-Reactive Colors, Monsoon Rain &amp; Iconic Sound Effects
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    Filter any station by its dedicated moods—such as Night Drive, Nostalgia, Chill,
                    High Energy, Morning, Focus, or Desi Hustle—and watch the entire interface color
                    palette transform live. Layer realistic Web Audio monsoon rain ambience or play
                    signature station sound effects (highway horn, salon scissors, dholak beat, or
                    pressure cooker whistle) without interrupting your song.
                  </p>
                </div>

                <div className="py-7 space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    Continuous Background Playback Across the Entire Website
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    Explore our station directory, read about Soniclet, or check contact details
                    while your music keeps playing smoothly in the background. On mobile and
                    desktop, Soniclet integrates with native Media Session lock-screen controls and
                    keyboard shortcuts (Space to play/pause, Left and Right arrows to skip tracks).
                  </p>
                </div>

                <div className="pt-7 space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    100% Free, Zero Sign-Up &amp; Bilingual (English / हिंदी)
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    There are no login walls, mandatory subscriptions, or tracking forms. Switch
                    the interface smoothly between English and Hindi at any moment and stream
                    instantly on 4G, 5G, or Wi-Fi—engineered with lightweight edge caching to stay
                    fast even with hundreds of thousands of simultaneous listeners.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 02: Web Radio + Android App Ecosystem */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">02 · Ecosystem</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  One Audio Philosophy, Two Platforms
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Online thematic streaming on the web paired with 100% offline local playback on
                  Android.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-white/[0.08]">
                <div className="pb-7 space-y-2">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-xs font-mono-tabular text-amber-400">
                    <span>Web Radio Platform</span>
                    <span aria-hidden="true">·</span>
                    <span>soniclet.kexora.in</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    Soniclet Online Radio
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    Free browser-based Indian radio stations featuring 90s Bollywood hits, Bhojpuri
                    bangers, retro dance anthems, golden-era melodies, and Lo-Fi study beats. Works
                    directly inside Chrome, Safari, Brave, Firefox, and mobile browsers with zero
                    installation required.
                  </p>
                </div>

                <div className="pt-7 space-y-2">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-xs font-mono-tabular text-amber-400">
                    <span>Android Application</span>
                    <span aria-hidden="true">·</span>
                    <span>com.kexora.soniclet</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-white">
                    Soniclet Offline Music Player for Android
                  </h3>
                  <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                    A fast, private, 100% offline audio player built for your local MP3, FLAC, and
                    audio library on Android. Features on-device Room Database indexing, custom
                    playlists and equalizer presets, a private hidden audio vault, foreground
                    lock-screen media controls, and optional hands-free air motion gestures—with
                    zero uploads to external servers.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 03: Live Station Directory (Box-Free Hairline Rows) */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">03 · Live Stations</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  Explore Soniclet Radio Channels
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Tap any station below to jump straight into live playback inside the player.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-white/[0.08]">
                {themes.map((t, index) => (
                  <a
                    key={t.id}
                    href={getThemeRoutePath(t.id, undefined, themes)}
                    onClick={(e) => {
                      e.preventDefault();
                      onBackToRadio(t.id);
                    }}
                    className="group py-4 min-h-[56px] flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-baseline gap-3.5 min-w-0">
                      <span className="text-xs font-mono-tabular text-stone-500 shrink-0 w-5">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-semibold text-white group-hover:text-amber-300 transition-colors">
                          <span>{t.name}</span>
                          {t.hindiTitle && (
                            <span className="font-hindi font-normal text-stone-400">
                              {' '}
                              · {t.hindiTitle}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-stone-400 mt-0.5 leading-relaxed">
                          {t.description || t.subKicker}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 group-hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">
                      <span className="hidden sm:inline">Listen</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </section>

            {/* Section 04: Frequently Asked Questions (SEO Rich Snippet Content) */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">04 · Questions</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Everything listeners ask about streaming free Indian radio, background audio, and
                  our Android player.
                </p>
              </div>

              <dl className="lg:col-span-8 divide-y divide-white/[0.08]">
                {ABOUT_FAQS.map((item) => (
                  <div key={item.q} className="py-5 first:pt-0 last:pb-0 space-y-2">
                    <dt className="text-sm sm:text-base font-semibold text-white leading-snug">
                      {item.q}
                    </dt>
                    <dd className="text-sm text-stone-300 leading-relaxed">{item.a}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Section 05: Crafted by Kexora */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-mono-tabular text-stone-500">05 · Studio</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
                  Built Independently by Kexora
                </h2>
                <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  Soniclet is designed and engineered by{' '}
                  <a
                    href="https://kexora.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 hover:underline underline-offset-4"
                  >
                    Kexora
                  </a>
                  —focused on clean digital experiences, fast web architecture, and culturally
                  authentic audio products made in India.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <a
                  href={getStaticPageRoutePath('contact')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateStatic('contact');
                  }}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-400 text-stone-950 text-sm font-semibold hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Contact Us</span>
                </a>
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-medium text-stone-200 hover:text-amber-300 underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  <span>Visit kexora.in</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </section>
          </article>
        )}

        {/* ======================== CONTACT PAGE ======================== */}
        {page === 'contact' && (
          <article className="space-y-14 sm:space-y-20">
            {/* Editorial Hero */}
            <header className="space-y-5 max-w-3xl">
              <p className="text-xs font-mono-tabular tracking-[0.14em] text-amber-400">
                Contact Soniclet by Kexora · Official Support &amp; Inquiries
              </p>
              <h1
                className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Write Directly to the Soniclet Team.
              </h1>
              <p className="text-base sm:text-lg text-stone-300 leading-relaxed">
                Whether you want to request a new Indian radio theme, recommend classic Hindi or
                Bhojpuri tracks, report a playback bug on web or Android, submit a copyright
                takedown notice, or collaborate with{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:underline underline-offset-4"
                >
                  Kexora
                </a>
                —every message goes directly to our real team inbox.
              </p>
            </header>

            {/* Primary Direct Email Strip (Completely Box-Free) */}
            <section className="border-t border-white/[0.09] pt-8 sm:pt-12 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">
                  Official Email · Web Radio &amp; Android App
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Soniclet by Kexora — Inquiry')}`}
                  className="block text-2xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-white hover:text-amber-300 transition-colors break-all"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-5 pt-1">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Soniclet by Kexora — Inquiry')}`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-400 text-stone-950 text-sm font-semibold hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Send Email</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-stone-200 hover:text-white hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Copied {CONTACT_EMAIL}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>

                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-medium text-stone-300 hover:text-amber-300 underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  <span>kexora.in</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400 pt-2">
                <span>Typical reply: 24–48 business hours</span>
                <span aria-hidden="true">·</span>
                <span>Support in English &amp; Hindi</span>
                <span aria-hidden="true">·</span>
                <span>Direct human support</span>
              </div>
            </section>

            {/* Detailed Inquiry Directory (Box-Free Hairline List) */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">Inquiry Topics</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  How We Can Help You
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed">
                  Choose a topic to open a pre-addressed email directly in your mail app.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-white/[0.08]">
                {CONTACT_CHANNELS.map((item) => (
                  <div
                    key={item.num}
                    className="py-6 first:pt-0 last:pb-0 space-y-2.5"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs font-mono-tabular text-stone-500">{item.num}</span>
                      <h3 className="text-base sm:text-lg font-semibold text-white leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-[15px] text-stone-300 leading-relaxed sm:pl-7">
                      {item.summary}
                    </p>
                    <div className="sm:pl-7 pt-1">
                      <a
                        href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(item.subject)}`}
                        className="inline-flex items-center gap-1.5 min-h-[40px] text-xs sm:text-sm font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 transition-colors"
                      >
                        <span>{item.cta}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Checklist for Faster Resolution */}
            <section className="border-t border-white/[0.09] pt-10 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-mono-tabular text-stone-500">Quick Guide</p>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white leading-snug">
                  Help Us Respond Faster
                </h2>
              </div>

              <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                <ul className="list-disc pl-5 space-y-2.5">
                  <li>
                    <strong className="text-white">For station or song ideas:</strong> Mention the
                    station name (or new theme idea), song language (Hindi, Bhojpuri, Punjabi,
                    etc.), and mood vibe.
                  </li>
                  <li>
                    <strong className="text-white">For technical issues:</strong> Specify whether
                    you are using <span className="font-mono-tabular">soniclet.kexora.in</span>{' '}
                    (plus browser name) or the Android app (
                    <span className="font-mono-tabular">com.kexora.soniclet</span>) along with your
                    device model.
                  </li>
                  <li>
                    <strong className="text-white">For copyright notices:</strong> Include the
                    exact station URL and track link so we can verify and remove the item promptly.
                  </li>
                </ul>
              </div>
            </section>
          </article>
        )}

        {/* ======================== PRIVACY POLICY PAGE ======================== */}
        {page === 'privacy-policy' && (
          <article className="space-y-12 sm:space-y-16">
            {/* Editorial Hero */}
            <header className="space-y-5 max-w-3xl">
              <p className="text-xs font-mono-tabular tracking-[0.14em] text-amber-400">
                Privacy Policy · Effective January 1, 2025 · Last Updated November 26, 2026
              </p>
              <h1
                className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Privacy Policy — Soniclet by Kexora
              </h1>
              <p className="text-sm font-mono-tabular text-stone-400">
                Official Privacy URL:{' '}
                <a
                  href="https://soniclet.kexora.in/privacy-policy"
                  className="text-amber-300 hover:underline underline-offset-4 break-all"
                >
                  https://soniclet.kexora.in/privacy-policy
                </a>
              </p>
            </header>

            {/* Box-Free Asymmetric Editorial Legal Sections */}
            <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
              {/* 1. Introduction, Scope & Applicability */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 01</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Introduction, Scope &amp; Applicability
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Welcome to Soniclet (&ldquo;Soniclet,&rdquo; &ldquo;we,&rdquo; &ldquo;our,&rdquo;
                    or &ldquo;us&rdquo;), a flagship digital media product developed, operated, and
                    maintained by{' '}
                    <a
                      href="https://kexora.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:underline underline-offset-4"
                    >
                      Kexora
                    </a>
                    . We are deeply committed to safeguarding user privacy and maintaining complete
                    transparency regarding how information is handled across our software and web
                    infrastructure.
                  </p>
                  <p>This Privacy Policy governs your access to and use of:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong className="text-white">
                        (a) The Soniclet Android Mobile Application
                      </strong>{' '}
                      (Package Name:{' '}
                      <span className="font-mono-tabular text-stone-200 break-all">
                        com.kexora.soniclet
                      </span>
                      ), distributed via Google Play and official Kexora channels (the &ldquo;Mobile
                      App&rdquo;); and
                    </li>
                    <li>
                      <strong className="text-white">
                        (b) The Soniclet Web Radio &amp; Online Streaming Platform
                      </strong>{' '}
                      (
                      <a
                        href="https://soniclet.kexora.in"
                        className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                      >
                        https://soniclet.kexora.in
                      </a>
                      ), including all associated web routes, APIs, and progressive web interfaces
                      (the &ldquo;Web Platform&rdquo;).
                    </li>
                  </ul>
                  <p>
                    Collectively, the Mobile App and the Web Platform are referred to as the
                    &ldquo;Services.&rdquo; By installing, accessing, or using any part of our
                    Services, you acknowledge that you have read, understood, and agreed to the
                    practices described in this Privacy Policy. If you do not agree with these terms,
                    please discontinue use of the Services and uninstall the Mobile App immediately.
                  </p>
                </div>
              </section>

              {/* 2. Core Privacy Architecture */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 02</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Our Core Privacy Architecture: Privacy-by-Design &amp; Data Minimization
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Soniclet is engineered from the ground up on strict
                    &ldquo;Privacy-by-Design,&rdquo; &ldquo;Offline-First,&rdquo; and &ldquo;Data
                    Minimization&rdquo; principles. Unlike conventional music streaming platforms and
                    media players that monetize user behavior, Soniclet does not require listeners to
                    create an account, register an email address, verify a phone number, or submit
                    personal profiles to access our core features. Your personal media library and
                    listening habits belong exclusively to you.
                  </p>
                </div>
              </section>

              {/* 3. Detailed Breakdown of Information We Process */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 03</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Detailed Breakdown of Information We Process (and What We Never Collect)
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-6 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-amber-300">
                      3.1 Information Processed by the Soniclet Android App (
                      <span className="font-mono-tabular break-all">com.kexora.soniclet</span>)
                    </h3>
                    <p>
                      The Soniclet Mobile App operates as a 100% offline-first local audio and media
                      player. All media indexing, playback, audio equalization, and file organization
                      occur strictly locally on your Android device:
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        <strong className="text-white">Local Media Library &amp; Metadata:</strong>{' '}
                        When you grant media access, Soniclet scans audio and video files stored
                        locally on your device&apos;s internal storage or SD card to display songs,
                        albums, artists, folders, duration, and embedded audio metadata (such as
                        ID3/FLAC tags, bitrates, sample rates, and album artwork). This library index
                        is stored exclusively inside your device&apos;s private local database (Room
                        SQLite Database) and local image cache. It is never uploaded, transmitted, or
                        synced to any Kexora or third-party server.
                      </li>
                      <li>
                        <strong className="text-white">
                          User-Created Playlists, Equalizer Presets &amp; Playback State:
                        </strong>{' '}
                        Custom playlists, 10-band equalizer configurations, bass boost/virtualizer
                        settings, Heavy Rotation play counts, sleep timer preferences, and playback
                        queue states are stored solely within local app storage on your device.
                      </li>
                      <li>
                        <strong className="text-white">Private Hidden Audio Vault:</strong> Audio
                        files or personal voice recordings moved by you into Soniclet&apos;s Hidden
                        Audio Vault remain strictly on your device&apos;s local storage, isolated
                        from the main library view and external media scanners. Kexora has zero
                        access to the contents of your vault.
                      </li>
                      <li>
                        <strong className="text-white">Synced LRC Karaoke Lyrics:</strong> When
                        loading embedded lyrics or local{' '}
                        <span className="font-mono-tabular text-stone-200">.lrc</span> lyric files
                        from your device storage, all text parsing and time-synchronization occur
                        offline in device memory.
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-amber-300">
                      3.2 Information Processed by the Soniclet Web Platform (
                      <span className="font-mono-tabular break-all">soniclet.kexora.in</span>)
                    </h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        <strong className="text-white">
                          Anonymous Session Identifier (
                          <span className="font-mono-tabular text-stone-200">sessionStorage</span>):
                        </strong>{' '}
                        Public visitors listening to online shuffle radio stations on{' '}
                        <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>{' '}
                        do not sign in. To display aggregate, real-time live listener counts per
                        station theme, your browser generates a temporary, cryptographically random,
                        non-personal tab identifier stored exclusively in volatile browser{' '}
                        <span className="font-mono-tabular text-stone-200">sessionStorage</span>.
                        This identifier cannot be linked to your identity, IP address, or cross-site
                        browsing activity, and is automatically destroyed when you close the browser
                        tab.
                      </li>
                      <li>
                        <strong className="text-white">
                          Local Interface &amp; Caching Preferences (
                          <span className="font-mono-tabular text-stone-200">localStorage</span>):
                        </strong>{' '}
                        To deliver fast load times and preserve your listening setup without
                        server-side user tracking, Soniclet stores non-personal preferences locally
                        in your browser&apos;s{' '}
                        <span className="font-mono-tabular text-stone-200">localStorage</span>. These
                        include your last selected station theme, preferred song language filter,
                        mood filter, user interface language (English or Hindi), volume level, and a
                        short-lived station catalog cache.
                      </li>
                      <li>
                        <strong className="text-white">
                          Edge Network &amp; Infrastructure Security Logs:
                        </strong>{' '}
                        When you access{' '}
                        <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>,
                        our edge hosting and content delivery providers (Cloudflare and GitHub Pages)
                        automatically process standard HTTP connection metadata—such as
                        anonymized/truncated IP addresses, browser user-agent strings, device type,
                        referring URLs, and request timestamps—strictly to ensure network
                        availability, enforce TLS encryption, prevent DDoS attacks, and mitigate
                        automated abuse.
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      3.3 Voluntary Direct Communications
                    </h3>
                    <p>
                      If you voluntarily contact us via email (e.g.,{' '}
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                      >
                        {CONTACT_EMAIL}
                      </a>{' '}
                      or{' '}
                      <a
                        href="mailto:contact@kexora.in"
                        className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                      >
                        contact@kexora.in
                      </a>
                      ) for technical support, bug reports, feature suggestions, or copyright
                      inquiries, we collect your email address, name (if provided), and the contents
                      of your message solely to investigate and respond to your request.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      3.4 Administrative Authentication (Authorized Personnel Only)
                    </h3>
                    <p>
                      Restricted administrative panels used to curate and manage public web radio
                      station themes are accessible exclusively to authorized Soniclet
                      administrators. Authentication is verified via server-side environment
                      credentials and cryptographically signed HMAC-SHA256 session tokens inside
                      Cloudflare Pages Functions. Public visitors never encounter login prompts or
                      user account tracking.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      3.5 Information We NEVER Collect
                    </h3>
                    <p>
                      Soniclet and Kexora strictly DO NOT collect, harvest, store, sell, rent, or
                      trade:
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        Personal identity records (full names, physical home addresses, phone
                        numbers, or date of birth of public users).
                      </li>
                      <li>
                        Government-issued identification numbers, banking information, or payment
                        card details.
                      </li>
                      <li>
                        Precise or approximate GPS location data, Wi-Fi/Bluetooth beacon scans,
                        contact lists, SMS/call logs, or camera feeds.
                      </li>
                      <li>Personal audio, video, or document files stored on your device.</li>
                      <li>
                        Cross-app behavioral advertising profiles or third-party ad tracking
                        identifiers.
                      </li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* 4. Android Device Permissions & Technical Justification */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 04</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Android Device Permissions &amp; Technical Justification
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    In strict compliance with Google Play Developer Program Policies, the Soniclet
                    Android App requests only those system permissions strictly necessary to execute
                    core user-facing media playback features:
                  </p>
                  <ul className="list-disc pl-5 space-y-2.5">
                    <li>
                      <strong className="text-white">
                        Read Media Audio / Video (
                        <span className="font-mono-tabular text-stone-200 break-all">
                          READ_MEDIA_AUDIO
                        </span>
                        ,{' '}
                        <span className="font-mono-tabular text-stone-200 break-all">
                          READ_MEDIA_VIDEO
                        </span>
                        , and{' '}
                        <span className="font-mono-tabular text-stone-200 break-all">
                          READ_EXTERNAL_STORAGE
                        </span>{' '}
                        on Android 12 and below):
                      </strong>{' '}
                      Required exclusively to discover, read metadata/album artwork, organize by
                      folders, and play local audio and video files saved on your device.
                    </li>
                    <li>
                      <strong className="text-white">
                        Foreground Service &amp; Media Playback (
                        <span className="font-mono-tabular text-stone-200 break-all">
                          FOREGROUND_SERVICE
                        </span>
                        ,{' '}
                        <span className="font-mono-tabular text-stone-200 break-all">
                          FOREGROUND_SERVICE_MEDIA_PLAYBACK
                        </span>
                        ,{' '}
                        <span className="font-mono-tabular text-stone-200 break-all">
                          WAKE_LOCK
                        </span>
                        ):
                      </strong>{' '}
                      Required to keep audio playing smoothly while the screen is locked or while you
                      use other apps, and to display persistent media controls in the notification
                      shade and lock screen.
                    </li>
                    <li>
                      <strong className="text-white">
                        Display Over Other Apps (
                        <span className="font-mono-tabular text-stone-200 break-all">
                          SYSTEM_ALERT_WINDOW
                        </span>{' '}
                        — Optional):
                      </strong>{' '}
                      Requested only if you explicitly enable Soniclet&apos;s Floating Popup
                      Mini-Player so playback controls can overlay other apps.
                    </li>
                    <li>
                      <strong className="text-white">
                        Proximity / Motion Sensors (Optional):
                      </strong>{' '}
                      Used solely on-device if you opt into Hands-Free Air Motion Gestures to pause,
                      resume, or skip tracks without touching the screen. Sensor signals are
                      processed strictly in real-time memory and are never logged or transmitted.
                    </li>
                    <li>
                      <strong className="text-white">
                        Post Notifications (
                        <span className="font-mono-tabular text-stone-200 break-all">
                          POST_NOTIFICATIONS
                        </span>{' '}
                        on Android 13+):
                      </strong>{' '}
                      Used to render interactive media playback notifications and active sleep timer
                      status alerts.
                    </li>
                  </ul>
                  <p>
                    You may revoke any permission at any time through your Android device&apos;s{' '}
                    <strong className="text-white">
                      System Settings &gt; Apps &gt; Soniclet &gt; Permissions
                    </strong>
                    .
                  </p>
                </div>
              </section>

              {/* 5. How We Use Processed Information */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 05</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    How We Use Processed Information
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Any minimal technical data processed by our Services is used strictly for the
                    following legitimate operational purposes:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      Delivering reliable, uninterrupted offline audio/video playback, equalization,
                      karaoke lyrics, and folder organization on Android.
                    </li>
                    <li>
                      Delivering theme-based online radio streaming and preserving local UI
                      preferences on the Web Platform.
                    </li>
                    <li>
                      Computing anonymized, aggregate live listener statistics across public radio
                      stations.
                    </li>
                    <li>
                      Maintaining platform security, preventing abuse, and authenticating authorized
                      administrators.
                    </li>
                    <li>
                      Responding to user support inquiries, bug reports, copyright requests, and
                      legal or regulatory obligations.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 6. Third-Party Services, APIs & Infrastructure Providers */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 06</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Third-Party Services, APIs &amp; Infrastructure Providers
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Soniclet does not integrate third-party behavioral ad networks or invasive data
                    brokers. We rely only on trusted infrastructure and official platform APIs:
                  </p>
                  <ul className="list-disc pl-5 space-y-2.5">
                    <li>
                      <strong className="text-white">YouTube IFrame Player API:</strong> Online radio
                      tracks on{' '}
                      <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>{' '}
                      are streamed using the official embedded YouTube IFrame Player API. Your
                      interaction with embedded streams is subject to Google&apos;s Privacy Policy (
                      <a
                        href="https://policies.google.com/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                      >
                        https://policies.google.com/privacy
                      </a>
                      ) and YouTube&apos;s Terms of Service (
                      <a
                        href="https://www.youtube.com/t/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                      >
                        https://www.youtube.com/t/terms
                      </a>
                      ).
                    </li>
                    <li>
                      <strong className="text-white">
                        Cloudflare (Pages, Workers, D1 Database &amp; Edge DNS):
                      </strong>{' '}
                      Powers global content delivery, HTTPS/TLS 1.3 encryption, DDoS protection,
                      serverless API routing, and anonymized live station state storage for the Web
                      Platform.
                    </li>
                    <li>
                      <strong className="text-white">Cloudflare Pages Functions &amp; GitHub Catalog:</strong>{' '}
                      Station metadata and curated tracklists are served directly as compact static
                      JSON files from our edge CDN, with authenticated server-side repository updates
                      for authorized curators. Public listeners are never prompted to sign in.
                    </li>
                    <li>
                      <strong className="text-white">
                        Google Play Services &amp; Android Vitals:
                      </strong>{' '}
                      Used by Google Play for official app distribution, updates, and optional
                      aggregated, anonymized crash and ANR stability diagnostics controlled by your
                      Android system diagnostic settings.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 7. Cookies, Web Storage & User Controls */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 07</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Cookies, Web Storage &amp; User Controls
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    The Soniclet Web Platform does not set first-party advertising cookies,
                    retargeting pixels, or cross-site tracking cookies. We use standard HTML5{' '}
                    <span className="font-mono-tabular text-stone-200">sessionStorage</span> and{' '}
                    <span className="font-mono-tabular text-stone-200">localStorage</span> purely for
                    essential playback state and UI personalization.
                  </p>
                  <p>
                    You maintain full control over browser storage and may view, block, or clear
                    site data at any time through your web browser&apos;s Privacy &amp; Security
                    settings. Embedded third-party media players (such as YouTube) may set functional
                    or preference cookies governed by their respective privacy policies.
                  </p>
                </div>
              </section>

              {/* 8. Data Retention & Deletion Procedures */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 08</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Data Retention &amp; Deletion Procedures
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <ul className="list-disc pl-5 space-y-2.5">
                    <li>
                      <strong className="text-white">Mobile App Data:</strong> Stored exclusively on
                      your Android device. Uninstalling the Soniclet app or selecting &ldquo;Clear
                      Storage / Clear Data&rdquo; in Android App Settings permanently and immediately
                      deletes all local databases, playlists, equalizer presets, and cached artwork.
                    </li>
                    <li>
                      <strong className="text-white">Web Session Data:</strong> Ephemeral{' '}
                      <span className="font-mono-tabular text-stone-200">sessionStorage</span> tab
                      identifiers are automatically erased the moment you close your browser tab.
                    </li>
                    <li>
                      <strong className="text-white">Web Local Preferences:</strong> Retained in your
                      browser&apos;s{' '}
                      <span className="font-mono-tabular text-stone-200">localStorage</span> until
                      you manually clear site data or browser cache.
                    </li>
                    <li>
                      <strong className="text-white">Support Correspondence:</strong> Emails sent to
                      our support or grievance channels are retained only as long as necessary to
                      resolve your inquiry and satisfy applicable legal record-keeping obligations,
                      after which they are purged or anonymized upon request.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 9. Data Security & Safeguards */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 09</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Data Security &amp; Safeguards
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    We implement modern administrative, architectural, and technical safeguards to
                    protect all Services:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong className="text-white">Transport Encryption:</strong> All traffic to{' '}
                      <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>{' '}
                      and <span className="font-mono-tabular text-stone-200">kexora.in</span> is
                      enforced over HTTPS with TLS 1.3 encryption via Cloudflare edge security.
                    </li>
                    <li>
                      <strong className="text-white">Local Sandboxing:</strong> On Android, Soniclet
                      operates within Android&apos;s application sandbox and adheres to scoped
                      storage protections so private app databases remain isolated from unauthorized
                      apps.
                    </li>
                    <li>
                      <strong className="text-white">Access Controls:</strong> Administrative
                      interfaces are protected by strict OAuth 2.0 token verification and explicit
                      administrator email allow-listing.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 10. Your Privacy Rights */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 10</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Your Privacy Rights (India DPDP Act 2023, GDPR &amp; CCPA/CPRA)
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Depending on your jurisdiction—including under India&apos;s Digital Personal Data
                    Protection (DPDP) Act 2023, the European Union General Data Protection Regulation
                    (GDPR), and the California Consumer Privacy Act / CPRA—you hold strong privacy
                    rights:
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong className="text-white">Right to Transparency &amp; Access:</strong>{' '}
                      Confirm what information, if any, we hold about you (such as prior email
                      correspondence) and request a copy.
                    </li>
                    <li>
                      <strong className="text-white">Right to Correction &amp; Erasure:</strong>{' '}
                      Request correction or permanent deletion of any personal communication you have
                      sent to us.
                    </li>
                    <li>
                      <strong className="text-white">
                        Right to Withdraw Consent &amp; Local Control:
                      </strong>{' '}
                      Revoke Android permissions or clear browser storage at any moment without
                      needing to contact us.
                    </li>
                    <li>
                      <strong className="text-white">Right to Non-Discrimination:</strong> We never
                      sell personal data and will never discriminate against you for exercising your
                      privacy rights.
                    </li>
                  </ul>
                  <p>
                    To submit a formal privacy request, please contact our Grievance Officer using
                    the details in Section 14. All valid requests are acknowledged and addressed
                    within 30 days.
                  </p>
                </div>
              </section>

              {/* 11. Children's Privacy */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 11</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Children&apos;s Privacy
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Soniclet is designed to be safe for general audiences and does not knowingly
                    collect, solicit, or store personally identifiable information from children
                    under the age of 13 (or the applicable age of digital consent in your country).
                    If you are a parent or legal guardian and believe a child has voluntarily sent us
                    personal information via email, please contact us immediately at{' '}
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                    >
                      {CONTACT_EMAIL}
                    </a>{' '}
                    and we will permanently delete such correspondence without delay.
                  </p>
                </div>
              </section>

              {/* 12. International Data Transfers */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 12</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    International Data Transfers
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Kexora is based in India, while our Web Platform utilizes globally distributed
                    cloud infrastructure (Cloudflare and Google Cloud) to provide low-latency access
                    worldwide. Because our Services operate without collecting personal user profiles
                    or uploading local media files, cross-border transfer of personal data is
                    minimized to standard encrypted edge routing and voluntary email support,
                    protected by industry-standard contractual and technical safeguards.
                  </p>
                </div>
              </section>

              {/* 13. Changes & Updates to This Privacy Policy */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 13</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Changes &amp; Updates to This Privacy Policy
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    We may revise this Privacy Policy periodically to reflect new features,
                    regulatory updates, or improvements across our Android App or Web Platform. Any
                    updates will be reflected by updating the &ldquo;Last Updated&rdquo; date at the
                    top of this document and publishing the revised policy directly at{' '}
                    <a
                      href="https://soniclet.kexora.in/privacy-policy"
                      className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                    >
                      https://soniclet.kexora.in/privacy-policy
                    </a>
                    . Your continued use of Soniclet following the publication of updates constitutes
                    acceptance of the revised policy.
                  </p>
                </div>
              </section>

              {/* 14. Contact Us & Grievance Officer Details */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 14</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Contact Us &amp; Grievance Officer Details
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    In accordance with the Information Technology Act, 2000, India&apos;s DPDP Act,
                    2023, and Google Play Developer Policy requirements, if you have any questions,
                    data deletion requests, copyright/DMCA notices, or privacy concerns regarding
                    Soniclet, please contact us directly:
                  </p>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Product Name:</dt>
                      <dd className="text-stone-200">Soniclet (Mobile App &amp; Web Radio)</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Parent Brand / Developer:</dt>
                      <dd>
                        <a
                          href="https://kexora.in"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-300 hover:underline underline-offset-4"
                        >
                          Kexora
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Dedicated Product Support Email:</dt>
                      <dd>
                        <a
                          href={`mailto:${CONTACT_EMAIL}`}
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          {CONTACT_EMAIL}
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">General Corporate Email:</dt>
                      <dd>
                        <a
                          href="mailto:contact@kexora.in"
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          contact@kexora.in
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Official Website:</dt>
                      <dd>
                        <a
                          href="https://soniclet.kexora.in"
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          https://soniclet.kexora.in
                        </a>
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            </div>
          </article>
        )}

        {/* ======================== TERMS OF SERVICE PAGE ======================== */}
        {page === 'terms' && (
          <article className="space-y-12 sm:space-y-16">
            {/* Editorial Legal Header */}
            <header className="space-y-4 max-w-3xl">
              <p className="text-xs font-mono-tabular tracking-[0.14em] text-amber-400">
                Effective Date: January 1, 2025 · Last Updated: November 26, 2026
              </p>
              <h1
                className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Terms of Service — Soniclet by Kexora
              </h1>
              <p className="text-base sm:text-lg text-stone-300 leading-relaxed">
                These Terms of Service govern your access to and use of the{' '}
                <strong className="text-white font-semibold">Soniclet Web Radio</strong> platform (
                <a
                  href="https://soniclet.kexora.in"
                  className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                >
                  https://soniclet.kexora.in
                </a>
                ) and the{' '}
                <strong className="text-white font-semibold">Soniclet Android Application</strong>{' '}
                (package ID:{' '}
                <span className="font-mono-tabular text-stone-200 break-all">
                  com.kexora.soniclet
                </span>
                ), developed and operated by{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:underline underline-offset-4"
                >
                  Kexora
                </a>
                .
              </p>
              <p className="text-xs sm:text-sm font-mono-tabular text-stone-400">
                Official Terms URL:{' '}
                <a
                  href="https://soniclet.kexora.in/terms"
                  className="text-amber-300 hover:underline underline-offset-4 break-all"
                >
                  https://soniclet.kexora.in/terms
                </a>
              </p>
            </header>

            {/* Box-Free Asymmetric Editorial Legal Sections */}
            <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
              {/* 1. Acceptance of Terms & Applicability */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 01</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Acceptance of Terms &amp; Applicability
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    By accessing, browsing, streaming from, or installing{' '}
                    <strong className="text-white">Soniclet</strong> (&ldquo;Soniclet,&rdquo;
                    &ldquo;Services,&rdquo; &ldquo;we,&rdquo; &ldquo;our,&rdquo; or
                    &ldquo;us&rdquo;), operated by{' '}
                    <a
                      href="https://kexora.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:underline underline-offset-4"
                    >
                      Kexora
                    </a>
                    , you agree to be bound by these Terms of Service and our{' '}
                    <a
                      href={getStaticPageRoutePath('privacy-policy')}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateStatic('privacy-policy');
                      }}
                      className="text-amber-300 hover:underline underline-offset-4"
                    >
                      Privacy Policy
                    </a>
                    .
                  </p>
                  <p>
                    These Terms apply equally to: (a) the Soniclet Web Radio &amp; Online Streaming
                    Platform at{' '}
                    <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>,
                    and (b) the Soniclet Android Mobile Application (
                    <span className="font-mono-tabular text-stone-200">com.kexora.soniclet</span>).
                    If you do not agree to these Terms, please discontinue using the Services immediately.
                  </p>
                </div>
              </section>

              {/* 2. License to Use & Account-Free Access */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 02</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Personal License &amp; Account-Free Access
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Kexora grants you a revocable, non-exclusive, non-transferable, limited personal
                    license to access and use Soniclet for personal, non-commercial audio and media
                    listening.
                  </p>
                  <p>
                    Public listeners are never required to register an account, pay subscription
                    fees, or submit personal credentials to stream live stations on{' '}
                    <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span> or
                    play local media files on the Soniclet Android App.
                  </p>
                </div>
              </section>

              {/* 3. Web Radio Streaming & Third-Party Platform Terms */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 03</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Web Radio Streaming &amp; YouTube API Terms
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Soniclet Web Radio curates mood- and theme-based Indian radio stations and
                    streams publicly available audio using the official{' '}
                    <strong className="text-white">YouTube IFrame Player API</strong> and verified
                    public streams. Soniclet does not host, rip, convert, or redistribute copyrighted
                    MP3 downloads on its servers.
                  </p>
                  <p>
                    By streaming audio on{' '}
                    <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>,
                    you also agree to be bound by the YouTube Terms of Service (
                    <a
                      href="https://www.youtube.com/t/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                    >
                      https://www.youtube.com/t/terms
                    </a>
                    ) and Google Privacy Policy (
                    <a
                      href="https://policies.google.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular text-amber-300 hover:underline underline-offset-4 break-all"
                    >
                      https://policies.google.com/privacy
                    </a>
                    ).
                  </p>
                </div>
              </section>

              {/* 4. Local Media Files & Android App Usage */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 04</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Local Media Files &amp; Android App Usage
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    The Soniclet Android Application (
                    <span className="font-mono-tabular text-stone-200">com.kexora.soniclet</span>) is
                    an offline-first local media player. You are solely responsible for the audio,
                    video, and lyric (<span className="font-mono-tabular text-stone-200">.lrc</span>)
                    files stored on your device.
                  </p>
                  <p>
                    Because Soniclet stores your library index, custom playlists, equalizer presets,
                    and Hidden Audio Vault strictly locally on your device without cloud backups,
                    you are responsible for maintaining backups of your local media files before
                    uninstalling the app or resetting your device.
                  </p>
                </div>
              </section>

              {/* 5. Acceptable Use & Prohibited Conduct */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 05</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Acceptable Use &amp; Prohibited Conduct
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>When using Soniclet, you agree not to:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      Circumvent, rip, download, or capture protected third-party media streams in
                      violation of applicable copyright laws or YouTube API terms.
                    </li>
                    <li>
                      Attempt unauthorized access to Soniclet&apos;s administrative routes (
                      <span className="font-mono-tabular text-stone-200">/admin</span>), Cloudflare
                      Workers/D1 APIs, or live presence endpoints.
                    </li>
                    <li>
                      Use automated bots, scrapers, or denial-of-service traffic that degrades radio
                      streaming performance or inflates live listener metrics.
                    </li>
                    <li>
                      Reverse-engineer, decompile, tamper with, or redistribute modified versions or
                      unauthorized APKs of the Soniclet Android App.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 6. Intellectual Property & Copyright / DMCA Takedowns */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 06</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Intellectual Property &amp; Copyright Takedowns
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    The Soniclet brand, logo, custom station illustrations, rain soundscape engine,
                    user interface design, and software code are the intellectual property of{' '}
                    <strong className="text-white">Kexora</strong>. All streamed song titles,
                    compositions, and recordings belong to their respective copyright owners, labels,
                    and publishers.
                  </p>
                  <p>
                    <strong className="text-white">Fast-Track Copyright Removal:</strong> We respect
                    the rights of artists and rightsholders. If you are a copyright owner or
                    authorized agent and would like a specific embedded track link removed from any
                    Soniclet station, please email{' '}
                    <a
                      href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Copyright / Content Removal Request — Soniclet')}`}
                      className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                    >
                      {CONTACT_EMAIL}
                    </a>{' '}
                    with the station URL and track title, and we will remove the link promptly.
                  </p>
                </div>
              </section>

              {/* 7. Disclaimers & Limitation of Liability */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 07</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Disclaimer of Warranties &amp; Limitation of Liability
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    The Services are provided free of charge on an &ldquo;AS IS&rdquo; and &ldquo;AS
                    AVAILABLE&rdquo; basis without warranties of any kind, whether express or
                    implied. Because online radio playback relies on your internet connection and
                    third-party embedded media availability, Kexora does not guarantee uninterrupted
                    streaming on all networks.
                  </p>
                  <p>
                    To the maximum extent permitted by applicable law, Kexora and its founders,
                    developers, and affiliates shall not be liable for any indirect, incidental,
                    consequential, or data-loss damages arising from your use of or inability to use
                    Soniclet.
                  </p>
                </div>
              </section>

              {/* 8. Governing Law, Updates & Contact Information */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 08</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Governing Law, Updates &amp; Contact Information
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    These Terms of Service are governed by and construed in accordance with the laws
                    of <strong className="text-white">India</strong>. We may update these Terms
                    periodically as we introduce new station features or app capabilities; the updated
                    revision date will always appear at the top of this page.
                  </p>
                  <dl className="space-y-2 border-t border-white/[0.08] pt-4">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Company / Developer:</dt>
                      <dd>
                        <a
                          href="https://kexora.in"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-300 hover:underline underline-offset-4"
                        >
                          Kexora
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Product &amp; Legal Support:</dt>
                      <dd>
                        <a
                          href={`mailto:${CONTACT_EMAIL}`}
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          {CONTACT_EMAIL}
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Corporate Email:</dt>
                      <dd>
                        <a
                          href="mailto:contact@kexora.in"
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          contact@kexora.in
                        </a>
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Official Terms URL:</dt>
                      <dd>
                        <a
                          href="https://soniclet.kexora.in/terms"
                          className="font-mono-tabular text-amber-300 hover:underline underline-offset-4"
                        >
                          https://soniclet.kexora.in/terms
                        </a>
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            </div>
          </article>
        )}

        {/* English-only Footer matching main radio attribution */}
        <footer lang="en" className="border-t border-white/[0.08] mt-14 pt-7 pb-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-mono-tabular tracking-[0.12em] uppercase text-stone-400">
            <p className="inline-flex flex-wrap items-center justify-center gap-1.5">
              <span>© {copyrightYears}</span>
              <span className="font-semibold text-stone-100">SONICLET</span>
              <span aria-hidden="true">·</span>
              <span>BY</span>
              <a
                href="https://kexora.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4"
              >
                KEXORA
              </a>
            </p>
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
              <a
                href={getStaticPageRoutePath('about')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateStatic('about');
                }}
                className="min-h-[36px] inline-flex items-center hover:text-white transition-colors"
              >
                About
              </a>
              <a
                href={getStaticPageRoutePath('contact')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateStatic('contact');
                }}
                className="min-h-[36px] inline-flex items-center hover:text-white transition-colors"
              >
                Contact
              </a>
              <a
                href={getStaticPageRoutePath('privacy-policy')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateStatic('privacy-policy');
                }}
                className="min-h-[36px] inline-flex items-center hover:text-white transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href={getStaticPageRoutePath('terms')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateStatic('terms');
                }}
                className="min-h-[36px] inline-flex items-center hover:text-white transition-colors"
              >
                Terms of Service
              </a>
            </nav>
          </div>
        </footer>
      </main>

      {/* Persistent Background Radio Mini-Player Bar (Stays Live While Exploring Pages) */}
      <aside
        aria-label="Background radio player"
        data-testid="persistent-mini-player"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.1] bg-[#0F0C0B]/95 backdrop-blur-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Station & Track Info — tap anywhere to jump back to full radio stage */}
          <button
            type="button"
            onClick={() => onBackToRadio()}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group min-h-[44px]"
          >
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
              style={{
                backgroundColor: `${accentColor}20`,
                color: accentColor,
              }}
              aria-hidden="true"
            >
              <Radio className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-amber-200 transition-colors">
                {currentTrack ? currentTrack.title : activeTheme.name}
              </div>
              <div className="text-[11px] text-stone-400 truncate">
                {activeTheme.name}
                {' · '}
                {isPlaying ? 'Playing in background' : 'Paused — tap play'}
              </div>
            </div>
          </button>

          {/* Playback Controls (44x44px Mobile Touch Targets) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentTrack}
              aria-label={isPlaying ? 'Pause radio' : 'Play radio'}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: accentColor,
                color: activeTheme.palette.accentText,
              }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNextTrack}
              disabled={!currentTrack}
              aria-label="Next track"
              className="w-11 h-11 rounded-full flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="hidden sm:inline-flex items-center gap-1 min-h-[40px] px-3 text-xs font-medium text-stone-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Full Player</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
