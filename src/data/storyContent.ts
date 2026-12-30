import type { AdvisorDef, AdvisorId, GameEvent, GameState, StoryTraitScores } from '../types/game';

export const ADVISORS: Record<AdvisorId, AdvisorDef> = {
  chancellor: {
    id: 'chancellor',
    name: 'Anna Kowalska',
    role: 'Szefowa Kancelarii Prezydenta',
    initials: 'AK',
    accentColor: '#D4A04A',
  },
  finance: {
    id: 'finance',
    name: 'Marek Zieliński',
    role: 'Minister Finansów',
    initials: 'MZ',
    accentColor: '#10B981',
  },
  general: {
    id: 'general',
    name: 'Gen. Tomasz Wójcik',
    role: 'Szef Sztabu Generalnego',
    initials: 'TW',
    accentColor: '#EF4444',
  },
  diplomat: {
    id: 'diplomat',
    name: 'Katarzyna Nowak',
    role: 'Minister Spraw Zagranicznych',
    initials: 'KN',
    accentColor: '#38BDF8',
  },
  scientist: {
    id: 'scientist',
    name: 'Prof. Piotr Kamiński',
    role: 'Doradca ds. Nauki i Technologii',
    initials: 'PK',
    accentColor: '#818CF8',
  },
};

export interface ChapterDef {
  id: number;
  roman: string;
  title: string;
  subtitle: string;
  startTurn: number;
}

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    roman: 'I',
    title: 'Pierwsze Sto Dni',
    subtitle: 'Ukształtuj doktrynę państwa, opanuj nastroje społeczne i zdobądź zaufanie gabinetu.',
    startTurn: 0,
  },
  {
    id: 2,
    roman: 'II',
    title: 'Próba Ognia',
    subtitle: 'Konsekwencje pierwszych decyzji wracają. Na scenie pojawiają się szpiedzy, sankcje i trudne sojusze.',
    startTurn: 10,
  },
  {
    id: 3,
    roman: 'III',
    title: 'Wyścig Mocarstw',
    subtitle: 'Świat przyspiesza. Walka o energię, technologie oraz dominację regionalną wkracza w decydującą fazę.',
    startTurn: 22,
  },
  {
    id: 4,
    roman: 'IV',
    title: 'Dziedzictwo Historii',
    subtitle: 'Twoje decyzje przesądzą, jak zapiszesz się w podręcznikach historii i czy państwo przetrwa próbę czasu.',
    startTurn: 36,
  },
];

/**
 * Main branching story events — every choice sets flags, shifts leader traits,
 * and can schedule delayed follow-up consequences months later!
 */
