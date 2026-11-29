import type { StaticPageId } from '../pages/routes';
import type { MoodTag, ThemeConfig } from '../types/radio';
import { getLocalizedMood, type UiLocale } from '../utils/i18n';
import { getStationSeoContent } from '../utils/stationSeoContent';

interface StationSeoSectionProps {
  theme: ThemeConfig;
  allThemes: ThemeConfig[];
  uiLocale: UiLocale;
  totalTrackCount: number;
  availableLanguages: string[];
  availableMoods: MoodTag[];
  onSelectTheme: (themeId: string) => void;
  onNavigateStatic: (page: StaticPageId) => void;
}

export function StationSeoSection({
  theme,
  allThemes,
  uiLocale,
  totalTrackCount,
  availableLanguages,
  availableMoods,
  onSelectTheme,
  onNavigateStatic,
}: StationSeoSectionProps) {
  const seo = getStationSeoContent(theme);
  const palette = theme.palette;
  const isHi = uiLocale === 'hi';

  const moodLabelsBilingual = availableMoods.map((mood) => {
    const en = getLocalizedMood(mood, 'en').label;
    const hi = getLocalizedMood(mood, 'hi').label;
    return `${en} (${hi})`;
  });

  const activeStations = allThemes;

  return (
    <section
      data-testid="station-seo-section"
      aria-label={`${theme.name} Radio Guide & Station Information`}
      className="relative z-10 w-full shrink-0 px-4 sm:px-6 pt-12 pb-8 max-w-4xl mx-auto select-text"
      style={{
        color: palette.textPrimary,
        textShadow: '0 1px 12px rgba(0, 0, 0, 0.82)',
      }}
    >
      {/* Subtle hairline divider separating the 100dvh player stage from the below-the-fold editorial guide */}
      <div
        className="w-full h-px mb-8 opacity-20"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${palette.accent} 50%, transparent 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Screen 1 of SEO Guide: Station Identity, Bilingual Summary & Hinglish Overview */}
      <article className="space-y-8">
        <header className="space-y-3">
          <div
            className="text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-[0.18em] opacity-75"
            style={{ color: palette.accent }}
          >
            SONICLET STATION GUIDE · {seo.stationNameEn.toUpperCase()} · {seo.stationNameHi}
          </div>

          <h2 className="text-lg sm:text-2xl font-display font-bold tracking-tight leading-snug">
            {isHi ? seo.heroTitleHi : seo.heroTitleEn}
          </h2>

          <p
            className="text-xs sm:text-sm font-medium leading-relaxed opacity-85"
            style={{ color: palette.textMuted }}
          >
            {isHi ? seo.heroTitleEn : seo.heroTitleHi}
          </p>

          <p
            className="text-[11px] sm:text-xs font-mono-tabular tracking-wide opacity-75 pt-0.5"
            style={{ color: palette.accent }}
          >
            {seo.eraAndVibeLineEn}
          </p>
          <p
            className="text-[11px] sm:text-xs tracking-wide opacity-70"
            style={{ color: palette.textMuted }}
          >
            {seo.eraAndVibeLineHi}
          </p>
        </header>

        {/* Bilingual Lead Overview (Both English & Hindi always rendered for complete search indexing) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/10">
          <div className="space-y-2.5">
            <div
              className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-70"
              style={{ color: palette.accent }}
            >
              ENGLISH OVERVIEW · {seo.stationNameEn.toUpperCase()} RADIO
            </div>
            <p className="text-xs sm:text-[13.5px] leading-relaxed opacity-85">
              {seo.leadSummaryEn}
            </p>
            <p
              className="text-[11.5px] sm:text-xs leading-relaxed italic opacity-75"
              style={{ color: palette.textMuted }}
            >
              {seo.hinglishIntro}
            </p>
          </div>

          <div className="space-y-2.5" lang="hi">
            <div
              className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-70"
              style={{ color: palette.accent }}
            >
              हिंदी परिचय · {seo.stationNameHi}
            </div>
            <p className="text-xs sm:text-[13.5px] leading-relaxed opacity-85">
              {seo.leadSummaryHi}
            </p>
            <p
              className="text-[11.5px] sm:text-xs leading-relaxed opacity-75"
              style={{ color: palette.textMuted }}
            >
              स्टेशन कैटलॉग: {totalTrackCount > 0 ? `${totalTrackCount}+ क्यूरेटेड गाने` : 'लाइव रेडियो स्ट्रीम'} · भाषाएँ:{' '}
              {availableLanguages.length > 0 ? availableLanguages.join(' · ') : 'Hindi · Regional'} · बिना लॉगिन मुफ़्त स्ट्रीमिंग।
            </p>
          </div>
        </div>

        {/* Screen 2 of SEO Guide: Deep Editorial Sections (English + Hindi + Hinglish) */}
        <div className="space-y-7 pt-4 border-t border-white/10">
          {seo.sections.map((sec) => (
            <div key={sec.id} className="space-y-3">
              <div
                className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-75"
                style={{ color: palette.accent }}
              >
                {sec.kickerEn} / {sec.kickerHi}
              </div>

              <h3 className="text-sm sm:text-base font-display font-bold tracking-tight leading-snug">
                {sec.headingEn} — <span lang="hi">{sec.headingHi}</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  {sec.paragraphsEn.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-xs sm:text-[13px] leading-relaxed opacity-80"
                    >
                      {p}
                    </p>
                  ))}
                </div>
                <div className="space-y-2" lang="hi">
                  {sec.paragraphsHi.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-xs sm:text-[13px] leading-relaxed opacity-80"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </div>

              <p
                className="text-[11px] sm:text-xs leading-relaxed opacity-70 pt-0.5"
                style={{ color: palette.textMuted }}
              >
                Hinglish Note: {sec.hinglishSummary}
              </p>
            </div>
          ))}
        </div>

        {/* Signature Artists, Moods & Station Specs — pure typographic inline lists (zero pills) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
          <div className="space-y-2">
            <h3
              className="text-[10.5px] font-mono-tabular uppercase tracking-[0.16em] opacity-80"
              style={{ color: palette.accent }}
            >
              FEATURED ARTISTS &amp; VOICES · प्रमुख गायक और संगीतकार
            </h3>
            <p className="text-xs sm:text-[13px] leading-relaxed opacity-85">
              {seo.signatureArtists.join(' · ')}
            </p>
          </div>

          <div className="space-y-2">
            <h3
              className="text-[10.5px] font-mono-tabular uppercase tracking-[0.16em] opacity-80"
              style={{ color: palette.accent }}
            >
              AVAILABLE MOOD FILTERS · उपलब्ध मूड और वाइब्स
            </h3>
            <p className="text-xs sm:text-[13px] leading-relaxed opacity-85">
              {moodLabelsBilingual.length > 0
                ? moodLabelsBilingual.join(' · ')
                : 'Romantic (रोमांटिक) · Sad (उदास) · Happy (खुश) · Party (पार्टी) · Relaxed (सुकून) · Energetic (जोश)'}
            </p>
          </div>
        </div>

        {/* Screen 3 of SEO Guide: Multilingual Search Queries, Phonetic Variants & Common Spelling / Typo Guide */}
        <div
          data-testid="station-seo-variants"
          className="space-y-4 pt-4 border-t border-white/10"
        >
          <div
            className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-75"
            style={{ color: palette.accent }}
          >
            03 · MULTILINGUAL SEARCH INDEX · ENGLISH, हिंदी, HINGLISH &amp; PHONETIC SPELLINGS
          </div>

          <h3 className="text-sm sm:text-base font-display font-bold tracking-tight">
            How Listeners Search for {seo.stationNameEn} ({seo.stationNameHi}) Across India
          </h3>

          <div className="space-y-2.5 text-[11.5px] sm:text-xs leading-relaxed opacity-80">
            <p>
              <strong className="font-semibold" style={{ color: palette.textPrimary }}>
                Common Names, Phonetic Spellings &amp; Typo Variations:{' '}
              </strong>
              <span style={{ color: palette.textMuted }}>
                {seo.phoneticAndTypoVariants.join(' · ')}
              </span>
            </p>

            <p>
              <strong className="font-semibold" style={{ color: palette.textPrimary }}>
                Popular English Search Queries:{' '}
              </strong>
              <span style={{ color: palette.textMuted }}>
                {seo.popularSearchQueriesEn.join(' · ')}
              </span>
            </p>

            <p lang="hi">
              <strong className="font-semibold" style={{ color: palette.textPrimary }}>
                लोकप्रिय हिंदी सर्च कीवर्ड्स:{' '}
              </strong>
              <span style={{ color: palette.textMuted }}>
                {seo.popularSearchQueriesHi.join(' · ')}
              </span>
            </p>

            <p>
              <strong className="font-semibold" style={{ color: palette.textPrimary }}>
                Hinglish &amp; Regional Voice Queries:{' '}
              </strong>
              <span style={{ color: palette.textMuted }}>
                {seo.popularSearchQueriesHinglish.join(' · ')}
              </span>
            </p>
          </div>
        </div>

        {/* Station Frequently Asked Questions (Bilingual English + Hindi) */}
        {seo.faqs.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-white/10">
            <div
              className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-75"
              style={{ color: palette.accent }}
            >
              04 · FREQUENTLY ASKED QUESTIONS · अक्सर पूछे जाने वाले सवाल
            </div>

            <div className="space-y-4">
              {seo.faqs.map((faq, idx) => (
                <div key={idx} className="space-y-1.5">
                  <h4 className="text-xs sm:text-sm font-semibold leading-snug">
                    Q: {faq.questionEn} / <span lang="hi">{faq.questionHi}</span>
                  </h4>
                  <p className="text-xs sm:text-[13px] leading-relaxed opacity-80">
                    {faq.answerEn}
                  </p>
                  <p
                    lang="hi"
                    className="text-xs sm:text-[13px] leading-relaxed opacity-75"
                    style={{ color: palette.textMuted }}
                  >
                    {faq.answerHi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Internal Cross-Links to All Soniclet Radio Stations & Platform Pages */}
        <nav
          aria-label="Explore all Soniclet radio stations"
          className="space-y-3 pt-4 border-t border-white/10"
        >
          <div
            className="text-[10px] font-mono-tabular uppercase tracking-[0.16em] opacity-75"
            style={{ color: palette.accent }}
          >
            05 · EXPLORE ALL SONICLET RADIO STATIONS · सभी रेडियो स्टेशन
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs leading-relaxed">
            {activeStations.map((st, idx) => {
              const isCurrent = st.id === theme.id;
              return (
                <span key={st.id} className="inline-flex items-center gap-3">
                  {idx > 0 && (
                    <span aria-hidden="true" className="opacity-35">
                      ·
                    </span>
                  )}
                  <a
                    href={`/${st.slug || st.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      if (!isCurrent) {
                        onSelectTheme(st.id);
                      }
                    }}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`hover:underline underline-offset-4 transition-opacity ${
                      isCurrent ? 'font-semibold opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ color: isCurrent ? palette.accent : palette.textPrimary }}
                  >
                    {st.name}
                    {st.hindiTitle ? ` (${st.hindiTitle})` : ''}
                  </a>
                </span>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pt-1 opacity-70"
            style={{ color: palette.textMuted }}
          >
            <span>Soniclet Platform Pages:</span>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('about');
              }}
              className="hover:underline underline-offset-2"
            >
              About Soniclet
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('contact');
              }}
              className="hover:underline underline-offset-2"
            >
              Contact &amp; Requests
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('privacy-policy');
              }}
              className="hover:underline underline-offset-2"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateStatic('terms');
              }}
              className="hover:underline underline-offset-2"
            >
              Terms of Service
            </a>
          </div>
        </nav>
      </article>
    </section>
  );
}
