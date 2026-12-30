export type Difficulty = 'easy' | 'normal' | 'hard';

export type ScreenMode = 'TITLE' | 'PLAYING' | 'GAME_OVER';

export type NavTab =
  | 'map'
  | 'ministries'
  | 'economy'
  | 'military'
  | 'research'
  | 'diplomacy'
  | 'governance'
  | 'story'
  | 'ranking'
  | 'log';

export type MapMode = 'political' | 'diplomacy' | 'military' | 'economy' | 'stability' | 'ideology';

export type TechId =
  | 'automation'
  | 'fusion_energy'
  | 'ai_economy'
  | 'strike_drones'
  | 'stealth_fighters'
  | 'missile_shield'
  | 'gene_therapy'
  | 'smart_cities'
  | 'green_grid'
  | 'satellites'
  | 'space_station'
  | 'cyber_doctrine';

export type MegaprojectId =
  | 'mega_hub'
  | 'next_gen_nuclear'
  | 'space_program'
  | 'air_defense_dome'
  | 'tech_corridor'
  | 'world_expo';

export type DecreeId =
  | 'address_nation'
  | 'tax_holiday'
  | 'military_parade'
  | 'anti_corruption_raid'
  | 'housing_push'
  | 'green_summit';

export interface MapFxEvent {
  id: string;
  countryId: string;
  kind: 'annex' | 'nuke' | 'war' | 'treaty' | 'airstrike';
  createdAt: number;
}

export type Region =
  | 'Europa'
  | 'Ameryka Północna'
  | 'Ameryka Południowa'
  | 'Azja'
  | 'Afryka'
  | 'Bliski Wschód'
  | 'Oceania';

export type IdeologyId =
  | 'democracy'
  | 'liberalism'
  | 'conservatism'
  | 'social_democracy'
  | 'authoritarian'
  | 'nationalism';

export type ReligionId =
  | 'secular'
  | 'christianity'
  | 'islam'
  | 'buddhism'
  | 'hinduism';

export type MinistryId =
  | 'health'
  | 'education'
  | 'infrastructure'
  | 'science'
  | 'culture'
  | 'sports'
  | 'tourism'
  | 'security';

export type ResourceId =
  | 'food'
  | 'energy'
  | 'oil'
  | 'iron'
  | 'tech'
  | 'goods';

export type UnitType =
  | 'infantry'
  | 'tanks'
  | 'artillery'
  | 'airforce'
  | 'navy'
  | 'defense';

export type TreatyType =
  | 'embassy'
  | 'non_aggression'
  | 'trade'
  | 'free_trade'
  | 'research_pact'
  | 'alliance';

export interface CountryBase {
  id: string; // matches topojson feature id or name fallback
  name: string; // Polish name
  englishName: string;
  capital: string;
  flag: string;
  region: Region;
  color: string;
  population: number; // in millions
  gdp: number; // annual GDP in billions USD
  militaryPower: number; // abstract power score
  ideology: IdeologyId;
  religion: ReligionId;
  resources: Record<ResourceId, number>; // base wealth/production multiplier
  hasNukes?: boolean;
  coastal?: boolean;
}

export interface CountryState {
  id: string;
  ownerId: string; // id of country currently controlling this territory
  name: string;
  capital: string;
  flag: string;
  region: Region;
  color: string;
  population: number; // millions
  gdp: number; // billions USD
  treasury: number; // billions USD
  militaryPower: number;
  ideology: IdeologyId;
  religion: ReligionId;
  relation: number; // -100 to 100 relative to player
  stability: number; // 0 to 100
  treaties: TreatyType[];
  sanctionedByPlayer: boolean;
  sanctioningPlayer: boolean;
  hasEmbassy: boolean;
  nuclearWarheads: number;
  coastal: boolean;
  atWarWithPlayer: boolean;
  warProgress: number; // -100 (player losing) to +100 (player conquers)
  aiAggression: number; // 0..1
  lastSabotageTurn: number;
  spyNetwork: boolean;
  resources: Record<ResourceId, number>;
}

