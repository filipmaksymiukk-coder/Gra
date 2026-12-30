import type {
  DecreeId,
  GameEvent,
  IdeologyId,
  MegaprojectId,
  MilitaryBuildings,
  MinistryId,
  ReligionId,
  ResourceId,
  TechId,
  UNResolution,
  UnitType,
} from '../types/game';

export interface MinistryDef {
  id: MinistryId;
  name: string;
  shortDesc: string;
  bonusText: string;
  baseCost: number; // billions USD scaled later by GDP
  monthlyUpkeep: number; // per level multiplier
}

export const MINISTRIES: MinistryDef[] = [
  {
    id: 'health',
    name: 'Ministerstwo Zdrowia',
    shortDesc: 'Szpitale, profilaktyka i dostęp do leczenia.',
    bonusText: 'Zwiększa przyrost ludności, poparcie i stabilność.',
    baseCost: 8,
    monthlyUpkeep: 0.45,
  },
  {
    id: 'education',
    name: 'Ministerstwo Edukacji',
    shortDesc: 'Szkoły, uniwersytety i kadra specjalistów.',
    bonusText: 'Przyspiesza wzrost PKB i generuje punkty badań.',
    baseCost: 7,
    monthlyUpkeep: 0.4,
  },
  {
    id: 'infrastructure',
    name: 'Ministerstwo Infrastruktury',
    shortDesc: 'Drogi, koleje dużych prędkości, porty i sieci.',
    bonusText: 'Zwiększa dochody podatkowe i wydajność fabryk.',
    baseCost: 11,
    monthlyUpkeep: 0.55,
  },
  {
    id: 'science',
    name: 'Ministerstwo Nauki',
    shortDesc: 'Instytuty badawcze, przemysł kosmiczny i IT.',
    bonusText: 'Mocno przyspiesza badania i produkcję technologii.',
    baseCost: 10,
    monthlyUpkeep: 0.5,
  },
  {
    id: 'culture',
    name: 'Ministerstwo Kultury',
    shortDesc: 'Media publiczne, sztuka i dziedzictwo narodowe.',
    bonusText: 'Podnosi poparcie obywateli i redukuje protesty.',
    baseCost: 5,
    monthlyUpkeep: 0.25,
  },
  {
    id: 'sports',
    name: 'Ministerstwo Sportu',
    shortDesc: 'Stadiony, programy młodzieżowe i reprezentacje.',
    bonusText: 'Poprawia morale społeczne i wizerunek na świecie.',
    baseCost: 4.5,
    monthlyUpkeep: 0.22,
  },
  {
    id: 'tourism',
    name: 'Ministerstwo Turystyki',
    shortDesc: 'Promocja kraju, lotniska i ochrona zabytków.',
    bonusText: 'Przynosi bezpośrednie dochody z zagranicy.',
    baseCost: 6,
    monthlyUpkeep: 0.28,
  },
  {
    id: 'security',
    name: 'Ministerstwo Bezpieczeństwa',
    shortDesc: 'Policja, kontrwywiad i obrona cywilna.',
    bonusText: 'Zwalcza terroryzm, separatyzm, korupcję i szpiegów.',
    baseCost: 9,
    monthlyUpkeep: 0.48,
  },
];

export interface ResourceDef {
  id: ResourceId;
  name: string;
  unit: string;
  basePrice: number; // billions USD per unit
  factoryName: string;
  factoryCost: number; // billions USD base
  outputPerFactory: number;
  desc: string;
}

export const RESOURCES: ResourceDef[] = [
  {
    id: 'food',
    name: 'Żywność',
    unit: 'mln t',
    basePrice: 0.14,
    factoryName: 'Kombinat rolny',
    factoryCost: 5.5,
    outputPerFactory: 4.5,
    desc: 'Podstawa stabilności społecznej i wzrostu populacji.',
  },
  {
    id: 'energy',
    name: 'Energia',
    unit: 'TWh',
    basePrice: 0.18,
    factoryName: 'Elektrownia',
    factoryCost: 9.0,
    outputPerFactory: 5.0,
    desc: 'Zasila przemysł, miasta i centra technologiczne.',
  },
  {
    id: 'oil',
    name: 'Ropa i gaz',
    unit: 'mln baryłek',
    basePrice: 0.26,
    factoryName: 'Rafineria / odwiert',
    factoryCost: 11.5,
    outputPerFactory: 4.0,
    desc: 'Kluczowe paliwo dla wojska i eksportu surowcowego.',
  },
  {
    id: 'iron',
    name: 'Stal i rudy',
    unit: 'mln t',
    basePrice: 0.21,
    factoryName: 'Kopalnia i huta',
    factoryCost: 8.5,
    outputPerFactory: 4.2,
    desc: 'Niezbędne do produkcji czołgów, okrętów i budowy.',
  },
  {
    id: 'tech',
    name: 'Technologia',
    unit: 'j. zaaw.',
    basePrice: 0.42,
    factoryName: 'Park technologiczny',
    factoryCost: 15.0,
    outputPerFactory: 3.0,
    desc: 'Nowoczesne układy scalone, lotnictwo i program jądrowy.',
  },
  {
    id: 'goods',
    name: 'Towary konsumpcyjne',
    unit: 'j. rynk.',
    basePrice: 0.24,
    factoryName: 'Zakład przemysłowy',
    factoryCost: 7.5,
    outputPerFactory: 4.8,
    desc: 'Zaspokaja potrzeby obywateli i podnosi poparcie.',
  },
];

