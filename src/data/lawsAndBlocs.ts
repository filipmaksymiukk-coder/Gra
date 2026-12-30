import type { AllianceBlocType, ForeignBaseType, LawId } from '../types/game';

export interface BlocPresetDef {
  id: string;
  name: string;
  acronym: string;
  type: AllianceBlocType;
  color: string;
  tagline: string;
  preferredRegions: string[];
  cost: number;
  influenceCost: number;
}

export const BLOC_PRESETS: BlocPresetDef[] = [
  {
    id: 'eu',
    name: 'Unia Europejska',
    acronym: 'UE',
    type: 'economic',
    color: '#3B82F6',
    tagline: 'Wspólny rynek, swoboda handlu, dopłaty rozwojowe i wyższy dochód z podatków.',
    preferredRegions: ['Europa'],
    cost: 18,
    influenceCost: 22,
  },
  {
    id: 'nato',
    name: 'Pakt Północnoatlantycki',
    acronym: 'NATO',
    type: 'military',
    color: '#06B6D4',
    tagline: 'Sojusz obronny Artykułu 5: silne odstraszanie, bazy zagraniczne i pomoc w wojnie.',
    preferredRegions: ['Europa', 'Ameryka Północna'],
    cost: 20,
    influenceCost: 25,
  },
  {
    id: 'intermarium',
    name: 'Wspólnota Międzymorza',
    acronym: 'WM',
    type: 'economic',
    color: '#F59E0B',
    tagline: 'Korytarz gospodarczy i energetyczny łączący Europę Środkowo-Wschodnią.',
    preferredRegions: ['Europa'],
    cost: 14,
    influenceCost: 16,
  },
  {
    id: 'baltic_black',
    name: 'Unia Bałtycko-Czarnomorska',
    acronym: 'UBC',
    type: 'military',
    color: '#10B981',
    tagline: 'Regionalny blok bezpieczeństwa i wspólna doktryna obrony flanki wschodniej.',
    preferredRegions: ['Europa', 'Bliski Wschód'],
    cost: 16,
    influenceCost: 18,
  },
];

export const BLOC_COLORS = [
  { id: '#3B82F6', label: 'Błękit UE' },
  { id: '#06B6D4', label: 'Cyjan NATO' },
  { id: '#F59E0B', label: 'Złoto' },
  { id: '#10B981', label: 'Szmaragd' },
  { id: '#A855F7', label: 'Purpura' },
  { id: '#F43F5E', label: 'Karmazyn' },
];

export const BLOC_LEVEL_INFO: Record<1 | 2 | 3, { title: string; econBonus: number; milBonus: number; upgradeCost: number; upgradeInfluence: number }> = {
  1: {
    title: 'Traktat ramowy',
    econBonus: 0.025,
    milBonus: 0.045,
    upgradeCost: 26,
    upgradeInfluence: 28,
  },
  2: {
    title: 'Wspólny rynek / Dowództwo',
    econBonus: 0.045,
    milBonus: 0.08,
    upgradeCost: 48,
    upgradeInfluence: 42,
  },
  3: {
    title: 'Integracja federalna / Art. 5',
    econBonus: 0.07,
    milBonus: 0.12,
    upgradeCost: 0,
    upgradeInfluence: 0,
  },
};

export interface LawDef {
  id: LawId;
  name: string;
  category: 'Gospodarka' | 'Bezpieczeństwo' | 'Społeczeństwo' | 'Armia';
  description: string;
  effectText: string;
  enactCost: number;
  taxMult?: number; // e.g. 1.05
  growthBonus?: number; // annual pp
  corruptionDelta?: number; // monthly delta
  terrorismDelta?: number;
  separatismDelta?: number;
  approvalDelta?: number; // monthly soft nudge
  researchMult?: number; // e.g. 1.1
  militaryMult?: number; // e.g. 1.14
  upkeepMult?: number; // e.g. 1.12
  diplomacyBonus?: number; // monthly influence
  inflationDelta?: number; // monthly target shift
}