export interface ActiveWar {
  id: string;
  enemyId: string;
  startedTurn: number;
  attacker: 'player' | 'ai';
  progress: number; // -100 to +100 (100 = player wins & annexes)
  playerLosses: number;
  enemyLosses: number;
  lastActionNote: string;
}

export interface ResourceState {
  stock: number;
  production: number; // per month
  consumption: number; // per month
  factories: number; // building level
  price: number; // billions USD per unit on world market
}

export interface MilitaryUnits {
  infantry: number;
  tanks: number;
  artillery: number;
  airforce: number;
  navy: number;
  defense: number;
}

export interface MilitaryBuildings {
  barracks: number;
  factories: number;
  airfields: number;
  shipyards: number;
  researchLab: number;
}

export interface PlayerEconomy {
  treasury: number; // billions USD
  debt: number; // billions USD
  interestRate: number; // annual %
  taxRate: number; // 5 to 45%
  socialSpending: number; // 0 to 100%
  militaryBudget: number; // 0 to 100%
  researchBudget: number; // 0 to 100%
  inflation: number; // %
  gdpGrowthAnnual: number; // %
  lastIncome: number; // monthly billions
  lastExpense: number; // monthly billions
  lastBalance: number;
  historyTreasury: number[];
  historyGdp: number[];
  historyApproval: number[];
}

export interface InternalCrises {
  separatism: number; // 0..100
  terrorism: number; // 0..100
  corruption: number; // 0..100
  protests: number; // 0..100
}

export interface UNResolution {
  id: string;
  type: 'sanctions' | 'peacekeeping' | 'humanitarian' | 'disarmament' | 'common_market' | 'embargo';
  title: string;
  description: string;
  targetCountryId?: string;
  proposedBy: string;
  votesFor: number;
  votesAgainst: number;
  votesAbstain?: number;
  supporters?: string[];
  opponents?: string[];
  turnPassed?: number;
  status: 'pending' | 'passed' | 'rejected';
}

export type AllianceBlocType = 'economic' | 'military';

export interface AllianceBloc {
  id: string;
  name: string;
  acronym: string;
  type: AllianceBlocType;
  color: string;
  leaderId: string;
  memberIds: string[];
  level: 1 | 2 | 3;
  foundedTurn: number;
}

export type LawId =
  | 'conscription'
  | 'free_media'
  | 'anti_corruption_law'
  | 'free_zones'
  | 'green_tax'
  | 'border_wall'
  | 'digital_id'
  | 'defense_act';

export type ForeignBaseType = 'air' | 'naval' | 'army';

export interface ForeignBase {
  id: string;
  countryId: string;
  type: ForeignBaseType;
  builtTurn: number;
}

export interface CounterIntelStats {
  spiesCaught: number;
  lastSweepTurn: number;
}

export type AdvisorId = 'chancellor' | 'finance' | 'general' | 'diplomat' | 'scientist';

export interface AdvisorDef {
  id: AdvisorId;
  name: string;
  role: string;
  initials: string;
  accentColor: string;
}

export interface StoryTraitScores {
  reform: number; // gospodarka / reformy / otwarcie
  iron: number; // armia / twarda ręka / suwerenność
  diplomacy: number; // pokój / sojusze / ONZ
  science: number; // innowacje / przyszłość
}

export interface StoryChoiceRecord {
  eventId: string;
  eventTitle: string;
  chapter: number;
  choiceLabel: string;
  advisorId?: AdvisorId;
  dateLabel: string;
  consequenceNote: string;
}

export interface ScheduledStoryEvent {
  eventId: string;
  triggerTurn: number;
  originTitle: string;
}