export interface UnitDef {
  id: UnitType;
  name: string;
  cost: number; // billions USD per batch
  batchSize: number;
  powerPerUnit: number;
  monthlyUpkeep: number; // per unit
  ironNeed: number;
  oilNeed: number;
  desc: string;
  requiresCoastal?: boolean;
}

export const UNITS: UnitDef[] = [
  {
    id: 'infantry',
    name: 'Piechota zmechanizowana',
    cost: 0.9,
    batchSize: 5000,
    powerPerUnit: 0.0022,
    monthlyUpkeep: 0.000018,
    ironNeed: 0.2,
    oilNeed: 0.1,
    desc: 'Podstawowy trzon armii i siły okupacyjne.',
  },
  {
    id: 'tanks',
    name: 'Czołgi podstawowe',
    cost: 1.8,
    batchSize: 40,
    powerPerUnit: 0.35,
    monthlyUpkeep: 0.0028,
    ironNeed: 1.2,
    oilNeed: 0.9,
    desc: 'Siła przełamania lądowego i szturmu.',
  },
  {
    id: 'artillery',
    name: 'Artyleria rakietowa',
    cost: 1.5,
    batchSize: 50,
    powerPerUnit: 0.28,
    monthlyUpkeep: 0.002,
    ironNeed: 0.9,
    oilNeed: 0.5,
    desc: 'Wsparcie ogniowe niszczące pozycje wroga.',
  },
  {
    id: 'airforce',
    name: 'Myśliwce i lotnictwo',
    cost: 3.4,
    batchSize: 18,
    powerPerUnit: 1.15,
    monthlyUpkeep: 0.008,
    ironNeed: 1.0,
    oilNeed: 1.5,
    desc: 'Panowanie w powietrzu i precyzyjne uderzenia.',
  },
  {
    id: 'navy',
    name: 'Fregaty i flota',
    cost: 4.2,
    batchSize: 4,
    powerPerUnit: 4.8,
    monthlyUpkeep: 0.035,
    ironNeed: 2.2,
    oilNeed: 1.8,
    desc: 'Projekcja siły morskiej i blokada wybrzeży.',
    requiresCoastal: true,
  },
  {
    id: 'defense',
    name: 'Obrona przeciwlotnicza',
    cost: 2.0,
    batchSize: 16,
    powerPerUnit: 0.72,
    monthlyUpkeep: 0.006,
    ironNeed: 0.8,
    oilNeed: 0.3,
    desc: 'Osłona miast przed nalotami i rakietami.',
  },
];

export interface MilitaryBuildingDef {
  id: keyof MilitaryBuildings;
  name: string;
  cost: number;
  effect: string;
}

export const MILITARY_BUILDINGS: MilitaryBuildingDef[] = [
  { id: 'barracks', name: 'Koszary i poligony', cost: 6.5, effect: '+12% skuteczności piechoty i +3% obrony.' },
  { id: 'factories', name: 'Fabryki zbrojeniowe', cost: 11.0, effect: '−8% kosztów rekrutacji wojska (do −40%).' },
  { id: 'airfields', name: 'Bazy lotnicze', cost: 12.5, effect: '+15% siły lotnictwa i obrony plot.' },
  { id: 'shipyards', name: 'Stocznie wojenne', cost: 14.0, effect: '+18% siły marynarki wojennej.' },
  { id: 'researchLab', name: 'Laboratorium obronne', cost: 16.0, effect: '+8 pkt badań miesięcznie i rozwój atomowy.' },
];

export interface IdeologyDef {
  id: IdeologyId;
  name: string;
  desc: string;
  gdpMod: number;
  stabilityMod: number;
  militaryMod: number;
  relationBonus: string;
  switchCost: number;
}

