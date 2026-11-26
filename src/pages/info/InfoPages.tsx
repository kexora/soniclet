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
            className="flex items-center gap-4 sm:gap-7 shrink-0"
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
                Privacy Policy · Effective January 1, 2025 · Updated November 22, 2026
              </p>
              <h1
                className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Privacy Policy — Soniclet by Kexora
              </h1>
              <p className="text-base sm:text-lg text-stone-300 leading-relaxed">
                At Soniclet by{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:underline underline-offset-4"
                >
                  Kexora
                </a>{' '}
                (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;Soniclet&rdquo;), we respect your
                privacy and design both our{' '}
                <strong className="text-white">
                  Soniclet Android Application (
                  <span className="font-mono-tabular text-stone-200">com.kexora.soniclet</span>)
                </strong>{' '}
                and our{' '}
                <strong className="text-white">
                  Soniclet Web Radio Platform (
                  <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>)
                </strong>{' '}
                with strict data minimization. You can use Soniclet without creating a user account
                or sharing personally identifiable information.
              </p>
            </header>

            {/* Box-Free Asymmetric Editorial Legal Sections */}
            <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
              {/* 1. Information We Collect */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 01</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Information We Collect (and What We Never Collect)
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-5 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    We do not collect, sell, rent, or trade your personal data—such as your name,
                    email address, phone number, home address, contacts, precise GPS location, or
                    payment details.
                  </p>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      Android Application (
                      <span className="font-mono-tabular">com.kexora.soniclet</span>)
                    </h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        <strong className="text-white">100% Offline Local Processing:</strong>{' '}
                        Soniclet scans and plays audio files stored locally on your device. Your
                        music library, playlists, equalizer presets, and playback history remain
                        strictly on your device inside local app storage (Room Database) and are
                        never uploaded to our servers.
                      </li>
                      <li>
                        <strong className="text-white">Hidden Audio Vault:</strong> Any audio files
                        moved into the hidden vault are stored locally on your device and are
                        inaccessible to external servers.
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      Web Radio Platform (
                      <span className="font-mono-tabular">soniclet.kexora.in</span>)
                    </h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        <strong className="text-white">Anonymous Session Identifier:</strong>{' '}
                        Public radio listeners do not log in. We generate a temporary, random,
                        non-personal tab identifier in your browser&apos;s{' '}
                        <span className="font-mono-tabular text-stone-200">sessionStorage</span>{' '}
                        solely to calculate aggregate live listener counts per station theme.
                      </li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* 2. Device Permissions & Local Storage */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 02</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Device Permissions &amp; Local Storage
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-5 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    To deliver core media functionality, Soniclet uses the following device-level
                    permissions and storage mechanisms:
                  </p>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      Android App Permissions
                    </h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>
                        <strong className="text-white">
                          Storage / Read Media Audio (
                          <span className="font-mono-tabular text-stone-200 break-all">
                            READ_MEDIA_AUDIO / READ_EXTERNAL_STORAGE
                          </span>
                          ):
                        </strong>{' '}
                        Required solely to scan, display, read metadata/album art, and play local
                        audio files saved on your phone.
                      </li>
                      <li>
                        <strong className="text-white">
                          Foreground Service &amp; Media Playback (
                          <span className="font-mono-tabular text-stone-200 break-all">
                            FOREGROUND_SERVICE_MEDIA_PLAYBACK
                          </span>
                          ):
                        </strong>{' '}
                        Required to keep music playing smoothly in the background and show
                        lock-screen/notification playback controls.
                      </li>
                      <li>
                        <strong className="text-white">
                          Motion / Proximity Sensors (Optional):
                        </strong>{' '}
                        Used locally on-device if you enable hands-free air motion gestures to skip
                        or pause tracks. No sensor data is recorded or transmitted.
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-amber-300">
                      Web Browser Storage (<span className="font-mono-tabular">localStorage</span>)
                    </h3>
                    <p>
                      On{' '}
                      <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>,
                      we store non-personal UI preferences locally on your device—such as your last
                      selected station theme, preferred song language, mood filter, interface
                      language (English/Hindi), and a short-lived station catalog cache. You can
                      clear this data anytime via your browser settings.
                    </p>
                  </div>
                </div>
              </section>

              {/* 3. Third-Party Services & APIs */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 03</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Third-Party Services &amp; APIs
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <ul className="list-disc pl-5 space-y-2.5">
                    <li>
                      <strong className="text-white">Soniclet Android App:</strong> The offline
                      audio player operates independently on your device without transmitting your
                      personal audio files to third-party ad networks.
                    </li>
                    <li>
                      <strong className="text-white">
                        Soniclet Web Radio — Media Streaming:
                      </strong>{' '}
                      Online radio tracks are streamed via official embedded media players (such as
                      YouTube IFrame Player API) subject to Google&apos;s Privacy Policy and
                      YouTube&apos;s Terms of Service.
                    </li>
                    <li>
                      <strong className="text-white">
                        Soniclet Web Radio — Cloud Infrastructure &amp; Database:
                      </strong>{' '}
                      Public station catalogs and anonymized live listener counts are hosted on
                      secure cloud infrastructure (Cloudflare / Google Firebase).
                    </li>
                  </ul>
                </div>
              </section>

              {/* 4. Data Security & User Control */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 04</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Data Security &amp; User Control
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-3 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>Because your local music library and preferences stay on your own device:</p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong className="text-white">App Data Deletion:</strong> Uninstalling the
                      Soniclet Android app or clearing app storage via Android Settings permanently
                      deletes all local databases, playlists, and cached album artwork.
                    </li>
                    <li>
                      <strong className="text-white">Web Data Deletion:</strong> Clearing browser
                      site data removes all stored preferences immediately.
                    </li>
                  </ul>
                </div>
              </section>

              {/* 5. Children's Privacy */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 05</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Children&apos;s Privacy
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    Soniclet is safe for general audiences and does not knowingly collect any
                    personally identifiable information from children under the age of 13.
                  </p>
                </div>
              </section>

              {/* 6. Changes to This Privacy Policy */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 06</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Changes to This Privacy Policy
                  </h2>
                </div>
                <div className="lg:col-span-8 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    We may update this Privacy Policy periodically as new features are introduced
                    across our Android app or web platform. Any updates will be published directly
                    on this page at{' '}
                    <a
                      href="https://soniclet.kexora.in/privacy-policy"
                      className="font-mono-tabular text-amber-300 hover:underline break-all"
                    >
                      https://soniclet.kexora.in/privacy-policy
                    </a>
                    .
                  </p>
                </div>
              </section>

              {/* 7. Contact Us */}
              <section className="py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12">
                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-stone-500">Section 07</p>
                  <h2 className="text-lg sm:text-xl font-display font-bold text-white leading-snug">
                    Contact Us
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-sm sm:text-[15px] text-stone-300 leading-relaxed">
                  <p>
                    If you have any questions, copyright inquiries, or privacy concerns regarding
                    Soniclet by Kexora, please contact us directly:
                  </p>
                  <dl className="space-y-2 text-sm">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-white">Developer / Brand:</dt>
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
                      <dt className="font-semibold text-white">Email:</dt>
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
                      <dt className="font-semibold text-white">Website:</dt>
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
            <nav aria-label="Footer navigation" className="flex items-center gap-5">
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
