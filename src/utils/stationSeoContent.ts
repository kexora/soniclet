export interface StationSeoInput {
  id: string;
  slug?: string;
  name: string;
  hindiTitle?: string;
  subKicker?: string;
  description?: string;
  sfxLabel?: string;
}

export interface StationSeoFaqItem {
  questionEn: string;
  answerEn: string;
  questionHi: string;
  answerHi: string;
}

export interface StationSeoGuideSection {
  id: string;
  kickerEn: string;
  kickerHi: string;
  headingEn: string;
  headingHi: string;
  paragraphsEn: string[];
  paragraphsHi: string[];
  hinglishSummary: string;
}

export interface StationSeoContent {
  themeId: string;
  slug: string;
  stationNameEn: string;
  stationNameHi: string;
  heroTitleEn: string;
  heroTitleHi: string;
  leadSummaryEn: string;
  leadSummaryHi: string;
  hinglishIntro: string;
  eraAndVibeLineEn: string;
  eraAndVibeLineHi: string;
  signatureArtists: string[];
  popularSearchQueriesEn: string[];
  popularSearchQueriesHi: string[];
  popularSearchQueriesHinglish: string[];
  phoneticAndTypoVariants: string[];
  sections: StationSeoGuideSection[];
  faqs: StationSeoFaqItem[];
  metaKeywords: string;
}

interface PresetStationSeoSpec {
  stationNameHi: string;
  heroTitleEn: string;
  heroTitleHi: string;
  leadSummaryEn: string;
  leadSummaryHi: string;
  hinglishIntro: string;
  eraAndVibeLineEn: string;
  eraAndVibeLineHi: string;
  signatureArtists: string[];
  popularSearchQueriesEn: string[];
  popularSearchQueriesHi: string[];
  popularSearchQueriesHinglish: string[];
  phoneticAndTypoVariants: string[];
  sections: StationSeoGuideSection[];
  faqs: StationSeoFaqItem[];
}

