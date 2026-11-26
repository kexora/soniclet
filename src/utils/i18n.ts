import type { MoodTag, ThemeConfig, ThemeId } from '../types/radio';

export type UiLocale = 'en' | 'hi';

export const UI_LOCALE_STORAGE_KEY = 'soniclet-ui-locale-v1';

export function loadUiLocale(): UiLocale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(UI_LOCALE_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function saveUiLocale(locale: UiLocale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore quota errors
  }
}

export interface UiStrings {
  listeningLabel: (count: number) => string;
  liveListenersTitle: (themeName: string, count: number) => string;
  changeTheme: string;
  selectRadioTheme: string;
  languagePrefix: string;
  moodPrefix: string;
  all: string;
  allVibes: string;
  onlyLabel: (lang: string) => string;
  onlyTooltip: (themeName: string, lang: string) => string;
  languagesIn: (themeName: string) => string;
  allLanguages: string;
  tracksCount: (count: number) => string;
  songsCount: (count: number) => string;
  playCompletePlaylist: (themeName: string) => string;
  inTheme: (themeName: string) => string;
  switchStationByMood: string;
  filterByLanguageAria: string;
  selectMoodAria: string;
  moodSelectorAria: string;
  websiteLanguageAria: string;
  noTracksLoaded: string;
  previousSong: string;
  playRadio: string;
  pauseRadio: string;
  nextSong: string;
  mute: string;
  unmute: string;
  volume: string;
  seekTrack: string;
  musicPlayerRegion: string;
  playSfxAria: (label: string) => string;
  bannerAllLanguages: (themeName: string) => string;
  bannerFilteredLanguage: (themeName: string, lang: string) => string;
  bannerAllMoods: (themeName: string) => string;
  bannerSwitchedMoodTheme: (themeName: string, moodLabel: string) => string;
  bannerTunedMood: (themeName: string, moodLabel: string) => string;
  bannerAutoSwitched: (themeName: string, reason: string) => string;
  bannerBoostedTheme: (themeName: string) => string;
  siteBrand: string;
  companyName: string;
  poweredByLabel: string;
  rainOffPrimary: string;
  rainOffSecondary: string;
  rainOnPrimary: string;
  rainOnSecondary: string;
  rainToggleAria: (enabled: boolean) => string;
  shareStation: string;
  shareAria: string;
  shareCopiedBanner: (themeName: string) => string;
  shareSharedBanner: (themeName: string) => string;
  bufferingLabel: string;
  networkOfflineTitle: string;
  networkOfflineSubtitle: string;
  networkSlowTitle: string;
  networkSlowSubtitle: string;
  networkBackOnlineTitle: string;
  networkBackOnlineSubtitle: string;
  retryConnection: string;
  dismissNotification: string;
}