export const LAWS: LawDef[] = [
  {
    id: 'conscription',
    name: 'Powszechna służba wojskowa',
    category: 'Armia',
    description: 'Obowiązkowe szkolenie rezerwistów wzmacnia liczebność i potencjał obronny.',
    effectText: '+14% siły armii · +10% kosztów utrzymania · lekki spadek poparcia',
    enactCost: 8,
    militaryMult: 1.14,
    upkeepMult: 1.1,
    approvalDelta: -0.35,
  },
  {
    id: 'defense_act',
    name: 'Ustawa o modernizacji armii',
    category: 'Armia',
    description: 'Stałe finansowanie programów pancernych, lotniczych i obrony powietrznej.',
    effectText: '+11% siły armii · +4% PKB zbrojeniowego · +8% utrzymania',
    enactCost: 14,
    militaryMult: 1.11,
    upkeepMult: 1.08,
    researchMult: 1.05,
  },
  {
    id: 'free_zones',
    name: 'Specjalne strefy ekonomiczne',
    category: 'Gospodarka',
    description: 'Ulgi podatkowe i deregulacja przyciągają inwestorów przemysłowych.',
    effectText: '+0,65% wzrostu PKB/rok · +6% wpływów z podatków · lekki wzrost inflacji',
    enactCost: 10,
    taxMult: 1.06,
    growthBonus: 0.65,
    inflationDelta: 0.25,
  },
  {
    id: 'green_tax',
    name: 'Zielony ład i opłata węglowa',
    category: 'Gospodarka',
    description: 'Opodatkowanie emisji przyspiesza transformację i podnosi prestiż na świecie.',
    effectText: '+5% dochodów · +0,4 wpływów dypl./mies. · −0,2% inflacji',
    enactCost: 9,
    taxMult: 1.05,
    diplomacyBonus: 0.4,
    inflationDelta: -0.2,
    approvalDelta: -0.15,
  },
  {
    id: 'digital_id',
    name: 'Cyfrowe państwo i e-urząd',
    category: 'Gospodarka',
    description: 'Pełna cyfryzacja administracji uszczelnia podatki i przyspiesza badania.',
    effectText: '+8% wpływów z podatków · +12% badań · mniej korupcji',
    enactCost: 12,
    taxMult: 1.08,
    researchMult: 1.12,
    corruptionDelta: -0.28,
  },
  {
    id: 'anti_corruption_law',
    name: 'Ustawa antykorupcyjna',
    category: 'Społeczeństwo',
    description: 'Niezależny urząd kontroli majątków ogranicza nadużycia w administracji.',
    effectText: 'Silnie zbija korupcję · +0,25 poparcia/mies. · +4% podatków',
    enactCost: 7,
    corruptionDelta: -0.5,
    approvalDelta: 0.25,
    taxMult: 1.04,
  },
  {
    id: 'free_media',
    name: 'Karta wolnych mediów',
    category: 'Społeczeństwo',
    description: 'Gwarancje niezależnej prasy budują zaufanie obywateli i reputację w ONZ.',
    effectText: '+0,5 wpływów dypl./mies. · +0,3 poparcia/mies. · mniej korupcji',
    enactCost: 6,
    diplomacyBonus: 0.5,
    approvalDelta: 0.3,
    corruptionDelta: -0.2,
  },
  {
    id: 'border_wall',
    name: 'Ustawa o ochronie granic',
    category: 'Bezpieczeństwo',
    description: 'Wzmocnione zapory i monitoring ograniczają terroryzm oraz separatyzm.',
    effectText: 'Silnie zbija terroryzm i separatyzm · −0,15 wpływów dypl.',
    enactCost: 11,
    terrorismDelta: -0.5,
    separatismDelta: -0.35,
    diplomacyBonus: -0.15,
  },
];

export const FOREIGN_BASE_TYPES: Record<
  ForeignBaseType,
  { name: string; cost: number; powerBonus: number; monthlyUpkeep: number; needsCoastal?: boolean; desc: string }
> = {
  air: {
    name: 'Baza lotnicza',
    cost: 16,
    powerBonus: 18,
    monthlyUpkeep: 0.85,
    desc: 'Projekcja siły powietrznej i szybkie reagowanie (+18 siły).',
  },
  army: {
    name: 'Garnizon lądowy',
    cost: 13,
    powerBonus: 14,
    monthlyUpkeep: 0.65,
    desc: 'Wysunięta brygada sojusznicza (+14 siły).',
  },
  naval: {
    name: 'Baza morska',
    cost: 20,
    powerBonus: 24,
    monthlyUpkeep: 1.05,
    needsCoastal: true,
    desc: 'Kontrola szlaków morskich i floty (+24 siły, wymaga wybrzeża).',
  },
};