export const IDEOLOGIES: IdeologyDef[] = [
  {
    id: 'democracy',
    name: 'Demokracja parlamentarna',
    desc: 'Równowaga między gospodarką, poparciem społecznym i dyplomacją.',
    gdpMod: 0.4,
    stabilityMod: 0.15,
    militaryMod: 1.0,
    relationBonus: 'Lepsze relacje z Europą, USA i Japonią.',
    switchCost: 22,
  },
  {
    id: 'liberalism',
    name: 'Liberalizm rynkowy',
    desc: 'Niższe bariery dla biznesu i wyższy wzrost PKB kosztem nierówności.',
    gdpMod: 0.9,
    stabilityMod: -0.05,
    militaryMod: 0.96,
    relationBonus: 'Szybsze umowy handlowe i mniejsza inflacja.',
    switchCost: 24,
  },
  {
    id: 'conservatism',
    name: 'Konserwatyzm',
    desc: 'Silne instytucje państwowe, stabilne społeczeństwo i ostrożne finanse.',
    gdpMod: 0.25,
    stabilityMod: 0.35,
    militaryMod: 1.06,
    relationBonus: 'Wyższa odporność na kryzysy wewnętrzne.',
    switchCost: 20,
  },
  {
    id: 'social_democracy',
    name: 'Socjaldemokracja',
    desc: 'Rozbudowane usługi publiczne, wysokie poparcie i silny konsumpcjonizm.',
    gdpMod: 0.3,
    stabilityMod: 0.4,
    militaryMod: 0.95,
    relationBonus: 'Mniej protestów i silniejsze ministerstwa.',
    switchCost: 22,
  },
  {
    id: 'authoritarian',
    name: 'Autorytaryzm',
    desc: 'Centralizacja władzy, szybka mobilizacja i mniejszy wpływ protestów.',
    gdpMod: -0.3,
    stabilityMod: 0.25,
    militaryMod: 1.18,
    relationBonus: 'Łatwiejsze zbrojenia, ale spadek relacji z demokracjami.',
    switchCost: 30,
  },
  {
    id: 'nationalism',
    name: 'Nacjonalizm',
    desc: 'Priorytet armii, suwerenności i silnej tożsamości narodowej.',
    gdpMod: -0.15,
    stabilityMod: 0.1,
    militaryMod: 1.24,
    relationBonus: 'Większy potencjał wojenny, wyższe napięcie na świecie.',
    switchCost: 28,
  },
];

export interface ReligionDef {
  id: ReligionId;
  name: string;
  desc: string;
  bonus: string;
  switchCost: number;
}

export const RELIGIONS: ReligionDef[] = [
  { id: 'secular', name: 'Państwo świeckie', desc: 'Neutralność światopoglądowa instytucji publicznych.', bonus: '+10% pkt badań i niższy separatyzm.', switchCost: 14 },
  { id: 'christianity', name: 'Chrześcijaństwo', desc: 'Tradycja europejska i wspólne dziedzictwo wartości.', bonus: 'Lepsze relacje z państwami chrześcijańskimi.', switchCost: 14 },
  { id: 'islam', name: 'Islam', desc: 'Wspólnota krajów Bliskiego Wschodu, Afryki i Azji.', bonus: 'Lepsze relacje z krajami islamskimi i +stabilność.', switchCost: 14 },
  { id: 'buddhism', name: 'Buddyzm', desc: 'Nacisk na harmonię społeczną i równowagę.', bonus: '−15% wzrostu protestów i wyższa stabilność.', switchCost: 14 },
  { id: 'hinduism', name: 'Hinduizm', desc: 'Głęboka tradycja kulturowa Azji Południowej.', bonus: '+6% przyrostu demograficznego i kultury.', switchCost: 14 },
];

export interface UNTemplate {
  type: UNResolution['type'];
  title: string;
  description: string;
  needsTarget: boolean;
  influenceCost: number;
}

export const UN_TEMPLATES: UNTemplate[] = [
  {
    type: 'common_market',
    title: 'Globalny pakt handlowy',
    description: 'Obniża taryfy celne między państwami członkowskimi i przyspiesza światowy wzrost PKB.',
    needsTarget: false,
    influenceCost: 18,
  },
  {
    type: 'humanitarian',
    title: 'Międzynarodowy fundusz pomocowy',
    description: 'Poprawia wizerunek w ONZ, zwiększa stabilność państw i relacje dyplomatyczne.',
    needsTarget: false,
    influenceCost: 15,
  },
  {
    type: 'disarmament',
    title: 'Traktat o redukcji napięć',
    description: 'Obniża globalne napięcie militarne i ogranicza ryzyko wojen lokalnych.',
    needsTarget: false,
    influenceCost: 20,
  },
  {
    type: 'peacekeeping',
    title: 'Misja pokojowa ONZ',
    description: 'Wspiera stabilizację regionu i zmniejsza separatyzm oraz terroryzm.',
    needsTarget: true,
    influenceCost: 22,
  },
  {
    type: 'sanctions',
    title: 'Sankcje gospodarcze ONZ',
    description: 'Osłabia budżet i siłę militarną wybranego państwa łamiącego prawo międzynarodowe.',
    needsTarget: true,
    influenceCost: 25,
  },
  {
    type: 'embargo',
    title: 'Embargo zbrojeniowe',
    description: 'Ogranicza zdolności ofensywne i produkcję zbrojeniową wskazanego kraju.',
    needsTarget: true,
    influenceCost: 26,
  },
];