export const STORY_EVENTS: GameEvent[] = [
  // === AKT I: PIERWSZE STO DNI ===
  {
    id: 'story_act1_doctrine',
    title: 'Akt I: Orędzie programowe i wybór kursu',
    category: 'Polityka',
    chapter: 1,
    isStoryEvent: true,
    advisorId: 'chancellor',
    advisorQuote:
      '„Pierwsza noc w pałacu zawsze jest najcichsza. Rano naród i obce stolice usłyszą, jakim prezydentem naprawdę chcesz być.”',
    description:
      'W dzień po zaprzysiężeniu cały gabinet czeka na Twój strategiczny manifest. Kierunek, który dziś ogłosisz, zdefiniuje priorytety rządu i przyszłe wydarzenia.',
    choices: [
      {
        id: 'doctrine_growth',
        label: 'Kurs na wolny rynek i wielkie inwestycje',
        effectSummary: '−6 mld $ · +2,2% PKB · +5% poparcia',
        consequenceNote: 'Rozpoczęto doktrynę wzrostu — za kilka miesięcy pojawią się inwestorzy, ale i presja na regulacje.',
        setFlag: 'doktryna_gospodarka',
        scheduleEventId: 'story_fu_oligarchs',
        scheduleDelayTurns: 5,
        traitDelta: { reform: 2, diplomacy: 1 },
        effects: { treasury: -6, gdpMultiplier: 1.022, approval: 5, stability: 2 },
      },
      {
        id: 'doctrine_fortress',
        label: 'Kurs na bezpieczeństwo i silną armię',
        effectSummary: '−8 mld $ · +9% siły armii · +4% stabilności',
        consequenceNote: 'Ogłoszono doktrynę Twierdzy — wywiad wkrótce wykryje zainteresowanie sąsiednich mocarstw.',
        setFlag: 'doktryna_twierdza',
        scheduleEventId: 'story_fu_border_spy',
        scheduleDelayTurns: 5,
        traitDelta: { iron: 2 },
        effects: { treasury: -8, militaryBoost: 1.09, stability: 4, globalRelation: -3 },
      },
      {
        id: 'doctrine_diplomacy',
        label: 'Kurs na sojusze, naukę i dialog w ONZ',
        effectSummary: '+15 wpływów · +18 pkt badań · +6 relacji globalnych',
        consequenceNote: 'Postawiono na dyplomację i innowacje — wkrótce otrzymasz zaproszenie na przełomowy szczyt.',
        setFlag: 'doktryna_dialog',
        scheduleEventId: 'story_fu_secret_summit',
        scheduleDelayTurns: 5,
        traitDelta: { diplomacy: 2, science: 1 },
        effects: { diplomaticInfluence: 15, research: 18, globalRelation: 6, approval: 3, unReputation: 8 },
      },
    ],
  },

  // === FOLLOW-UPS TO ACT I ===
  {
    id: 'story_fu_oligarchs',
    title: 'Cień wielkiego kapitału',
    category: 'Gospodarka',
    chapter: 1,
    isStoryEvent: true,
    advisorId: 'finance',
    advisorQuote:
      '„Panie Prezydencie, po ogłoszeniu planu inwestycji przyszli do mnie najbogatsi przemysłowcy. Mają pieniądze — ale i własne żądania.”',
    description:
      'Grupa krajowych koncernów oferuje sfinansowanie modernizacji sieci i kolei w zamian za korzystne ulgi podatkowe oraz wpływ na ustawę przetargową.',
    choices: [
      {
        id: 'accept_deal',
        label: 'Przyjmij ich propozycję dla szybkiego wzrostu',
        effectSummary: '+16 mld $ · +2% PKB · +9 korupcji',
        consequenceNote: 'Skarb państwa się zapełnił, lecz niezależni dziennikarze zaczęli śledztwo.',
        setFlag: 'afera_kapital',
        scheduleEventId: 'story_act2_whistleblower',
        scheduleDelayTurns: 6,
        traitDelta: { reform: 1, iron: 1 },
        effects: { treasury: 16, gdpMultiplier: 1.02, corruption: 9, approval: -2 },
      },
      {
        id: 'reject_deal',
        label: 'Odmów i wprowadź przejrzyste przetargi',
        effectSummary: '−8 korupcji · +7% poparcia · −2% stabilności',
        consequenceNote: 'Obroniłeś niezależność państwa. Opinia publiczna docenia twarde zasady.',
        setFlag: 'czyste_rece',
        traitDelta: { reform: 2, diplomacy: 1 },
        effects: { corruption: -8, approval: 7, stability: -2, unReputation: 5 },
      },
    ],
  },

  {
    id: 'story_fu_border_spy',
    title: 'Kret w Sztabie Generalnym',
    category: 'Bezpieczeństwo',
    chapter: 1,
    isStoryEvent: true,
    advisorId: 'general',
    advisorQuote:
      '„Twoja doktryna Twierdzy zadziałała szybciej, niż sądziłem. Wywiad namierzył oficera, który przekazywał plany mobilizacji na zewnątrz.”',
    description:
      'Po zaostrzeniu kursu obronnego kontrwywiad przechwycił zaszyfrowaną wiadomość z wnętrza ministerstwa. Sprawę można rozegrać cicho lub publicznie.',
    choices: [
      {
        id: 'double_agent',
        label: 'Odwróć agenta i karm rywali fałszywymi danymi',
        effectSummary: '+14 pkt wpływów · +6% siły armii · +20 pkt badań',
        consequenceNote: 'Operacja dezinformacyjna się powiodła — zyskujesz przewagę informacyjną w regionie.',
        setFlag: 'mistrz_wywiadu',
        traitDelta: { iron: 1, science: 2 },
        effects: { diplomaticInfluence: 14, militaryBoost: 1.06, research: 20 },
      },
      {
        id: 'public_trial',
        label: 'Aresztuj zdrajcę i zaostrz kontrolę wewnętrzną',
        effectSummary: '−10 terroryzmu · −6 korupcji · −4 relacje globalne',
        consequenceNote: 'Pokaz zdecydowania wzmocnił dyscyplinę w armii, ale zaniepokoił dyplomatów.',
        setFlag: 'twarda_reka',
        traitDelta: { iron: 2 },
        effects: { terrorism: -10, corruption: -6, globalRelation: -4, approval: 4, stability: 3 },
      },
    ],
  },

  {
    id: 'story_fu_secret_summit',
    title: 'Tajna propozycja korytarza strategicznego',
    category: 'Dyplomacja',
    chapter: 1,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„Na marginesie szczytu minister z mocarstwa regionalnego poprosił o rozmowę bez tłumaczy. Na stole leży układ, który zmieni mapę handlu.”',
    description:
      'W odpowiedzi na Twoją politykę otwarcia zaproponowano wspólny projekt energetyczno-logistyczny. Przyniesie ogromne zyski, ale zwiąże Cię politycznie z silnym partnerem.',
    choices: [
      {
        id: 'sign_corridor',
        label: 'Podpisz porozumienie strategiczne',
        effectSummary: '+18 mld $ · +2,4% PKB · +8 relacji globalnych',
        consequenceNote: 'Korytarz ruszył, a wpływy Twojego kraju w regionie wyraźnie wzrosły.',
        setFlag: 'architekt_paktu',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { treasury: 18, gdpMultiplier: 1.024, globalRelation: 8, diplomaticInfluence: 12 },
      },
      {
        id: 'keep_neutral',
        label: 'Zachowaj pełną suwerenność i zaproponuj forum ONZ',
        effectSummary: '+12 reputacji ONZ · +18 pkt badań · +4% stabilności',
        consequenceNote: 'Uniknąłeś zależności od jednego gracza, budując opinię niezależnego lidera.',
        setFlag: 'niezalezny_gracz',
        traitDelta: { diplomacy: 1, science: 1 },
        effects: { unReputation: 12, research: 18, stability: 4, approval: 3 },
      },
    ],
  },

  // === AKT II: PRÓBA OGNIA ===
  {
    id: 'story_act2_whistleblower',
    title: 'Akt II: Przeciek z Pałacu Prezydenckiego',
    category: 'Polityka',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'chancellor',
    advisorQuote:
      '„Telewizje szykują wieczorne wydanie specjalne. Ktoś z naszego kręgu wyniósł notatki ze spotkań z biznesem. Masz dwie godziny na decyzję.”',
    description:
      'Skandal korupcyjny grozi paraliżem rządu i falą protestów w całym kraju. Opozycja zapowiada wniosek o wotum nieufności.',
    choices: [
      {
        id: 'full_transparency',
        label: 'Ujawnij dokumenty i zdymisjonuj zamieszanych',
        effectSummary: '−14 korupcji · +9% poparcia · −5 mld $',
        consequenceNote: 'Odwaga polityczna ugasiła kryzys — media piszą o historycznej uczciwości.',
        setFlag: 'przelom_przejrzystosci',
        traitDelta: { reform: 2, diplomacy: 1 },
        effects: { corruption: -14, approval: 9, treasury: -5, stability: 4 },
      },
      {
        id: 'counter_narrative',
        label: 'Przeprowadź kontrofensywę medialną i wycisz sprawę',
        effectSummary: '−6% poparcia · −5% stabilności · +8 mld $',
        consequenceNote: 'Sprawa ucichła na chwilę, lecz zaufanie części obywateli zostało nadszarpnięte.',
        traitDelta: { iron: 2 },
        effects: { approval: -6, stability: -5, treasury: 8, corruption: 4 },
      },
    ],
  },

  {
    id: 'story_act2_energy_ultimatum',
    title: 'Akt II: Szantaż surowcowy',
    category: 'Dyplomacja',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„Dostawy ropy i gazu spadły o jedną trzecią w ciągu tygodnia. Jeśli nie zareagujemy przed zimą, przemysł zwolni, a ludzie wyjdą na ulice.”',
    description:
      'Napięcia międzynarodowe uderzyły w globalne szlaki transportowe. Musisz wybrać między drogim uniezależnieniem się a ryzykownym kompromisem.',
    choices: [
      {
        id: 'diversify_now',
        label: 'Zbuduj alternatywne terminale i nowe sieci',
        effectSummary: '−16 mld $ · +25 pkt badań · −0,7% inflacji',
        consequenceNote: 'Uniezależnienie kosztowało drogo, ale dało krajowi trwałą odporność energetyczną.',
        setFlag: 'niezaleznosc_energ',
        scheduleEventId: 'story_act3_quantum_leap',
        scheduleDelayTurns: 8,
        traitDelta: { science: 2, reform: 1 },
        effects: { treasury: -16, research: 25, inflation: -0.7, stability: 5 },
      },
      {
        id: 'negotiate_truce',
        label: 'Wynegocjuj tymczasowe zawieszenie ceł i embargo',
        effectSummary: '+6 mld $ · +6 relacji globalnych · −4% poparcia',
        consequenceNote: 'Kryzys zażegnano szybko, choć krytycy zarzucają Ci zbyt miękką postawę.',
        traitDelta: { diplomacy: 2 },
        effects: { treasury: 6, globalRelation: 6, approval: -4, inflation: -0.3 },
      },
      {
        id: 'strategic_reserve',
        label: 'Ogłoś mobilizację rezerw i ochronę floty handlowej',
        effectSummary: '−10 mld $ · +8% siły armii · +4% stabilności',
        consequenceNote: 'Państwo pokazało stanowczość, gwarantując ciągłość dostaw własnymi siłami.',
        traitDelta: { iron: 2 },
        effects: { treasury: -10, militaryBoost: 1.08, stability: 4, approval: 3 },
      },
    ],
  },

  // === AKT III: WYŚCIG MOCARSTW ===
  {
    id: 'story_act3_quantum_leap',
    title: 'Akt III: Przełom projektu „Horyzont”',
    category: 'Gospodarka',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'scientist',
    advisorQuote:
      '„Kiedy postawiłeś na niezależną infrastrukturę, moi ludzie nie siedzieli bezczynnie. Mamy działający prototyp systemu następnej generacji.”',
    description:
      'Krajowe konsorcjum badawcze wyprzedziło konkurencję z całego świata. Teraz decydujesz, czy projekt stanie się otwartą marką narodową, czy tajnym atutem armii.',
    choices: [
      {
        id: 'civilian_boom',
        label: 'Wdróż technologię w gospodarce i eksporcie',
        effectSummary: '−10 mld $ · +3,5% PKB · +35 pkt badań',
        consequenceNote: 'Rozpoczął się boom technologiczny — świat nazywa Twój kraj nowym tygrysem gospodarczym.',
        setFlag: 'tygrys_tech',
        traitDelta: { science: 2, reform: 2 },
        effects: { treasury: -10, gdpMultiplier: 1.035, research: 35, approval: 8 },
      },
      {
        id: 'military_secret',
        label: 'Utajnij projekt dla sił zbrojnych i obrony',
        effectSummary: '+15% siły armii · +25 pkt badań · −4 relacje globalne',
        consequenceNote: 'Sztab Generalny zyskał technologię przewagi, której nikt nie potrafi jeszcze skopiować.',
        setFlag: 'tajna_tarcza',
        traitDelta: { iron: 2, science: 1 },
        effects: { militaryBoost: 1.15, research: 25, globalRelation: -4, stability: 6 },
      },
    ],
  },

  {
    id: 'story_act3_coalition',
    title: 'Akt III: Próba sił w ONZ',
    category: 'Dyplomacja',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„Świat dzieli się na dwa bloki. Obie strony pytają, po czyjej stronie staniesz przed najważniejszym głosowaniem dekady.”',
    description:
      'Na forum międzynarodowym waży się kształt nowego porządku bezpieczeństwa i handlu. Twoja decyzja ustawi relacje z mocarstwami na długie lata.',
    choices: [
      {
        id: 'build_own_bloc',
        label: 'Powołaj własną koalicję państw średnich',
        effectSummary: '−12 mld $ · +30 wpływów · +18 reputacji ONZ',
        consequenceNote: 'Twój kraj stał się głosem całego regionu i niezależnym biegunem dyplomacji.',
        setFlag: 'lider_regionu',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { treasury: -12, diplomaticInfluence: 30, unReputation: 18, globalRelation: 8 },
      },
      {
        id: 'align_security',
        label: 'Zacieśnij sojusz obronny z najsilniejszymi',
        effectSummary: '+12% siły armii · +10 relacji globalnych',
        consequenceNote: 'Bezpieczeństwo granic zostało wzmocnione wspólnymi gwarancjami i ćwiczeniami.',
        traitDelta: { iron: 1, diplomacy: 2 },
        effects: { militaryBoost: 1.12, globalRelation: 10, stability: 6 },
      },
      {
        id: 'armed_neutrality',
        label: 'Ogłoś uzbrojoną neutralność i zwiększ produkcję',
        effectSummary: '+2,0% PKB · +8% siły armii · −6 relacji',
        consequenceNote: 'Postawiłeś na samowystarczalność — nikt nie może dyktować Ci warunków.',
        traitDelta: { iron: 2, reform: 1 },
        effects: { gdpMultiplier: 1.02, militaryBoost: 1.08, globalRelation: -6, approval: 5 },
      },
    ],
  },

  // === AKT IV: DZIEDZICTWO HISTORII ===
  {
    id: 'story_act4_legacy',
    title: 'Akt IV: Testament kadencji i nowa konstytucja',
    category: 'Polityka',
    chapter: 4,
    isStoryEvent: true,
    advisorId: 'chancellor',
    advisorQuote:
      '„Przeszliśmy razem długą drogę — kryzysy, triumfy i nieprzespane noce. Nadszedł moment, by na stałe wpisać Twoją wizję w fundament państwa.”',
    description:
      'Twoja prezydentura osiągnęła punkt zwrotny. Zaproponuj narodowi wielką reformę ustrojową i plan na kolejne dziesięciolecie.',
    choices: [
      {
        id: 'legacy_prosperity',
        label: 'Karta Nowoczesnej Gospodarki i Nauki',
        effectSummary: '+4% PKB · +60 pkt badań · +10% poparcia',
        consequenceNote: 'Zbudowałeś fundament państwa innowacji, zamożności i silnych instytucji.',
        setFlag: 'dziedzictwo_rozwoj',
        traitDelta: { reform: 2, science: 2 },
        effects: { gdpMultiplier: 1.04, research: 60, approval: 10, stability: 6 },
      },
      {
        id: 'legacy_peace',
        label: 'Globalny Pakt Pokoju i Współpracy',
        effectSummary: '+25 reputacji ONZ · +14 relacji globalnych · +12% stabilności',
        consequenceNote: 'Świat zapamięta Cię jako architekta stabilizacji i historycznych porozumień.',
        setFlag: 'dziedzictwo_pokoj',
        traitDelta: { diplomacy: 3 },
        effects: { unReputation: 25, globalRelation: 14, stability: 12, approval: 8 },
      },
      {
        id: 'legacy_empire',
        label: 'Doktryna Mocarstwowej Suwerenności',
        effectSummary: '+20% siły armii · +12% stabilności · −10 korupcji',
        consequenceNote: 'Państwo osiągnęło bezprecedensową siłę, budząc respekt od oceanu do oceanu.',
        setFlag: 'dziedzictwo_sila',
        traitDelta: { iron: 3 },
        effects: { militaryBoost: 1.2, stability: 12, corruption: -10, approval: 6 },
      },
    ],
  },

  // === DODATKOWE DRAMATYCZNE WĄTKI FABULARNE ===
  {
    id: 'story_cyber_blackout',
    title: 'Operacja „Czarny Ekran”: atak na sieć energetyczną',
    category: 'Bezpieczeństwo',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'scientist',
    advisorQuote:
      '„Trzy prowincje straciły zasilanie, a system bankowy ledwo dyszy. Ślady prowadzą do grupy sponsorowanej przez obce mocarstwo.”',
    description:
      'Skoordynowany cyberatak sparaliżował część infrastruktury krytycznej. Opinia publiczna oczekuje natychmiastowej odpowiedzi rządu.',
    choices: [
      {
        id: 'cyber_retaliate',
        label: 'Przeprowadź odwetowy atak na serwery agresora',
        effectSummary: '−6 mld $ · +10% siły armii · −8 relacji globalnych',
        consequenceNote: 'Świat zrozumiał, że Twój kraj potrafi odpowiedzieć ciosem za cios w cyberprzestrzeni.',
        setFlag: 'cyber_odwet',
        traitDelta: { iron: 2, science: 1 },
        effects: { treasury: -6, militaryBoost: 1.1, globalRelation: -8, approval: 5 },
      },
      {
        id: 'cyber_fortress',
        label: 'Zbuduj narodową tarczę cybernetyczną',
        effectSummary: '−10 mld $ · +35 pkt badań · +8% stabilności',
        consequenceNote: 'Sieć energetyczna i banki zyskały ochronę na najwyższym światowym poziomie.',
        setFlag: 'cyber_tarcza',
        traitDelta: { science: 2, reform: 1 },
        effects: { treasury: -10, research: 35, stability: 8, terrorism: -4 },
      },
      {
        id: 'cyber_tribunal',
        label: 'Upublicznij dowody i zażądaj sankcji ONZ',
        effectSummary: '+14 reputacji ONZ · +12 wpływów · −4% stabilności',
        consequenceNote: 'Międzynarodowe potępienie wzmocniło Twoją pozycję dyplomatyczną.',
        traitDelta: { diplomacy: 2 },
        effects: { unReputation: 14, diplomaticInfluence: 12, stability: -4 },
      },
    ],
  },
  {
    id: 'story_bank_run',
    title: 'Gorączka wypłat: kryzys zaufania do banków',
    category: 'Gospodarka',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'finance',
    advisorQuote:
      '„Kolejki pod bankami rosną z godziny na godzinę. Jeśli do wieczora nie uspokoimy rynków, panika rozleje się na całą gospodarkę.”',
    description:
      'Plotka o niewypłacalności dużego banku komercyjnego wywołała masowe wypłaty oszczędności. Gabinet jest podzielony co do skali interwencji.',
    choices: [
      {
        id: 'bank_bailout',
        label: 'Pełne gwarancje państwowe i ratunek dla banku',
        effectSummary: '−18 mld $ · +8% stabilności · +5% poparcia',
        consequenceNote: 'Panika wygasła w ciągu doby, a oszczędności obywateli pozostały bezpieczne.',
        traitDelta: { reform: 2 },
        effects: { treasury: -18, stability: 8, approval: 5, inflation: 0.6 },
      },
      {
        id: 'bank_restructure',
        label: 'Nacjonalizacja aktywów i proces przeciw zarządowi',
        effectSummary: '−6 mld $ · −8 korupcji · +7% poparcia · −1,5% PKB',
        consequenceNote: 'Społeczeństwo doceniło stanowczą walkę z nadużyciami finansowymi.',
        traitDelta: { iron: 2, reform: 1 },
        effects: { treasury: -6, corruption: -8, approval: 7, gdpMultiplier: 0.985 },
      },
      {
        id: 'bank_rates',
        label: 'Wstrzymaj wypłaty na 72 godziny i ustabilizuj kurs',
        effectSummary: '−1,0% inflacji · −10% poparcia · +4% stabilności',
        consequenceNote: 'Rynki doceniły zimną krew, lecz obywatele długo nie zapomną blokady kont.',
        traitDelta: { iron: 1 },
        effects: { inflation: -1.0, approval: -10, stability: 4 },
      },
    ],
  },
  {
    id: 'story_regional_reconciliation',
    title: 'Szczyt Historycznego Pojednania w regionie',
    category: 'Dyplomacja',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„Dawne urazy wciąż dzielą stolice sąsiadów. Wystarczy jeden odważny gest, by otworzyć drzwi do wspólnej strefy pokoju.”',
    description:
      'Stare spory graniczne od dekad hamowały handel i inwestycje. Przywódcy sąsiednich państw zaproponowali zwołanie wielkiego szczytu pojednania.',
    choices: [
      {
        id: 'reconcile_open',
        label: 'Podpisz kartę otwartych granic i wspólnego rynku',
        effectSummary: '+12 relacji globalnych · +2,5% PKB · +16 wpływów',
        consequenceNote: 'Nowe korytarze handlowe ożywiły region i wzmocniły Twoją pozycję lidera.',
        setFlag: 'lider_pojednania',
        traitDelta: { diplomacy: 3, reform: 1 },
        effects: { globalRelation: 12, gdpMultiplier: 1.025, diplomaticInfluence: 16, approval: 5 },
      },
      {
        id: 'reconcile_guard',
        label: 'Warunkowe porozumienie z gwarancjami granic',
        effectSummary: '+6 relacji globalnych · +8% stabilności · +8 reputacji ONZ',
        consequenceNote: 'Pragmatyczny kompromis przyniósł spokój bez ustępstw w kwestii suwerenności.',
        traitDelta: { diplomacy: 1, iron: 1 },
        effects: { globalRelation: 6, stability: 8, unReputation: 8 },
      },
      {
        id: 'reconcile_reject',
        label: 'Odrzuć kompromis i umocnij wizerunek twardego lidera',
        effectSummary: '+9% poparcia · +8% siły armii · −8 relacji globalnych',
        consequenceNote: 'Konserwatywna część elektoratu przyjęła Twoją stanowczość z entuzjazmem.',
        traitDelta: { iron: 2 },
        effects: { approval: 9, militaryBoost: 1.08, globalRelation: -8 },
      },
    ],
  },
  {
    id: 'story_arctic_deposit',
    title: 'Przełomowe odkrycie złóż surowców krytycznych',
    category: 'Gospodarka',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'general',
    advisorQuote:
      '„Geolodzy potwierdzili gigantyczne pokłady litu i metali rzadkich. Mocarstwa już zaczęły słać noty dyplomatyczne z pytaniem o dostęp.”',
    description:
      'Odkrycie może zmienić układ sił w nowoczesnym przemyśle baterii, zbrojeń i półprzewodników. Czas zdecydować, kto wykorzysta te zasoby.',
    choices: [
      {
        id: 'arctic_national',
        label: 'Zastrzeż wydobycie wyłącznie dla krajowych koncernów',
        effectSummary: '−14 mld $ · +4,0% PKB · +25 pkt badań · −4 relacji',
        consequenceNote: 'Narodowy gigant surowcowy stał się kołem zamachowym eksportu technologicznego.',
        traitDelta: { iron: 1, science: 2 },
        effects: { treasury: -14, gdpMultiplier: 1.04, research: 25, globalRelation: -4 },
      },
      {
        id: 'arctic_consortium',
        label: 'Utwórz międzynarodowe konsorcjum inwestycyjne',
        effectSummary: '+22 mld $ · +10 relacji globalnych · +14 reputacji ONZ',
        consequenceNote: 'Do kraju popłynął kapitał i najnowocześniejsze technologie z całego świata.',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { treasury: 22, globalRelation: 10, unReputation: 14 },
      },
      {
        id: 'arctic_reserve',
        label: 'Utwórz strategiczną rezerwę państwa i strefę ochrony',
        effectSummary: '+10% poparcia · +9% stabilności · +18 wpływów',
        consequenceNote: 'Zasoby zachowano dla przyszłych pokoleń, co przyniosło szerokie poparcie społeczne.',
        traitDelta: { reform: 2, diplomacy: 1 },
        effects: { approval: 10, stability: 9, diplomaticInfluence: 18 },
      },
    ],
  },
  // === NOWE KRYZYSY GEOPOLITYCZNE (STYL WN 2) ===
  {
    id: 'story_border_crisis',
    title: 'Kryzys migracyjny i napięcie na granicy',
    category: 'Bezpieczeństwo',
    chapter: 1,
    isStoryEvent: true,
    advisorId: 'general',
    advisorQuote:
      '„Na wschodnich przejściach zgromadziły się tysiące ludzi. Sąsiedni rząd gra na emocjach i testuje naszą reakcję.”',
    description:
      'Nagły napływ uchodźców wywołał spór w całym kraju. Media żądają natychmiastowej decyzji: twarda blokada czy kontrolowana pomoc.',
    choices: [
      {
        id: 'border_lockdown',
        label: 'Wzmocnij straż graniczną i ogłoś strefę buforową',
        effectSummary: '−5 mld $ · +8% stabilności · −6 reputacji ONZ · +5% poparcia',
        consequenceNote: 'Granica została uszczelniona, lecz organizacje międzynarodowe zgłosiły zastrzeżenia.',
        setFlag: 'twarda_granica',
        traitDelta: { iron: 2 },
        effects: { treasury: -5, stability: 8, unReputation: -6, approval: 5 },
      },
      {
        id: 'border_humanitarian',
        label: 'Otwórz korytarz humanitarny pod patronatem ONZ',
        effectSummary: '−8 mld $ · +14 reputacji ONZ · +8 relacji globalnych · −3% stabilności',
        consequenceNote: 'Świat docenił Twoją postawę, a kraj zyskał realną pomoc finansową w przyszłości.',
        setFlag: 'otwarte_serce',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { treasury: -8, unReputation: 14, globalRelation: 8, stability: -3 },
      },
    ],
  },
  {
    id: 'story_generals_plot',
    title: 'Napięcie w sztabie: groźba puczu',
    category: 'Polityka',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'chancellor',
    advisorQuote:
      '„Kontrwywiad donosi o tajnych spotkaniach grupy niezadowolonych generałów. Czas przeciąć sprawę, zanim wyjdzie z koszar.”',
    description:
      'Część dowództwa oskarża rząd o zbyt łagodną politykę i potajemnie sonduje poparcie dla przejęcia władzy.',
    choices: [
      {
        id: 'purge_plotters',
        label: 'Natychmiast zdymisjonuj spiskowców i powołaj wiernych oficerów',
        effectSummary: '+10% stabilności · −6% siły armii · +6% poparcia',
        consequenceNote: 'Cywilna kontrola nad armią została uratowana kosztem chwilowego osłabienia kadr.',
        setFlag: 'wierna_armia',
        traitDelta: { reform: 2, iron: 1 },
        effects: { stability: 10, militaryBoost: 0.94, approval: 6 },
      },
      {
        id: 'buy_loyalty',
        label: 'Zwiększ żołd i modernizację armii w zamian za lojalność',
        effectSummary: '−14 mld $ · +12% siły armii · +4% stabilności',
        consequenceNote: 'Generałowie wrócili do obowiązków, a armia zyskała potężne dofinansowanie.',
        traitDelta: { iron: 2 },
        effects: { treasury: -14, militaryBoost: 1.12, stability: 4 },
      },
      {
        id: 'arrest_secret',
        label: 'Uruchom tajną operację służb i zdobądź dowody',
        effectSummary: '−6 mld $ · −8 korupcji · +12 wpływów',
        consequenceNote: 'Kryzys rozbrojono po cichu, bez paniki na ulicach i na rynkach.',
        setFlag: 'mistrz_wywiadu',
        traitDelta: { science: 1, iron: 2 },
        effects: { treasury: -6, corruption: -8, diplomaticInfluence: 12, stability: 6 },
      },
    ],
  },
  {
    id: 'story_strait_blockade',
    title: 'Blokada cieśniny handlowej',
    category: 'Dyplomacja',
    chapter: 2,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„Kluczowy szlak morski został zablokowany przez flotę nieprzyjaznego państwa. Ceny frachtu wystrzeliły w górę w ciągu 24 godzin.”',
    description:
      'Wstrzymanie transportu kontenerów grozi inflacją i brakami w fabrykach. Świat patrzy, kto pierwszy przełamie impas.',
    choices: [
      {
        id: 'naval_escort',
        label: 'Wyślij okręty eskortujące konwoje handlowe',
        effectSummary: '−9 mld $ · +9% siły armii · +10 wpływów · −5 relacji',
        consequenceNote: 'Konwoje przeszły bez strat, a Twoja marynarka zyskała szacunek na morzach.',
        traitDelta: { iron: 2 },
        effects: { treasury: -9, militaryBoost: 1.09, diplomaticInfluence: 10, globalRelation: -5 },
      },
      {
        id: 'un_coalition',
        label: 'Zbuduj koalicję dyplomatyczną i wywrzyj presję sankcji',
        effectSummary: '+15 reputacji ONZ · +8 relacji globalnych · −0,5% inflacji',
        consequenceNote: 'Blokadę zniesiono pod naciskiem światowej opinii publicznej.',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { unReputation: 15, globalRelation: 8, inflation: -0.5 },
      },
    ],
  },
  {
    id: 'story_chip_war',
    title: 'Wojna celna o półprzewodniki',
    category: 'Gospodarka',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'scientist',
    advisorQuote:
      '„Największe potęgi technologiczne wprowadziły embargo na eksport chipów. Albo zbudujemy własne fabryki, albo staniemy w miejscu.”',
    description:
      'Globalny łańcuch dostaw nowoczesnej elektroniki załamał się. To historyczny moment, by zdecydować o przyszłości przemysłu.',
    choices: [
      {
        id: 'domestic_fabs',
        label: 'Zainwestuj w krajową dolinę półprzewodników',
        effectSummary: '−20 mld $ · +45 pkt badań · +3,2% PKB',
        consequenceNote: 'Narodowe zakłady chipów stały się dumą regionu i magnesem dla talentów.',
        setFlag: 'chip_mocarstwo',
        traitDelta: { science: 3, reform: 1 },
        effects: { treasury: -20, research: 45, gdpMultiplier: 1.032 },
      },
      {
        id: 'tariffs_counter',
        label: 'Nałóż odwetowe cła i zabezpiecz zapasy',
        effectSummary: '+14 mld $ · −4 relacje globalne · +4% stabilności',
        consequenceNote: 'Krótkoterminowo budżet zyskał, choć napięcia handlowe wzrosły.',
        traitDelta: { iron: 1, reform: 1 },
        effects: { treasury: 14, globalRelation: -4, stability: 4 },
      },
    ],
  },
  {
    id: 'story_neighbor_revolution',
    title: 'Rewolucja w państwie sąsiednim',
    category: 'Dyplomacja',
    chapter: 3,
    isStoryEvent: true,
    advisorId: 'diplomat',
    advisorQuote:
      '„W stolicy naszego sąsiada płoną barykady, a dawny rząd prosi o azyl. Nowe władze czekają na nasz pierwszy telefon.”',
    description:
      'Gwałtowny przewrót u granic otwiera zarówno zagrożenie destabilizacji, jak i szansę na historyczny sojusz.',
    choices: [
      {
        id: 'support_new_gov',
        label: 'Uznaj nowe władze i wyślij pakiet pomocowy',
        effectSummary: '−10 mld $ · +18 wpływów · +10 relacji globalnych · +10 ONZ',
        consequenceNote: 'Nowy rząd stał się Twoim wdzięcznym partnerem w regionie.',
        traitDelta: { diplomacy: 2, reform: 1 },
        effects: { treasury: -10, diplomaticInfluence: 18, globalRelation: 10, unReputation: 10 },
      },
      {
        id: 'secure_border_watch',
        label: 'Zabezpiecz granicę i zachowaj chłodny dystans',
        effectSummary: '+8% stabilności · +6% siły armii · +4% poparcia',
        consequenceNote: 'Państwo uniknęło wciągnięcia w cudzy chaos i wzmocniło obronę.',
        traitDelta: { iron: 2 },
        effects: { stability: 8, militaryBoost: 1.06, approval: 4 },
      },
    ],
  },
];

