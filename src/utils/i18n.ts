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
  'salon-and-chill': {
    heroTitle: 'SALON & CHILL',
    dropdownSubtitle: 'Smooth, Relaxing & Crowd-Pleasing',
    sfxPrimaryLabel: 'Snip & Spray',
    sfxSecondaryLabel: 'SALON SOUND FX',
  },
  'bus-and-safar': {
    heroTitle: 'BUS & SAFAR',
    dropdownSubtitle: 'Upbeat Sing-Alongs for Journeys',
    sfxPrimaryLabel: 'Horn OK Please',
    sfxSecondaryLabel: 'SAFAR HORN FX',
  },
  'truck-and-highway': {
    heroTitle: 'TRUCK & HIGHWAY',
    dropdownSubtitle: 'Strong-Beat Desi Highway Grooves',
    sfxPrimaryLabel: 'Highway Horn',
    sfxSecondaryLabel: 'NH-48 HORN FX',
  },
  'shaadi-and-baraat': {
    heroTitle: 'SHAADI & BARAAT',
    dropdownSubtitle: 'Dhol, Dance & Festive Celebration',
    sfxPrimaryLabel: 'Dholak Beat',
    sfxSecondaryLabel: 'BARAAT SOUND FX',
  },
  'party-and-dance': {
    heroTitle: 'PARTY & DANCE',
    dropdownSubtitle: 'Fast-Beat Dance Floor Anthems',
    sfxPrimaryLabel: 'Party Whistle',
    sfxSecondaryLabel: 'DANCE FLOOR FX',
  },
  'heartbreak-and-dard': {
    heroTitle: 'HEARTBREAK & DARD',
    dropdownSubtitle: 'Emotional, Sad & Judai Tracks',
    sfxPrimaryLabel: 'Night Static',
    sfxSecondaryLabel: 'MIDNIGHT DIAL FX',
  },
  'pyaar-and-romance': {
    heroTitle: 'PYAAR & ROMANCE',
    dropdownSubtitle: 'Soulful Romantic Melodies',
    sfxPrimaryLabel: 'Velvet Tune',
    sfxSecondaryLabel: 'ROMANCE DIAL FX',
  },
  '90s-and-purane-hits': {
    heroTitle: '90S & PURANE HITS',
    dropdownSubtitle: 'Evergreen 90s & Classic Old Hits',
    sfxPrimaryLabel: 'Tape Static',
    sfxSecondaryLabel: 'VINTAGE DIAL FX',
  },
  'gym-and-josh': {
    heroTitle: 'GYM & JOSH',
    dropdownSubtitle: 'High-Energy Workout Anthems',
    sfxPrimaryLabel: 'Power Drop',
    sfxSecondaryLabel: 'WORKOUT BEAT FX',
  },
  'desi-and-bhojpuri-tadka': {
    heroTitle: 'DESI & BHOJPURI TADKA',
    dropdownSubtitle: 'Vibrant Bhojpuri & Desi Masala',
    sfxPrimaryLabel: 'Desi Dholak',
    sfxSecondaryLabel: 'STAGE DHOLAK FX',
  },
};

const THEME_HI_COPY: Record<
  ThemeId,
  { topKicker: string; subKicker: string; sfxSubLabel: string }
> = {
  'salon-and-chill': {
    topKicker: 'चेयर नं. 04 • एसी लाउंज',
    subKicker: 'स्मूद, सुकून और सदाबहार गाने',
    sfxSubLabel: 'कैंची और स्प्रे',
  },
  'bus-and-safar': {
    topKicker: 'विंडो सीट • नॉन-स्टॉप सफ़र',
    subKicker: 'बस, ट्रेन और कार सफ़र के गाने',
    sfxSubLabel: 'सफ़र हॉर्न बजाएं',
  },
  'truck-and-highway': {
    topKicker: 'एनएच-48 नाइट एक्सप्रेस • फुल बीम',
    subKicker: 'हाईवे के लिए दमदार देसी बीट्स',
    sfxSubLabel: 'हाईवे हॉर्न',
  },
  'shaadi-and-baraat': {
    topKicker: 'बैंड बाजा • संगीत डांस फ्लोर',
    subKicker: 'ढोल, डांस और शादी के धमाकेदार गाने',
    sfxSubLabel: 'बारात ढोलक बीट',
  },
  'party-and-dance': {
    topKicker: 'फुल बेस • सैटरडे नाइट पार्टी',
    subKicker: 'तेज़ बीट्स और डांस फ्लोर हिट्स',
    sfxSubLabel: 'पार्टी सीटी बजाएं',
  },
  'heartbreak-and-dard': {
    topKicker: 'रात 2 बजे की बारिश • खामोश कमरा',
    subKicker: 'भावुक, उदास और जुदाई के नग़मे',
    sfxSubLabel: 'रात की रेडियो ट्यून',
  },
  'pyaar-and-romance': {
    topKicker: 'चांदनी बालकनी • सुरीला माहौल',
    subKicker: 'दिल को छू लेने वाले रोमांटिक गाने',
    sfxSubLabel: 'रोमांटिक ट्यूनिंग',
  },
  '90s-and-purane-hits': {
    topKicker: 'रविवार कैसेट • सुनहरा दौर',
    subKicker: 'सदाबहार 90s और पुराने क्लासिक हिट्स',
    sfxSubLabel: 'कैसेट रेडियो ट्यून',
  },
  'gym-and-josh': {
    topKicker: 'हेवी सेट • फुल जोश',
    subKicker: 'जिम और वर्कआउट के लिए हाई-एनर्जी गाने',
    sfxSubLabel: 'दमदार वर्कआउट बीट',
  },
  'desi-and-bhojpuri-tadka': {
    topKicker: 'यूपी और बिहार • फुल ढोलक बेस',
    subKicker: 'देसी मसाला और भोजपुरी स्टेज हिट्स',
    sfxSubLabel: 'देसी ढोलक धमाका',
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