const EN_STRINGS: UiStrings = {
  listeningLabel: () => 'listening',
  liveListenersTitle: (themeName, count) =>
    `${count} ${count === 1 ? 'person' : 'people'} listening live on ${themeName}`,
  changeTheme: 'Change Theme',
  selectRadioTheme: 'Select radio theme',
  languagePrefix: 'Language',
  moodPrefix: 'Mood',
  all: 'All',
  allVibes: 'All Vibes',
  onlyLabel: (lang) => `Language: ${lang} Only`,
  onlyTooltip: (themeName, lang) =>
    `${themeName} only has ${lang} songs right now.`,
  languagesIn: (themeName) => `Languages in ${themeName}`,
  allLanguages: 'All Languages',
  tracksCount: (count) => `${count} ${count === 1 ? 'track' : 'tracks'}`,
  songsCount: (count) => `${count} ${count === 1 ? 'song' : 'songs'}`,
  playCompletePlaylist: (themeName) => `Play complete ${themeName} playlist`,
  inTheme: (themeName) => `In ${themeName}`,
  switchStationByMood: 'Switch Station by Mood',
  filterByLanguageAria: 'Filter songs by language',
  selectMoodAria: 'Select mood dynamically',
  moodSelectorAria: 'Dynamic mood selector',
  websiteLanguageAria: 'Switch website language between English and Hindi',
  noTracksLoaded: 'No tracks loaded',
  previousSong: 'Previous song',
  playRadio: 'Play radio',
  pauseRadio: 'Pause radio',
  nextSong: 'Next song',
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  seekTrack: 'Seek track position',
  musicPlayerRegion: 'Music player',
  playSfxAria: (label) => `Play ${label} sound effect`,
  bannerAllLanguages: (themeName) => `Showing all languages in ${themeName}`,
  bannerFilteredLanguage: (themeName, lang) => `${themeName} filtered to ${lang} songs`,
  bannerAllMoods: (themeName) => `Playing all moods in ${themeName}`,
  bannerSwitchedMoodTheme: (themeName, moodLabel) =>
    `Switched to ${themeName} for ${moodLabel} mood`,
  bannerTunedMood: (themeName, moodLabel) => `${themeName} tuned to ${moodLabel} songs`,
  bannerAutoSwitched: (themeName, reason) => `Auto-switched to ${themeName} — ${reason}`,
  bannerBoostedTheme: (themeName) => `Boosted ${themeName} preference`,
  siteBrand: 'Soniclet',
  companyName: 'Kexora',
  poweredByLabel: 'by Kexora',
  rainOffPrimary: 'Rain?',
  rainOffSecondary: 'MONSOON VIBE',
  rainOnPrimary: 'Music Only',
  rainOnSecondary: 'RAIN ACTIVE',
  rainToggleAria: (enabled) =>
    enabled ? 'Turn off rain, clouds and lightning ambience' : 'Turn on gentle rain, clouds and lightning ambience',
  shareStation: 'Share',
  shareAria: 'Share this radio station with details',
  shareCopiedBanner: (themeName) => `${themeName} share link & details copied`,
  shareSharedBanner: (themeName) => `Shared ${themeName} station`,
  bufferingLabel: 'Buffering audio…',
  networkOfflineTitle: 'Offline',
  networkOfflineSubtitle: 'No internet connection. Waiting to reconnect…',
  networkSlowTitle: 'Connection Slow',
  networkSlowSubtitle: 'Weak network detected. Stream may buffer briefly.',
  networkBackOnlineTitle: 'Back Online',
  networkBackOnlineSubtitle: 'Connection restored.',
  retryConnection: 'Retry',
  dismissNotification: 'Dismiss',
};