export interface StoryMission {
  id: string;
  chapter: number;
  title: string;
  description: string;
  rewardLabel: string;
  reward: {
    treasury?: number;
    research?: number;
    influence?: number;
    approval?: number;
    stability?: number;
    unReputation?: number;
  };
  progress: (state: GameState) => { current: number; target: number };
}

export const STORY_MISSIONS: StoryMission[] = [
  {
    id: 'm_embassies_2',
    chapter: 1,
    title: 'Sieć placówek dyplomatycznych',
    description: 'Otwórz ambasady w co najmniej 2 państwach na mapie świata.',
    rewardLabel: '+8 mld $ · +12 wpływów',
    reward: { treasury: 8, influence: 12 },
    progress: (s) => ({
      current: Object.values(s.countries).filter((c) => c.ownerId === c.id && c.id !== s.playerCountryId && c.hasEmbassy).length,
      target: 2,
    }),
  },
  {
    id: 'm_first_trade',
    chapter: 1,
    title: 'Pierwszy partner handlowy',
    description: 'Podpisz umowę handlową z dowolnym krajem.',
    rewardLabel: '+10 mld $ · +4% poparcia',
    reward: { treasury: 10, approval: 4 },
    progress: (s) => ({
      current: Object.values(s.countries).filter((c) => c.ownerId === c.id && c.treaties.includes('trade')).length,
      target: 1,
    }),
  },
  {
    id: 'm_ministries_3',
    chapter: 1,
    title: 'Modernizacja rządu',
    description: 'Rozwiń 3 dowolne ministerstwa co najmniej do poziomu 3.',
    rewardLabel: '+20 pkt badań · +4% stabilności',
    reward: { research: 20, stability: 4 },
    progress: (s) => ({
      current: Object.values(s.ministries).filter((lvl) => lvl >= 3).length,
      target: 3,
    }),
  },
  {
    id: 'm_spy_network',
    chapter: 2,
    title: 'Oczy i uszy wywiadu',
    description: 'Załóż pierwszą siatkę szpiegowską w obcym państwie.',
    rewardLabel: '+14 wpływów · +6 mld $',
    reward: { influence: 14, treasury: 6 },
    progress: (s) => ({
      current: Object.values(s.countries).filter((c) => c.ownerId === c.id && c.spyNetwork).length,
      target: 1,
    }),
  },
  {
    id: 'm_first_tech',
    chapter: 2,
    title: 'Skok technologiczny',
    description: 'Odblokuj swoją pierwszą technologię państwową.',
    rewardLabel: '+25 pkt badań · +5% poparcia',
    reward: { research: 25, approval: 5 },
    progress: (s) => ({
      current: (s.unlockedTechs ?? []).length,
      target: 1,
    }),
  },
  {
    id: 'm_alliance',
    chapter: 2,
    title: 'Strategiczny sojusznik',
    description: 'Zawrzyj sojusz militarny z innym państwem.',
    rewardLabel: '+16 wpływów · +8 ONZ',
    reward: { influence: 16, unReputation: 8 },
    progress: (s) => ({
      current: Object.values(s.countries).filter((c) => c.ownerId === c.id && c.treaties.includes('alliance')).length,
      target: 1,
    }),
  },
  {
    id: 'm_un_leader',
    chapter: 3,
    title: 'Autorytet na forum ONZ',
    description: 'Osiągnij reputację w ONZ na poziomie co najmniej 75 punktów.',
    rewardLabel: '+18 wpływów · +6% poparcia',
    reward: { influence: 18, approval: 6 },
    progress: (s) => ({
      current: Math.round(s.unReputation),
      target: 75,
    }),
  },
  {
    id: 'm_expansion',
    chapter: 3,
    title: 'Nowe granice państwa',
    description: 'Zintegruj pierwsze państwo poprzez pokojową unię lub podbój.',
    rewardLabel: '+28 mld $ · +18 wpływów',
    reward: { treasury: 28, influence: 18 },
    progress: (s) => ({
      current: s.stats.countriesAnnexed,
      target: 1,
    }),
  },
  {
    id: 'm_tech_power',
    chapter: 4,
    title: 'Supermocarstwo XXI wieku',
    description: 'Odblokuj 4 technologie, aby zbudować trwałą przewagę cywilizacyjną.',
    rewardLabel: '+45 mld $ · +10% poparcia',
    reward: { treasury: 45, approval: 10 },
    progress: (s) => ({
      current: (s.unlockedTechs ?? []).length,
      target: 4,
    }),
  },
];