export const PRESIDENTIAL_EVENTS: GameEvent[] = [
  {
    id: 'energy_crisis',
    title: 'Skok cen energii na rynkach',
    category: 'Gospodarka',
    description: 'Gwałtowne wahania dostaw surowców podbiły rachunki za prąd i ogrzewanie. Obywatele oczekują natychmiastowej reakcji rządu.',
    choices: [
      {
        id: 'subsidize',
        label: 'Wprowadź dopłaty i tarcze osłonowe',
        effectSummary: '−14 mld $ · +6% poparcia · −0,6% inflacji',
        effects: { treasury: -14, approval: 6, stability: 4, inflation: -0.6 },
      },
      {
        id: 'market',
        label: 'Pozwól rynkowi ustabilizować ceny',
        effectSummary: '+2 mld $ · −5% poparcia · +1,1% inflacji',
        effects: { treasury: 2, approval: -5, stability: -3, inflation: 1.1 },
      },
      {
        id: 'invest_green',
        label: 'Ogłoś pilny plan nowych elektrowni',
        effectSummary: '−10 mld $ · +3% poparcia · +10 pkt badań',
        effects: { treasury: -10, approval: 3, research: 10, inflation: -0.2 },
      },
    ],
  },
  {
    id: 'tech_boom',
    title: 'Przełom w krajowych technologiach',
    category: 'Gospodarka',
    description: 'Konsorcjum lokalnych inżynierów zaprezentowało przełomowy układ obliczeniowy. Zagraniczni inwestorzy zabiegają o licencje.',
    choices: [
      {
        id: 'state_fund',
        label: 'Dofinansuj krajową produkcję',
        effectSummary: '−12 mld $ · +1,8% PKB · +16 pkt badań',
        effects: { treasury: -12, gdpMultiplier: 1.018, research: 16, approval: 4 },
      },
      {
        id: 'sell_licenses',
        label: 'Sprzedaj licencje na światowy rynek',
        effectSummary: '+18 mld $ · +2 pkt relacji globalnych',
        effects: { treasury: 18, globalRelation: 2, approval: 1 },
      },
    ],
  },
  {
    id: 'border_incident',
    title: 'Incydent przy granicy państwowej',
    category: 'Bezpieczeństwo',
    description: 'Straż graniczna odnotowała serię prowokacji i naruszeń przestrzeni powietrznej. Sztab Generalny prosi o jasne wytyczne.',
    choices: [
      {
        id: 'reinforce',
        label: 'Wzmocnij garnizony i obronę plot.',
        effectSummary: '−8 mld $ · +4% siły armii · +3% stabilności',
        effects: { treasury: -8, militaryBoost: 1.04, stability: 3, globalRelation: -2 },
      },
      {
        id: 'diplomatic_note',
        label: 'Złóż notę protestacyjną w ONZ',
        effectSummary: '+5 pkt relacji globalnych · −2% poparcia',
        effects: { globalRelation: 5, approval: -2, stability: 1 },
      },
    ],
  },
  {
    id: 'anti_corruption',
    title: 'Śledztwo w sprawie przetargów',
    category: 'Polityka',
    description: 'Niezależni dziennikarze ujawnili nieprawidłowości przy wielkim kontrakcie infrastrukturalnym. Opozycja żąda dymisji.',
    choices: [
      {
        id: 'purge',
        label: 'Uruchom pełny audyt i dymisje',
        effectSummary: '−10 korupcji · +6% poparcia · −2% stabilności',
        effects: { corruption: -10, approval: 6, stability: -2 },
      },
      {
        id: 'quiet',
        label: 'Załatw sprawę po cichu wewnątrz resortu',
        effectSummary: '+6 korupcji · −7% poparcia · +3 mld $',
        effects: { corruption: 6, approval: -7, treasury: 3 },
      },
    ],
  },
  {
    id: 'trade_summit',
    title: 'Szczyt gospodarczy w stolicy',
    category: 'Dyplomacja',
    description: 'Przywódcy kilku państw regionu proponują podpisanie pakietu ułatwień dla eksporterów i wspólnych połączeń kolejowych.',
    choices: [
      {
        id: 'sign_big',
        label: 'Sfinansuj wspólny korytarz handlowy',
        effectSummary: '−9 mld $ · +7 relacji globalnych · +1,2% PKB',
        effects: { treasury: -9, globalRelation: 7, gdpMultiplier: 1.012, approval: 3 },
      },
      {
        id: 'bilateral',
        label: 'Postaw na ostrożne umowy dwustronne',
        effectSummary: '+4 mld $ · +3 relacji globalnych',
        effects: { treasury: 4, globalRelation: 3, stability: 2 },
      },
    ],
  },
  {
    id: 'youth_protests',
    title: 'Fala protestów społecznych',
    category: 'Społeczeństwo',
    description: 'Tysiące obywateli wyszły na ulice miast, domagając się wyższych płac w sektorze publicznym i tańszych mieszkań.',
    choices: [
      {
        id: 'concessions',
        label: 'Ogłoś podwyżki i program mieszkaniowy',
        effectSummary: '−15 mld $ · +9% poparcia · +7% stabilności',
        effects: { treasury: -15, approval: 9, stability: 7 },
      },
      {
        id: 'negotiate',
        label: 'Powołaj okrągły stół i obiecaj reformy',
        effectSummary: '−4 mld $ · +3% poparcia · +2% stabilności',
        effects: { treasury: -4, approval: 3, stability: 2 },
      },
      {
        id: 'hardline',
        label: 'Zaostrz działania porządkowe',
        effectSummary: '−8% poparcia · +4% separatyzmu · +3% stabilności',
        effects: { approval: -8, separatism: 4, stability: 3, globalRelation: -3 },
      },
    ],
  },
  {
    id: 'good_harvest',
    title: 'Rekordowe zbiory i nadwyżka eksportu',
    category: 'Gospodarka',
    description: 'Korzystny sezon pogodowy oraz modernizacja rolnictwa przyniosły najwyższe plony od dekady.',
    choices: [
      {
        id: 'export',
        label: 'Eksportuj nadwyżkę na rynki zagraniczne',
        effectSummary: '+14 mld $ · +2 relacje globalne',
        effects: { treasury: 14, globalRelation: 2, inflation: -0.3 },
      },
      {
        id: 'reserve',
        label: 'Zbuduj rezerwy strategiczne i obniż ceny',
        effectSummary: '+5% poparcia · +4% stabilności · −0,8% inflacji',
        effects: { approval: 5, stability: 4, inflation: -0.8 },
      },
    ],
  },
  {
    id: 'cyber_attack',
    title: 'Zmasowany cyberatak na banki',
    category: 'Bezpieczeństwo',
    description: 'Nieznana grupa hakerska zakłóciła działanie systemów płatności i portali rządowych w całym kraju.',
    choices: [
      {
        id: 'cyber_command',
        label: 'Rozbuduj krajowe centrum cyberobrony',
        effectSummary: '−10 mld $ · −8 terroryzmu · +12 pkt badań',
        effects: { treasury: -10, terrorism: -8, research: 12, stability: 4 },
      },
      {
        id: 'emergency_patch',
        label: 'Zastosuj doraźne przywrócenie systemów',
        effectSummary: '−3 mld $ · −3% poparcia · −2% stabilności',
        effects: { treasury: -3, approval: -3, stability: -2 },
      },
    ],
  },
  {
    id: 'industrial_foreign',
    title: 'Oferta budowy gigafabryki',
    category: 'Gospodarka',
    description: 'Międzynarodowy koncern rozważa budowę ogromnego zakładu baterii w specjalnej strefie ekonomicznej.',
    choices: [
      {
        id: 'tax_break',
        label: 'Przyznaj ulgi podatkowe i grant',
        effectSummary: '−6 mld $ · +1,6% PKB · +4% poparcia',
        effects: { treasury: -6, gdpMultiplier: 1.016, approval: 4, globalRelation: 2 },
      },
      {
        id: 'standard_terms',
        label: 'Zaoferuj standardowe warunki rynkowe',
        effectSummary: '+3 mld $ · +0,5% PKB',
        effects: { treasury: 3, gdpMultiplier: 1.005 },
      },
    ],
  },
  {
    id: 'regional_referendum',
    title: 'Wzrost nastrojów autonomicznych',
    category: 'Polityka',
    description: 'Lokalne władze w jednej z prowincji domagają się większej części dochodów z podatków i szerszej autonomii.',
    choices: [
      {
        id: 'devolve',
        label: 'Zwiększ subwencje dla regionu',
        effectSummary: '−8 mld $ · −10 separatyzmu · +4% stabilności',
        effects: { treasury: -8, separatism: -10, stability: 4, approval: 2 },
      },
      {
        id: 'reject',
        label: 'Podtrzymaj jednolity system państwowy',
        effectSummary: '+5 separatyzmu · −4% stabilności · +3% poparcia wśród zwolenników',
        effects: { separatism: 5, stability: -4, approval: 1 },
      },
    ],
  },
  {
    id: 'cultural_festival',
    title: 'Światowy festiwal i prestiż międzynarodowy',
    category: 'Społeczeństwo',
    description: 'Nasza stolica otrzymała propozycję organizacji prestiżowego wydarzenia kulturalnego i sportowego.',
    choices: [
      {
        id: 'host',
        label: 'Przyjmij rolę gospodarza',
        effectSummary: '−7 mld $ · +6% poparcia · +6 relacji globalnych',
        effects: { treasury: -7, approval: 6, globalRelation: 6, stability: 2 },
      },
      {
        id: 'decline',
        label: 'Odmów ze względów oszczędnościowych',
        effectSummary: '+2 mld $ · −2% poparcia',
        effects: { treasury: 2, approval: -2 },
      },
    ],
  },
  {
    id: 'defense_contract',
    title: 'Nowoczesny kontrakt zbrojeniowy',
    category: 'Bezpieczeństwo',
    description: 'Krajowa zbrojeniówka proponuje wdrożenie nowej generacji systemów rakietowych i dronów rozpoznawczych.',
    choices: [
      {
        id: 'full_order',
        label: 'Zamów pełną serię dla sił zbrojnych',
        effectSummary: '−16 mld $ · +7% siły armii · +10 pkt badań',
        effects: { treasury: -16, militaryBoost: 1.07, research: 10, approval: 3 },
      },
      {
        id: 'prototype',
        label: 'Sfinansuj wyłącznie fazę badawczą',
        effectSummary: '−5 mld $ · +14 pkt badań · +2% siły armii',
        effects: { treasury: -5, research: 14, militaryBoost: 1.02 },
      },
    ],
  },
  {
    id: 'inflation_spike',
    title: 'Ostrzeżenie Banku Centralnego',
    category: 'Gospodarka',
    description: 'Szybki wzrost płac i importu napędza inflację. Eksperci ostrzegają przed przegrzaniem koniunktury.',
    choices: [
      {
        id: 'tighten',
        label: 'Ogranicz wydatki i schłodź gospodarkę',
        effectSummary: '+7 mld $ · −1,4% inflacji · −4% poparcia',
        effects: { treasury: 7, inflation: -1.4, approval: -4, stability: 2 },
      },
      {
        id: 'ignore_warning',
        label: 'Utrzymaj stymulację fiskalną',
        effectSummary: '+1,0% PKB · +1,3% inflacji · +3% poparcia',
        effects: { gdpMultiplier: 1.01, inflation: 1.3, approval: 3 },
      },
    ],
  },
  {
    id: 'refugee_corridor',
    title: 'Kryzys humanitarny za granicą',
    category: 'Dyplomacja',
    description: 'Konflikt w odległym regionie wywołał falę uchodźców. Organizacje międzynarodowe apelują o pomoc.',
    choices: [
      {
        id: 'aid_package',
        label: 'Wyślij pomoc finansową i medyczną',
        effectSummary: '−6 mld $ · +8 relacji globalnych · +2% stabilności',
        effects: { treasury: -6, globalRelation: 8, stability: 2 },
      },
      {
        id: 'tight_borders',
        label: 'Skup się na ochronie granic wewnętrznych',
        effectSummary: '−2 mld $ · −4 relacji globalnych · −4 terroryzmu',
        effects: { treasury: -2, globalRelation: -4, terrorism: -4, approval: 2 },
      },
    ],
  },
  {
    id: 'ai_breakthrough',
    title: 'Globalna rewolucja sztucznej inteligencji',
    category: 'Gospodarka',
    description: 'Nowe modele automatyzują setki branż usługowych i przemysłowych. Rynki czekają na strategię państwa.',
    choices: [
      {
        id: 'national_ai',
        label: 'Zbuduj narodowy klaster obliczeniowy',
        effectSummary: '−14 mld $ · +2,2% PKB · +28 pkt badań',
        effects: { treasury: -14, gdpMultiplier: 1.022, research: 28, approval: 4 },
      },
      {
        id: 'regulate',
        label: 'Wprowadź surowe regulacje i podatek cyfrowy',
        effectSummary: '+11 mld $ · +4% stabilności · −6 pkt korupcji',
        effects: { treasury: 11, stability: 4, corruption: -6 },
      },
    ],
  },
  {
    id: 'olympic_bid',
    title: 'Kandydatura do Igrzysk Olimpijskich',
    category: 'Społeczeństwo',
    description: 'Komitet Olimpijski zachęca Twój kraj do organizacji letnich igrzysk za cztery lata.',
    choices: [
      {
        id: 'accept_olympics',
        label: 'Zgłoś oficjalną kandydaturę stolicy',
        effectSummary: '−12 mld $ · +10% poparcia · +9 relacji globalnych',
        effects: { treasury: -12, approval: 10, globalRelation: 9, gdpMultiplier: 1.01 },
      },
      {
        id: 'pass_olympics',
        label: 'Przekieruj środki na szkoły i szpitale',
        effectSummary: '−4 mld $ · +4% stabilności · +5% poparcia',
        effects: { treasury: -4, stability: 4, approval: 5 },
      },
    ],
  },
  {
    id: 'rare_minerals',
    title: 'Odkrycie złóż metali ziem rzadkich',
    category: 'Gospodarka',
    description: 'Geolodzy potwierdzili bogate złoża surowców kluczowych dla baterii, elektroniki i przemysłu obronnego.',
    choices: [
      {
        id: 'state_mine',
        label: 'Uruchom państwową eksploatację',
        effectSummary: '−10 mld $ · +2,0% PKB · +15 pkt badań',
        effects: { treasury: -10, gdpMultiplier: 1.02, research: 15, approval: 3 },
      },
      {
        id: 'concession',
        label: 'Sprzedaj koncesje zagranicznym konsorcjom',
        effectSummary: '+24 mld $ · +4 relacje globalne',
        effects: { treasury: 24, globalRelation: 4 },
      },
    ],
  },
  {
    id: 'space_signal',
    title: 'Wspólna misja orbitalna',
    category: 'Dyplomacja',
    description: 'Agencje kosmiczne proponują udział Twoich inżynierów w prestiżowej misji badawczej na orbitę Księżyca.',
    choices: [
      {
        id: 'join_mission',
        label: 'Włącz krajowy program kosmiczny',
        effectSummary: '−11 mld $ · +32 pkt badań · +6 relacji globalnych',
        effects: { treasury: -11, research: 32, globalRelation: 6, approval: 6 },
      },
      {
        id: 'observer',
        label: 'Ogranicz się do statusu obserwatora',
        effectSummary: '+2 relacje globalne · +4 pkt badań',
        effects: { globalRelation: 2, research: 4 },
      },
    ],
  },
  {
    id: 'defense_alliance_offer',
    title: 'Wspólne manewry sojusznicze',
    category: 'Bezpieczeństwo',
    description: 'Kilka zaprzyjaźnionych państw proponuje przeprowadzenie największych ćwiczeń wojskowych dekady.',
    choices: [
      {
        id: 'lead_drills',
        label: 'Odegraj rolę państwa-gospodarza',
        effectSummary: '−9 mld $ · +6% siły armii · +6 relacji globalnych',
        effects: { treasury: -9, militaryBoost: 1.06, globalRelation: 6, stability: 4 },
      },
      {
        id: 'minimal_drills',
        label: 'Wyślij symboliczny kontyngent',
        effectSummary: '−2 mld $ · +2 relacje globalne',
        effects: { treasury: -2, globalRelation: 2 },
      },
    ],
  },
  {
    id: 'drought_alert',
    title: 'Długotrwała susza w regionie',
    category: 'Społeczeństwo',
    description: 'Brak opadów obniżył poziom rzek i zagroził zbiorom. Rolnicy proszą o pilną pomoc oraz systemy nawadniania.',
    choices: [
      {
        id: 'irrigation',
        label: 'Sfinansuj sieć retencji i wsparcie dla rolników',
        effectSummary: '−10 mld $ · +5% poparcia · −0,4% inflacji',
        effects: { treasury: -10, approval: 5, stability: 4, inflation: -0.4 },
      },
      {
        id: 'imports',
        label: 'Zwiększ import żywności z zagranicy',
        effectSummary: '−5 mld $ · +0,5% inflacji · +1% stabilności',
        effects: { treasury: -5, inflation: 0.5, stability: 1 },
      },
    ],
  },
];