const HI_STRINGS: UiStrings = {
  listeningLabel: () => 'सुन रहे हैं',
  liveListenersTitle: (themeName, count) =>
    `${themeName} पर अभी ${count} लोग लाइव सुन रहे हैं`,
  changeTheme: 'थीम बदलें',
  selectRadioTheme: 'रेडियो थीम चुनें',
  languagePrefix: 'भाषा',
  moodPrefix: 'मूड',
  all: 'सभी',
  allVibes: 'सभी वाइब्स',
  onlyLabel: (lang) => `भाषा: केवल ${lang}`,
  onlyTooltip: (themeName, lang) =>
    `${themeName} में अभी केवल ${lang} गाने उपलब्ध हैं।`,
  languagesIn: (themeName) => `${themeName} की भाषाएं`,
  allLanguages: 'सभी भाषाएं',
  tracksCount: (count) => `${count} गाने`,
  songsCount: (count) => `${count} गाने`,
  playCompletePlaylist: (themeName) => `${themeName} की पूरी प्लेलिस्ट चलाएं`,
  inTheme: (themeName) => `${themeName} में`,
  switchStationByMood: 'मूड के अनुसार स्टेशन बदलें',
  filterByLanguageAria: 'भाषा के अनुसार गाने चुनें',
  selectMoodAria: 'मूड चुनें',
  moodSelectorAria: 'डायनामिक मूड चयन',
  websiteLanguageAria: 'वेबसाइट की भाषा हिंदी और अंग्रेज़ी में बदलें',
  noTracksLoaded: 'कोई गाना लोड नहीं है',
  previousSong: 'पिछला गाना',
  playRadio: 'रेडियो चलाएं',
  pauseRadio: 'रेडियो रोकें',
  nextSong: 'अगला गाना',
  mute: 'म्यूट करें',
  unmute: 'अनम्यूट करें',
  volume: 'वॉल्यूम',
  seekTrack: 'गाने की समयरेखा बदलें',
  musicPlayerRegion: 'म्यूज़िक प्लेयर',
  playSfxAria: (label) => `${label} साउंड इफेक्ट चलाएं`,
  bannerAllLanguages: (themeName) => `${themeName} में सभी भाषाओं के गाने चल रहे हैं`,
  bannerFilteredLanguage: (themeName, lang) => `${themeName} में ${lang} गाने चुने गए`,
  bannerAllMoods: (themeName) => `${themeName} में सभी मूड चल रहे हैं`,
  bannerSwitchedMoodTheme: (themeName, moodLabel) =>
    `${moodLabel} मूड के लिए ${themeName} शुरू किया गया`,
  bannerTunedMood: (themeName, moodLabel) => `${themeName} अब ${moodLabel} मूड पर सेट है`,
  bannerAutoSwitched: (themeName, reason) => `ऑटो-स्विच: ${themeName} — ${reason}`,
  bannerBoostedTheme: (themeName) => `${themeName} की प्राथमिकता बढ़ाई गई`,
  siteBrand: 'सॉनिकलेट',
  companyName: 'केक्सोरा',
  poweredByLabel: 'केक्सोरा द्वारा',
  rainOffPrimary: 'बारिश?',
  rainOffSecondary: 'मानसून वाइब',
  rainOnPrimary: 'सिर्फ़ गाने',
  rainOnSecondary: 'बारिश चालू',
  rainToggleAria: (enabled) =>
    enabled ? 'बारिश, बादल और बिजली का इफ़ेक्ट बंद करें' : 'हल्की बारिश, बादल और बिजली का इफ़ेक्ट चालू करें',
  shareStation: 'शेयर',
  shareAria: 'इस रेडियो स्टेशन को जानकारी के साथ शेयर करें',
  shareCopiedBanner: (themeName) => `${themeName} का लिंक और विवरण कॉपी हो गया`,
  shareSharedBanner: (themeName) => `${themeName} स्टेशन शेयर किया गया`,
  bufferingLabel: 'ऑडियो बफ़र हो रहा है…',
  networkOfflineTitle: 'ऑफ़लाइन',
  networkOfflineSubtitle: 'इंटरनेट कनेक्शन नहीं है। पुनः जुड़ने की प्रतीक्षा है…',
  networkSlowTitle: 'कनेक्शन धीमा है',
  networkSlowSubtitle: 'नेटवर्क धीमा है। ऑडियो थोड़ी देर बफ़र हो सकता है।',
  networkBackOnlineTitle: 'वापस ऑनलाइन',
  networkBackOnlineSubtitle: 'कनेक्शन फिर से जुड़ गया है।',
  retryConnection: 'पुनः प्रयास',
  dismissNotification: 'बंद करें',
};

export function getUiStrings(locale: UiLocale): UiStrings {
  return locale === 'hi' ? HI_STRINGS : EN_STRINGS;
}

const LANGUAGE_HI_MAP: Record<string, string> = {
  hindi: 'हिंदी',
  punjabi: 'पंजाबी',
  bhojpuri: 'भोजपुरी',
  haryanvi: 'हरियाणवी',
  english: 'अंग्रेज़ी',
  tamil: 'तमिल',
  telugu: 'तेलुगु',
  marathi: 'मराठी',
};

export function localizeLanguageName(language: string, locale: UiLocale): string {
  if (locale !== 'hi') return language;
  return LANGUAGE_HI_MAP[language.trim().toLowerCase()] ?? language;
}

