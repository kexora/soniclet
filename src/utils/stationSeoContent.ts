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
  'deluxe-salon': {
    stationNameHi: 'डीलक्स सैलून (Deluxe Salon)',
    heroTitleEn: 'Deluxe Salon Radio — 90s Bollywood Barbershop Nostalgia & Evergreen Romantic Songs',
    heroTitleHi: 'डीलक्स सैलून रेडियो — 90s बॉलीवुड रोमांटिक गाने, कुमार सानू, अलका याग्निक और नाई की दुकान की यादें',
    leadSummaryEn:
      'Welcome to Deluxe Salon Radio on Soniclet by Kexora — India’s dedicated online radio station recreating the iconic 1990s neighborhood Indian barbershop and mens hair cutting salon experience. Stream non-stop 90s Hindi romantic melodies, cassette-era love songs, heartbreak ballads, and evergreen soundtrack hits from Kumar Sanu, Alka Yagnik, Udit Narayan, Sadhana Sargam, Abhijeet, Sonu Nigam, and Nadeem-Shravan without login or ads.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के डीलक्स सैलून रेडियो (Deluxe Salon Radio) में आपका स्वागत है। यह ऑनलाइन रेडियो स्टेशन 90 के दशक की भारतीय हेयर कटिंग सैलून और नाई की दुकान की सुरीली यादों को ताज़ा करता है। यहाँ बिना किसी लॉगिन या विज्ञापन के कुमार सानू, अलका याग्निक, उदित नारायण, साधना सरगम, अभिजीत और नदीम-श्रवण के सदाबहार 90s हिंदी रोमांटिक गाने, दर्द भरे नगमे और सुपरहिट कैसेट युग के गीत नॉन-स्टॉप चलते हैं।',
    hinglishIntro:
      'Deluxe Salon Radio (Delux Saloon / Dilux Salon) par suniye 90s ke asli Hindi cutting salon wale gaane — Kumar Sanu, Alka Yagnik aur Udit Narayan ke evergreen romantic songs, snip & spray scissor sound FX aur monsoon baarish ambience ke saath.',
    eraAndVibeLineEn: '1990s Bollywood Cassette Era · Barbershop Tube-Light Nostalgia · Romantic & Sad Hindi Classics · Interactive Snip & Spray SFX',
    eraAndVibeLineHi: '90 का दशक · हेयर कटिंग सैलून नॉस्टैल्जिया · सदाबहार रोमांटिक और दर्द भरे हिंदी गाने · कैंची-स्प्रे साउंड और बारिश का माहौल',
    signatureArtists: [
      'Kumar Sanu (कुमार सानू)',
      'Alka Yagnik (अलका याग्निक)',
      'Udit Narayan (उदित नारायण)',
      'Sadhana Sargam (साधना सरगम)',
      'Sonu Nigam (सोनू निगम)',
      'Abhijeet Bhattacharya (अभिजीत)',
      'Kavita Krishnamurthy (कविता कृष्णमूर्ति)',
      'Nadeem-Shravan (नदीम-श्रवण)',
      'Anu Malik (अनु मलिक)',
      'Jatin-Lalit (जतिन-ललित)',
    ],
    popularSearchQueriesEn: [
      'Deluxe Salon online radio',
      '90s Hindi barbershop songs radio',
      'Indian hair cutting salon 90s Bollywood playlist',
      'Kumar Sanu Alka Yagnik non stop radio online',
      'Udit Narayan 90s romantic Hindi songs stream',
      'Nadeem Shravan Aashiqui Saajan Raja Hindustani radio',
      'free 90s Hindi romantic radio without login',
      'nostalgic Indian salon cassette songs live',
    ],
    popularSearchQueriesHi: [
      'डीलक्स सैलून रेडियो ऑनलाइन',
      'डिलक्स सैलून के गाने',
      'नाई की दुकान वाले 90s के हिंदी गाने',
      'हेयर कटिंग सैलून सदाबहार रोमांटिक गाने',
      'कुमार सानू अलका याग्निक उदित नारायण के पुराने गाने',
      '90 के दशक के सुपरहिट हिंदी रोमांटिक और दर्द भरे गाने',
      'सैलून वाला रेडियो ऑनलाइन मुफ़्त सुनें',
    ],
    popularSearchQueriesHinglish: [
      'Deluxe salon ke gaane online play',
      'nai ki dukan wale 90s Hindi songs',
      'cutting salon 90s romantic song radio',
      'baal katwane wale salon ke purane gaane',
      'Kumar Sanu Alka Yagnik salon tape recorder songs',
      '90s sad and romantic Bollywood radio non stop',
    ],
    phoneticAndTypoVariants: [
      'Deluxe Salon',
      'Delux Salon',
      'Deluxe Saloon',
      'Delux Saloon',
      'Dilux Salon',
      'Dilux Saloon',
      'Dlx Salon',
      'Dilaks Salon',
      'Dilaks Salun',
      'Dealux Salon',
      'Delax Salon',
      'Delux Hair Saloon',
      'Deluxe Hair Cutting Saloon',
      'Barbour Shop 90s Songs',
      'Barber Shop Hindi Radio',
      'Nai Ki Dukan Radio',
      'Nayi Ki Dukaan Gaane',
      'डीलक्स सैलून',
      'डिलक्स सैलून',
      'दिलक्स सैलून',
      'डीलक्स सलून',
      'डिलक्स सलून',
      'सैलून वाला गाना',
      'नाई की दुकान के गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & CULTURAL NOSTALGIA',
        kickerHi: '01 · डीलक्स सैलून स्टेशन परिचय और 90s की यादें',
        headingEn: 'What is Deluxe Salon Radio on Soniclet?',
        headingHi: 'सॉनिकलेट का डीलक्स सैलून रेडियो क्या है और इसमें कौन-से गाने बजते हैं?',
        paragraphsEn: [
          'Across every Indian town and city in the 1990s and early 2000s, stepping into a neighborhood "Deluxe Hair Cutting Salon" meant being greeted by the warm glow of neon tube lights, vintage film posters of Shah Rukh Khan, Salman Khan, Madhuri Dixit, and Govinda, the fragrance of talcum powder and aftershave lotion, and a wooden cassette deck continuously playing evergreen 90s Bollywood melodies.',
          'Deluxe Salon Radio on Soniclet brings that unmistakable cultural atmosphere straight to your phone and desktop browser. Whether you are relaxing at home, working late, driving through city traffic, or running your own salon or shop, this station streams a hand-curated catalog of 90s Hindi love songs, soulful heartbreak ghazals, and golden soundtrack hits with zero interruptions.',
        ],
        paragraphsHi: [
          'भारत के हर शहर और कस्बे में 90 के दशक में जब भी कोई "डीलक्स हेयर कटिंग सैलून" या नाई की दुकान में कदम रखता था, तो वहाँ शीशे के सामने ट्यूबलाइट की रोशनी, पाउडर और आफ्टरशेव की खुशबू के साथ टेप रिकॉर्डर पर कुमार सानू, अलका याग्निक और उदित नारायण के सुरीले गाने बजते मिलते थे।',
          'सॉनिकलेट (Soniclet) का डीलक्स सैलून रेडियो उसी सुनहरे दौर को आपके मोबाइल और कंप्यूटर पर जीवंत करता है। इसमें आपको 90s के सदाबहार रोमांटिक गीत, दिल छू लेने वाले सैड सॉन्ग्स और सुपरहिट हिंदी फिल्मों के नगमे एक के बाद एक बिना रुके सुनने को मिलते हैं।',
        ],
        hinglishSummary:
          'Ye Deluxe Salon website aur online radio station khaas un listeners ke liye bana hai jo 90s Bollywood ke asli cassette wale gaane, Kumar Sanu-Alka Yagnik ki aawaz aur purane salon ki vibe miss karte hain.',
      },
      {
        id: 'curated-moods-and-features',
        kickerEn: '02 · MOOD FILTERS, SNIP & SPRAY SFX & MONSOON RAIN',
        kickerHi: '02 · मूड फ़िल्टर, कैंची-स्प्रे साउंड और मानसून बारिश',
        headingEn: 'Interactive Barbershop Sound FX, Rain Ambience & Per-Listener Shuffle',
        headingHi: 'हर श्रोता के लिए अलग शफ़ल रेडियो, मूड फ़िल्टर और बारिश का सुकून',
        paragraphsEn: [
          'Unlike ordinary static playlists that repeat in the exact same order, Soniclet generates a unique Fisher-Yates randomized song sequence for every individual listener. You can filter Deluxe Salon Radio by mood — including Romantic (रोमांटिक), Sad (उदास), Breakup (तन्हाई), Happy (खुश), Party (पार्टी), Relaxed (सुकून), Energetic (जोश), and Flirty (मस्ती) — and the station’s visual backdrop dynamically shifts its lighting palette to match your mood.',
          'For an authentic tactile feel, tap the "Snip & Spray" (कैंची और स्प्रे) button to trigger realistic barber scissors and water-mist sound effects over the music, or activate "Rain? Monsoon Vibe" (बारिश मानसून वाइब) to layer gentle Indian monsoon rainfall and distant thunder beneath 90s Hindi classics.',
        ],
        paragraphsHi: [
          'सॉनिकलेट पर हर यूज़र को गानों का एक नया और रैंडम क्रम (Personalized Shuffle) मिलता है। आप ऊपर दिए गए मूड मेनू से रोमांटिक, उदास (Sad), तन्हाई (Breakup), खुश, पार्टी, सुकून या मस्ती चुन सकते हैं—मूड बदलते ही पूरे पेज का रंग और माहौल अपने-आप बदल जाता है।',
          'साथ ही, "कैंची कट (Snip & Spray)" बटन दबाकर आप असली सैलून की कैंची और पानी के स्प्रे का साउंड इफ़ेक्ट सुन सकते हैं, और "बारिश (Rain)" बटन ऑन करके 90s के गानों के साथ रिमझिम मानसून की बारिश का आनंद ले सकते हैं।',
        ],
        hinglishSummary:
          'Aap Deluxe Salon station par Romantic, Sad, Breakup, Happy ya Relaxed mood filter laga sakte hain aur background mein Monsoon Rain on karke 90s songs ka double maza le sakte hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'What songs play on Deluxe Salon Radio (Delux Saloon)?',
        answerEn:
          'Deluxe Salon Radio streams 1990s and early-2000s Hindi Bollywood romantic classics, heartfelt sad songs, and melodic duets by Kumar Sanu, Alka Yagnik, Udit Narayan, Sadhana Sargam, Sonu Nigam, and Abhijeet.',
        questionHi: 'डीलक्स सैलून रेडियो पर कौन-से गाने बजते हैं?',
        answerHi:
          'डीलक्स सैलून रेडियो पर 90 के दशक के सुपरहिट हिंदी रोमांटिक गाने, सदाबहार डुएट और दर्द भरे नगमे (कुमार सानू, अलका याग्निक, उदित नारायण, सोनू निगम आदि) नॉन-स्टॉप बजते हैं।',
      },
      {
        questionEn: 'Why is this station searchable as Delux Saloon, Dilux Salon, or Nai Ki Dukan Radio?',
        answerEn:
          'Listeners across India search for 90s barbershop music using English, Hindi, and Hinglish spellings such as Deluxe Salon, Delux Saloon, Dilux Salon, डीलक्स सैलून, डिलक्स सैलून, and Nai Ki Dukan Ke Gaane. All of these refer to Soniclet’s flagship 90s Hindi salon station.',
        questionHi: 'लोग इसे डिलक्स सैलून, Delux Saloon या नाई की दुकान वाला रेडियो क्यों कहते हैं?',
        answerHi:
          'भारत में अलग-अलग क्षेत्रों में श्रोता इसे Deluxe Salon, Delux Saloon, Dilux Salon, डीलक्स सैलून, डिलक्स सैलून या नाई की दुकान के गाने लिखकर खोजते हैं—सॉनिकलेट पर ये सभी इसी स्टेशन से जुड़े हैं।',
      },
    ],
  },

  '90s-dance': {
    stationNameHi: '90s डांस (90s Dance)',
    heroTitleEn: '90s Dance Radio — Retro Bollywood Party Anthems, Govinda Hits & Disco Floor Classics',
    heroTitleHi: '90s डांस रेडियो — नब्बे के दशक के सुपरहिट बॉलीवुड डांस, गोविंदा और पार्टी गाने',
    leadSummaryEn:
      'Turn up the energy with 90s Dance Radio on Soniclet by Kexora — your non-stop retro Bollywood dance floor station. Stream high-octane 1990s Hindi party hits, iconic Govinda and Karisma Kapoor dance numbers, wedding baraat bangers, and upbeat Indi-pop classics completely free.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के 90s डांस रेडियो पर सुनिए नब्बे के दशक के सबसे धमाकेदार बॉलीवुड डांस और पार्टी सॉन्ग्स। गोविंदा, करिश्मा कपूर, सलमान खान, माधुरी दीक्षित और अक्षय कुमार के सुपरहिट डांस नंबर बिना किसी रुकावट के नॉन-स्टॉप बजते हैं।',
    hinglishIntro:
      '90s Dance Radio par suniye non-stop nineties Bollywood party hits, Govinda dance songs, shaadi baraat anthems aur retro disco beats.',
    eraAndVibeLineEn: '1990s Bollywood Dance Floor · Govinda & Madhuri Era · High-Energy Retro Party · Interactive Crowd Whistle SFX',
    eraAndVibeLineHi: '90 के दशक का डांस फ्लोर · गोविंदा और माधुरी के सुपरहिट डांस गाने · शादी और पार्टी वाइब्स',
    signatureArtists: [
      'Govinda & David Dhawan Hits',
      'Udit Narayan (उदित नारायण)',
      'Alka Yagnik (अलका याग्निक)',
      'Poornima (पूर्णिमा)',
      'Abhijeet (अभिजीत)',
      'Vinod Rathod (विनोद राठौड़)',
      'Anu Malik (अनु मलिक)',
      'Bappi Lahiri (बप्पी लहिरी)',
      'Daler Mehndi (दलेर मेहंदी)',
      'Sunidhi Chauhan (सुनिधि चौहान)',
    ],
    popularSearchQueriesEn: [
      '90s Dance Bollywood online radio',
      '90s Hindi party songs non stop radio',
      'Govinda 90s dance hits online stream',
      'retro Indian wedding dance songs radio',
      'nineties Bollywood upbeat songs playlist',
      'free 90s Hindi dance music player',
    ],
    popularSearchQueriesHi: [
      '90s डांस हिंदी रेडियो',
      '90 के दशक के बॉलीवुड डांस और पार्टी गाने',
      'गोविंदा के सुपरहिट डांस गाने ऑनलाइन',
      'पुराने हिंदी शादी और पार्टी सॉन्ग्स रेडियो',
      'नब्बे के दशक के मस्ती भरे हिंदी गाने',
    ],
    popularSearchQueriesHinglish: [
      '90s dance Hindi songs radio live',
      'Govinda Karisma 90s dance gaane',
      'purane 90s party songs non stop',
      'nineties Bollywood masala dance hits',
    ],
    phoneticAndTypoVariants: [
      '90s Dance',
      '90s Dance Radio',
      'Nineties Dance',
      '90 Dance Songs',
      '90s Bollywood Dance',
      '90es Dance',
      '90s Danse',
      'Ninties Hindi Dance',
      '90 Ka Dance Song',
      '90 Ke Dance Gaane',
      '90s डांस',
      'नब्बे के दशक के डांस गाने',
      '90s पार्टी सॉन्ग्स',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & RETRO DANCE FLOOR',
        kickerHi: '01 · 90s डांस स्टेशन परिचय और रेट्रो पार्टी वाइब',
        headingEn: 'Non-Stop 1990s Bollywood Dance & Party Anthems',
        headingHi: '90 के दशक के सुपरहिट बॉलीवुड डांस और पार्टी गानों का नॉन-स्टॉप रेडियो',
        paragraphsEn: [
          'The 1990s gave Indian cinema its most infectious dance rhythms — from brass-heavy studio arrangements and dholak-driven masala choruses to early electronic synth hooks. 90s Dance Radio on Soniclet curates the best high-energy Hindi tracks that still light up house parties, road trips, workouts, and wedding sangeet nights.',
          'Every session is freshly shuffled per listener so you immediately jump into upbeat classics without repeating the same opening track.',
        ],
        paragraphsHi: [
          '90 के दशक ने भारतीय सिनेमा को ऐसे सदाबहार डांस और पार्टी गाने दिए जो आज भी हर शादी, पार्टी और सफ़र में जोश भर देते हैं। सॉनिकलेट का 90s डांस स्टेशन उन्हीं सुपरहिट गानों को एक आधुनिक ऑनलाइन रेडियो के रूप में प्रस्तुत करता है।',
          'यहाँ हर बार पेज खोलने पर गानों का नया क्रम मिलता है और आप पार्टी, खुश, जोश या मस्ती मूड के अनुसार गाने फ़िल्टर कर सकते हैं।',
        ],
        hinglishSummary:
          '90s Dance website page par aapko milte hain non-stop energetic 90s Hindi dance numbers, retro party mixes aur instant mood filters.',
      },
      {
        id: 'curated-moods-and-features',
        kickerEn: '02 · MOOD TUNING & PARTY SOUND FX',
        kickerHi: '02 · मूड फ़िल्टर और स्टेज/पार्टी साउंड इफ़ेक्ट्स',
        headingEn: 'Filter by Party, Energetic, Happy, or Flirty Moods',
        headingHi: 'पार्टी, जोश, मस्ती और खुश मूड के हिसाब से तुरंत ट्यून करें',
        paragraphsEn: [
          'Use the top mood selector on 90s Dance Radio to lock into pure Party bangers, Energetic workout rhythms, Flirty 90s duets, or Happy feel-good sing-alongs. Pair the music with the interactive sound effect button or toggle monsoon rain for a nostalgic evening party vibe.',
        ],
        paragraphsHi: [
          'ऊपर दिए गए मूड फ़िल्टर से आप केवल पार्टी (Party), जोश (Energetic), मस्ती (Flirty) या खुश (Happy) गाने चुन सकते हैं। बैकग्राउंड प्लेबैक के साथ स्क्रीन लॉक होने पर भी रेडियो बिना रुके चलता रहता है।',
        ],
        hinglishSummary:
          'Screen off hone par bhi 90s Dance radio background mein lagatar chalta rehta hai.',
      },
    ],
    faqs: [
      {
        questionEn: 'What kind of tracks are included in 90s Dance Radio?',
        answerEn:
          '90s Dance Radio plays upbeat 1990s Hindi film dance numbers, Govinda hits, Anu Malik party tracks, and evergreen Bollywood disco and wedding anthems.',
        questionHi: '90s डांस रेडियो में किस तरह के गाने शामिल हैं?',
        answerHi:
          'इसमें 90 के दशक के सुपरहिट बॉलीवुड डांस सॉन्ग्स, गोविंदा के हिट गाने और सदाबहार हिंदी पार्टी ट्रैक शामिल हैं।',
      },
    ],
  },

  'bhojpuri-bangers': {
    stationNameHi: 'भोजपुरी बैंगर्स (Bhojpuri Bangers)',
    heroTitleEn: 'Bhojpuri Bangers Radio — Non-Stop Bhojpuri Stage Hits, Dholak Beats & Desi Party Anthems',
    heroTitleHi: 'भोजपुरी बैंगर्स रेडियो — सुपरहिट भोजपुरी गाने, पवन सिंह, खेसारी लाल, मनोज तिवारी और स्टेज धमाका',
    leadSummaryEn:
      'Tune in to Bhojpuri Bangers Radio on Soniclet by Kexora — the ultimate online radio station for high-voltage Bhojpuri music. Stream iconic Purvanchal & Bihar stage hits, tractor bass anthems, festive dholak rhythms, and classic as well as trending Bhojpuri songs from Pawan Singh, Khesari Lal Yadav, Manoj Tiwari, Ravi Kishan, Dinesh Lal Yadav Nirahua, Kalpana Patowary, and Shilpi Raj.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के भोजपुरी बैंगर्स रेडियो (Bhojpuri Bangers Radio) पर सुनिए बिहार, यूपी और पूर्वांचल के सबसे ज़बरदस्त भोजपुरी सुपरहिट गाने। पवन सिंह, खेसारी लाल यादव, मनोज तिवारी, रवि किशन, निरहुआ, कल्पना पटवारी और शिल्पी राज के सदाबहार और ट्रेंडिंग भोजपुरी स्टेज व पार्टी सॉन्ग्स बिना रुके नॉन-स्टॉप बजते हैं।',
    hinglishIntro:
      'Bhojpuri Bangers Radio par suniye non-stop superhit Bhojpuri gaane, Pawan Singh, Khesari Lal Yadav aur Manoj Tiwari ke dhamakedar hits, Dholak Drop sound FX ke saath.',
    eraAndVibeLineEn: 'Purvanchal & Bihar Stage Energy · Dholak & Tractor Bass · Classic & Hit Bhojpuri Anthems · Interactive Dholak Drop SFX',
    eraAndVibeLineHi: 'बिहार और पूर्वांचल का देसी स्वैग · ढोलक बीट्स और स्टेज शो धमाका · सुपरहिट भोजपुरी रेडियो',
    signatureArtists: [
      'Pawan Singh (पवन सिंह)',
      'Khesari Lal Yadav (खेसारी लाल यादव)',
      'Manoj Tiwari (मनोज तिवारी)',
      'Dinesh Lal Yadav Nirahua (निरहुआ)',
      'Kalpana Patowary (कल्पना पटवारी)',
      'Shilpi Raj (शिल्पी राज)',
      'Indu Sonali (इंदु सोनाली)',
      'Bharat Sharma Vyas (भरत शर्मा व्यास)',
    ],
    popularSearchQueriesEn: [
      'Bhojpuri Bangers online radio',
      'free Bhojpuri radio station live',
      'Pawan Singh Khesari Lal non stop Bhojpuri songs',
      'Bhojpuri DJ and stage hits online stream',
      'Manoj Tiwari classic Bhojpuri songs radio',
      'Purvanchal Bihar Bhojpuri music player online',
    ],
    popularSearchQueriesHi: [
      'भोजपुरी बैंगर्स रेडियो ऑनलाइन',
      'भोजपुरी गाने सुनने वाला ऑनलाइन रेडियो',
      'पवन सिंह और खेसारी लाल यादव के सुपरहिट भोजपुरी गाने',
      'मनोज तिवारी के पुराने हिट भोजपुरी गीत',
      'भोजपुरी डीजे और स्टेज शो गाने नॉन-स्टॉप',
    ],
    popularSearchQueriesHinglish: [
      'Bhojpuri bangers ke gaane online',
      'superhit Bhojpuri song radio non stop',
      'Pawan Singh Khesari Lal Bhojpuri radio',
      'Bihar UP desi Bhojpuri stage hits',
    ],
    phoneticAndTypoVariants: [
      'Bhojpuri Bangers',
      'Bhojpuri Banger',
      'Bhojpuri Radio',
      'Bhojpri Bangers',
      'Bhojpuriya Radio',
      'Bhojpuriya Gaana',
      'Bhojpuri Gana Radio',
      'Bhojpuri Song Online',
      'Bhojpuri Stage Hits',
      'भोजपुरी बैंगर्स',
      'भोजपुरी रेडियो',
      'भोजपुरी गाना ऑनलाइन',
      'भोजपुरिया गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & PURVANCHAL STAGE VIBE',
        kickerHi: '01 · भोजपुरी बैंगर्स स्टेशन परिचय और देसी स्टेज धमाका',
        headingEn: 'About Bhojpuri Bangers Radio on Soniclet',
        headingHi: 'सॉनिकलेट के भोजपुरी बैंगर्स रेडियो की खासियत',
        paragraphsEn: [
          'Bhojpuri music carries an unmatched rhythmic pulse powered by live dholak percussion, folk melodies, and high-spirit stage performances. Bhojpuri Bangers Radio on Soniclet brings together evergreen Bhojpuri classics and crowd-favorite party anthems in one clean, ad-free streaming experience.',
          'Tap the "Dholak Drop" (ढोलक बीट) button anytime to trigger an authentic folk percussion drop while listening.',
        ],
        paragraphsHi: [
          'भोजपुरी संगीत की असली पहचान उसकी ढोलक की थाप, देसी अंदाज़ और ज़बरदस्त ऊर्जा है। सॉनिकलेट का भोजपुरी बैंगर्स स्टेशन बिना किसी विज्ञापन या साइन-अप के सबसे लोकप्रिय भोजपुरी हिट्स को लगातार स्ट्रीम करता है।',
          'आप "ढोलक बीट (Dholak Drop)" बटन दबाकर कभी भी लाइव स्टेज शो जैसा माहौल बना सकते हैं।',
        ],
        hinglishSummary:
          'Bhojpuri Bangers page par Bhojpuri language aur mood filters ke saath har listener ko naya shuffled Bhojpuri playlist milta hai.',
      },
      {
        id: 'curated-moods-and-features',
        kickerEn: '02 · MOOD FILTERS & BACKGROUND PLAYBACK',
        kickerHi: '02 · मूड फ़िल्टर और बैकग्राउंड प्लेबैक',
        headingEn: 'Party, Energetic, Romantic & Flirty Bhojpuri Moods',
        headingHi: 'पार्टी, जोश, रोमांटिक और मस्ती भरे भोजपुरी मूड्स',
        paragraphsEn: [
          'Filter Bhojpuri Bangers by Party, Energetic, Romantic, Happy, or Flirty moods to match your gathering or drive. Soniclet’s background audio engine keeps the Bhojpuri stream playing even when you lock your phone screen or switch apps.',
        ],
        paragraphsHi: [
          'अपने मूड के अनुसार पार्टी, जोश, रोमांटिक या मस्ती फ़िल्टर चुनें। मोबाइल की स्क्रीन बंद करने या दूसरा ऐप चलाने पर भी सॉनिकलेट का भोजपुरी रेडियो लगातार बजता रहता है।',
        ],
        hinglishSummary:
          'Mobile lock screen controls se aap Bhojpuri songs ko next, previous ya pause/play आसानी se kar sakte hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'Can I stream Bhojpuri Bangers Radio for free without creating an account?',
        answerEn:
          'Yes. Bhojpuri Bangers Radio on Soniclet is 100% free and starts playing immediately with zero login required.',
        questionHi: 'क्या भोजपुरी बैंगर्स रेडियो बिना अकाउंट बनाए मुफ़्त में चलता है?',
        answerHi:
          'हाँ, सॉनिकलेट पर भोजपुरी बैंगर्स रेडियो पूरी तरह मुफ़्त है और बिना किसी लॉगिन के तुरंत प्ले होता है।',
      },
    ],
  },

  'bus-driver': {
    stationNameHi: 'बस ड्राइवर (Bus Driver)',
    heroTitleEn: 'Bus Driver Radio — Night Highway Cruise, NH-48 Truck & Roadtrip Hindi Melodies',
    heroTitleHi: 'बस ड्राइवर रेडियो — रात के हाईवे सफ़र, ट्रक-बस के सदाबहार हिंदी गाने और रोडट्रिप म्यूज़िक',
    leadSummaryEn:
      'Hit the open highway with Bus Driver Radio on Soniclet by Kexora — inspired by late-night Indian state transport buses, illuminated highway cabins on NH-48, roadside dhabas, and timeless 80s/90s Hindi roadtrip cassettes. Stream soulful night-drive melodies, nostalgic love songs, and smooth highway rhythms with interactive Pressure Horn SFX and monsoon rain ambience.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के बस ड्राइवर रेडियो (Bus Driver Radio) के साथ रात के हाईवे सफ़र का असली आनंद लें। एनएच-48 (NH-48) की बसों और ट्रकों के रंगीन केबिन, ढाबे की चाय और रात के सफ़र में बजने वाले सदाबहार 80s-90s हिंदी रोमांटिक व दर्द भरे गीत यहाँ प्रेशर हॉर्न साउंड इफ़ेक्ट और मानसून बारिश के साथ नॉन-स्टॉप चलते हैं।',
    hinglishIntro:
      'Bus Driver Radio par suniye raat ke highway safar wale Hindi songs, truck driver aur night bus cabin ke evergreen romantic aur dard bhare gaane.',
    eraAndVibeLineEn: 'Late-Night NH-48 Highway Cabin · Dhaba Stop & Roadtrip Classics · 80s/90s Melodic Hindi Songs · Interactive Pressure Horn SFX',
    eraAndVibeLineHi: 'रात का हाईवे सफ़र · बस और ट्रक केबिन के सदाबहार गाने · प्रेशर हॉर्न और बारिश का सुकून',
    signatureArtists: [
      'Kumar Sanu (कुमार सानू)',
      'Udit Narayan (उदित नारायण)',
      'Alka Yagnik (अलका याग्निक)',
      'Attaullah Khan Esakhelvi Style Ghazals',
      'Altaf Raja (अल्ताफ राजा)',
      'Pankaj Udhas (पंकज उधास)',
      'Kishore Kumar (किशोर कुमार)',
      'Mohammed Aziz (मोहम्मद अज़ीज़)',
    ],
    popularSearchQueriesEn: [
      'Bus Driver online radio India',
      'Indian highway night drive Hindi songs radio',
      'truck driver 90s Hindi songs playlist online',
      'late night bus journey Bollywood songs stream',
      'Altaf Raja Kumar Sanu highway cassette radio',
    ],
    popularSearchQueriesHi: [
      'बस ड्राइवर रेडियो ऑनलाइन',
      'रात के सफ़र और हाईवे वाले हिंदी गाने',
      'ट्रक और बस में बजने वाले 90s के सदाबहार गाने',
      'अल्ताफ राजा और कुमार सानू के सफ़र वाले गीत',
    ],
    popularSearchQueriesHinglish: [
      'bus driver wale Hindi gaane online',
      'truck driver highway night songs radio',
      'raat ke safar ke purane Hindi songs',
      'NH48 highway dhaba songs stream',
    ],
    phoneticAndTypoVariants: [
      'Bus Driver',
      'Bus Driver Radio',
      'Bus Draiver',
      'Truck Driver Radio',
      'Truck Driver Songs',
      'Highway Bus Songs',
      'Night Bus Radio',
      'Roadtrip Hindi Radio',
      'बस ड्राइवर',
      'बस ड्राइवर के गाने',
      'ट्रक ड्राइवर वाले गाने',
      'हाईवे सफ़र रेडियो',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & NIGHT HIGHWAY CABIN',
        kickerHi: '01 · बस ड्राइवर स्टेशन परिचय और रात के हाईवे का सफ़र',
        headingEn: 'The Soundtrack of Late-Night Indian Highway Journeys',
        headingHi: 'रात की बस और हाईवे के सफ़र का सदाबहार हमसफ़र',
        paragraphsEn: [
          'Anyone who has traveled in an overnight Indian bus or driven down a quiet national highway at 2 AM remembers the deeply atmospheric songs drifting from the driver’s cabin stereo. Bus Driver Radio on Soniclet captures that exact window-seat nostalgia with melodic Hindi classics, emotional ghazals, and smooth night-cruise tracks.',
          'Trigger the "Pressure Horn" (प्रेशर हॉर्न) sound effect or turn on "Rain? Monsoon Vibe" to feel like you are cruising through a rainy highway night.',
        ],
        paragraphsHi: [
          'रात की बस में खिड़की के पास बैठकर या हाईवे पर लॉन्ग ड्राइव करते हुए जो सुरीले और जज़्बाती हिंदी गाने ड्राइवर के केबिन से सुनाई देते हैं, उनका एक अलग ही जादू होता है। सॉनिकलेट का बस ड्राइवर रेडियो उसी हाईवे सफ़र के माहौल को आपके लिए लेकर आया है।',
        ],
        hinglishSummary:
          'Long drive, night study ya late-night relax karne ke liye Bus Driver Radio + Monsoon Rain ekdum perfect combination hai.',
      },
    ],
    faqs: [
      {
        questionEn: 'What makes Bus Driver Radio ideal for night drives and long travel?',
        answerEn:
          'Bus Driver Radio curates continuous melodic 80s and 90s Hindi roadtrip classics, soulful vocals, and nostalgic night-highway tracks with lock-screen media controls and automatic network recovery.',
        questionHi: 'बस ड्राइवर रेडियो रात के सफ़र और लॉन्ग ड्राइव के लिए क्यों खास है?',
        answerHi:
          'इसमें रात के सफ़र में सुकून देने वाले 80s-90s के सदाबहार हिंदी गीत और ग़ज़लें बिना रुके चलती हैं, और नेटवर्क धीमा होने के बाद वापस आने पर गाना अपने-आप फिर से चलने लगता है।',
      },
    ],
  },

  'raju-mistri': {
    stationNameHi: 'राजू मिस्त्री (Raju Mistri)',
    heroTitleEn: 'Raju Mistri Radio — Desi Hustle Beats, Chai Break Hits & Energetic Workday Songs',
    heroTitleHi: 'राजू मिस्त्री रेडियो — देसी हसल बीट्स, काम के दौरान जोश भरने वाले हिंदी और भोजपुरी गाने',
    leadSummaryEn:
      'Power through your workday with Raju Mistri Radio on Soniclet by Kexora — celebrating India’s hardworking craftsmen, builders, workshops, and everyday hustlers. Stream high-energy Hindi and regional folk-pop hits, upbeat rhythm tracks, and afternoon chai-break favorites.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) का राजू मिस्त्री रेडियो (Raju Mistri Radio) भारत के मेहनतकश कारीगरों, वर्कशॉप और दिनभर की मेहनत में जोश भरने वाले देसी गानों को समर्पित है। यहाँ काम के दौरान उत्साह बनाए रखने वाले सुपरहिट हिंदी और देसी बीट्स नॉन-स्टॉप बजते हैं।',
    hinglishIntro:
      'Raju Mistri Radio par suniye desi hustle beats, workday energy songs aur chai break ke superhit gaane.',
    eraAndVibeLineEn: 'Desi Workday Hustle · Afternoon Chai Break · Upbeat Hindi & Regional Hits · Interactive Trowel Tap SFX',
    eraAndVibeLineHi: 'देसी मेहनत और जोश · चाय ब्रेक के सुपरहिट गाने · नॉन-स्टॉप वर्क-डे रेडियो',
    signatureArtists: [
      'Udit Narayan (उदित नारायण)',
      'Kumar Sanu (कुमार सानू)',
      'Vinod Rathod (विनोद राठौड़)',
      'Daler Mehndi (दलेर मेहंदी)',
      'Manoj Tiwari (मनोज तिवारी)',
      'Sukhwinder Singh (सुखविंदर सिंह)',
    ],
    popularSearchQueriesEn: [
      'Raju Mistri online radio',
      'desi workday energetic Hindi songs radio',
      'chai break Bollywood and folk hits stream',
      'Soniclet Raju Mistri station live',
    ],
    popularSearchQueriesHi: [
      'राजू मिस्त्री रेडियो ऑनलाइन',
      'काम करते समय सुनने वाले जोश भरे हिंदी गाने',
      'देसी हसल और चाय ब्रेक रेडियो',
    ],
    popularSearchQueriesHinglish: [
      'Raju Mistri ke gaane online',
      'kaam karte waqt sunne wale desi songs',
      'chai tapri aur workshop radio hits',
    ],
    phoneticAndTypoVariants: [
      'Raju Mistri',
      'Raju Mistri Radio',
      'Raju Mistry',
      'Raju Mistree',
      'Mistri Radio',
      'Desi Hustle Radio',
      'राजू मिस्त्री',
      'राजू मिस्त्री के गाने',
      'मिस्त्री वाला रेडियो',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & DESI HUSTLE SPIRIT',
        kickerHi: '01 · राजू मिस्त्री स्टेशन परिचय और देसी जोश',
        headingEn: 'Rhythmic Companions for Every Workday & Chai Break',
        headingHi: 'दिनभर के काम और चाय की चुस्की के साथ बजने वाला देसी रेडियो',
        paragraphsEn: [
          'From busy construction sites and neighborhood workshops to home DIY projects, music makes the hours fly by. Raju Mistri Radio delivers upbeat melodies and folk-infused Bollywood rhythms that keep spirits high all day.',
        ],
        paragraphsHi: [
          'दिनभर की मेहनत और काम के बीच जब मनपसंद देसी गाने बजते रहें, तो थकान पता ही नहीं चलती। राजू मिस्त्री रेडियो पर आपको जोश और मस्ती से भरपूर गाने लगातार मिलते हैं।',
        ],
        hinglishSummary:
          'Raju Mistri page par energetic aur happy workday songs bina kisi ad ke lagatar play hote hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'What vibe does Raju Mistri Radio offer?',
        answerEn:
          'Raju Mistri Radio offers upbeat, motivating Hindi and regional desi songs designed for daytime work, workshops, and tea breaks.',
        questionHi: 'राजू मिस्त्री रेडियो पर किस तरह का म्यूज़िक मिलता है?',
        answerHi:
          'इस स्टेशन पर दिनभर के काम और चाय ब्रेक के लिए जोश और ऊर्जा से भरे देसी व बॉलीवुड गाने मिलते हैं।',
      },
    ],
  },

  'papa-ke-gaane': {
    stationNameHi: 'पापा के गाने (Papa Ke Gaane)',
    heroTitleEn: 'Papa Ke Gaane Radio — Kishore Kumar, Mohammed Rafi, Lata Mangeshkar & Golden Era Hindi Classics',
    heroTitleHi: 'पापा के गाने रेडियो — किशोर कुमार, मोहम्मद रफ़ी, लता मंगेशकर और 60s-70s-80s के सदाबहार पुराने गाने',
    leadSummaryEn:
      'Relive the golden era of Indian cinema with Papa Ke Gaane Radio on Soniclet by Kexora. Inspired by Sunday mornings when dad’s transistor radio filled the house with timeless melodies, this station streams evergreen 1960s, 1970s, and 1980s Hindi classics from Kishore Kumar, Mohammed Rafi, Lata Mangeshkar, Asha Bhosle, Mukesh, R.D. Burman, and Laxmikant-Pyarelal.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के पापा के गाने रेडियो (Papa Ke Gaane Radio) पर सुनिए रविवार की सुबह और पुराने ट्रांज़िस्टर रेडियो की याद दिलाने वाले 60, 70 और 80 के दशक के सदाबहार हिंदी गीत। किशोर कुमार, मोहम्मद रफ़ी, लता मंगेशकर, आशा भोसले, मुकेश और आर.डी. बर्मन के अनमोल नगमे यहाँ बिना रुके बजते हैं।',
    hinglishIntro:
      'Papa Ke Gaane Radio par suniye Kishore Kumar, Mohammed Rafi, Lata Mangeshkar aur Mukesh ke evergreen purane Hindi songs — Sunday morning transistor radio vibe ke saath.',
    eraAndVibeLineEn: '1960s–1980s Golden Era Cinema · Sunday Morning Transistor Nostalgia · Kishore, Rafi, Lata & Mukesh · Interactive Vintage Tuning SFX',
    eraAndVibeLineHi: '60s–80s का सुनहरा दौर · किशोर कुमार, रफ़ी और लता मंगेशकर के सदाबहार गीत · रविवार सुबह का सुकून',
    signatureArtists: [
      'Kishore Kumar (किशोर कुमार)',
      'Mohammed Rafi (मोहम्मद रफ़ी)',
      'Lata Mangeshkar (लता मंगेशकर)',
      'Asha Bhosle (आशा भोसले)',
      'Mukesh (मुकेश)',
      'R.D. Burman (आर.डी. बर्मन)',
      'Jagjit Singh (जगजीत सिंह)',
      'Yesudas (येसुदास)',
    ],
    popularSearchQueriesEn: [
      'Papa Ke Gaane online radio',
      'Kishore Kumar Mohammed Rafi Lata Mangeshkar radio live',
      'old Hindi songs 1970s 1980s online radio free',
      'evergreen golden era Bollywood classics stream',
      'Sunday morning old Hindi songs radio without ads',
    ],
    popularSearchQueriesHi: [
      'पापा के गाने ऑनलाइन रेडियो',
      'किशोर कुमार और मोहम्मद रफ़ी के सदाबहार पुराने गाने',
      'लता मंगेशकर और मुकेश के पुराने हिंदी गीत',
      '70 और 80 के दशक के सुपरहिट पुराने गाने सुनें',
    ],
    popularSearchQueriesHinglish: [
      'Papa ke gaane purane Hindi songs radio',
      'Kishore Rafi Lata evergreen old songs online',
      'Sunday morning papa wale purane gaane',
    ],
    phoneticAndTypoVariants: [
      'Papa Ke Gaane',
      'Papa Ke Gane',
      'Papa Ke Gaana',
      'Papa Wale Gaane',
      'Purane Hindi Gaane',
      'Old Hindi Songs Radio',
      'Kishore Rafi Radio',
      'पापा के गाने',
      'पापा वाले पुराने गाने',
      'सदाबहार पुराने हिंदी गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & GOLDEN ERA HERITAGE',
        kickerHi: '01 · पापा के गाने स्टेशन परिचय और सदाबहार सुनहरा दौर',
        headingEn: 'Timeless 60s, 70s & 80s Hindi Classics on Papa Ke Gaane Radio',
        headingHi: 'किशोर, रफ़ी, लता और मुकेश के सदाबहार गीतों का ऑनलाइन रेडियो',
        paragraphsEn: [
          'Every Indian household shares the fond memory of waking up on a Sunday morning to the warm analog sound of timeless old Hindi songs chosen by our parents. Papa Ke Gaane Radio preserves that heritage with crystal-clear streaming of golden-era melodies.',
        ],
        paragraphsHi: [
          'हर भारतीय घर में सुबह की चाय के साथ पापा के पसंदीदा पुराने हिंदी गाने सुनने की एक प्यारी याद जुड़ी होती है। पापा के गाने रेडियो उसी सुकून और सदाबहार संगीत को चौबीसों घंटे आपके लिए प्रस्तुत करता है।',
        ],
        hinglishSummary:
          'Papa Ke Gaane station apne parents ke saath share karne ya shaant shaam mein rain ambience ke saath sunne ke liye best hai.',
      },
    ],
    faqs: [
      {
        questionEn: 'Which era of songs plays on Papa Ke Gaane Radio?',
        answerEn:
          'Papa Ke Gaane Radio focuses on golden-era 1960s, 1970s, and 1980s Hindi classics sung by Kishore Kumar, Mohammed Rafi, Lata Mangeshkar, Asha Bhosle, and Mukesh.',
        questionHi: 'पापा के गाने रेडियो पर किस दौर के गीत बजते हैं?',
        answerHi:
          'इस स्टेशन पर 60, 70 और 80 के दशक के सदाबहार क्लासिक हिंदी गीत (किशोर कुमार, मोहम्मद रफ़ी, लता मंगेशकर, मुकेश, आशा भोसले) बजते हैं।',
      },
    ],
  },

  'bartan-time': {
    stationNameHi: 'बर्तन टाइम (Bartan Time)',
    heroTitleEn: 'Bartan Time Radio — Morning Kitchen Classics, Chai Vibes & Feel-Good Hindi Songs',
    heroTitleHi: 'बर्तन टाइम रेडियो — किचन के काम, सुबह की चाय और गुनगुनाने वाले सदाबहार हिंदी गाने',
    leadSummaryEn:
      'Make daily kitchen chores effortless with Bartan Time Radio on Soniclet by Kexora. Curated specifically for cooking, washing dishes, brewing morning chai, and tidying up the house, this station streams warm, sing-along Hindi melodies that keep your hands moving and your mood bright.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) के बर्तन टाइम रेडियो (Bartan Time Radio) के साथ किचन के काम, खाना बनाने और सुबह-शाम की चाय के वक्त को सुरीला बनाएं। यहाँ गुनगुनाने लायक मीठे और खुशनुमा हिंदी गाने बिना रुके चलते हैं।',
    hinglishIntro:
      'Bartan Time Radio par suniye kitchen mein kaam karte waqt, khana banate ya chai peete samay gungunane wale evergreen Hindi songs.',
    eraAndVibeLineEn: 'Morning Chai & Kitchen Rhythm · Feel-Good Sing-Along Hindi Hits · Warm Domestic Nostalgia · Interactive Steel Clink SFX',
    eraAndVibeLineHi: 'सुबह की चाय और किचन का साथ · गुनगुनाने वाले मीठे हिंदी गाने · खुशनुमा घरेलू माहौल',
    signatureArtists: [
      'Alka Yagnik (अलका याग्निक)',
      'Udit Narayan (उदित नारायण)',
      'Shreya Ghoshal (श्रेया घोषाल)',
      'Sonu Nigam (सोनू निगम)',
      'Kumar Sanu (कुमार सानू)',
      'Kishore Kumar (किशोर कुमार)',
    ],
    popularSearchQueriesEn: [
      'Bartan Time online radio',
      'kitchen cooking Hindi songs radio online',
      'morning chai feel good Bollywood songs stream',
      'sing along Hindi household chores playlist',
    ],
    popularSearchQueriesHi: [
      'बर्तन टाइम रेडियो ऑनलाइन',
      'किचन में काम करते समय सुनने वाले हिंदी गाने',
      'सुबह की चाय और घर के काम के साथ बजने वाले गाने',
    ],
    popularSearchQueriesHinglish: [
      'bartan dhote waqt sunne wale Hindi gaane',
      'kitchen cooking aur morning chai radio',
      'Bartan Time Soniclet radio station',
    ],
    phoneticAndTypoVariants: [
      'Bartan Time',
      'Bartan Time Radio',
      'Bartan Wala Radio',
      'Kitchen Hindi Radio',
      'Morning Chai Radio',
      'बर्तन टाइम',
      'बर्तन टाइम के गाने',
      'किचन वाले हिंदी गाने',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & KITCHEN COMPANION',
        kickerHi: '01 · बर्तन टाइम स्टेशन परिचय और किचन का सुरीला साथी',
        headingEn: 'Turn Everyday Household Routines Into a Musical Moment',
        headingHi: 'किचन और घर के रोज़मर्रा के काम को बनाएं सुरीला और आसान',
        paragraphsEn: [
          'Everyone knows that washing dishes or prepping dinner feels twice as fast when a favorite Hindi melody is playing on the counter. Bartan Time Radio delivers a continuous flow of upbeat, familiar sing-along songs with zero need to touch your phone with wet hands.',
        ],
        paragraphsHi: [
          'किचन में बर्तन समेटते या खाना बनाते समय बार-बार गीले हाथों से फोन छूकर गाना बदलना मुश्किल होता है। बर्तन टाइम रेडियो एक बार चालू करने पर लगातार मीठे और पसंदीदा हिंदी गाने बजाता रहता है।',
        ],
        hinglishSummary:
          'Ek baar play karke phone side mein rakh dijiye — Bartan Time Radio bina ruke feel-good Hindi songs bajata rahega.',
      },
    ],
    faqs: [
      {
        questionEn: 'Why is Bartan Time Radio great for cooking and kitchen routines?',
        answerEn:
          'Because it streams continuous, hands-free sing-along Hindi songs with automatic track transitions so you never have to touch your screen with wet hands.',
        questionHi: 'किचन के काम के दौरान बर्तन टाइम रेडियो क्यों उपयोगी है?',
        answerHi:
          'क्योंकि इसे एक बार प्ले करने के बाद बार-बार फोन छूने की ज़रूरत नहीं पड़ती—गाने अपने-आप नॉन-स्टॉप चलते रहते हैं।',
      },
    ],
  },

  'corporate-majdoor': {
    stationNameHi: 'कॉर्पोरेट मज़दूर (Corporate Majdoor)',
    heroTitleEn: 'Corporate Majdoor Radio — Late-Night Coding, Deep Focus Lo-Fi & Chill Indie Hindi Radio',
    heroTitleHi: 'कॉर्पोरेट मज़दूर रेडियो — लेट-नाइट कोडिंग, ऑफिस वर्क, डीप फोकस लो-फ़ाई और सुकून भरे गाने',
    leadSummaryEn:
      'Survive deadlines, spreadsheets, and late-night deployments with Corporate Majdoor Radio on Soniclet by Kexora. Built for developers, designers, students, and remote workers, this station blends mellow Hindi Lo-Fi, acoustic indie melodies, and calm instrumental vibes with realistic monsoon rain ambience for deep concentration.',
    leadSummaryHi:
      'सॉनिकलेट (Soniclet by Kexora) का कॉर्पोरेट मज़दूर रेडियो (Corporate Majdoor Radio) ऑफिस वर्क, लेट-नाइट कोडिंग, पढ़ाई और वर्क-फ्रॉम-होम करने वालों के लिए बनाया गया है। यहाँ सुकून भरे हिंदी लो-फ़ाई (Lo-Fi), सॉफ्ट इंडी गाने और मानसून बारिश की आवाज़ के साथ गहरा फोकस मिलता है।',
    hinglishIntro:
      'Corporate Majdoor Radio par suniye office work, coding aur late-night study ke liye relaxing Hindi Lo-Fi beats, chill melodies aur monsoon rain ambience.',
    eraAndVibeLineEn: 'Late-Night Desk & Coding Flow · Deep Focus Hindi Lo-Fi & Indie · Monsoon Window Ambience · Interactive Mech-Keyboard SFX',
    eraAndVibeLineHi: 'ऑफिस डेस्क और लेट-नाइट कोडिंग · सुकून भरा हिंदी लो-फ़ाई और इंडी म्यूज़िक · मानसून बारिश के साथ डीप फोकस',
    signatureArtists: [
      'Indian Lo-Fi & Chillhop Producers',
      'Acoustic Hindi Indie Artists',
      'Arijit Singh Mellow Classics',
      'Prateek Kuhad & Indie Acoustic Vibes',
      'A.R. Rahman Ambient Melodies',
      'Mohit Chauhan Soft Hits',
    ],
    popularSearchQueriesEn: [
      'Corporate Majdoor online radio',
      'Hindi Lo-Fi radio for coding and studying',
      'office work background Hindi chill music stream',
      'Indian lofi rain ambience focus radio free',
    ],
    popularSearchQueriesHi: [
      'कॉर्पोरेट मज़दूर रेडियो ऑनलाइन',
      'ऑफिस में काम और पढ़ाई के लिए सुकून भरे हिंदी लो-फ़ाई गाने',
      'कोडिंग और फोकस के लिए बारिश की आवाज़ के साथ म्यूज़िक',
    ],
    popularSearchQueriesHinglish: [
      'Corporate Majdoor office work songs radio',
      'late night coding Hindi lofi radio with rain',
      'work from home chill Hindi songs stream',
    ],
    phoneticAndTypoVariants: [
      'Corporate Majdoor',
      'Corporate Majdur',
      'Corporate Mazdoor',
      'Corprate Majdoor',
      'Corporate Majdoor Radio',
      'Hindi Lofi Radio',
      'Coding Hindi Radio',
      'कॉर्पोरेट मज़दूर',
      'कॉर्पोरेट मजदूर रेडियो',
      'हिंदी लो-फ़ाई रेडियो',
    ],
    sections: [
      {
        id: 'sonic-identity',
        kickerEn: '01 · STATION OVERVIEW & DEEP WORK COMPANION',
        kickerHi: '01 · कॉर्पोरेट मज़दूर स्टेशन परिचय और वर्क-फोकस',
        headingEn: 'Designed for Deep Focus, Late-Night Coding & Study Sessions',
        headingHi: 'ऑफिस के काम, कोडिंग और पढ़ाई के दौरान एकाग्रता बढ़ाने वाला रेडियो',
        paragraphsEn: [
          'When you are staring at code diffs, slide decks, or exam notes at midnight, harsh transitions break your concentration. Corporate Majdoor Radio pairs gentle Hindi melodies and lo-fi textures with optional monsoon rainfall so you can stay in flow state for hours.',
        ],
        paragraphsHi: [
          'जब आप देर रात तक लैपटॉप पर काम, कोडिंग या पढ़ाई कर रहे हों, तो कॉर्पोरेट मज़दूर रेडियो के शांत गीत और मानसून बारिश का साउंड आपके दिमाग को सुकून और एकाग्रता देते हैं।',
        ],
        hinglishSummary:
          'Corporate Majdoor page par Rain Ambience on karke kaam karne se productivity aur sukoon dono badhte hain.',
      },
    ],
    faqs: [
      {
        questionEn: 'Can I layer monsoon rain sounds with Corporate Majdoor Radio while working?',
        answerEn:
          'Yes. Tap the "Rain? Monsoon Vibe" toggle on Corporate Majdoor Radio to blend continuous gentle rainfall and visual rain clouds with the music.',
        questionHi: 'क्या काम करते समय कॉर्पोरेट मज़दूर रेडियो के साथ बारिश की आवाज़ चला सकते हैं?',
        answerHi:
          'हाँ, "बारिश (Rain)" बटन दबाकर आप संगीत के साथ रिमझिम मानसून बारिश की आवाज़ और विज़ुअल्स चालू कर सकते हैं।',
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
  const slug = (theme.slug || theme.id || 'deluxe-salon')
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