export const FEATURED_COUNTRY_IDS = [
  '616', // Polska
  '276', // Niemcy
  '840', // USA
  '804', // Ukraina
  '250', // Francja
  '826', // Wielka Brytania
  '156', // Chiny
  '392', // Japonia
  '076', // Brazylia
  '380', // Włochy
  '792', // Turcja
  '724', // Hiszpania
];

export const REGION_COLORS: Record<string, string> = {
  Europa: '#3B82F6',
  'Ameryka Północna': '#6366F1',
  'Ameryka Południowa': '#10B981',
  Azja: '#F59E0B',
  Afryka: '#D97706',
  'Bliski Wschód': '#B45309',
  Oceania: '#0EA5E9',
};

export interface TechDef {
  id: TechId;
  branch: 'Gospodarka' | 'Armia' | 'Społeczeństwo' | 'Kosmos i Wywiad';
  name: string;
  desc: string;
  effectText: string;
  researchCost: number;
  moneyCost: number;
  requires?: TechId;
}

export const TECHNOLOGIES: TechDef[] = [
  { id: 'automation', branch: 'Gospodarka', name: 'Automatyzacja przemysłu', desc: 'Robotyzacja fabryk i logistyki krajowej.', effectText: '+12% przychodów podatkowych i +0,4% wzrostu PKB', researchCost: 65, moneyCost: 12 },
  { id: 'ai_economy', branch: 'Gospodarka', name: 'Gospodarka cyfrowa i AI', desc: 'Krajowe centra danych i sztuczna inteligencja.', effectText: '+0,6% wzrostu PKB i +15 pkt badań/mies.', researchCost: 110, moneyCost: 22, requires: 'automation' },
  { id: 'fusion_energy', branch: 'Gospodarka', name: 'Fuzja jądrowa', desc: 'Czyste źródło niemal nieograniczonej energii.', effectText: '+20% wydajności przemysłu i −0,8% inflacji', researchCost: 185, moneyCost: 38, requires: 'ai_economy' },

  { id: 'strike_drones', branch: 'Armia', name: 'Rój dronów uderzeniowych', desc: 'Bezzałogowe rozpoznanie i precyzyjny ogień.', effectText: '+14% całkowitej siły militarnej', researchCost: 70, moneyCost: 14 },
  { id: 'stealth_fighters', branch: 'Armia', name: 'Lotnictwo 6. generacji', desc: 'Niewykrywalne myśliwce przewagi powietrznej.', effectText: '+18% siły militarnej i szybsze postępy w wojnach', researchCost: 125, moneyCost: 28, requires: 'strike_drones' },
  { id: 'missile_shield', branch: 'Armia', name: 'Orbitalna tarcza rakietowa', desc: 'Wielowarstwowy system obrony przed atakiem.', effectText: '+12% stabilności i +16% potęgi obronnej', researchCost: 190, moneyCost: 40, requires: 'stealth_fighters' },

  { id: 'green_grid', branch: 'Społeczeństwo', name: 'Sieć energetyczna przyszłości', desc: 'Magazyny energii i nowoczesne linie przesyłowe.', effectText: '−0,5% inflacji i +4% poparcia', researchCost: 60, moneyCost: 11 },
  { id: 'smart_cities', branch: 'Społeczeństwo', name: 'Inteligentne metropolie', desc: 'Nowoczesna komunikacja, zdrowie i bezpieczeństwo.', effectText: '+6% stabilności i −10% protestów', researchCost: 115, moneyCost: 22, requires: 'green_grid' },
  { id: 'gene_therapy', branch: 'Społeczeństwo', name: 'Medycyna genowa', desc: 'Przełom w leczeniu i długości życia obywateli.', effectText: '+8% poparcia i szybszy przyrost demograficzny', researchCost: 175, moneyCost: 34, requires: 'smart_cities' },

  { id: 'satellites', branch: 'Kosmos i Wywiad', name: 'Konstelacja satelitów', desc: 'Własna łączność strategiczna i zwiad orbitalny.', effectText: '+8 pkt wpływów dypl. i +10% siły armii', researchCost: 75, moneyCost: 16 },
  { id: 'cyber_doctrine', branch: 'Kosmos i Wywiad', name: 'Doktryna cyberbezpieczeństwa', desc: 'Zaawansowana ochrona banków i sieci rządowych.', effectText: '−15 korupcji, −15 terroryzmu i wyższa skuteczność szpiegów', researchCost: 120, moneyCost: 24, requires: 'satellites' },
  { id: 'space_station', branch: 'Kosmos i Wywiad', name: 'Krajowa stacja orbitalna', desc: 'Symbol technologicznego przywództwa świata.', effectText: '+20 reputacji ONZ, +25 pkt badań/mies. i +500 pkt wyniku', researchCost: 210, moneyCost: 48, requires: 'cyber_doctrine' },
];