const MOOD_HI_LABELS: Record<MoodTag, { label: string; subtitle: string }> = {
  happy: { label: 'खुश', subtitle: 'खुशनुमा और मज़ेदार गाने' },
  romantic: { label: 'रोमांटिक', subtitle: 'प्यार भरे और दिल को छूने वाले नग़मे' },
  sad: { label: 'उदास', subtitle: 'भावुक और दिल को छू जाने वाले गाने' },
  breakup: { label: 'ब्रेकअप', subtitle: 'टूटे दिल और जुदाई के दर्द भरे गाने' },
  party: { label: 'पार्टी', subtitle: 'डांस फ्लोर और पार्टी के धमाकेदार गाने' },
  relaxed: { label: 'सुकून', subtitle: 'शांति, आराम और सुकून भरे गाने' },
  energetic: { label: 'जोश', subtitle: 'फुल जोश, एनर्जी और तेज़ बीट्स' },
  flirty: { label: 'मस्ती', subtitle: 'शरारत, छेड़छाड़ और फुल मस्ती' },
};

const MOOD_EN_LABELS: Record<MoodTag, { label: string; subtitle: string }> = {
  happy: { label: 'Happy', subtitle: 'Feel-good smiles & upbeat joy' },
  romantic: { label: 'Romantic', subtitle: 'Love ballads & heartfelt melodies' },
  sad: { label: 'Sad', subtitle: 'Emotional & soul-stirring songs' },
  breakup: { label: 'Breakup', subtitle: 'Heartbreak & letting go anthems' },
  party: { label: 'Party', subtitle: 'Dance floor bangers & dholak hits' },
  relaxed: { label: 'Relaxed', subtitle: 'Calm, peaceful & easy listening' },
  energetic: { label: 'Energetic', subtitle: 'High-voltage pump & unstoppable beats' },
  flirty: { label: 'Flirty & Fun', subtitle: 'Playful teasing & cheeky charm' },
};

export function getLocalizedMood(
  mood: MoodTag,
  locale: UiLocale,
): { label: string; subtitle: string } {
  return locale === 'hi' ? MOOD_HI_LABELS[mood] : MOOD_EN_LABELS[mood];
}

const THEME_EN_COPY: Record<
  ThemeId,
  {
    heroTitle: string;
    dropdownSubtitle: string;
    sfxPrimaryLabel: string;
    sfxSecondaryLabel: string;
  }
> = {
  'deluxe-salon': {
    heroTitle: 'DELUXE SALON',
    dropdownSubtitle: 'Trim, Fade & 90s Romance',
    sfxPrimaryLabel: 'Snip & Spray',
    sfxSecondaryLabel: 'SALON SOUND FX',
  },
  'bus-driver': {
    heroTitle: 'BUS DRIVER',
    dropdownSubtitle: 'All Night Long On NH 48',
    sfxPrimaryLabel: 'Horn OK Please',
    sfxSecondaryLabel: 'HONK HIGHWAY HORN',
  },
  'bhojpuri-bangers': {
    heroTitle: 'BHOJPURI BANGERS',
    dropdownSubtitle: 'Stage & Tractor Anthems',
    sfxPrimaryLabel: 'Dholak Drop',
    sfxSecondaryLabel: 'PLAY STAGE BEAT',
  },
  'bartan-time': {
    heroTitle: 'BARTAN TIME',
    dropdownSubtitle: 'Chai, Cooker & Classic Hits',
    sfxPrimaryLabel: 'Pressure Whistle',
    sfxSecondaryLabel: 'KITCHEN SOUND FX',
  },
  'raju-mistri': {
    heroTitle: 'RAJU MISTRI',
    dropdownSubtitle: 'Cement, Chai & Desi Beats',
    sfxPrimaryLabel: 'Hammer Tap',
    sfxSecondaryLabel: 'SITE SOUND FX',
  },
  'papa-ke-gaane': {
    heroTitle: 'PAPA KE GAANE',
    dropdownSubtitle: 'Kishore, Rafi & Golden Era',
    sfxPrimaryLabel: 'Radio Tuning',
    sfxSecondaryLabel: 'VINTAGE DIAL SFX',
  },
  'corporate-majdoor': {
    heroTitle: 'CORPORATE MAJDOOR',
    dropdownSubtitle: 'Late Night Slack & Lo-Fi',
    sfxPrimaryLabel: 'Slack Ping',
    sfxSecondaryLabel: 'MEETING ALERT SFX',
  },
};