const PRESET_STATION_SEO: Record<string, PresetStationSeoSpec> = {
  'salon-and-chill': {
    stationNameHi: 'सैलून एंड चिल (Salon & Chill)',
    heroTitleEn: 'Salon & Chill Radio — Smooth, Pleasant & Crowd-Pleasing Hindi Classics',
    heroTitleHi: 'सैलून एंड चिल रेडियो — सैलून, आराम और सुकून के लिए सदाबहार हिंदी गाने',
    leadSummaryEn:
      'Welcome to Salon & Chill Radio on Soniclet by Kexora — smooth, pleasant, crowd-pleasing Hindi and acoustic tracks crafted for relaxed salon hours and effortless unwinding without login or ads.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के सैलून एंड चिल रेडियो में आपका स्वागत है। यहाँ सैलून, आराम और सुकून भरे पलों के लिए कुमार सानू, अलका याग्निक, उदित नारायण और अरिजीत सिंह के सदाबहार व मधुर गाने नॉन-स्टॉप चलते हैं।',
    hinglishIntro:
      'Salon & Chill Radio par suniye smooth, pleasant aur relaxed Hindi melodies — haircut salon, shop waiting lounge ya shaam ko chill karne ke liye best radio.',
    eraAndVibeLineEn: 'Smooth Acoustic & 90s Classics · Relaxed Salon Lounge · Relaxed, Romantic & Happy Moods',
    eraAndVibeLineHi: 'सैलून लाउंज वाइब · सुकून, रोमांटिक और खुशनुमा हिंदी गाने · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Kumar Sanu (कुमार सानू)', 'Alka Yagnik (अलका याग्निक)', 'Udit Narayan (उदित नारायण)', 'Shreya Ghoshal (श्रेया घोषाल)', 'Arijit Singh (अरिजीत सिंह)'],
    popularSearchQueriesEn: [
      'Salon and Chill online radio',
      'Indian hair cutting salon smooth Hindi songs radio',
      'crowd pleasing relaxing Bollywood classics live',
    ],
    popularSearchQueriesHi: [
      'सैलून एंड चिल रेडियो ऑनलाइन',
      'हेयर कटिंग सैलून के सुकून भरे हिंदी गाने',
    ],
    popularSearchQueriesHinglish: [
      'salon chill radio ke gaane online',
      'salon waiting lounge evergreen Hindi songs',
    ],
    phoneticAndTypoVariants: [
      'Salon and Chill',
      'Salon & Chill',
      'Saloon and Chill',
      'Salon Chill Radio',
      'Hair Salon Hindi Radio',
      'सैलून एंड चिल',
      'सैलून रेडियो',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & LOUNGE VIBE',
        kickerHi: '01 · सैलून एंड चिल स्टेशन परिचय',
        headingEn: 'Smooth, Crowd-Pleasing Melodies for Every Room',
        headingHi: 'सैलून और आराम के लिए हर किसी को पसंद आने वाले सुरीले गाने',
        paragraphsEn: [
          'Salon & Chill pairs pleasant, melodic Bollywood favorites with interactive Snip & Spray sound effects and optional monsoon rain ambience so every listener stays relaxed.',
        ],
        paragraphsHi: [
          'सैलून एंड चिल रेडियो हर उम्र के श्रोताओं के लिए सुकून और मधुर संगीत का बेहतरीन संगम लेकर आता है।',
        ],
        hinglishSummary: 'Relaxed, Romantic aur Happy moods ke saath Salon & Chill bina ruke chalta hai.',
      },
    ],
    faqs: [
      {
        questionEn: 'What songs play on Salon & Chill Radio?',
        answerEn: 'Smooth, pleasant, and crowd-pleasing Hindi romantic and relaxed favorites curated for salon and chill listening.',
        questionHi: 'सैलून एंड चिल रेडियो पर कैसे गाने बजते हैं?',
        answerHi: 'इस स्टेशन पर सैलून और सुकून के माहौल के लिए मधुर, रोमांटिक और सदाबहार हिंदी गाने बजते हैं।',
      },
    ],
  },

  'bus-and-safar': {
    stationNameHi: 'बस एंड सफर (Bus & Safar)',
    heroTitleEn: 'Bus & Safar Radio — Lively, Sing-Along & Upbeat Journey Songs',
    heroTitleHi: 'बस एंड सफर रेडियो — बस, ट्रेन और कार यात्रा के लिए मज़ेदार सफ़र के गाने',
    leadSummaryEn:
      'Hit the road with Bus & Safar Radio on Soniclet by Kexora — lively, sing-along, and upbeat Indian travel tracks made for bus, train, and car journeys.',
    leadSummaryHi:
      'सॉनिकलेट के बस एंड सफर रेडियो के साथ अपनी हर बस, ट्रेन और कार यात्रा को सुरीला बनाएं। यहाँ सफ़र के दौरान गुनगुनाने वाले मज़ेदार और जोश भरे हिंदी गाने लगातार चलते हैं।',
    hinglishIntro:
      'Bus & Safar Radio par suniye train, bus aur road trip safar ke upbeat sing-along Hindi songs.',
    eraAndVibeLineEn: 'Window Seat Vibes · Lively Journey Anthems · Happy, Party & Romantic Moods',
    eraAndVibeLineHi: 'विंडो सीट सफ़र · मज़ेदार और गुनगुनाने वाले यात्रा गीत · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Kishore Kumar (किशोर कुमार)', 'Udit Narayan (उदित नारायण)', 'Mohit Chauhan (मोहित चौहान)', 'Shankar-Ehsaan-Loy'],
    popularSearchQueriesEn: ['Bus and Safar online radio', 'Indian train and bus travel Hindi songs'],
    popularSearchQueriesHi: ['बस एंड सफर रेडियो', 'सफ़र और यात्रा वाले हिंदी गाने'],
    popularSearchQueriesHinglish: ['bus safar ke gaane online', 'road trip Hindi sing along songs'],
    phoneticAndTypoVariants: [
      'Bus and Safar',
      'Bus & Safar',
      'Bus Safar Radio',
      'Safar Hindi Songs',
      'Train Journey Songs Radio',
      'बस एंड सफर',
      'सफर के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & JOURNEY SOUNDTRACK',
        kickerHi: '01 · बस एंड सफर परिचय',
        headingEn: 'The Soundtrack for Window-Seat Journeys Across India',
        headingHi: 'भारत के हर सफ़र के लिए सटीक म्यूज़िक साथी',
        paragraphsEn: [
          'Built for overnight coaches, scenic hill routes, and weekend family drives, Bus & Safar keeps spirits lifted with familiar sing-along classics.',
        ],
        paragraphsHi: [
          'चाहे बस की विंडो सीट हो या हाईवे की लॉन्ग ड्राइव, बस एंड सफर हर किलोमीटर को यादगार बना देता है।',
        ],
        hinglishSummary: 'Happy, Party aur Romantic moods ke saath apna safar nonstop enjoy karein.',
      },
    ],
    faqs: [
      {
        questionEn: 'What mood is Bus & Safar Radio best for?',
        answerEn: 'Bus & Safar is tuned for happy, party, and romantic travel moments on buses, trains, and car trips.',
        questionHi: 'बस एंड सफर रेडियो किस तरह की यात्रा के लिए है?',
        answerHi: 'यह बस, ट्रेन और कार के सफ़र में खुशमिजाज़ और गुनगुनाने वाले गानों के लिए बनाया गया है।',
      },
    ],
  },

  'truck-and-highway': {
    stationNameHi: 'ट्रक एंड हाईवे (Truck & Highway)',
    heroTitleEn: 'Truck & Highway Radio — Strong-Beat Desi, Bhojpuri, Punjabi & Hindi Road Tracks',
    heroTitleHi: 'ट्रक एंड हाईवे रेडियो — हाईवे और रोड ट्रैवल के लिए दमदार देसी, पंजाबी व भोजपुरी गाने',
    leadSummaryEn:
      'Power down the open highway with Truck & Highway Radio on Soniclet by Kexora — strong-beat desi, Bhojpuri, Punjabi, and Hindi tracks engineered for long-haul cruising and road travel.',
    leadSummaryHi:
      'सॉनिकलेट के ट्रक एंड हाईवे रेडियो पर सुनिए लंबे हाईवे सफ़र के लिए दमदार बीट्स वाले देसी, पंजाबी, भोजपुरी और हिंदी गाने।',
    hinglishIntro:
      'Truck & Highway Radio par suniye NH-48 aur highway travel ke strong-beat Punjabi, Bhojpuri aur Hindi tracks.',
    eraAndVibeLineEn: 'National Highway Beats · Punjabi, Bhojpuri & Desi Grooves · Energetic, Party & Flirty Moods',
    eraAndVibeLineHi: 'हाईवे फुल बीम · देसी, पंजाबी और भोजपुरी बीट्स · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Daler Mehndi (दलेर मेहंदी)', 'Diljit Dosanjh', 'Pawan Singh (पवन सिंह)', 'Yo Yo Honey Singh'],
    popularSearchQueriesEn: ['Truck and Highway online radio', 'desi highway bass songs stream'],
    popularSearchQueriesHi: ['ट्रक एंड हाईवे रेडियो', 'हाईवे और ट्रक ड्राइवर वाले गाने'],
    popularSearchQueriesHinglish: ['truck highway desi Punjabi Bhojpuri songs', 'NH 48 night highway songs radio'],
    phoneticAndTypoVariants: [
      'Truck and Highway',
      'Truck & Highway',
      'Truck Highway Radio',
      'Highway Bass Radio',
      'Desi Truck Songs',
      'ट्रक एंड हाईवे',
      'हाईवे के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & HIGHWAY ENERGY',
        kickerHi: '01 · ट्रक एंड हाईवे परिचय',
        headingEn: 'Strong-Beat Highway Anthems for Long Roads',
        headingHi: 'लंबे हाईवे सफ़र में जोश बनाए रखने वाले दमदार गाने',
        paragraphsEn: [
          'Combining heavy-bass Punjabi dhol grooves, Bhojpuri power tracks, and energetic Hindi hits, Truck & Highway delivers unstoppable road energy.',
        ],
        paragraphsHi: [
          'पंजाबी ढोल, भोजपुरी तड़का और दमदार हिंदी बीट्स के साथ यह स्टेशन रात के हाईवे पर पूरी एनर्जी बनाए रखता है।',
        ],
        hinglishSummary: 'Energetic, Party aur Flirty highway grooves bina kisi rukaawat ke chalte hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'What genres play on Truck & Highway Radio?',
        answerEn: 'Truck & Highway streams strong-beat desi, Bhojpuri, Punjabi, and Hindi songs tailored for highway driving and road trips.',
        questionHi: 'ट्रक एंड हाईवे रेडियो पर किस भाषा के गाने चलते हैं?',
        answerHi: 'यहाँ देसी, भोजपुरी, पंजाबी और हिंदी के दमदार बीट वाले गाने चलते हैं।',
      },
    ],
  },

  'shaadi-and-baraat': {
    stationNameHi: 'शादी एंड बारात (Shaadi & Baraat)',
    heroTitleEn: 'Shaadi & Baraat Radio — Dhol, Dance, Celebration & Festive Indian Wedding Hits',
    heroTitleHi: 'शादी एंड बारात रेडियो — ढोल, डांस, संगीत और भारतीय शादियों के जश्न भरे गाने',
    leadSummaryEn:
      'Celebrate every sangeet, haldi, and baraat procession with Shaadi & Baraat Radio on Soniclet by Kexora — packed with dhol beats, festive dance anthems, and timeless wedding hits.',
    leadSummaryHi:
      'सॉनिकलेट के शादी एंड बारात रेडियो के साथ हर बारात, संगीत और मेहंदी समारोह में चार चांद लगाएं। यहाँ ढोल, डांस और जश्न भरे सुपरहिट गाने नॉन-स्टॉप बजते हैं।',
    hinglishIntro:
      'Shaadi & Baraat Radio par bajaiye dhol, dance aur sangeet night ke best Indian wedding songs.',
    eraAndVibeLineEn: 'Band Baaja & Sangeet Floor · Dhol & Celebration Anthems · Party, Energetic & Happy Moods',
    eraAndVibeLineHi: 'बैंड बाजा बारात · ढोल और जश्न के गाने · नॉन-स्टॉप वेडिंग रेडियो',
    signatureArtists: ['Mika Singh (मीका सिंह)', 'Sukhwinder Singh (सुखविंदर सिंह)', 'Neha Kakkar (नेहा कक्कड़)', 'Badshah'],
    popularSearchQueriesEn: ['Shaadi and Baraat radio', 'Indian wedding sangeet dance songs stream'],
    popularSearchQueriesHi: ['शादी एंड बारात रेडियो', 'शादी और बारात के डीजे डांस गाने'],
    popularSearchQueriesHinglish: ['shaadi baraat dance songs radio', 'haldi sangeet non stop Bollywood songs'],
    phoneticAndTypoVariants: [
      'Shaadi and Baraat',
      'Shaadi & Baraat',
      'Shadi Barat Radio',
      'Indian Wedding Songs Radio',
      'Sangeet Dance Radio',
      'शादी एंड बारात',
      'शादी के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & CELEBRATION VIBE',
        kickerHi: '01 · शादी एंड बारात परिचय',
        headingEn: 'Non-Stop Dhol & Baraat Energy',
        headingHi: 'हर शादी और जश्न के लिए नॉन-स्टॉप ढोल और डांस संगीत',
        paragraphsEn: [
          'Whether it is a full baraat dance floor or a festive living-room celebration, Shaadi & Baraat delivers non-stop celebratory Bollywood and Punjabi hits.',
        ],
        paragraphsHi: [
          'संगीत नाइट से लेकर बारात की धूम तक, यह स्टेशन हर अवसर पर पार्टी का पूरा माहौल तैयार कर देता है।',
        ],
        hinglishSummary: 'Party, Energetic aur Happy moods ke saath Shaadi & Baraat hamesha live rehta hai.',
      },
    ],
    faqs: [
      {
        questionEn: 'What songs are played on Shaadi & Baraat Radio?',
        answerEn: 'Festive wedding tracks, dhol dance numbers, sangeet hits, and celebratory Bollywood and Punjabi songs.',
        questionHi: 'शादी एंड बारात रेडियो में कौन-से गाने शामिल हैं?',
        answerHi: 'इसमें ढोल, बारात डांस, संगीत और जश्न से जुड़े सुपरहिट बॉलीवुड और पंजाबी गाने शामिल हैं।',
      },
    ],
  },

  'party-and-dance': {
    stationNameHi: 'पार्टी एंड डांस (Party & Dance)',
    heroTitleEn: 'Party & Dance Radio — Fast-Beat Dance Floor & High-Energy Bollywood Party Hits',
    heroTitleHi: 'पार्टी एंड डांस रेडियो — तेज़ बीट्स, डांस फ्लोर और हाई-एनर्जी पार्टी सॉन्ग्स',
    leadSummaryEn:
      'Turn any room into a dance floor with Party & Dance Radio on Soniclet by Kexora — fast-beat Bollywood party bangers, retro disco hits, and high-energy dance floor tracks non-stop.',
    leadSummaryHi:
      'सॉनिकलेट के पार्टी एंड डांस रेडियो पर सुनिए डांस फ्लोर को हिला देने वाले तेज़ बीट और हाई-एनर्जी बॉलीवुड पार्टी सॉन्ग्स बिना किसी ब्रेक के।',
    hinglishIntro:
      'Party & Dance Radio par bajaiye fast-beat dance floor hits aur high-energy Bollywood party anthems.',
    eraAndVibeLineEn: 'Fast-Beat Dance Floor · Retro & Modern Club Hits · Party, Energetic & Happy Moods',
    eraAndVibeLineHi: 'डांस फ्लोर एनर्जी · तेज़ बीट्स और पार्टी सॉन्ग्स · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Udit Narayan', 'Sunidhi Chauhan', 'Badshah', 'Diljit Dosanjh', 'Anu Malik'],
    popularSearchQueriesEn: ['Party and Dance online radio', 'high energy Hindi dance floor songs live'],
    popularSearchQueriesHi: ['पार्टी एंड डांस रेडियो', 'बॉलीवुड डांस फ्लोर पार्टी गाने'],
    popularSearchQueriesHinglish: ['party dance Bollywood hits online', 'fast beat Hindi party songs radio'],
    phoneticAndTypoVariants: [
      'Party and Dance',
      'Party & Dance',
      'Party Dance Radio',
      'Bollywood Dance Floor Radio',
      '90s Dance Hits',
      'पार्टी एंड डांस',
      'पार्टी के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & DANCE FLOOR',
        kickerHi: '01 · पार्टी एंड डांस परिचय',
        headingEn: 'Fast-Beat Tracks Built for Non-Stop Parties',
        headingHi: 'हर पार्टी और सेलिब्रेशन के लिए लगातार बजने वाले डांस ट्रैक',
        paragraphsEn: [
          'From golden 90s dance numbers to fast-tempo party bangers, Party & Dance keeps momentum locked high with interactive Party Whistle sound effects.',
        ],
        paragraphsHi: [
          'पार्टी एंड डांस स्टेशन पर नब्बे के दशक के सुपरहिट डांस नंबर से लेकर नए पार्टी सॉन्ग्स तक लगातार बजते हैं।',
        ],
        hinglishSummary: 'Party, Energetic aur Happy moods filter karke nonstop dance playlist suniye.',
      },
    ],
    faqs: [
      {
        questionEn: 'Is Party & Dance Radio free for house parties and gatherings?',
        answerEn: 'Yes, it streams free without login and gives every listener a fresh shuffled party mix.',
        questionHi: 'क्या पार्टी एंड डांस रेडियो पूरी तरह मुफ़्त है?',
        answerHi: 'हाँ, बिना लॉगिन के यह स्टेशन पूरी तरह मुफ़्त और नॉन-स्टॉप चलता है।',
      },
    ],
  },

  'heartbreak-and-dard': {
    stationNameHi: 'हार्टब्रेक एंड दर्द (Heartbreak & Dard)',
    heroTitleEn: 'Heartbreak & Dard Radio — Emotional, Sad & Judai Hindi Songs',
    heroTitleHi: 'हार्टब्रेक एंड दर्द रेडियो — दिल को छू जाने वाले भावुक, सैड और जुदाई के गाने',
    leadSummaryEn:
      'Unwind late at night with Heartbreak & Dard Radio on Soniclet by Kexora — deeply emotional Hindi sad songs, breakup anthems, and timeless judai melodies.',
    leadSummaryHi:
      'सॉनिकलेट के हार्टब्रेक एंड दर्द रेडियो पर सुनिए तन्हा रातों और गहरी भावनाओं से जुड़े सैड सॉन्ग्स, जुदाई के नग़मे और दिल को छूने वाले दर्द भरे गीत।',
    hinglishIntro:
      'Heartbreak & Dard Radio par suniye emotional sad songs, breakup melodies aur judai ghazals monsoon rain ambience ke saath.',
    eraAndVibeLineEn: 'Midnight Rain & Quiet Hours · Emotional & Judai Ballads · Sad & Breakup Moods',
    eraAndVibeLineHi: 'आधी रात और बारिश का सुकून · सैड और जुदाई के नग़मे · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Arijit Singh (अरिजीत सिंह)', 'Kumar Sanu (कुमार सानू)', 'Jubin Nautiyal', 'Atif Aslam', 'Altaf Raja'],
    popularSearchQueriesEn: ['Heartbreak and Dard radio', 'Hindi sad breakup songs online radio'],
    popularSearchQueriesHi: ['हार्टब्रेक एंड दर्द रेडियो', 'दिल टूटने और जुदाई के सैड सॉन्ग्स'],
    popularSearchQueriesHinglish: ['heartbreak dard bhare Hindi songs radio', 'late night sad breakup songs stream'],
    phoneticAndTypoVariants: [
      'Heartbreak and Dard',
      'Heartbreak & Dard',
      'Dard Bhare Gaane Radio',
      'Sad Hindi Songs Radio',
      'Breakup Judai Radio',
      'हार्टब्रेक एंड दर्द',
      'दर्द भरे गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & LATE NIGHT EMOTION',
        kickerHi: '01 · हार्टब्रेक एंड दर्द परिचय',
        headingEn: 'Soulful Sad & Breakup Melodies for Quiet Nights',
        headingHi: 'सुकून और तन्हाई भरी रातों के लिए भावुक हिंदी संगीत',
        paragraphsEn: [
          'Pair Heartbreak & Dard with Soniclet’s Monsoon Rain toggle for a deeply atmospheric late-night listening sanctuary.',
        ],
        paragraphsHi: [
          'मानसून बारिश की हल्की आवाज़ के साथ हार्टब्रेक एंड दर्द के गीत मन को गहरा सुकून देते हैं।',
        ],
        hinglishSummary: 'Sad aur Breakup moods ke saath rain ambience on karke sukoon se suniye.',
      },
    ],
    faqs: [
      {
        questionEn: 'What moods are featured on Heartbreak & Dard Radio?',
        answerEn: 'Heartbreak & Dard specializes in Sad and Breakup tracks featuring emotional vocals and heartfelt lyrics.',
        questionHi: 'हार्टब्रेक एंड दर्द रेडियो में किस तरह के गाने बजते हैं?',
        answerHi: 'यहाँ भावुक, उदास (Sad) और ब्रेकअप/जुदाई से जुड़े दिल को छूने वाले गाने बजते हैं।',
      },
    ],
  },

  'pyaar-and-romance': {
    stationNameHi: 'प्यार एंड रोमांस (Pyaar & Romance)',
    heroTitleEn: 'Pyaar & Romance Radio — Soft, Soulful Romantic Hindi Love Songs',
    heroTitleHi: 'प्यार एंड रोमांस रेडियो — दिल को छू लेने वाले मधुर और रोमांटिक हिंदी लव सॉन्ग्स',
    leadSummaryEn:
      'Fall in love with every melody on Pyaar & Romance Radio by Soniclet — soft, soulful romantic Bollywood tracks and heartfelt duets streaming free around the clock.',
    leadSummaryHi:
      'सॉनिकलेट के प्यार एंड रोमांस रेडियो पर सुनिए सबसे मधुर, सुरीले और दिल को छू जाने वाले हिंदी रोमांटिक लव सॉन्ग्स चौबीसों घंटे बिना किसी विज्ञापन के।',
    hinglishIntro:
      'Pyaar & Romance Radio par suniye soft, soulful aur evergreen romantic Hindi love songs.',
    eraAndVibeLineEn: 'Moonlight Melodies · Soft Soulful Duets · Romantic & Happy Moods',
    eraAndVibeLineHi: 'चांदनी रात और मीठे नग़मे · रोमांटिक हिंदी लव सॉन्ग्स · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Shreya Ghoshal', 'Arijit Singh', 'Alka Yagnik', 'Sonu Nigam', 'Atif Aslam'],
    popularSearchQueriesEn: ['Pyaar and Romance online radio', 'soulful romantic Hindi love songs stream'],
    popularSearchQueriesHi: ['प्यार एंड रोमांस रेडियो', 'रोमांटिक हिंदी लव सॉन्ग्स ऑनलाइन'],
    popularSearchQueriesHinglish: ['pyaar romance Hindi love songs radio', 'soft romantic Bollywood duets live'],
    phoneticAndTypoVariants: [
      'Pyaar and Romance',
      'Pyaar & Romance',
      'Pyar Romance Radio',
      'Romantic Hindi Radio',
      'Love Songs Hindi Radio',
      'प्यार एंड रोमांस',
      'रोमांटिक गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & ROMANTIC SERENADE',
        kickerHi: '01 · प्यार एंड रोमांस परिचय',
        headingEn: 'Soft, Heartfelt Romantic Hits Day and Night',
        headingHi: 'हर शाम को खास बनाने वाले सुरीले रोमांटिक गीत',
        paragraphsEn: [
          'Curated around timeless love ballads and gentle acoustic duets, Pyaar & Romance delivers uninterrupted warmth.',
        ],
        paragraphsHi: [
          'प्यार एंड रोमांस स्टेशन मधुर प्रेम गीतों और क्लासिक बॉलीवुड डुएट्स को एक साथ पेश करता है।',
        ],
        hinglishSummary: 'Romantic aur Happy moods ke saath apni pasandida language mein suniye.',
      },
    ],
    faqs: [
      {
        questionEn: 'Which artists inspire Pyaar & Romance Radio?',
        answerEn: 'Soulful romantic voices including Shreya Ghoshal, Arijit Singh, Sonu Nigam, Alka Yagnik, and Kumar Sanu.',
        questionHi: 'प्यार एंड रोमांस रेडियो पर किन गायकों के गीत मिलते हैं?',
        answerHi: 'यहाँ श्रेया घोषाल, अरिजीत सिंह, सोनू निगम, अलका याग्निक और कुमार सानू जैसे सुरीले गायकों के रोमांटिक गीत मिलते हैं।',
      },
    ],
  },

  '90s-and-purane-hits': {
    stationNameHi: '90s एंड पुराने हिट्स (90s & Purane Hits)',
    heroTitleEn: '90s & Purane Hits Radio — Evergreen 90s Bollywood & Classic Old Hindi Songs',
    heroTitleHi: '90s एंड पुराने हिट्स रेडियो — सदाबहार नब्बे के दशक और सुनहरे दौर के पुराने हिंदी गाने',
    leadSummaryEn:
      'Step back into India’s golden musical eras with 90s & Purane Hits Radio on Soniclet — evergreen 1990s cassette favorites alongside classic old Hindi hits from legendary voices.',
    leadSummaryHi:
      'सॉनिकलेट के 90s एंड पुराने हिट्स रेडियो पर सुनिए नब्बे के दशक और सुनहरे दौर के सदाबहार पुराने हिंदी गाने—किशोर कुमार, रफ़ी, लता मंगेशकर, कुमार सानू और उदित नारायण के अनमोल नग़मे।',
    hinglishIntro:
      '90s & Purane Hits Radio par suniye evergreen nineties hits aur Kishore, Rafi, Lata ji ke classic purane gaane.',
    eraAndVibeLineEn: 'Evergreen Cassette & Transistor Era · 60s–90s Classics · Romantic, Happy & Relaxed Moods',
    eraAndVibeLineHi: 'कैसेट और ट्रांज़िस्टर का सुनहरा दौर · सदाबहार 90s और पुराने गाने · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Kishore Kumar', 'Mohammed Rafi', 'Lata Mangeshkar', 'Kumar Sanu', 'Udit Narayan', 'Alka Yagnik'],
    popularSearchQueriesEn: ['90s and Purane Hits radio', 'evergreen 90s and old Hindi songs stream'],
    popularSearchQueriesHi: ['90s एंड पुराने हिट्स रेडियो', 'सदाबहार पुराने हिंदी गाने ऑनलाइन'],
    popularSearchQueriesHinglish: ['90s purane hits Hindi songs radio', 'Kishore Rafi Kumar Sanu evergreen old hits'],
    phoneticAndTypoVariants: [
      '90s and Purane Hits',
      '90s & Purane Hits',
      'Purane Hits Radio',
      'Old Hindi Songs Radio',
      '90s Evergreen Hindi Radio',
      '90s एंड पुराने हिट्स',
      'पुराने हिंदी गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & GOLDEN ERA ARCHIVE',
        kickerHi: '01 · 90s एंड पुराने हिट्स परिचय',
        headingEn: 'Evergreen Classics That Never Fade',
        headingHi: 'हर पीढ़ी की पसंद—सदाबहार 90s और सुनहरे दौर के गीत',
        paragraphsEn: [
          'Blending Sunday-morning transistor classics with 1990s tape-recorder favorites, this station keeps Indian musical heritage alive without interruptions.',
        ],
        paragraphsHi: [
          'रविवार की सुबह के पुराने क्लासिक्स से लेकर 90 के दशक के सुनहरे गानों तक, हर नग़मा यहाँ लगातार बजता है।',
        ],
        hinglishSummary: 'Romantic, Happy aur Relaxed moods mein purane hits bina ads ke suniye.',
      },
    ],
    faqs: [
      {
        questionEn: 'What eras are covered in 90s & Purane Hits Radio?',
        answerEn: 'Evergreen 1990s Bollywood songs as well as golden-era 1960s, 1970s, and 1980s Hindi classics.',
        questionHi: '90s एंड पुराने हिट्स रेडियो में किस दौर के गाने आते हैं?',
        answerHi: 'इसमें 90 के दशक के साथ-साथ 60, 70 और 80 के दशक के सदाबहार पुराने हिंदी गाने आते हैं।',
      },
    ],
  },

  'gym-and-josh': {
    stationNameHi: 'जिम एंड जोश (Gym & Josh)',
    heroTitleEn: 'Gym & Josh Radio — High-Energy Workout & Pump-Up Indian Music',
    heroTitleHi: 'जिम एंड जोश रेडियो — वर्कआउट, रनिंग और जिम ट्रेनिंग के लिए हाई-एनर्जी जोश भरे गाने',
    leadSummaryEn:
      'Push past every plateau with Gym & Josh Radio on Soniclet by Kexora — high-energy workout, cardio, and heavy-set pump-up tracks built to fuel peak intensity.',
    leadSummaryHi:
      'सॉनिकलेट के जिम एंड जोश रेडियो के साथ अपने हर वर्कआउट और रनिंग सेशन में फुल एनर्जी भरें। यहाँ पंप-अप करने वाले हाई-एनर्जी और जोश से भरपूर गाने नॉन-स्टॉप चलते हैं।',
    hinglishIntro:
      'Gym & Josh Radio par bajaiye heavy workout, cardio aur running ke liye high-energy pump-up tracks.',
    eraAndVibeLineEn: 'Peak Adrenaline · Heavy-Set & Cardio Beats · Energetic & Party Moods',
    eraAndVibeLineHi: 'फुल एड्रेनालाईन · जिम और वर्कआउट बीट्स · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Sukhwinder Singh', 'Mika Singh', 'Vishal-Shekhar', 'Sidhu Moose Wala', 'Badshah'],
    popularSearchQueriesEn: ['Gym and Josh online radio', 'Indian gym workout pump up Hindi Punjabi songs'],
    popularSearchQueriesHi: ['जिम एंड जोश रेडियो', 'जिम और वर्कआउट के जोश भरे गाने'],
    popularSearchQueriesHinglish: ['gym josh workout Hindi Punjabi radio', 'cardio running high energy songs online'],
    phoneticAndTypoVariants: [
      'Gym and Josh',
      'Gym & Josh',
      'Gym Josh Radio',
      'Hindi Workout Radio',
      'Punjabi Gym Songs Radio',
      'जिम एंड जोश',
      'जिम के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & WORKOUT FUEL',
        kickerHi: '01 · जिम एंड जोश परिचय',
        headingEn: 'Unstoppable Tempo for Every Rep & Sprint',
        headingHi: 'हर सेट और रनिंग लैप में जोश भरने वाला म्यूज़िक',
        paragraphsEn: [
          'Zero distractions, zero login walls—start Gym & Josh and stay locked into high-tempo tracks with background lock-screen controls.',
        ],
        paragraphsHi: [
          'फोन की स्क्रीन लॉक करके भी आप अपने पूरे वर्कआउट के दौरान बिना रुकावट दमदार बीट्स का आनंद ले सकते हैं।',
        ],
        hinglishSummary: 'Energetic aur Party workout beats nonstop play hote hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'Does Gym & Josh Radio keep playing when my phone screen is locked?',
        answerEn: 'Yes, Soniclet supports continuous background audio playback and lock-screen media controls while you train.',
        questionHi: 'क्या जिम में स्क्रीन लॉक करने पर भी रेडियो बजता रहता है?',
        answerHi: 'हाँ, स्क्रीन लॉक करने पर भी बैकग्राउंड ऑडियो और लॉक-स्क्रीन कंट्रोल लगातार काम करते हैं।',
      },
    ],
  },

  'desi-and-bhojpuri-tadka': {
    stationNameHi: 'देसी एंड भोजपुरी तड़का (Desi & Bhojpuri Tadka)',
    heroTitleEn: 'Desi & Bhojpuri Tadka Radio — Vibrant Bhojpuri, UP/Bihar & Desi Masala Hits',
    heroTitleHi: 'देसी एंड भोजपुरी तड़का रेडियो — यूपी, बिहार और भोजपुरी के धमाकेदार देसी मसाला गाने',
    leadSummaryEn:
      'Turn up the desi swag with Desi & Bhojpuri Tadka Radio on Soniclet by Kexora — vibrant Bhojpuri stage anthems, UP/Bihar folk-pop beats, and high-voltage desi masala hits non-stop.',
    leadSummaryHi:
      'सॉनिकलेट के देसी एंड भोजपुरी तड़का रेडियो पर सुनिए यूपी, बिहार और पूर्वांचल के सबसे रंगीले भोजपुरी गाने, ढोलक की थाप और देसी मसाला हिट्स नॉन-स्टॉप।',
    hinglishIntro:
      'Desi & Bhojpuri Tadka Radio par suniye vibrant Bhojpuri, UP/Bihar stage anthems aur desi masala beats.',
    eraAndVibeLineEn: 'UP & Bihar Stage Energy · Bhojpuri & Desi Masala · Party, Energetic, Flirty & Romantic Moods',
    eraAndVibeLineHi: 'यूपी-बिहार का तड़का · ढोलक बीट्स और भोजपुरी स्टेज हिट्स · नॉन-स्टॉप रेडियो',
    signatureArtists: ['Pawan Singh (पवन सिंह)', 'Khesari Lal Yadav (खेसारी लाल यादव)', 'Manoj Tiwari (मनोज तिवारी)', 'Dinesh Lal Yadav Nirahua', 'Shilpi Raj'],
    popularSearchQueriesEn: ['Desi and Bhojpuri Tadka radio', 'UP Bihar Bhojpuri songs online radio live'],
    popularSearchQueriesHi: ['देसी एंड भोजपुरी तड़का रेडियो', 'यूपी बिहार के सुपरहिट भोजपुरी गाने'],
    popularSearchQueriesHinglish: ['desi bhojpuri tadka radio online', 'UP Bihar Bhojpuri masala songs non stop'],
    phoneticAndTypoVariants: [
      'Desi and Bhojpuri Tadka',
      'Desi & Bhojpuri Tadka',
      'Bhojpuri Tadka Radio',
      'Bhojpuri Masala Radio',
      'UP Bihar Bhojpuri Songs',
      'देसी एंड भोजपुरी तड़का',
      'भोजपुरी तड़का रेडियो',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & DESI MASALA ENERGY',
        kickerHi: '01 · देसी एंड भोजपुरी तड़का परिचय',
        headingEn: 'Pure Purvanchal, UP & Bihar Musical Energy',
        headingHi: 'पूर्वांचल, यूपी और बिहार की असली देसी धुन और स्टेज जोश',
        paragraphsEn: [
          'Powered by infectious dholak rhythms, festive stage favorites, and beloved Bhojpuri melodies, Desi & Bhojpuri Tadka keeps every gathering lively.',
        ],
        paragraphsHi: [
          'ढोलक की दमदार थाप और सुपरहिट भोजपुरी गानों के साथ यह स्टेशन हर महफ़िल और सफ़र में देसी तड़का लगा देता है।',
        ],
        hinglishSummary: 'Party, Energetic, Flirty aur Romantic Bhojpuri moods ke saath nonstop enjoy karein.',
      },
    ],
    faqs: [
      {
        questionEn: 'What style of music plays on Desi & Bhojpuri Tadka Radio?',
        answerEn: 'Vibrant Bhojpuri hits, UP/Bihar stage songs, and lively desi masala tracks across Party, Energetic, Flirty, and Romantic moods.',
        questionHi: 'देसी एंड भोजपुरी तड़का रेडियो पर कौन-से गाने चलते हैं?',
        answerHi: 'यहाँ भोजपुरी, यूपी/बिहार के स्टेज सॉन्ग्स और देसी मसाला हिट्स नॉन-स्टॉप चलते हैं।',
      },
    ],
  },
};