export interface MegaprojectDef {
  id: MegaprojectId;
  name: string;
  desc: string;
  stageCost: number; // cost per stage (3 stages total)
  bonusText: string;
}

export const MEGAPROJECTS: MegaprojectDef[] = [
  { id: 'mega_hub', name: 'Centralny Port i Kolej Szybkich Prędkości', desc: 'Nowoczesny węzeł lotniczo-kolejowy łączący cały region.', stageCost: 18, bonusText: '+4% jednorazowego PKB i +10% dochodów z handlu i turystyki.' },
  { id: 'next_gen_nuclear', name: 'Elektrownia Jądrowa Nowej Generacji', desc: 'Tania i stabilna energia dla gospodarki na dekady.', stageCost: 22, bonusText: '−1,2% inflacji, +40 jedn. energii i +0,4% wzrostu PKB.' },
  { id: 'space_program', name: 'Narodowy Port Kosmiczny', desc: 'Własne rakiety nośne i przemysł satelitarny.', stageCost: 26, bonusText: '+90 pkt badań, +15 reputacji ONZ i +8% poparcia.' },
  { id: 'air_defense_dome', name: 'Żelazna Tarcza Powietrzna', desc: 'Zintegrowany system obrony nieba nad stolicą i portami.', stageCost: 20, bonusText: '+22 jednostek obrony plot., +12% stabilności i −12% terroryzmu.' },
  { id: 'tech_corridor', name: 'Dolina Technologiczna', desc: 'Strefa badań półprzewodników, AI i biotechnologii.', stageCost: 24, bonusText: '+5% PKB, +60 pkt badań i +20 jedn. technologii.' },
  { id: 'world_expo', name: 'Światowa Wystawa Expo', desc: 'Największe wydarzenie gospodarcze i dyplomatyczne dekady.', stageCost: 15, bonusText: '+12% poparcia, +25 wpływów dypl. i +12 relacji ze światem.' },
];