const THEME_HI_COPY: Record<
  ThemeId,
  { topKicker: string; subKicker: string; sfxSubLabel: string }
> = {
  'deluxe-salon': {
    topKicker: 'चेयर नं. 04 • एसी वेटिंग',
    subKicker: 'ट्रिम, फ़ेड और 90s रोमांस',
    sfxSubLabel: 'कैंची और स्प्रे',
  },
  'bus-driver': {
    topKicker: '97 मुंबई से दिल्ली • नॉन-स्टॉप',
    subKicker: 'एनएच 48 पर पूरी रात',
    sfxSubLabel: 'हाईवे हॉर्न बजाएं',
  },
  'bhojpuri-bangers': {
    topKicker: 'पटना से गोरखपुर • फुल बेस',
    subKicker: 'स्टेज और ट्रैक्टर एंथम',
    sfxSubLabel: 'ढोलक धमाका',
  },
  'bartan-time': {
    topKicker: 'सुबह 8 बजे • किचन एक्सप्रेस',
    subKicker: 'चाय, कुकर और क्लासिक हिट्स',
    sfxSubLabel: 'प्रेशर कुकर सीटी',
  },
  'raju-mistri': {
    topKicker: 'साइट नं. 12 • लिंटर डे',
    subKicker: 'सीमेंट, चाय और देसी बीट्स',
    sfxSubLabel: 'हथौड़ी की थाप',
  },
  'papa-ke-gaane': {
    topKicker: 'रविवार सुबह 7 बजे • विंटेज टेप',
    subKicker: 'किशोर, रफ़ी और सुनहरा दौर',
    sfxSubLabel: 'रेडियो ट्यूनिंग',
  },
  'corporate-majdoor': {
    topKicker: 'स्प्रिंट 42 • डेडलाइन नाइट',
    subKicker: 'लेट नाइट स्लैक और लो-फाई',
    sfxSubLabel: 'मीटिंग पिंग',
  },
};

export function getLocalizedThemeCopy(theme: ThemeConfig, locale: UiLocale) {
  if (locale === 'hi') {
    const hi = THEME_HI_COPY[theme.id as keyof typeof THEME_HI_COPY];
    return {
      displayName: theme.hindiTitle || theme.name,
      heroTitle: theme.hindiTitle || theme.name,
      dropdownSubtitle: hi?.subKicker ?? theme.subKicker ?? '',
      topKicker: hi?.topKicker ?? theme.topKicker ?? '',
      subKicker: hi?.subKicker ?? theme.subKicker ?? '',
      sfxPrimaryLabel: theme.sfxHindiLabel || theme.sfxEnglishLabel,
      sfxSecondaryLabel: hi?.sfxSubLabel ?? 'साउंड इफेक्ट',
      playlistSourceDefault: `${theme.hindiTitle || theme.name} वाईटी म्यूज़िक`,
    };
  }
  const en = THEME_EN_COPY[theme.id as keyof typeof THEME_EN_COPY];
  return {
    displayName: theme.name,
    heroTitle: en?.heroTitle ?? theme.name.toUpperCase(),
    dropdownSubtitle: en?.dropdownSubtitle ?? theme.subKicker ?? '',
    topKicker: theme.topKicker,
    subKicker: theme.subKicker,
    sfxPrimaryLabel: en?.sfxPrimaryLabel ?? theme.sfxEnglishLabel,
    sfxSecondaryLabel: en?.sfxSecondaryLabel ?? 'STATION SOUND FX',
    playlistSourceDefault: `${theme.name} YT Music`,
  };
}