function buildDynamicFallbackSeoContent(theme: StationSeoInput): StationSeoContent {
  const slug = (theme.slug || theme.id || 'station').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const stationNameEn = theme.name || 'Soniclet Station';
  const stationNameHi = theme.hindiTitle?.trim() || `${stationNameEn} रेडियो`;
  const sub = theme.subKicker?.trim() || 'Non-stop curated Indian online radio';
  const desc =
    theme.description?.trim() ||
    `Stream non-stop curated songs on ${stationNameEn} Radio with language and mood filters, interactive station sound effects, and realistic monsoon rain ambience.`;

  const phoneticAndTypoVariants = [
    stationNameEn,
    `${stationNameEn} Radio`,
    `${stationNameEn} Online Radio`,
    `${stationNameEn} Songs`,
    `${stationNameEn} Ke Gaane`,
    stationNameHi,
    `${stationNameHi} के गाने`,
    'Soniclet Radio',
    'सॉनिकलेट रेडियो',
  ];

  const popularSearchQueriesEn = [
    `${stationNameEn} online radio live`,
    `listen to ${stationNameEn} on Soniclet`,
    `free ${stationNameEn} Hindi and regional songs stream`,
    `${stationNameEn} non-stop radio with rain ambience`,
  ];

  const popularSearchQueriesHi = [
    `${stationNameHi} ऑनलाइन सुनें`,
    `${stationNameHi} के सुपरहिट गाने`,
    `सॉनिकलेट ${stationNameHi} मुफ़्त ऑनलाइन रेडियो`,
  ];

  const popularSearchQueriesHinglish = [
    `${stationNameEn} ke gaane online play`,
    `${stationNameEn} radio station non stop songs`,
  ];

  const metaKeywords = [
    ...phoneticAndTypoVariants,
    ...popularSearchQueriesEn,
    ...popularSearchQueriesHi,
    'Soniclet',
    'Soniclet by Kexora',
    'free Indian online radio',
    'com.kexora.soniclet',
  ].join(', ');

  return {
    themeId: theme.id,
    slug,
    stationNameEn,
    stationNameHi,
    heroTitleEn: `${stationNameEn} Radio — ${sub} on Soniclet`,
    heroTitleHi: `${stationNameHi} — सॉनिकलेट पर नॉन-स्टॉप ऑनलाइन रेडियो`,
    leadSummaryEn: `${desc} Listen live on Soniclet by Kexora with zero login, personalized track shuffle, mood and language filters, and background lock-screen playback.`,
    leadSummaryHi: `सॉनिकलेट (Soniclet by Kexora) पर ${stationNameHi} सुनें — बिना किसी लॉगिन या विज्ञापन के नॉन-स्टॉप गाने, मूड और भाषा फ़िल्टर, साउंड इफ़ेक्ट्स और मानसून बारिश के माहौल के साथ।`,
    hinglishIntro: `${stationNameEn} Radio par suniye non-stop curated songs, mood filters aur monsoon rain ambience ke saath.`,
    eraAndVibeLineEn: `${sub} · Personalized Shuffle · Mood & Language Filters · Monsoon Rain Ambience`,
    eraAndVibeLineHi: `${stationNameHi} · मूड और भाषा फ़िल्टर · नॉन-स्टॉप बैकग्राउंड रेडियो`,
    signatureArtists: ['Soniclet Curated Artists', 'Bollywood & Regional Classics', 'Evergreen Indian Hits'],
    popularSearchQueriesEn,
    popularSearchQueriesHi,
    popularSearchQueriesHinglish,
    phoneticAndTypoVariants,
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & SONIC EXPERIENCE',
        kickerHi: '01 · स्टेशन परिचय और रेडियो अनुभव',
        headingEn: `About ${stationNameEn} Radio on Soniclet`,
        headingHi: `सॉनिकलेट पर ${stationNameHi} के बारे में`,
        paragraphsEn: [
          `${stationNameEn} Radio is a curated online radio theme on Soniclet by Kexora (${sub}). Every listener receives a freshly shuffled song queue strictly scoped to their chosen language and mood.`,
          'You can layer interactive sound effects, toggle realistic monsoon rain ambience, and keep the station streaming smoothly in the background while using other apps or locking your screen.',
        ],
        paragraphsHi: [
          `सॉनिकलेट (Soniclet by Kexora) का ${stationNameHi} स्टेशन श्रोताओं को बिना किसी साइन-अप के नॉन-स्टॉप संगीत प्रदान करता है। आप अपनी पसंद की भाषा और मूड चुनकर गानों का आनंद ले सकते हैं।`,
        ],
        hinglishSummary: `${stationNameEn} website page par aapko free non-stop radio aur interactive rain ambience milta hai.`,
      },
    ],
    faqs: [
      {
        questionEn: `Is ${stationNameEn} Radio free to stream on Soniclet?`,
        answerEn: `Yes, ${stationNameEn} Radio is completely free to listen on Soniclet Web and the Soniclet Android app without creating an account.`,
        questionHi: `क्या ${stationNameHi} सॉनिकलेट पर मुफ़्त है?`,
        answerHi: `हाँ, सॉनिकलेट पर ${stationNameHi} बिना किसी लॉगिन के पूरी तरह मुफ़्त में सुना जा सकता है।`,
      },
    ],
    metaKeywords,
  };
}

