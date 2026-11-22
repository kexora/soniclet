import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CloudRain,
  Copy,
  ExternalLink,
  Mail,
  Radio,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { ThemeConfig, ThemeId } from '../../types/radio';
import { getStaticPageRoutePath, getThemeRoutePath, type StaticPageId } from '../routes';

interface InfoPageViewProps {
  page: StaticPageId;
  themes: ThemeConfig[];
  onNavigateStatic: (page: StaticPageId) => void;
  onBackToRadio: (themeId?: ThemeId) => void;
}

const CONTACT_EMAIL = 'soniclet@kexora.in';

export function getCopyrightYearRange(): string {
  const year = Math.max(2025, new Date().getFullYear());
  return year > 2025 ? `2025–${year}` : '2025';
}

export function InfoPageView({
  page,
  themes,
  onNavigateStatic,
  onBackToRadio,
}: InfoPageViewProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyrightYears = getCopyrightYearRange();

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

  const navTabs: Array<{ id: StaticPageId; label: string }> = [
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact Us' },
    { id: 'privacy-policy', label: 'Privacy Policy' },
  ];

  return (
    <div
      className="h-[100dvh] w-full overflow-y-auto overscroll-y-contain bg-[#0C0A09] text-[#FFFBF5]"
      data-testid={`info-page-${page}`}
    >
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0C0A09]/92 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/14 bg-white/[0.04] text-xs font-medium text-stone-200 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Radio</span>
            </button>
            <span className="text-sm font-display font-bold tracking-tight text-white truncate">
              Soniclet <span className="text-stone-400 font-normal">by Kexora</span>
            </span>
          </div>

          <nav aria-label="Information pages" className="flex items-center gap-1 sm:gap-1.5">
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
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/18 text-amber-300 border border-amber-500/35'
                      : 'text-stone-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {page === 'about' && (
          <article className="space-y-10">
            <section className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-[0.16em] text-amber-400">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>About Soniclet by Kexora</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white leading-[1.1]">
                India&apos;s Everyday Soundtracks, Reimagined as Living Online Radio.
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl">
                Soniclet is a free, instant-play multi-theme online radio built by{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:text-amber-200 underline underline-offset-4"
                >
                  Kexora
                </a>
                . Instead of endless scrolling or generic algorithm feeds, Soniclet captures iconic
                Indian listening moments—from 90s barbershop romance and midnight NH 48 bus rides
                to Sunday-morning vintage transistors, Bhojpuri stage bangers, and late-night lo-fi
                coding sprints.
              </p>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <Sparkles className="w-5 h-5 text-amber-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Unique Shuffle Every Visit</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Every listener receives an independent randomized playback order strictly locked
                  to their chosen station theme, language, and mood—zero repetitive patterns and
                  zero surprise auto-switches.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <CloudRain className="w-5 h-5 text-sky-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Mood-Reactive Ambience</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Switch moods inside any theme to transform the radio&apos;s visual palette live,
                  layer gentle monsoon rain soundscapes, and trigger iconic station sound effects.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <Shield className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Zero Sign-Up, Built for Scale</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Open any station URL and listen immediately with background lock-screen controls,
                  zero account wall, and ultra-lightweight edge-cached catalog architecture built
                  for hundreds of thousands of simultaneous listeners.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-display font-bold text-white">
                Explore Soniclet Radio Stations
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {themes.map((t) => (
                  <a
                    key={t.id}
                    href={getThemeRoutePath(t.id, undefined, themes)}
                    onClick={(e) => {
                      e.preventDefault();
                      onBackToRadio(t.id);
                    }}
                    className="group rounded-xl border border-white/10 bg-[#14110F] hover:border-amber-500/40 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                        {t.name}{' '}
                        <span className="font-hindi font-normal text-stone-400">· {t.hindiTitle}</span>
                      </div>
                      <p className="text-xs text-stone-400 truncate mt-0.5">
                        {t.subKicker || t.description}
                      </p>
                    </div>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: t.palette.accent }}
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#14110F] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">Crafted by Kexora</h2>
                <p className="text-xs text-stone-400 leading-relaxed max-w-xl">
                  Soniclet is an independent digital audio experience designed and engineered by
                  Kexora. Want to suggest a station theme, report an issue, or collaborate?
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/14 bg-white/[0.04] text-xs font-medium text-stone-200 hover:text-white hover:bg-white/[0.08]"
                >
                  <span>Visit kexora.in</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={getStaticPageRoutePath('contact')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateStatic('contact');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Contact Us</span>
                </a>
              </div>
            </section>
          </article>
        )}

        {page === 'contact' && (
          <article className="space-y-8">
            <section className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-[0.16em] text-amber-400">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Contact Soniclet by Kexora</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white">
                Get in Touch With Us
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl">
                Have a new station idea, song request, playback bug report, partnership inquiry, or
                copyright removal notice? Write directly to our official team inbox and we will
                respond promptly.
              </p>
            </section>

            {/* Primary Official Contact Email Card */}
            <section className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.07] p-6 sm:p-7 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-amber-300">
                  Official Support &amp; Inquiries Email
                </div>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  data-testid="contact-email-link"
                  className="text-2xl sm:text-3xl font-display font-bold text-white hover:text-amber-300 transition-colors break-all"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=Soniclet%20by%20Kexora%20Inquiry`}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Send Email</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyEmail();
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/[0.05] text-xs font-medium text-stone-100 hover:bg-white/[0.1] transition-colors cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">Copied {CONTACT_EMAIL}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy Email Address</span>
                    </>
                  )}
                </button>
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/12 text-xs font-medium text-stone-300 hover:text-white hover:bg-white/[0.05]"
                >
                  <span>kexora.in</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </section>

            {/* Support Topics */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-white">Station &amp; Playlist Requests</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Want us to launch a regional vibe, nostalgia decade, or custom mood station on
                  Soniclet? Send your theme idea and favorite tracks to{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-amber-300 hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-white">Copyright &amp; Content Takedown</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Soniclet streams publicly available YouTube embeds via the official YouTube
                  IFrame Player API. Rights holders can request immediate removal of any track by
                  emailing the video link to{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-amber-300 hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-white">Technical Support &amp; Bugs</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Notice audio playback trouble on a specific browser or mobile device? Include
                  your device model, browser name, and station URL so our engineers can fix it fast.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 space-y-2">
                <h2 className="text-sm font-semibold text-white">Partnerships &amp; Kexora Studio</h2>
                <p className="text-xs text-stone-400 leading-relaxed">
                  For brand collaborations, press inquiries, or studio projects with Kexora, reach
                  out via email or visit{' '}
                  <a
                    href="https://kexora.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 hover:underline"
                  >
                    https://kexora.in
                  </a>
                  .
                </p>
              </div>
            </section>
          </article>
        )}

        {page === 'privacy-policy' && (
          <article className="space-y-8">
            <section className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-[0.16em] text-amber-400">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Privacy Policy</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-white">
                Privacy Policy — Soniclet by Kexora
              </h1>
              <p className="text-xs font-mono-tabular text-stone-400">
                Effective Date: January 1, 2025 · Last Updated: November 22, 2026
              </p>
              <p className="text-sm text-stone-300 leading-relaxed">
                At Soniclet by{' '}
                <a
                  href="https://kexora.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:underline"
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
            </section>

            <section className="space-y-6 text-sm text-stone-300 leading-relaxed">
              {/* 1. Information We Collect */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-semibold text-white">
                  1. Information We Collect (and What We Never Collect)
                </h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  We do not collect, sell, rent, or trade your personal data—such as your name,
                  email address, phone number, home address, contacts, precise GPS location, or
                  payment details.
                </p>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-amber-300">
                    Android Application (
                    <span className="font-mono-tabular">com.kexora.soniclet</span>)
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-stone-300">
                    <li>
                      <strong className="text-white">100% Offline Local Processing:</strong>{' '}
                      Soniclet scans and plays audio files stored locally on your device. Your music
                      library, playlists, equalizer presets, and playback history remain strictly on
                      your device inside local app storage (Room Database) and are never uploaded to
                      our servers.
                    </li>
                    <li>
                      <strong className="text-white">Hidden Audio Vault:</strong> Any audio files
                      moved into the hidden vault are stored locally on your device and are
                      inaccessible to external servers.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-amber-300">
                    Web Radio Platform (
                    <span className="font-mono-tabular">soniclet.kexora.in</span>)
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-stone-300">
                    <li>
                      <strong className="text-white">Anonymous Session Identifier:</strong> Public
                      radio listeners do not log in. We generate a temporary, random, non-personal
                      tab identifier in your browser&apos;s{' '}
                      <span className="font-mono-tabular text-stone-200">sessionStorage</span>{' '}
                      solely to calculate aggregate live listener counts per station theme.
                    </li>
                  </ul>
                </div>
              </div>

              {/* 2. Device Permissions & Local Storage */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-semibold text-white">
                  2. Device Permissions &amp; Local Storage
                </h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  To deliver core media functionality, Soniclet uses the following device-level
                  permissions and storage mechanisms:
                </p>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-amber-300">
                    Android App Permissions
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-stone-300">
                    <li>
                      <strong className="text-white">
                        Storage / Read Media Audio (
                        <span className="font-mono-tabular text-stone-200">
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
                        <span className="font-mono-tabular text-stone-200">
                          FOREGROUND_SERVICE_MEDIA_PLAYBACK
                        </span>
                        ):
                      </strong>{' '}
                      Required to keep music playing smoothly in the background and show
                      lock-screen/notification playback controls.
                    </li>
                    <li>
                      <strong className="text-white">Motion / Proximity Sensors (Optional):</strong>{' '}
                      Used locally on-device if you enable hands-free air motion gestures to skip or
                      pause tracks. No sensor data is recorded or transmitted.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-amber-300">
                    Web Browser Storage (<span className="font-mono-tabular">localStorage</span>)
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-300">
                    On <span className="font-mono-tabular text-stone-200">soniclet.kexora.in</span>,
                    we store non-personal UI preferences locally on your device—such as your last
                    selected station theme, preferred song language, mood filter, interface language
                    (English/Hindi), and a short-lived station catalog cache. You can clear this
                    data anytime via your browser settings.
                  </p>
                </div>
              </div>

              {/* 3. Third-Party Services & APIs */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-semibold text-white">
                  3. Third-Party Services &amp; APIs
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-stone-300">
                  <li>
                    <strong className="text-white">Soniclet Android App:</strong> The offline audio
                    player operates independently on your device without transmitting your personal
                    audio files to third-party ad networks.
                  </li>
                  <li>
                    <strong className="text-white">Soniclet Web Radio — Media Streaming:</strong>{' '}
                    Online radio tracks are streamed via official embedded media players (such as
                    YouTube IFrame Player API) subject to Google&apos;s Privacy Policy and
                    YouTube&apos;s Terms of Service.
                  </li>
                  <li>
                    <strong className="text-white">
                      Soniclet Web Radio — Cloud Infrastructure &amp; Database:
                    </strong>{' '}
                    Public station catalogs and anonymized live listener counts are hosted on secure
                    cloud infrastructure (Cloudflare / Google Firebase).
                  </li>
                </ul>
              </div>

              {/* 4. Administrator Access */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-2">
                <h2 className="text-base font-semibold text-white">4. Administrator Access</h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  Authorized Soniclet administrators authenticate via secure sign-in strictly to
                  manage web radio station themes and playlists. Unauthorized accounts attempting to
                  access administrative routes are automatically signed out and redirected.
                </p>
              </div>

              {/* 5. Data Security & User Control */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-2">
                <h2 className="text-base font-semibold text-white">
                  5. Data Security &amp; User Control
                </h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  Because your local music library and preferences stay on your own device:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-stone-300">
                  <li>
                    <strong className="text-white">App Data Deletion:</strong> Uninstalling the
                    Soniclet Android app or clearing app storage via Android Settings permanently
                    deletes all local databases, playlists, and cached album artwork.
                  </li>
                  <li>
                    <strong className="text-white">Web Data Deletion:</strong> Clearing browser site
                    data removes all stored preferences immediately.
                  </li>
                </ul>
              </div>

              {/* 6. Children's Privacy */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-2">
                <h2 className="text-base font-semibold text-white">6. Children&apos;s Privacy</h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  Soniclet is safe for general audiences and does not knowingly collect any
                  personally identifiable information from children under the age of 13.
                </p>
              </div>

              {/* 7. Changes to This Privacy Policy */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-2">
                <h2 className="text-base font-semibold text-white">
                  7. Changes to This Privacy Policy
                </h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  We may update this Privacy Policy periodically as new features are introduced
                  across our Android app or web platform. Any updates will be published directly on
                  this page at{' '}
                  <a
                    href="https://soniclet.kexora.in/privacy-policy"
                    className="font-mono-tabular text-amber-300 hover:underline"
                  >
                    https://soniclet.kexora.in/privacy-policy
                  </a>
                  .
                </p>
              </div>

              {/* 8. Contact Us */}
              <div className="rounded-2xl border border-white/10 bg-[#14110F] p-5 sm:p-6 space-y-3">
                <h2 className="text-base font-semibold text-white">8. Contact Us</h2>
                <p className="text-xs sm:text-sm text-stone-300">
                  If you have any questions, copyright inquiries, or privacy concerns regarding
                  Soniclet by Kexora, please contact us directly:
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-300">
                  <li>
                    <strong className="text-white">Developer / Brand:</strong>{' '}
                    <a
                      href="https://kexora.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:underline"
                    >
                      Kexora
                    </a>
                  </li>
                  <li>
                    <strong className="text-white">Email:</strong>{' '}
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="font-mono-tabular text-amber-300 hover:underline"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </li>
                  <li>
                    <strong className="text-white">Website:</strong>{' '}
                    <a
                      href="https://soniclet.kexora.in"
                      className="font-mono-tabular text-amber-300 hover:underline"
                    >
                      https://soniclet.kexora.in
                    </a>
                  </li>
                </ul>
              </div>
            </section>
          </article>
        )}
      </main>

      {/* English-only Footer matching main radio attribution */}
      <footer lang="en" className="border-t border-white/10 mt-8 py-6 px-4 text-center">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono-tabular tracking-[0.12em] uppercase text-stone-400">
          <p className="inline-flex items-center gap-1.5">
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
          <div className="flex items-center gap-4">
            <a
              href={getStaticPageRoutePath('about')}
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('about');
              }}
              className="hover:text-white transition-colors"
            >
              About
            </a>
            <a
              href={getStaticPageRoutePath('contact')}
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('contact');
              }}
              className="hover:text-white transition-colors"
            >
              Contact
            </a>
            <a
              href={getStaticPageRoutePath('privacy-policy')}
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('privacy-policy');
              }}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