export function computeLegacyEpilogue(state: GameState): { title: string; epilogue: string } {
  const traits: StoryTraitScores = state.storyTraits ?? {
    reform: 0,
    iron: 0,
    diplomacy: 0,
    science: 0,
  };
  const player = state.countries[state.playerCountryId];
  const flags = state.storyFlags ?? [];

  const maxVal = Math.max(traits.reform, traits.iron, traits.diplomacy, traits.science);

  if (maxVal === 0) {
    return {
      title: 'Pragmatyczny Przywódca',
      epilogue: `Pod rządami prezydenta ${state.presidentName} ${player.name} przeszło przez burzliwe lata współczesnej geopolityki, zachowując ciągłość instytucji i równowagę między rozwojem a bezpieczeństwem.`,
    };
  }

  if (traits.iron >= traits.reform && traits.iron >= traits.diplomacy && traits.iron >= traits.science) {
    return {
      title: flags.includes('mistrz_wywiadu') ? 'Cichy Architekt Potęgi' : 'Żelazny Strateg',
      epilogue: `Historia zapamięta kadencję prezydenta ${state.presidentName} jako erę niezłomnej suwerenności. ${player.name} zbudowało siłę militarną i służby, które wymusiły szacunek największych mocarstw świata.`,
    };
  }

  if (traits.science >= traits.reform && traits.science >= traits.diplomacy) {
    return {
      title: 'Wizjoner Przyszłości',
      epilogue: `Dzięki śmiałym inwestycjom w badania i niezależność technologiczną ${player.name} wyprzedziło swoją epokę. W podręcznikach prezydent ${state.presidentName} figuruje jako twórca nowoczesnego skoku cywilizacyjnego.`,
    };
  }

  if (traits.diplomacy >= traits.reform) {
    return {
      title: flags.includes('lider_regionu') ? 'Głos Wolnego Regionu' : 'Architekt Pokoju',
      epilogue: `Zręczna dyplomacja, traktaty i autorytet w ONZ sprawiły, że ${player.name} stało się kluczowym mediatorem na mapie świata. Dziedzictwem prezydenta ${state.presidentName} pozostają trwałe sojusze i stabilny pokój.`,
    };
  }

  return {
    title: 'Ojciec Nowoczesnej Gospodarki',
    epilogue: `Odważne reformy fiskalne, inwestycje w przemysł i modernizacja państwa uczyniły z kraju ${player.name} gospodarczego lidera regionu. Kadencję prezydenta ${state.presidentName} historycy określają mianem złotego okresu wzrostu.`,
  };
}