/**
 * Returns rich, multi-screen below-the-fold SEO editorial content in English,
 * Hindi (Devanagari), and Hinglish along with phonetic/typo search variants
 * for any Soniclet station theme.
 */
export function getStationSeoContent(theme: StationSeoInput): StationSeoContent {
  const slug = (theme.slug || theme.id || 'salon-and-chill')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '');
  const preset = PRESET_STATION_SEO[slug] ?? PRESET_STATION_SEO[theme.id];
  if (!preset) {
    return buildDynamicFallbackSeoContent(theme);
  }

  const metaKeywords = [
    ...preset.phoneticAndTypoVariants,
    ...preset.popularSearchQueriesEn,
    ...preset.popularSearchQueriesHi,
    ...preset.popularSearchQueriesHinglish,
    ...preset.signatureArtists,
    'Soniclet',
    'Soniclet Radio',
    'Soniclet by Kexora',
    'free Indian online radio',
    'com.kexora.soniclet',
  ].join(', ');

  return {
    themeId: theme.id,
    slug,
    stationNameEn: theme.name,
    stationNameHi: preset.stationNameHi,
    heroTitleEn: preset.heroTitleEn,
    heroTitleHi: preset.heroTitleHi,
    leadSummaryEn: preset.leadSummaryEn,
    leadSummaryHi: preset.leadSummaryHi,
    hinglishIntro: preset.hinglishIntro,
    eraAndVibeLineEn: preset.eraAndVibeLineEn,
    eraAndVibeLineHi: preset.eraAndVibeLineHi,
    signatureArtists: preset.signatureArtists,
    popularSearchQueriesEn: preset.popularSearchQueriesEn,
    popularSearchQueriesHi: preset.popularSearchQueriesHi,
    popularSearchQueriesHinglish: preset.popularSearchQueriesHinglish,
    phoneticAndTypoVariants: preset.phoneticAndTypoVariants,
    sections: preset.sections,
    faqs: preset.faqs,
    metaKeywords,
  };
}