export interface GameEventChoice {
  id: string;
  label: string;
  effectSummary: string;
  consequenceNote?: string;
  setFlag?: string;
  scheduleEventId?: string;
  scheduleDelayTurns?: number;
  traitDelta?: Partial<StoryTraitScores>;
  effects: {
    treasury?: number;
    approval?: number;
    stability?: number;
    gdpMultiplier?: number;
    inflation?: number;
    militaryBoost?: number;
    corruption?: number;
    terrorism?: number;
    separatism?: number;
    globalRelation?: number;
    research?: number;
    diplomaticInfluence?: number;
    unReputation?: number;
  };
}

export interface GameEvent {
  id: string;
  title: string;
  category: 'Gospodarka' | 'Polityka' | 'Bezpieczeństwo' | 'Dyplomacja' | 'Społeczeństwo';
  description: string;
  advisorId?: AdvisorId;
  advisorQuote?: string;
  chapter?: number; // 1..4 for main storyline events
  isStoryEvent?: boolean;
  requiresFlag?: string;
  choices: GameEventChoice[];
}

export interface LogEntry {
  id: string;
  turn: number;
  dateLabel: string;
  category: 'system' | 'economy' | 'diplomacy' | 'military' | 'event' | 'un';
  text: string;
}

export interface EndResult {
  victory: boolean;
  reasonTitle: string;
  reasonText: string;
  score: number;
}

export interface ElectionFactor {
  label: string;
  delta: number;
}

export interface ElectionResult {
  year: number;
  termNumber: number;
  playerVotePct: number;
  opponentName: string;
  opponentVotePct: number;
  turnoutPct: number;
  won: boolean;
  breakdown: ElectionFactor[];
}

export interface WorldHeadline {
  id: string;
  dateLabel: string;
  text: string;
  kind: 'war' | 'economy' | 'diplomacy' | 'crisis';
}

export interface GameState {
  version: number;
  turn: number; // months elapsed since Jan 2026
  year: number;
  month: number; // 0..11
  difficulty: Difficulty;
  presidentName: string;
  playerCountryId: string;
  approval: number; // 0..100
  stability: number; // 0..100
  researchPoints: number;
  diplomaticInfluence: number;
  nuclearWarheads: number;
  nuclearProgramLevel: number; // 0..3
  worldTension: number; // 0..100
  unReputation: number; // 0..100
  economy: PlayerEconomy;
  ministries: Record<MinistryId, number>; // level 1..10
  resources: Record<ResourceId, ResourceState>;
  units: MilitaryUnits;
  buildings: MilitaryBuildings;
  crises: InternalCrises;
  countries: Record<string, CountryState>;
  wars: ActiveWar[];
  unResolutions: UNResolution[];
  activeEvent: GameEvent | null;
  log: LogEntry[];
  lastEventTurn: number;
  unlockedTechs?: TechId[];
  megaprojects?: Partial<Record<MegaprojectId, number>>; // progress 0..3 (3 = completed)
  decreeCooldowns?: Partial<Record<DecreeId, number>>; // turn when decree can be used again
  storyChapter?: number; // 1..4
  storyFlags?: string[];
  storyHistory?: StoryChoiceRecord[];
  scheduledEvents?: ScheduledStoryEvent[];
  seenStoryEvents?: string[];
  storyTraits?: StoryTraitScores;
  claimedMissions?: string[];
  blocs?: AllianceBloc[];
  activeLaws?: LawId[];
  priceHistory?: Partial<Record<ResourceId, number[]>>;
  foreignBases?: ForeignBase[];
  counterIntel?: CounterIntelStats;
  termNumber?: number;
  activeElection?: ElectionResult | null;
  worldHeadlines?: WorldHeadline[];
  gameOver: EndResult | null;
  score: number;
  stats: {
    warsWon: number;
    countriesAnnexed: number;
    treatiesSigned: number;
    nukesUsed: number;
    resolutionsPassed: number;
  };
}

export interface SaveMeta {
  slotId: string;
  presidentName: string;
  countryName: string;
  flag: string;
  dateLabel: string;
  turn: number;
  treasury: number;
  savedAt: string;
}