export interface DecreeDef {
  id: DecreeId;
  name: string;
  desc: string;
  effectSummary: string;
  cost: number;
  cooldownTurns: number;
}

export const DECREES: DecreeDef[] = [
  { id: 'address_nation', name: 'Orędzie do narodu', desc: 'Telewizyjne wystąpienie jednoczące obywateli wokół planu rządu.', effectSummary: '+7% poparcia · +4% stabilności', cost: 2.5, cooldownTurns: 6 },
  { id: 'tax_holiday', name: 'Ulgi dla przedsiębiorców', desc: 'Szybki pakiet pobudzający inwestycje i eksport.', effectSummary: '+1,2% PKB · −0,3% inflacji', cost: 8, cooldownTurns: 8 },
  { id: 'military_parade', name: 'Wielka parada wojskowa', desc: 'Pokaz siły i nowoczesnego wyposażenia armii.', effectSummary: '+4% poparcia · +6% siły armii · +3 napięcia', cost: 5, cooldownTurns: 7 },
  { id: 'anti_corruption_raid', name: 'Akcja antykorupcyjna', desc: 'Skoordynowana kontrola przetargów i urzędów.', effectSummary: '−10 korupcji · +5% poparcia', cost: 4, cooldownTurns: 6 },
  { id: 'housing_push', name: 'Program tanich mieszkań', desc: 'Dopłaty do budownictwa społecznego w miastach.', effectSummary: '−12 protestów · +8% poparcia', cost: 11, cooldownTurns: 9 },
  { id: 'green_summit', name: 'Szczyt klimatyczny', desc: 'Promocja czystej energii i międzynarodowego dialogu.', effectSummary: '+12 reputacji ONZ · +12 wpływów · +4 relacji', cost: 6, cooldownTurns: 8 },
];
