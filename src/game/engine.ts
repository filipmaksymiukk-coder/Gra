import { COUNTRIES_DATA } from '../data/countries';
import {
  DECREES,
  IDEOLOGIES,
  MEGAPROJECTS,
  MILITARY_BUILDINGS,
  MINISTRIES,
  PRESIDENTIAL_EVENTS,
  RELIGIONS,
  RESOURCES,
  TECHNOLOGIES,
  UN_TEMPLATES,
  UNITS,
} from '../data/gameContent';
import { CHAPTERS, STORY_EVENTS, STORY_MISSIONS } from '../data/storyContent';
import { BLOC_LEVEL_INFO, FOREIGN_BASE_TYPES, LAWS } from '../data/lawsAndBlocs';
import type {
  ActiveWar,
  AllianceBloc,
  AllianceBlocType,
  CountryState,
  DecreeId,
  Difficulty,
  ElectionFactor,
  ElectionResult,
  ForeignBase,
  ForeignBaseType,
  GameEventChoice,
  GameState,
  IdeologyId,
  LawId,
  LogEntry,
  MegaprojectId,
  MilitaryBuildings,
  MilitaryUnits,
  MinistryId,
  ReligionId,
  ResourceId,
  WorldHeadline,
  ResourceState,
  SaveMeta,
  TechId,
  TreatyType,
  UNResolution,
  UnitType,
} from '../types/game';
import { clamp, formatDatePL, formatMoney } from '../utils/format';

export const AUTOSAVE_KEY = 'wn2_autosave_v1';
export const SAVES_META_KEY = 'wn2_saves_meta_v1';
const SAVE_SLOT_PREFIX = 'wn2_slot_';

function makeLog(
  turn: number,
  year: number,
  month: number,
  category: LogEntry['category'],
  text: string
): LogEntry {
  return {
    id: `${turn}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    turn,
    dateLabel: formatDatePL(year, month, true),
    category,
    text,
  };
}

function getDiffMods(diff: Difficulty) {
  if (diff === 'easy') return { treasury: 1.35, income: 1.18, aiPower: 0.85, crisis: 0.72, cost: 0.88 };
  if (diff === 'hard') return { treasury: 0.78, income: 0.9, aiPower: 1.2, crisis: 1.28, cost: 1.12 };
  return { treasury: 1.0, income: 1.0, aiPower: 1.0, crisis: 1.0, cost: 1.0 };
}

export function getPlayerMilitaryPower(state: GameState): number {
  const b = state.buildings;
  const barracksMult = 1 + b.barracks * 0.12;
  const airMult = 1 + b.airfields * 0.15;
  const navyMult = 1 + b.shipyards * 0.18;

  const base =
    state.units.infantry * 0.0022 * barracksMult +
    state.units.tanks * 0.35 +
    state.units.artillery * 0.28 +
    state.units.airforce * 1.15 * airMult +
    state.units.navy * 4.8 * navyMult +
    state.units.defense * 0.72 * (1 + b.airfields * 0.08);

  const player = state.countries[state.playerCountryId];
  const ideo = IDEOLOGIES.find((i) => i.id === player?.ideology);
  const ideoMod = ideo?.militaryMod ?? 1;
  const techBonus = 1 + Math.min(0.65, state.researchPoints / 900);
  const unlocked = state.unlockedTechs ?? [];
  const techMilMult =
    (unlocked.includes('strike_drones') ? 1.14 : 1) *
    (unlocked.includes('stealth_fighters') ? 1.18 : 1) *
    (unlocked.includes('missile_shield') ? 1.16 : 1) *
    (unlocked.includes('satellites') ? 1.1 : 1);
  const budgetMod = 0.72 + (state.economy.militaryBudget / 100) * 0.56;
  const nukeDeterrence = state.nuclearWarheads * 8;

  // Laws & Blocs (NATO-style Article 5 bonus) & Foreign Bases
  const activeLaws = state.activeLaws ?? [];
  const lawMilMult = LAWS.reduce(
    (mult, l) => (activeLaws.includes(l.id) && l.militaryMult ? mult * l.militaryMult : mult),
    1
  );
  const blocs = state.blocs ?? [];
  const milBlocBonus = blocs
    .filter((b) => b.type === 'military' && b.memberIds.includes(state.playerCountryId))
    .reduce((acc, b) => {
      const otherMembers = b.memberIds.filter(
        (id) => id !== state.playerCountryId && state.countries[id]?.ownerId === id
      ).length;
      return acc + Math.min(8, otherMembers) * BLOC_LEVEL_INFO[b.level].milBonus;
    }, 0);
  const foreignBaseBonus = (state.foreignBases ?? []).reduce(
    (sum, fb) => sum + (FOREIGN_BASE_TYPES[fb.type]?.powerBonus ?? 12),
    0
  );

  return Math.max(
    1,
    Math.round(base * ideoMod * techBonus * techMilMult * lawMilMult * (1 + milBlocBonus) * budgetMod + nukeDeterrence + foreignBaseBonus)
  );
}

export function getMinistryUpgradeCost(state: GameState, id: MinistryId): number {
  const def = MINISTRIES.find((m) => m.id === id)!;
  const level = state.ministries[id];
  const player = state.countries[state.playerCountryId];
  const gdpScale = clamp(Math.pow((player?.gdp ?? 400) / 500, 0.35), 0.55, 2.8);
  const diff = getDiffMods(state.difficulty);
  return Number((def.baseCost * Math.pow(1.42, level - 1) * gdpScale * diff.cost).toFixed(1));
}

export function getFactoryCost(state: GameState, id: ResourceId): number {
  const def = RESOURCES.find((r) => r.id === id)!;
  const count = state.resources[id].factories;
  const diff = getDiffMods(state.difficulty);
  return Number((def.factoryCost * Math.pow(1.18, count - 1) * diff.cost).toFixed(1));
}

export function getUnitBatchCost(state: GameState, id: UnitType): number {
  const def = UNITS.find((u) => u.id === id)!;
  const factoryDiscount = Math.max(0.6, 1 - state.buildings.factories * 0.08);
  const diff = getDiffMods(state.difficulty);
  return Number((def.cost * factoryDiscount * diff.cost).toFixed(2));
}

export function getMilitaryBuildingCost(state: GameState, id: keyof MilitaryBuildings): number {
  const def = MILITARY_BUILDINGS.find((b) => b.id === id)!;
  const lvl = state.buildings[id];
  const diff = getDiffMods(state.difficulty);
  return Number((def.cost * Math.pow(1.36, lvl) * diff.cost).toFixed(1));
}

export function getPlayerTerritoryCount(state: GameState): number {
  return Object.values(state.countries).filter((c) => c.ownerId === state.playerCountryId).length;
}

export function getPlayerTotalPopulation(state: GameState): number {
  return Object.values(state.countries)
    .filter((c) => c.ownerId === state.playerCountryId)
    .reduce((acc, c) => acc + c.population, 0);
}

export function getPlayerTotalGdp(state: GameState): number {
  return Object.values(state.countries)
    .filter((c) => c.ownerId === state.playerCountryId)
    .reduce((acc, c) => acc + c.gdp, 0);
}

export function getGlobalRank(state: GameState): { gdpRank: number; milRank: number; total: number } {
  const activeCountries = Object.values(state.countries).filter((c) => c.ownerId === c.id);
  const playerGdp = getPlayerTotalGdp(state);
  const playerMil = getPlayerMilitaryPower(state);

  const gdpRank =
    activeCountries.filter((c) => c.id !== state.playerCountryId && c.gdp > playerGdp).length + 1;
  const milRank =
    activeCountries.filter((c) => c.id !== state.playerCountryId && c.militaryPower > playerMil).length + 1;

  return { gdpRank, milRank, total: activeCountries.length };
}

function initialRelationBetween(playerId: string, otherId: string, pIdeo: IdeologyId, oIdeo: IdeologyId, pRel: ReligionId, oRel: ReligionId, pRegion: string, oRegion: string): number {
  if (playerId === otherId) return 100;
  let rel = 5;

  if (pIdeo === oIdeo) rel += 18;
  const democracies = ['democracy', 'liberalism', 'social_democracy'];
  if (democracies.includes(pIdeo) && democracies.includes(oIdeo)) rel += 16;
  if (pIdeo === 'authoritarian' && democracies.includes(oIdeo)) rel -= 20;
  if (democracies.includes(pIdeo) && oIdeo === 'authoritarian') rel -= 20;
  if (pRel === oRel && pRel !== 'secular') rel += 8;
  if (pRegion === oRegion) rel += 10;

  // Special real-world diplomatic baselines
  if (playerId === '616') {
    if (['840', '804', '276', '250', '826', '440', '428', '233', '203', '703', '642', '392', '410', '752', '246', '578'].includes(otherId)) rel += 28;
    if (['643', '112'].includes(otherId)) rel = -58;
    if (otherId === '408') rel = -45;
  }
  if (playerId === '840' && ['643', '156', '364', '408'].includes(otherId)) rel -= 45;
  if (playerId === '804' && ['643', '112'].includes(otherId)) rel = -85;
  if (playerId === '643' && ['840', '826', '804', '616'].includes(otherId)) rel -= 55;

  // Gentle deterministic variation so map feels alive
  const hash = (Number(otherId.replace(/\D/g, '') || 17) * 31) % 19;
  rel += hash - 9;

  return clamp(Math.round(rel), -90, 85);
}

export function createNewGame(
  playerCountryId: string,
  presidentName: string,
  difficulty: Difficulty
): GameState {
  const basePlayer = COUNTRIES_DATA.find((c) => c.id === playerCountryId) ?? COUNTRIES_DATA[0];
  const diff = getDiffMods(difficulty);

  const countries: Record<string, CountryState> = {};

  for (const c of COUNTRIES_DATA) {
    const relation = initialRelationBetween(
      basePlayer.id,
      c.id,
      basePlayer.ideology,
      c.ideology,
      basePlayer.religion,
      c.religion,
      basePlayer.region,
      c.region
    );

    const treaties: TreatyType[] = [];
    const hasEmbassy = c.id !== basePlayer.id && relation >= 30;
    if (hasEmbassy) treaties.push('embassy');
    if (c.id !== basePlayer.id && relation >= 52) treaties.push('trade');

    countries[c.id] = {
      id: c.id,
      ownerId: c.id,
      name: c.name,
      capital: c.capital,
      flag: c.flag,
      region: c.region,
      color: c.color,
      population: c.population,
      gdp: c.gdp,
      treasury: Number(Math.max(4, c.gdp * 0.08).toFixed(1)),
      militaryPower: Math.round(c.militaryPower * (c.id === basePlayer.id ? 1 : diff.aiPower)),
      ideology: c.ideology,
      religion: c.religion,
      relation,
      stability: clamp(58 + (c.gdp > 300 ? 14 : 0) + (c.ideology === 'democracy' ? 6 : 0), 32, 88),
      treaties,
      sanctionedByPlayer: false,
      sanctioningPlayer: false,
      hasEmbassy,
      nuclearWarheads: c.hasNukes ? (c.id === '840' || c.id === '643' ? 40 : c.id === '156' ? 20 : 8) : 0,
      coastal: Boolean(c.coastal),
      atWarWithPlayer: false,
      warProgress: 0,
      aiAggression:
        c.ideology === 'authoritarian' || c.ideology === 'nationalism' ? 0.55 : 0.2,
      lastSabotageTurn: -99,
      spyNetwork: false,
      resources: { ...c.resources },
    };
  }

  // Starting treasury & economy scaled sensibly by GDP
  const startingTreasury = Number(
    clamp(basePlayer.gdp * 0.085 * diff.treasury, 18, 950).toFixed(1)
  );
  const startingDebt = Number((basePlayer.gdp * 0.28).toFixed(1));

  // Derive realistic initial units matching base militaryPower
  const pScale = basePlayer.militaryPower / 78;
  const units: MilitaryUnits = {
    infantry: Math.max(8000, Math.round(24000 * pScale)),
    tanks: Math.max(20, Math.round(110 * pScale)),
    artillery: Math.max(18, Math.round(90 * pScale)),
    airforce: Math.max(4, Math.round(26 * pScale)),
    navy: basePlayer.coastal ? Math.max(1, Math.round(3 * pScale)) : 0,
    defense: Math.max(8, Math.round(28 * pScale)),
  };

  // Initial resource state
  const resources = {} as Record<ResourceId, ResourceState>;
  for (const r of RESOURCES) {
    const baseMult = basePlayer.resources[r.id];
    const factories = Math.max(1, Math.round(baseMult * 2.1));
    const production = Number((factories * r.outputPerFactory * (0.85 + baseMult * 0.15)).toFixed(1));
    const consumption = Number((Math.max(2, basePlayer.population * 0.16) * (r.id === 'food' ? 1.15 : 0.78)).toFixed(1));
    resources[r.id] = {
      stock: Number(Math.max(25, production * 5).toFixed(1)),
      production,
      consumption,
      factories,
      price: r.basePrice,
    };
  }

  const state: GameState = {
    version: 1,
    turn: 0,
    year: 2026,
    month: 0,
    difficulty,
    presidentName: presidentName.trim() || 'Prezydent',
    playerCountryId: basePlayer.id,
    approval: 62,
    stability: 68,
    researchPoints: 45,
    diplomaticInfluence: 55,
    nuclearWarheads: basePlayer.hasNukes ? (basePlayer.id === '840' || basePlayer.id === '643' ? 25 : 6) : 0,
    nuclearProgramLevel: basePlayer.hasNukes ? 3 : 0,
    worldTension: 28,
    unReputation: 64,
    economy: {
      treasury: startingTreasury,
      debt: startingDebt,
      interestRate: 4.5,
      taxRate: 21,
      socialSpending: 52,
      militaryBudget: 50,
      researchBudget: 40,
      inflation: 3.1,
      gdpGrowthAnnual: 2.8,
      lastIncome: 0,
      lastExpense: 0,
      lastBalance: 0,
      historyTreasury: [startingTreasury],
      historyGdp: [basePlayer.gdp],
      historyApproval: [62],
    },
    ministries: {
      health: 3,
      education: 3,
      infrastructure: 3,
      science: 2,
      culture: 2,
      sports: 2,
      tourism: 2,
      security: 3,
    },
    resources,
    units,
    buildings: {
      barracks: 1,
      factories: 1,
      airfields: 1,
      shipyards: basePlayer.coastal ? 1 : 0,
      researchLab: 0,
    },
    crises: {
      separatism: 8,
      terrorism: 10,
      corruption: 18,
      protests: 12,
    },
    countries,
    wars: [],
    unResolutions: [],
    activeEvent: null,
    log: [
      makeLog(
        0,
        2026,
        0,
        'system',
        `Zaprzysiężenie: ${presidentName.trim() || 'Prezydent'} obejmuje urząd przywódcy kraju ${basePlayer.name}.`
      ),
      makeLog(
        0,
        2026,
        0,
        'economy',
        `Budżet początkowy wynosi ${formatMoney(startingTreasury)}, PKB: ${formatMoney(basePlayer.gdp)}.`
      ),
    ],
    lastEventTurn: 0,
    termNumber: 1,
    activeElection: null,
    worldHeadlines: [
      {
        id: 'hl-init-1',
        dateLabel: 'sty 2026',
        text: 'ONZ apeluje o stabilizację cen surowców energetycznych w nowym roku.',
        kind: 'diplomacy',
      },
    ],
    gameOver: null,
    score: 0,
    stats: {
      warsWon: 0,
      countriesAnnexed: 0,
      treatiesSigned: 0,
      nukesUsed: 0,
      resolutionsPassed: 0,
    },
  };

  // Compute initial income/expense preview
  const preview = computeMonthlyFinances(state);
  state.economy.lastIncome = preview.income;
  state.economy.lastExpense = preview.expense;
  state.economy.lastBalance = preview.balance;
  state.score = computeScore(state);

  return state;
}

export function computeMonthlyFinances(state: GameState): {
  income: number;
  expense: number;
  balance: number;
  taxIncome: number;
  tradeIncome: number;
  tourismIncome: number;
  ministryExpense: number;
  militaryExpense: number;
  socialExpense: number;
  debtInterest: number;
  researchExpense: number;
} {
  const player = state.countries[state.playerCountryId];
  const diff = getDiffMods(state.difficulty);
  const totalGdp = getPlayerTotalGdp(state);

  const infraBonus = 1 + (state.ministries.infrastructure - 1) * 0.05;
  const corruptionPenalty = 1 - state.crises.corruption * 0.0038;
  const taxEfficiency = state.economy.taxRate > 34 ? 0.92 : 1.0;

  const unlocked = state.unlockedTechs ?? [];
  const hubDone = (state.megaprojects?.mega_hub ?? 0) >= 3;
  const automationMult = unlocked.includes('automation') ? 1.12 : 1.0;

  const activeLaws = state.activeLaws ?? [];
  const lawTaxMult = LAWS.reduce(
    (mult, l) => (activeLaws.includes(l.id) && l.taxMult ? mult * l.taxMult : mult),
    1
  );
  const lawUpkeepMult = LAWS.reduce(
    (mult, l) => (activeLaws.includes(l.id) && l.upkeepMult ? mult * l.upkeepMult : mult),
    1
  );

  // Economic Blocs (EU-style common market dividend)
  const blocs = state.blocs ?? [];
  const econBlocBonus = blocs
    .filter((b) => b.type === 'economic' && b.memberIds.includes(state.playerCountryId))
    .reduce((acc, b) => {
      const otherMembers = b.memberIds.filter(
        (id) => id !== state.playerCountryId && state.countries[id]?.ownerId === id
      ).length;
      return acc + Math.min(12, otherMembers) * BLOC_LEVEL_INFO[b.level].econBonus;
    }, 0);

  // Monthly tax income (~annual GDP / 12 * effective tax share)
  const taxIncome =
    (totalGdp / 12) *
    (state.economy.taxRate / 100) *
    0.42 *
    infraBonus *
    automationMult *
    lawTaxMult *
    corruptionPenalty *
    taxEfficiency *
    diff.income;

  // Trade & Free Trade pacts income + Economic Bloc dividend
  const activePartners = Object.values(state.countries).filter(
    (c) => c.ownerId === c.id && c.id !== state.playerCountryId && !c.atWarWithPlayer
  );
  const tradePartners = activePartners.filter((c) => c.treaties.includes('trade')).length;
  const freeTradePartners = activePartners.filter((c) => c.treaties.includes('free_trade')).length;
  const blocTradeDividend = econBlocBonus * (totalGdp / 18 + 3.5);
  const tradeIncome =
    (tradePartners * (0.28 + totalGdp * 0.00055) +
      freeTradePartners * (0.55 + totalGdp * 0.00095) +
      blocTradeDividend) *
    (hubDone ? 1.1 : 1);

  // Tourism ministry income
  const tourismIncome = state.ministries.tourism * (0.35 + state.stability * 0.01 + totalGdp * 0.00025) * (hubDone ? 1.1 : 1);

  // Sanctions penalty if sanctioned by many
  const sanctionPenalty = Object.values(state.countries).filter((c) => c.sanctioningPlayer).length * 0.15;

  const income = Math.max(0.5, taxIncome + tradeIncome + tourismIncome - sanctionPenalty);

  // Expenses
  const ministryExpense = MINISTRIES.reduce(
    (sum, m) => sum + state.ministries[m.id] * m.monthlyUpkeep * (1 + totalGdp / 3200),
    0
  );

  const militaryBaseUpkeep = UNITS.reduce(
    (sum, u) => sum + state.units[u.id] * u.monthlyUpkeep,
    0
  );
  const foreignBaseUpkeep = (state.foreignBases ?? []).reduce(
    (sum, fb) => sum + (FOREIGN_BASE_TYPES[fb.type]?.monthlyUpkeep ?? 0.6),
    0
  );
  const militaryExpense =
    militaryBaseUpkeep * lawUpkeepMult * (0.65 + (state.economy.militaryBudget / 100) * 0.7) +
    foreignBaseUpkeep +
    state.nuclearWarheads * 0.18 +
    state.wars.length * (1.8 + totalGdp * 0.002);

  const socialExpense = (totalGdp / 12) * (state.economy.socialSpending / 100) * 0.095;
  const researchExpense = (totalGdp / 12) * (state.economy.researchBudget / 100) * 0.022;
  const debtInterest = (state.economy.debt * (state.economy.interestRate / 100)) / 12;

  const expense = ministryExpense + militaryExpense + socialExpense + researchExpense + debtInterest;

  return {
    income: Number(income.toFixed(2)),
    expense: Number(expense.toFixed(2)),
    balance: Number((income - expense).toFixed(2)),
    taxIncome: Number(taxIncome.toFixed(2)),
    tradeIncome: Number(tradeIncome.toFixed(2)),
    tourismIncome: Number(tourismIncome.toFixed(2)),
    ministryExpense: Number(ministryExpense.toFixed(2)),
    militaryExpense: Number(militaryExpense.toFixed(2)),
    socialExpense: Number(socialExpense.toFixed(2)),
    debtInterest: Number(debtInterest.toFixed(2)),
    researchExpense: Number(researchExpense.toFixed(2)),
  };
}

export function computeScore(state: GameState): number {
  const gdp = getPlayerTotalGdp(state);
  const mil = getPlayerMilitaryPower(state);
  const territories = getPlayerTerritoryCount(state);
  const unlocked = state.unlockedTechs ?? [];
  const megaCompleted = Object.values(state.megaprojects ?? {}).filter((v) => (v ?? 0) >= 3).length;
  const blocScore = (state.blocs ?? []).reduce(
    (sum, b) => sum + b.memberIds.length * 45 + b.level * 120,
    0
  );
  const lawScore = (state.activeLaws ?? []).length * 40;
  return Math.round(
    gdp * 0.45 +
      mil * 4.5 +
      territories * 140 +
      state.approval * 5 +
      state.stability * 4 +
      state.stats.treatiesSigned * 35 +
      state.stats.warsWon * 180 +
      state.stats.resolutionsPassed * 90 +
      unlocked.length * 180 +
      (unlocked.includes('space_station') ? 500 : 0) +
      megaCompleted * 320 +
      blocScore +
      lawScore
  );
}

function addLog(state: GameState, category: LogEntry['category'], text: string): GameState {
  const nextLog = [makeLog(state.turn, state.year, state.month, category, text), ...state.log].slice(0, 80);
  return { ...state, log: nextLog };
}

export function advanceTurn(prev: GameState): GameState {
  if (prev.gameOver || prev.activeElection) return prev;

  const nextMonthRaw = prev.month + 1;
  const year = prev.year + Math.floor(nextMonthRaw / 12);
  const month = nextMonthRaw % 12;
  const turn = prev.turn + 1;

  const state: GameState = {
    ...prev,
    turn,
    year,
    month,
    economy: {
      ...prev.economy,
      historyTreasury: [...prev.economy.historyTreasury],
      historyGdp: [...prev.economy.historyGdp],
      historyApproval: [...prev.economy.historyApproval],
    },
    ministries: { ...prev.ministries },
    resources: Object.fromEntries(
      Object.entries(prev.resources).map(([k, v]) => [k, { ...v }])
    ) as Record<ResourceId, ResourceState>,
    units: { ...prev.units },
    buildings: { ...prev.buildings },
    crises: { ...prev.crises },
    countries: Object.fromEntries(
      Object.entries(prev.countries).map(([k, v]) => [k, { ...v, treaties: [...v.treaties] }])
    ),
    wars: prev.wars.map((w) => ({ ...w })),
    unResolutions: prev.unResolutions.map((r) => ({ ...r })),
    log: [...prev.log],
    worldHeadlines: [...(prev.worldHeadlines ?? [])],
    stats: { ...prev.stats },
  };

  const diff = getDiffMods(state.difficulty);
  const player = state.countries[state.playerCountryId];
  const ideo = IDEOLOGIES.find((i) => i.id === player.ideology)!;

  // 1. Finances
  const fin = computeMonthlyFinances(state);
  state.economy.treasury = Number((state.economy.treasury + fin.balance).toFixed(2));
  state.economy.lastIncome = fin.income;
  state.economy.lastExpense = fin.expense;
  state.economy.lastBalance = fin.balance;

  // If treasury dips deeply negative, auto-borrow a bit with warning
  if (state.economy.treasury < -15) {
    const emergencyLoan = Math.abs(state.economy.treasury) + 12;
    state.economy.treasury = 12;
    state.economy.debt = Number((state.economy.debt + emergencyLoan).toFixed(1));
    state.economy.inflation = Number(clamp(state.economy.inflation + 0.55, 0.5, 28).toFixed(2));
    state.approval = clamp(state.approval - 3, 0, 100);
    state.log.unshift(
      makeLog(
        turn,
        year,
        month,
        'economy',
        `Deficyt budżetowy! Bank Centralny wyemitował obligacje ratunkowe na ${formatMoney(emergencyLoan)}.`
      )
    );
  }

  // 2. Resources production & consumption + gentle auto-export of huge surplus
  let resourceRevenue = 0;
  let foodShortage = false;
  let energyShortage = false;
  for (const def of RESOURCES) {
    const res = state.resources[def.id];
    const infraMult = 1 + (state.ministries.infrastructure - 1) * 0.04;
    const ownedBonus =
      Object.values(state.countries).filter((c) => c.ownerId === state.playerCountryId).length - 1;
    const prod = Number(
      (res.factories * def.outputPerFactory * infraMult * (1 + ownedBonus * 0.08)).toFixed(1)
    );
    const totalPop = getPlayerTotalPopulation(state);
    const milOil = def.id === 'oil' ? state.wars.length * 4 + state.units.tanks * 0.015 + state.units.airforce * 0.05 : 0;
    const cons = Number(
      (Math.max(1.5, totalPop * 0.145) * (def.id === 'food' ? 1.12 : def.id === 'energy' ? 0.95 : 0.72) + milOil).toFixed(1)
    );

    res.production = prod;
    res.consumption = cons;
    res.stock = Number((res.stock + prod - cons).toFixed(1));

    // Gentle price drift & record 12-month price history for sparklines
    const drift = (Math.random() - 0.5) * 0.035;
    res.price = Number(clamp(res.price * (1 + drift), def.basePrice * 0.72, def.basePrice * 1.45).toFixed(3));
    if (!state.priceHistory) state.priceHistory = {};
    const prevHist = state.priceHistory[def.id] ?? [def.basePrice];
    state.priceHistory[def.id] = [...prevHist, res.price].slice(-12);

    if (res.stock < 0) {
      res.stock = 0;
      if (def.id === 'food') foodShortage = true;
      if (def.id === 'energy') energyShortage = true;
    } else if (res.stock > 140) {
      const exported = Math.round((res.stock - 120) * 0.5);
      res.stock = Number((res.stock - exported).toFixed(1));
      resourceRevenue += exported * res.price * 0.85;
    }
  }
  if (resourceRevenue > 0.05) {
    state.economy.treasury = Number((state.economy.treasury + resourceRevenue).toFixed(2));
  }

  // 3. GDP growth & inflation (+ enactable laws & economic blocs)
  const unlocked = state.unlockedTechs ?? [];
  const activeLaws = state.activeLaws ?? [];
  const lawEffects = activeLaws
    .map((id) => LAWS.find((l) => l.id === id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));
  const lawGrowth = lawEffects.reduce((s, l) => s + (l.growthBonus ?? 0), 0);
  const lawInflation = lawEffects.reduce((s, l) => s + (l.inflationDelta ?? 0), 0);
  const lawResearchMult = lawEffects.reduce((m, l) => m * (l.researchMult ?? 1), 1);
  const lawDiplomacy = lawEffects.reduce((s, l) => s + (l.diplomacyBonus ?? 0), 0);
  const lawCorruption = lawEffects.reduce((s, l) => s + (l.corruptionDelta ?? 0), 0);
  const lawTerrorism = lawEffects.reduce((s, l) => s + (l.terrorismDelta ?? 0), 0);
  const lawSeparatism = lawEffects.reduce((s, l) => s + (l.separatismDelta ?? 0), 0);
  const lawApproval = lawEffects.reduce((s, l) => s + (l.approvalDelta ?? 0), 0);

  const fusionMult = unlocked.includes('fusion_energy') ? 1.2 : 1.0;
  const econBlocMembers = (state.blocs ?? [])
    .filter((b) => b.type === 'economic' && b.memberIds.includes(state.playerCountryId))
    .reduce((sum, b) => sum + Math.max(0, b.memberIds.length - 1) * b.level * 0.06, 0);
  const growthAnnual =
    1.1 +
    (state.ministries.education - 1) * 0.25 +
    (state.ministries.science - 1) * 0.22 +
    (state.ministries.infrastructure - 1) * 0.18 +
    (unlocked.includes('automation') ? 0.4 : 0) +
    (unlocked.includes('ai_economy') ? 0.6 : 0) +
    ((state.megaprojects?.next_gen_nuclear ?? 0) >= 3 ? 0.4 : 0) +
    lawGrowth +
    Math.min(1.6, econBlocMembers) +
    ideo.gdpMod +
    (22 - state.economy.taxRate) * 0.09 -
    (state.economy.inflation > 6 ? (state.economy.inflation - 6) * 0.22 : 0) -
    state.wars.length * 0.8 -
    (energyShortage ? 1.4 : 0);

  state.economy.gdpGrowthAnnual = Number(clamp(growthAnnual * (fusionMult > 1 ? 1.1 : 1), -5.5, 11.5).toFixed(2));
  const monthlyGdpFactor = 1 + state.economy.gdpGrowthAnnual / 1200;
  player.gdp = Number((player.gdp * monthlyGdpFactor).toFixed(1));

  // Population growth
  const popGrowthAnnual =
    0.15 +
    (state.ministries.health - 1) * 0.08 +
    (player.religion === 'hinduism' ? 0.15 : 0) +
    (unlocked.includes('gene_therapy') ? 0.28 : 0) -
    (foodShortage ? 0.45 : 0) -
    state.wars.length * 0.18;
  player.population = Number(Math.max(0.2, player.population * (1 + popGrowthAnnual / 1200)).toFixed(2));

  // Inflation dynamics
  const infTarget =
    2.2 +
    Math.max(0, state.economy.socialSpending - 50) * 0.045 +
    state.wars.length * 0.55 +
    lawInflation -
    (unlocked.includes('green_grid') ? 0.5 : 0) -
    (unlocked.includes('fusion_energy') ? 0.8 : 0) -
    (state.economy.taxRate > 25 ? (state.economy.taxRate - 25) * 0.06 : 0) +
    (state.economy.treasury < 10 ? 0.8 : 0);
  state.economy.inflation = Number(
    clamp(state.economy.inflation + (infTarget - state.economy.inflation) * 0.18, 0.5, 25).toFixed(2)
  );

  // 4. Research & Diplomatic Influence
  const labBonus = state.buildings.researchLab * 8;
  const secularMult = player.religion === 'secular' ? 1.1 : 1.0;
  const techResearchBonus =
    (unlocked.includes('ai_economy') ? 15 : 0) +
    (unlocked.includes('space_station') ? 25 : 0);
  const researchGain =
    (2 +
      state.ministries.science * 2.2 +
      state.ministries.education * 1.1 +
      (state.economy.researchBudget / 100) * 7 +
      labBonus +
      techResearchBonus) *
    secularMult *
    lawResearchMult;
  state.researchPoints = Math.round(state.researchPoints + researchGain);

  const embassyCount = Object.values(state.countries).filter((c) => c.hasEmbassy).length;
  state.diplomaticInfluence = clamp(
    Number(
      (
        state.diplomaticInfluence +
        1.8 +
        embassyCount * 0.35 +
        state.ministries.culture * 0.25 +
        lawDiplomacy +
        (unlocked.includes('satellites') ? 1.2 : 0)
      ).toFixed(1)
    ),
    0,
    250
  );

  // 5. Internal Crises
  const secMitigation = state.ministries.security * 0.32;
  state.crises.separatism = clamp(
    Number((state.crises.separatism + (state.stability < 45 ? 1.1 : -0.45) * diff.crisis - secMitigation * 0.45 + lawSeparatism - (player.religion === 'secular' ? 0.15 : 0)).toFixed(1)),
    0,
    100
  );
  state.crises.terrorism = clamp(
    Number((state.crises.terrorism + (state.worldTension > 55 ? 0.8 : -0.4) * diff.crisis - secMitigation * 0.6 + lawTerrorism).toFixed(1)),
    0,
    100
  );
  state.crises.corruption = clamp(
    Number((state.crises.corruption + (player.ideology === 'authoritarian' ? 0.35 : -0.1) - secMitigation * 0.35 + lawCorruption).toFixed(1)),
    0,
    100
  );
  state.crises.protests = clamp(
    Number(
      (
        state.crises.protests +
        (state.approval < 42 ? 1.8 : -1.1) +
        (state.economy.taxRate > 30 ? 0.9 : 0) -
        (player.religion === 'buddhism' ? 0.4 : 0) -
        state.ministries.culture * 0.15
      ).toFixed(1)
    ),
    0,
    100
  );

  // 6. Approval & Stability
  let appDelta = lawApproval;
  appDelta += (23 - state.economy.taxRate) * 0.14;
  appDelta += (state.economy.socialSpending - 45) * 0.06;
  appDelta += (state.ministries.health + state.ministries.culture + state.ministries.sports - 7) * 0.18;
  appDelta -= Math.max(0, state.economy.inflation - 4.5) * 0.35;
  appDelta -= state.wars.length * 0.6;
  appDelta -= state.crises.protests * 0.025;
  if (foodShortage) appDelta -= 2.8;
  if (energyShortage) appDelta -= 1.6;
  state.approval = clamp(Number((state.approval + appDelta * 0.45).toFixed(1)), 0, 100);

  let stabDelta = ideo.stabilityMod;
  stabDelta += (state.ministries.security + state.ministries.health - 5) * 0.12;
  stabDelta -= (state.crises.separatism + state.crises.terrorism + state.crises.protests) * 0.015;
  stabDelta += (state.approval - 50) * 0.028;
  stabDelta -= state.wars.length * 0.45;
  if (foodShortage) stabDelta -= 2.0;
  state.stability = clamp(Number((state.stability + stabDelta * 0.45).toFixed(1)), 0, 100);

  // 7. World tension gentle drift
  state.worldTension = clamp(
    Number((state.worldTension + state.wars.length * 0.4 - 0.15).toFixed(1)),
    5,
    100
  );

  // 8. Sync player's computed military power
  player.militaryPower = getPlayerMilitaryPower(state);

  // 9. Active Wars resolution (+ Allied War Aid)
  const alliedCount = Object.values(state.countries).filter(
    (c) => c.ownerId === c.id && c.id !== state.playerCountryId && c.treaties.includes('alliance')
  ).length;
  if (state.wars.length > 0 && alliedCount > 0) {
    const allyAid = Number((Math.min(alliedCount, 6) * 1.4).toFixed(1));
    state.economy.treasury = Number((state.economy.treasury + allyAid).toFixed(1));
  }

  const remainingWars: ActiveWar[] = [];
  for (const war of state.wars) {
    const enemy = state.countries[war.enemyId];
    if (!enemy || enemy.ownerId !== enemy.id) continue;

    const pPow = Math.max(1, getPlayerMilitaryPower(state));
    const ePow = Math.max(1, enemy.militaryPower);
    const ratio = pPow / ePow;

    // Monthly auto-combat shift (allies slightly boost progress)
    const allyBonus = Math.min(alliedCount, 5) * 1.6;
    const randomSwing = (Math.random() - 0.45) * 6;
    const progressDelta = clamp((ratio - 0.92) * 14 + allyBonus + randomSwing, -18, 28);
    war.progress = clamp(Math.round(war.progress + progressDelta), -100, 100);
    enemy.warProgress = war.progress;

    // Losses
    const playerLossUnits = Math.max(150, Math.round(ePow * 12 * (0.7 + Math.random() * 0.5)));
    state.units.infantry = Math.max(1000, state.units.infantry - playerLossUnits);
    war.playerLosses += playerLossUnits;

    const enemyLossPow = Math.max(1, Math.round(ratio * 2.8));
    enemy.militaryPower = Math.max(4, enemy.militaryPower - enemyLossPow);
    war.enemyLosses += enemyLossPow * 180;

    if (war.progress >= 100) {
      // Annexation victory!
      annexCountryMutable(state, enemy);
      state.stats.warsWon += 1;
      state.stats.countriesAnnexed += 1;
      state.approval = clamp(state.approval + 8, 0, 100);
      state.log.unshift(
        makeLog(
          turn,
          year,
          month,
          'military',
          `Zwycięstwo! Siły zbrojne przejęły kontrolę nad krajem ${enemy.name}. Terytorium zostało przyłączone.`
        )
      );
    } else if (war.progress <= -100) {
      // Player forced into humiliating peace
      war.lastActionNote = 'Obronę przełamano — zawarto rozejm.';
      enemy.atWarWithPlayer = false;
      enemy.warProgress = 0;
      const indemnity = Number(Math.max(5, state.economy.treasury * 0.25).toFixed(1));
      state.economy.treasury = Number((state.economy.treasury - indemnity).toFixed(1));
      state.approval = clamp(state.approval - 14, 0, 100);
      state.stability = clamp(state.stability - 12, 0, 100);
      state.log.unshift(
        makeLog(
          turn,
          year,
          month,
          'military',
          `Porażka na froncie z krajem ${enemy.name}. Podpisano rozejm z kontrybucją ${formatMoney(indemnity)}.`
        )
      );
    } else {
      war.lastActionNote =
        progressDelta >= 0
          ? `Natarcie przynosi postępy (+${Math.round(progressDelta)} pkt przewagi).`
          : `Wróg przeprowadził kontratak (${Math.round(progressDelta)} pkt).`;
      remainingWars.push(war);
    }
  }
  state.wars = remainingWars;

  // 10. Subtle AI growth & diplomatic evolution
  for (const c of Object.values(state.countries)) {
    if (c.id === state.playerCountryId || c.ownerId !== c.id) continue;
    c.gdp = Number((c.gdp * (1 + 0.0018 + Math.random() * 0.0012)).toFixed(1));
    if (!c.atWarWithPlayer && Math.random() < 0.14) {
      c.militaryPower = Math.round(c.militaryPower * 1.012);
    }
    if (c.treaties.includes('embassy') && c.relation < 80 && Math.random() < 0.22) {
      c.relation = clamp(c.relation + 1, -100, 100);
    }
    if (c.treaties.includes('alliance') && c.relation < 95 && Math.random() < 0.25) {
      c.relation = clamp(c.relation + 1, -100, 100);
    }
  }

  // 10b. Living World AI Headlines (every 2–3 months)
  if (turn > 1 && (turn % 2 === 0 || Math.random() < 0.35)) {
    const aiCountries = Object.values(state.countries).filter(
      (c) => c.id !== state.playerCountryId && c.ownerId === c.id && c.gdp >= 40
    );
    if (aiCountries.length >= 2) {
      const a = aiCountries[Math.floor(Math.random() * aiCountries.length)];
      let b = aiCountries[Math.floor(Math.random() * aiCountries.length)];
      if (b.id === a.id) {
        b = aiCountries[(aiCountries.indexOf(a) + 1) % aiCountries.length];
      }
      const roll = Math.random();
      const dateStr = formatDatePL(year, month, true);
      let hl: WorldHeadline;
      if (roll < 0.25) {
        a.militaryPower = Math.round(a.militaryPower * 1.03);
        state.worldTension = clamp(state.worldTension + 1.5, 5, 100);
        hl = {
          id: `hl-${turn}-${a.id}`,
          dateLabel: dateStr,
          text: `Incydent graniczny: ${a.name} i ${b.name} podwyższają gotowość bojową.`,
          kind: 'war',
        };
      } else if (roll < 0.5) {
        a.gdp = Number((a.gdp * 1.012).toFixed(1));
        b.gdp = Number((b.gdp * 1.01).toFixed(1));
        hl = {
          id: `hl-${turn}-${a.id}`,
          dateLabel: dateStr,
          text: `${a.name} i ${b.name} podpisały nowy pakiet handlowy i celny.`,
          kind: 'economy',
        };
      } else if (roll < 0.78) {
        state.worldTension = clamp(state.worldTension - 1.0, 5, 100);
        hl = {
          id: `hl-${turn}-${a.id}`,
          dateLabel: dateStr,
          text: `Szczyt w mieście ${a.capital}: regionalni liderzy wzywają do pokoju.`,
          kind: 'diplomacy',
        };
      } else {
        a.stability = clamp(a.stability - 4, 10, 100);
        hl = {
          id: `hl-${turn}-${a.id}`,
          dateLabel: dateStr,
          text: `Protesty społeczne w kraju ${a.name} niepokoją rynki finansowe.`,
          kind: 'crisis',
        };
      }
      const prevHl = state.worldHeadlines ?? [];
      state.worldHeadlines = [hl, ...prevHl].slice(0, 8);
      if (roll < 0.25 || roll >= 0.78) {
        state.log.unshift(makeLog(turn, year, month, 'diplomacy', `Świat: ${hl.text}`));
      }
    }
  }

  // 11. Branching Storyline & Presidential Events
  const seen = state.seenStoryEvents ?? [];
  const scheduled = [...(state.scheduledEvents ?? [])];

  // Update chapter automatically based on turn elapsed
  const nextChapter = CHAPTERS.reduce((acc, ch) => (turn >= ch.startTurn ? ch.id : acc), 1);
  if ((state.storyChapter ?? 1) < nextChapter) {
    state.storyChapter = nextChapter;
    const chDef = CHAPTERS.find((c) => c.id === nextChapter);
    if (chDef) {
      state.log.unshift(
        makeLog(turn, year, month, 'system', `Rozpoczyna się Akt ${chDef.roman}: ${chDef.title}.`)
      );
    }
  } else if (!state.storyChapter) {
    state.storyChapter = nextChapter;
  }

  if (!state.activeEvent) {
    // Priority 1: Turn 1 opening storyline briefing
    if (turn === 1 && !seen.includes('story_act1_doctrine')) {
      const opening = STORY_EVENTS.find((e) => e.id === 'story_act1_doctrine');
      if (opening) {
        state.activeEvent = opening;
        state.lastEventTurn = turn;
      }
    }

    // Priority 2: Scheduled follow-up consequence events
    if (!state.activeEvent) {
      const dueIdx = scheduled.findIndex((s) => turn >= s.triggerTurn && !seen.includes(s.eventId));
      if (dueIdx !== -1) {
        const due = scheduled[dueIdx];
        const dueEvt = STORY_EVENTS.find((e) => e.id === due.eventId);
        state.scheduledEvents = scheduled.filter((_, i) => i !== dueIdx);
        if (dueEvt) {
          state.activeEvent = dueEvt;
          state.lastEventTurn = turn;
        }
      }
    }

    // Priority 3: Next main chapter milestone event
    if (!state.activeEvent && turn - state.lastEventTurn >= 3) {
      const milestoneIds = [
        'story_act2_energy_ultimatum',
        'story_cyber_blackout',
        'story_bank_run',
        'story_act3_coalition',
        'story_regional_reconciliation',
        'story_arctic_deposit',
        'story_act4_legacy',
      ];
      const nextMilestone = STORY_EVENTS.find(
        (e) =>
          milestoneIds.includes(e.id) &&
          !seen.includes(e.id) &&
          (e.chapter ?? 1) <= (state.storyChapter ?? 1)
      );
      if (nextMilestone) {
        state.activeEvent = nextMilestone;
        state.lastEventTurn = turn;
      }
    }

    // Priority 4: Regular dynamic presidential events
    if (!state.activeEvent && turn - state.lastEventTurn >= 4 && Math.random() < 0.45) {
      const evt = PRESIDENTIAL_EVENTS[Math.floor(Math.random() * PRESIDENTIAL_EVENTS.length)];
      state.activeEvent = evt;
      state.lastEventTurn = turn;
    }
  }

  // 12. History snapshots (keep last 24 months)
  state.economy.historyTreasury.push(state.economy.treasury);
  state.economy.historyGdp.push(getPlayerTotalGdp(state));
  state.economy.historyApproval.push(state.approval);
  if (state.economy.historyTreasury.length > 24) state.economy.historyTreasury.shift();
  if (state.economy.historyGdp.length > 24) state.economy.historyGdp.shift();
  if (state.economy.historyApproval.length > 24) state.economy.historyApproval.shift();

  // 13. Update score
  state.score = computeScore(state);

  // 14. Check Victory & Game Over conditions
  if (state.approval <= 4) {
    state.gameOver = {
      victory: false,
      reasonTitle: 'Impeachment i utrata władzy',
      reasonText:
        'Poparcie społeczne spadło do krytycznego poziomu. Parlament przegłosował wniosek o odsunięcie Cię od urzędu prezydenta.',
      score: state.score,
    };
  } else if (state.stability <= 4) {
    state.gameOver = {
      victory: false,
      reasonTitle: 'Załamanie państwa',
      reasonText:
        'Długotrwały kryzys i protesty doprowadziły do paraliżu instytucji państwowych i rozwiązania rządu.',
      score: state.score,
    };
  } else if (
    getPlayerTerritoryCount(state) >= 12 ||
    (turn >= 36 && getGlobalRank(state).gdpRank === 1 && getGlobalRank(state).milRank === 1)
  ) {
    state.gameOver = {
      victory: true,
      reasonTitle: 'Globalna dominacja!',
      reasonText:
        `Pod Twoimi rządami ${player.name} stało się niekwestionowanym supermocarstwem gospodarczym i militarnym współczesnego świata.`,
      score: state.score,
    };
  } else if (turn > 0 && turn % 48 === 0) {
    // Presidential Election Night every 4 years!
    const termNum = state.termNumber ?? 1;
    const completedMega = Object.values(state.megaprojects ?? {}).filter((v) => (v ?? 0) >= 3).length;
    const oppNames = [
      'Marek Kowalczyk',
      'Anna Zielińska',
      'Tomasz Kamiński',
      'Katarzyna Wójcik',
      'Piotr Lewandowski',
      'Magdalena Dąbrowska',
    ];
    const opponentName = oppNames[(termNum + state.year) % oppNames.length];

    const breakdown: ElectionFactor[] = [];
    const baseApproval = Math.round(state.approval * 0.68);
    breakdown.push({ label: 'Bieżące poparcie społeczne', delta: baseApproval });

    const econBonus = state.economy.gdpGrowthAnnual >= 2 ? 6 : state.economy.gdpGrowthAnnual >= 0 ? 2 : -6;
    breakdown.push({ label: 'Kondycja gospodarki i wzrost PKB', delta: econBonus });

    const stabBonus = state.stability >= 65 ? 5 : state.stability >= 45 ? 1 : -5;
    breakdown.push({ label: 'Stabilność wewnętrzna', delta: stabBonus });

    const legacyBonus = Math.min(8, state.stats.warsWon * 2 + completedMega * 3 + Math.floor(state.stats.treatiesSigned / 3));
    if (legacyBonus > 0) {
      breakdown.push({ label: 'Dorobek kadencji (projekty i traktaty)', delta: legacyBonus });
    }

    const corrPenalty = state.crises.corruption > 40 ? -Math.round((state.crises.corruption - 35) * 0.18) : 0;
    if (corrPenalty < 0) {
      breakdown.push({ label: 'Afery i korupcja', delta: corrPenalty });
    }

    const jitter = Math.round((Math.random() - 0.5) * 6);
    const rawPct = baseApproval + econBonus + stabBonus + legacyBonus + corrPenalty + jitter;
    const playerVotePct = Number(clamp(rawPct, 18, 84).toFixed(1));
    const opponentVotePct = Number((100 - playerVotePct).toFixed(1));
    const turnoutPct = Number(clamp(54 + Math.abs(playerVotePct - 50) * 0.4 + Math.random() * 12, 48, 81).toFixed(1));

    const election: ElectionResult = {
      year,
      termNumber: termNum,
      playerVotePct,
      opponentName,
      opponentVotePct,
      turnoutPct,
      won: playerVotePct >= 50,
      breakdown,
    };
    state.activeElection = election;
    state.log.unshift(
      makeLog(
        turn,
        year,
        month,
        'system',
        election.won
          ? `Wybory prezydenckie ${year}: zwycięstwo! Zdobywasz ${playerVotePct}% głosów i rozpoczynasz ${termNum + 1}. kadencję.`
          : `Wybory prezydenckie ${year}: porażka (${playerVotePct}% vs ${opponentVotePct}%). Urząd obejmuje ${opponentName}.`
      )
    );
  }

  return state;
}

export function resolveElection(prev: GameState): GameState {
  const el = prev.activeElection;
  if (!el) return prev;
  const player = prev.countries[prev.playerCountryId];

  if (el.won) {
    const nextTerm = el.termNumber + 1;
    const next: GameState = {
      ...prev,
      termNumber: nextTerm,
      activeElection: null,
      approval: clamp(prev.approval + 10, 0, 100),
      stability: clamp(prev.stability + 6, 0, 100),
      diplomaticInfluence: clamp(prev.diplomaticInfluence + 20, 0, 250),
    };
    return addLog(
      next,
      'system',
      `Rozpoczyna się ${nextTerm}. kadencja prezydenta ${prev.presidentName}. Mandat wyborców umacnia rząd.`
    );
  }

  return {
    ...prev,
    activeElection: null,
    gameOver: {
      victory: false,
      reasonTitle: `Przegrane wybory (${el.year})`,
      reasonText: `Wyborcy zadecydowali o zmianie władzy (${el.playerVotePct}% vs ${el.opponentVotePct}%). Nowym prezydentem kraju ${player.name} został(a) ${el.opponentName}.`,
      score: prev.score,
    },
  };
}

function annexCountryMutable(state: GameState, target: CountryState): void {
  const player = state.countries[state.playerCountryId];
  target.ownerId = state.playerCountryId;
  target.color = player.color;
  target.atWarWithPlayer = false;
  target.warProgress = 0;
  target.sanctionedByPlayer = false;
  target.sanctioningPlayer = false;
  target.treaties = [];

  // Reassign any vassals/territories previously owned by enemy
  for (const c of Object.values(state.countries)) {
    if (c.ownerId === target.id) {
      c.ownerId = state.playerCountryId;
      c.color = player.color;
    }
  }

  // War loot & global tension rise
  const loot = Number(Math.max(8, target.gdp * 0.08).toFixed(1));
  state.economy.treasury = Number((state.economy.treasury + loot).toFixed(1));
  state.worldTension = clamp(state.worldTension + 10, 0, 100);
  state.unReputation = clamp(state.unReputation - 12, 0, 100);

  // Neighbor diplomatic backlash
  for (const c of Object.values(state.countries)) {
    if (c.ownerId === c.id && c.id !== state.playerCountryId) {
      c.relation = clamp(c.relation - (c.region === target.region ? 14 : 6), -100, 100);
    }
  }
}

// === PLAYER ACTIONS ===

export function resolveEventChoice(prev: GameState, choice: GameEventChoice): GameState {
  if (!prev.activeEvent) return prev;
  const evt = prev.activeEvent;
  const eff = choice.effects;
  const player = { ...prev.countries[prev.playerCountryId] };
  const prevFlags = prev.storyFlags ?? [];
  const prevSeen = prev.seenStoryEvents ?? [];
  const prevScheduled = prev.scheduledEvents ?? [];
  const prevHistory = prev.storyHistory ?? [];
  const prevTraits = prev.storyTraits ?? { reform: 0, iron: 0, diplomacy: 0, science: 0 };

  const next: GameState = {
    ...prev,
    activeEvent: null,
    economy: { ...prev.economy },
    crises: { ...prev.crises },
    countries: { ...prev.countries, [player.id]: player },
    storyFlags: choice.setFlag && !prevFlags.includes(choice.setFlag) ? [...prevFlags, choice.setFlag] : prevFlags,
    seenStoryEvents: prevSeen.includes(evt.id) ? prevSeen : [...prevSeen, evt.id],
    scheduledEvents: choice.scheduleEventId
      ? [
          ...prevScheduled.filter((s) => s.eventId !== choice.scheduleEventId),
          {
            eventId: choice.scheduleEventId,
            triggerTurn: prev.turn + (choice.scheduleDelayTurns ?? 5),
            originTitle: evt.title,
          },
        ]
      : prevScheduled,
    storyTraits: {
      reform: prevTraits.reform + (choice.traitDelta?.reform ?? 0),
      iron: prevTraits.iron + (choice.traitDelta?.iron ?? 0),
      diplomacy: prevTraits.diplomacy + (choice.traitDelta?.diplomacy ?? 0),
      science: prevTraits.science + (choice.traitDelta?.science ?? 0),
    },
    storyHistory: evt.isStoryEvent
      ? [
          {
            eventId: evt.id,
            eventTitle: evt.title,
            chapter: evt.chapter ?? prev.storyChapter ?? 1,
            choiceLabel: choice.label,
            advisorId: evt.advisorId,
            dateLabel: formatDatePL(prev.year, prev.month, true),
            consequenceNote: choice.consequenceNote ?? choice.effectSummary,
          },
          ...prevHistory,
        ]
      : prevHistory,
  };

  if (eff.treasury) next.economy.treasury = Number((next.economy.treasury + eff.treasury).toFixed(2));
  if (eff.approval) next.approval = clamp(next.approval + eff.approval, 0, 100);
  if (eff.stability) next.stability = clamp(next.stability + eff.stability, 0, 100);
  if (eff.gdpMultiplier) player.gdp = Number((player.gdp * eff.gdpMultiplier).toFixed(1));
  if (eff.inflation) next.economy.inflation = Number(clamp(next.economy.inflation + eff.inflation, 0.5, 25).toFixed(2));
  if (eff.corruption) next.crises.corruption = clamp(next.crises.corruption + eff.corruption, 0, 100);
  if (eff.terrorism) next.crises.terrorism = clamp(next.crises.terrorism + eff.terrorism, 0, 100);
  if (eff.separatism) next.crises.separatism = clamp(next.crises.separatism + eff.separatism, 0, 100);
  if (eff.research) next.researchPoints += eff.research;
  if (eff.diplomaticInfluence) {
    next.diplomaticInfluence = clamp(next.diplomaticInfluence + eff.diplomaticInfluence, 0, 250);
  }
  if (eff.unReputation) next.unReputation = clamp(next.unReputation + eff.unReputation, 0, 100);

  if (eff.militaryBoost) {
    next.units = {
      ...next.units,
      infantry: Math.round(next.units.infantry * eff.militaryBoost),
      tanks: Math.round(next.units.tanks * eff.militaryBoost),
      artillery: Math.round(next.units.artillery * eff.militaryBoost),
    };
    player.militaryPower = getPlayerMilitaryPower(next);
  }
  if (eff.globalRelation) {
    const updatedCountries: Record<string, CountryState> = {};
    for (const [id, c] of Object.entries(next.countries)) {
      if (id !== next.playerCountryId && c.ownerId === id) {
        updatedCountries[id] = { ...c, relation: clamp(c.relation + eff.globalRelation, -100, 100) };
      } else {
        updatedCountries[id] = c;
      }
    }
    next.countries = updatedCountries;
  }

  return addLog(next, 'event', `${evt.title}: wybrano „${choice.label}” (${choice.effectSummary}).`);
}

export function triggerNextStoryEvent(prev: GameState): { state: GameState; ok: boolean; msg: string } {
  if (prev.activeEvent) return { state: prev, ok: false, msg: 'Najpierw podejmij bieżącą decyzję.' };
  const seen = prev.seenStoryEvents ?? [];
  const scheduled = prev.scheduledEvents ?? [];

  // Check if any scheduled follow-up exists first
  if (scheduled.length > 0) {
    const nextSched = scheduled[0];
    const evt = STORY_EVENTS.find((e) => e.id === nextSched.eventId);
    if (evt && !seen.includes(evt.id)) {
      return {
        state: {
          ...prev,
          activeEvent: evt,
          lastEventTurn: prev.turn,
          scheduledEvents: scheduled.slice(1),
        },
        ok: true,
        msg: 'Rozpoczęto kolejną naradę.',
      };
    }
  }

  // Otherwise pick the earliest unseen main storyline or geopolitical crisis event
  const priorityIds = [
    'story_act1_doctrine',
    'story_border_crisis',
    'story_act2_energy_ultimatum',
    'story_generals_plot',
    'story_strait_blockade',
    'story_cyber_blackout',
    'story_bank_run',
    'story_act3_coalition',
    'story_chip_war',
    'story_neighbor_revolution',
    'story_regional_reconciliation',
    'story_arctic_deposit',
    'story_act4_legacy',
  ];
  const nextEvt =
    STORY_EVENTS.find((e) => priorityIds.includes(e.id) && !seen.includes(e.id)) ??
    STORY_EVENTS.find((e) => !seen.includes(e.id));
  if (nextEvt) {
    const nextChapter = Math.max(prev.storyChapter ?? 1, nextEvt.chapter ?? 1);
    return {
      state: { ...prev, activeEvent: nextEvt, lastEventTurn: prev.turn, storyChapter: nextChapter },
      ok: true,
      msg: `Nowy rozdział: ${nextEvt.title}`,
    };
  }

  // All main story events finished — offer a random presidential event!
  const evt = PRESIDENTIAL_EVENTS[Math.floor(Math.random() * PRESIDENTIAL_EVENTS.length)];
  return {
    state: { ...prev, activeEvent: evt, lastEventTurn: prev.turn },
    ok: true,
    msg: 'Zwołano pilne posiedzenie rządu.',
  };
}

export function claimStoryMission(
  prev: GameState,
  missionId: string
): { state: GameState; ok: boolean; msg: string } {
  const mission = STORY_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return { state: prev, ok: false, msg: 'Nie znaleziono misji.' };
  const claimed = prev.claimedMissions ?? [];
  if (claimed.includes(missionId)) return { state: prev, ok: false, msg: 'Nagroda już odebrana.' };
  const prog = mission.progress(prev);
  if (prog.current < prog.target) {
    return { state: prev, ok: false, msg: 'Misja nie została jeszcze ukończona.' };
  }

  const r = mission.reward;
  const next: GameState = {
    ...prev,
    economy: {
      ...prev.economy,
      treasury: Number((prev.economy.treasury + (r.treasury ?? 0)).toFixed(2)),
    },
    researchPoints: Number((prev.researchPoints + (r.research ?? 0)).toFixed(1)),
    diplomaticInfluence: Number((prev.diplomaticInfluence + (r.influence ?? 0)).toFixed(1)),
    approval: clamp(prev.approval + (r.approval ?? 0), 0, 100),
    stability: clamp(prev.stability + (r.stability ?? 0), 0, 100),
    unReputation: clamp(prev.unReputation + (r.unReputation ?? 0), 0, 100),
    claimedMissions: [...claimed, missionId],
    score: prev.score + 120,
  };
  return {
    state: addLog(next, 'event', `Ukończono misję „${mission.title}” — odebrano nagrodę (${mission.rewardLabel}).`),
    ok: true,
    msg: `Nagroda odebrana: ${mission.rewardLabel}`,
  };
}

export function upgradeMinistry(prev: GameState, id: MinistryId): { state: GameState; ok: boolean; msg: string } {
  const level = prev.ministries[id];
  if (level >= 10) return { state: prev, ok: false, msg: 'Ministerstwo osiągnęło już maksymalny poziom 10.' };
  const cost = getMinistryUpgradeCost(prev, id);
  if (prev.economy.treasury < cost) return { state: prev, ok: false, msg: `Brakuje środków (${formatMoney(cost)}).` };

  const def = MINISTRIES.find((m) => m.id === id)!;
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    ministries: { ...prev.ministries, [id]: level + 1 },
    approval: clamp(prev.approval + 1.5, 0, 100),
  };
  return {
    state: addLog(next, 'economy', `Rozbudowano ${def.name} do poziomu ${level + 1} (${formatMoney(cost)}).`),
    ok: true,
    msg: `${def.name}: poziom ${level + 1}`,
  };
}

export function buildResourceFactory(prev: GameState, id: ResourceId): { state: GameState; ok: boolean; msg: string } {
  const cost = getFactoryCost(prev, id);
  if (prev.economy.treasury < cost) return { state: prev, ok: false, msg: `Brakuje środków (${formatMoney(cost)}).` };
  const def = RESOURCES.find((r) => r.id === id)!;
  const res = prev.resources[id];
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    resources: {
      ...prev.resources,
      [id]: {
        ...res,
        factories: res.factories + 1,
        production: Number((res.production + def.outputPerFactory).toFixed(1)),
      },
    },
  };
  return {
    state: addLog(next, 'economy', `Zbudowano: ${def.factoryName} (${def.name}) za ${formatMoney(cost)}.`),
    ok: true,
    msg: `Zbudowano: ${def.factoryName}`,
  };
}

export function tradeResource(
  prev: GameState,
  id: ResourceId,
  amount: number,
  mode: 'buy' | 'sell'
): { state: GameState; ok: boolean; msg: string } {
  const def = RESOURCES.find((r) => r.id === id)!;
  const res = prev.resources[id];
  const totalCost = Number((amount * res.price).toFixed(2));

  if (mode === 'buy') {
    if (prev.economy.treasury < totalCost) {
      return { state: prev, ok: false, msg: `Niewystarczające środki (${formatMoney(totalCost)}).` };
    }
    const next: GameState = {
      ...prev,
      economy: { ...prev.economy, treasury: Number((prev.economy.treasury - totalCost).toFixed(2)) },
      resources: { ...prev.resources, [id]: { ...res, stock: Number((res.stock + amount).toFixed(1)) } },
    };
    return {
      state: addLog(next, 'economy', `Zakupiono ${amount} ${def.unit} surowca ${def.name} za ${formatMoney(totalCost)}.`),
      ok: true,
      msg: `Kupiono ${amount} ${def.unit}`,
    };
  }

  if (res.stock < amount) {
    return { state: prev, ok: false, msg: `Za małe zapasy w magazynie (${res.stock} ${def.unit}).` };
  }
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury + totalCost).toFixed(2)) },
    resources: { ...prev.resources, [id]: { ...res, stock: Number((res.stock - amount).toFixed(1)) } },
  };
  return {
    state: addLog(next, 'economy', `Sprzedano ${amount} ${def.unit} surowca ${def.name} za ${formatMoney(totalCost)}.`),
    ok: true,
    msg: `Sprzedano ${amount} ${def.unit}`,
  };
}

export function takeLoan(prev: GameState, amount: number): GameState {
  const maxDebt = getPlayerTotalGdp(prev) * 1.4;
  if (prev.economy.debt + amount > maxDebt) return prev;
  const next: GameState = {
    ...prev,
    economy: {
      ...prev.economy,
      treasury: Number((prev.economy.treasury + amount).toFixed(2)),
      debt: Number((prev.economy.debt + amount).toFixed(1)),
      interestRate: Number(clamp(prev.economy.interestRate + 0.25, 2.5, 12).toFixed(2)),
    },
  };
  return addLog(next, 'economy', `Zaciągnięto pożyczkę w Banku Centralnym: ${formatMoney(amount)}.`);
}

export function repayLoan(prev: GameState, amount: number): GameState {
  const actual = Math.min(amount, prev.economy.debt, Math.max(0, prev.economy.treasury));
  if (actual <= 0.1) return prev;
  const next: GameState = {
    ...prev,
    economy: {
      ...prev.economy,
      treasury: Number((prev.economy.treasury - actual).toFixed(2)),
      debt: Number((prev.economy.debt - actual).toFixed(1)),
      interestRate: Number(clamp(prev.economy.interestRate - 0.12, 2.5, 12).toFixed(2)),
    },
  };
  return addLog(next, 'economy', `Spłacono część długu publicznego: ${formatMoney(actual)}.`);
}

export function recruitUnits(prev: GameState, id: UnitType, multiplier = 1): { state: GameState; ok: boolean; msg: string } {
  const def = UNITS.find((u) => u.id === id)!;
  const player = prev.countries[prev.playerCountryId];
  if (def.requiresCoastal && !player.coastal) {
    return { state: prev, ok: false, msg: 'Kraj nie ma dostępu do morza.' };
  }
  const cost = Number((getUnitBatchCost(prev, id) * multiplier).toFixed(2));
  if (prev.economy.treasury < cost) {
    return { state: prev, ok: false, msg: `Brakuje środków (${formatMoney(cost)}).` };
  }
  const added = def.batchSize * multiplier;
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    units: { ...prev.units, [id]: prev.units[id] + added },
  };
  const updatedPlayer = { ...player, militaryPower: getPlayerMilitaryPower(next) };
  next.countries = { ...next.countries, [player.id]: updatedPlayer };

  return {
    state: addLog(next, 'military', `Zrekrutowano: ${added.toLocaleString('pl-PL')} × ${def.name} (${formatMoney(cost)}).`),
    ok: true,
    msg: `+${added.toLocaleString('pl-PL')} ${def.name}`,
  };
}

export function buildMilitaryStructure(prev: GameState, id: keyof MilitaryBuildings): { state: GameState; ok: boolean; msg: string } {
  const cost = getMilitaryBuildingCost(prev, id);
  if (prev.economy.treasury < cost) return { state: prev, ok: false, msg: `Brakuje środków (${formatMoney(cost)}).` };
  const def = MILITARY_BUILDINGS.find((b) => b.id === id)!;
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    buildings: { ...prev.buildings, [id]: prev.buildings[id] + 1 },
  };
  const updatedPlayer = { ...next.countries[next.playerCountryId], militaryPower: getPlayerMilitaryPower(next) };
  next.countries = { ...next.countries, [updatedPlayer.id]: updatedPlayer };

  return {
    state: addLog(next, 'military', `Wybudowano: ${def.name} (poz. ${next.buildings[id]}) za ${formatMoney(cost)}.`),
    ok: true,
    msg: `Wybudowano: ${def.name}`,
  };
}

export function advanceNuclearProgram(prev: GameState): { state: GameState; ok: boolean; msg: string } {
  if (prev.nuclearProgramLevel < 3) {
    const lvl = prev.nuclearProgramLevel + 1;
    const cost = 25 * lvl;
    const researchReq = 60 * lvl;
    if (prev.economy.treasury < cost) return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)}.` };
    if (prev.researchPoints < researchReq) return { state: prev, ok: false, msg: `Potrzeba ${researchReq} pkt badań.` };
    const next: GameState = {
      ...prev,
      economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
      researchPoints: prev.researchPoints - researchReq,
      nuclearProgramLevel: lvl,
      worldTension: clamp(prev.worldTension + 8, 0, 100),
      unReputation: clamp(prev.unReputation - 8, 0, 100),
    };
    return {
      state: addLog(next, 'military', `Program jądrowy osiągnął etap ${lvl}/3.`),
      ok: true,
      msg: `Program jądrowy: etap ${lvl}/3`,
    };
  }
  const warheadCost = 22;
  if (prev.economy.treasury < warheadCost) return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(warheadCost)}.` };
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - warheadCost).toFixed(2)) },
    nuclearWarheads: prev.nuclearWarheads + 1,
    worldTension: clamp(prev.worldTension + 4, 0, 100),
  };
  return {
    state: addLog(next, 'military', `Wyprodukowano głowicę jądrową. Arsenał: ${next.nuclearWarheads}.`),
    ok: true,
    msg: `Nowa głowica gotowa (${next.nuclearWarheads})`,
  };
}

export type DiplomacyAction =
  | 'embassy'
  | 'improve'
  | 'non_aggression'
  | 'trade'
  | 'free_trade'
  | 'research_pact'
  | 'alliance'
  | 'foreign_aid'
  | 'humanitarian'
  | 'arms_deal'
  | 'spy'
  | 'sabotage'
  | 'cyber_attack'
  | 'fund_opposition'
  | 'blackmail'
  | 'demand_tribute'
  | 'sanctions'
  | 'cancel_sanctions';

export function performDiplomacy(
  prev: GameState,
  targetId: string,
  action: DiplomacyAction
): { state: GameState; ok: boolean; msg: string } {
  const target = prev.countries[targetId];
  if (!target || target.ownerId !== target.id || target.id === prev.playerCountryId) {
    return { state: prev, ok: false, msg: 'Nie można wykonać akcji dla tego państwa.' };
  }

  const nextCountries = { ...prev.countries };
  const t: CountryState = { ...target, treaties: [...target.treaties] };
  let treasury = prev.economy.treasury;
  let influence = prev.diplomaticInfluence;
  let researchPoints = prev.researchPoints;
  let unReputation = prev.unReputation;
  let approval = prev.approval;
  let worldTension = prev.worldTension;
  let treatiesSigned = prev.stats.treatiesSigned;
  let headlines = prev.worldHeadlines ?? [];
  let msg = '';
  let logText = '';

  const pushHeadline = (text: string, kind: WorldHeadline['kind']) => {
    const hl: WorldHeadline = {
      id: `hl-dip-${prev.turn}-${targetId}-${action}-${Math.floor(Math.random() * 999)}`,
      dateLabel: formatDatePL(prev.year, prev.month, true),
      text,
      kind,
    };
    headlines = [hl, ...headlines].slice(0, 8);
  };

  if (action === 'embassy') {
    if (t.hasEmbassy) return { state: prev, ok: false, msg: 'Ambasada już istnieje.' };
    if (treasury < 3.5) return { state: prev, ok: false, msg: 'Potrzeba 3,5 mld $ na otwarcie ambasady.' };
    treasury -= 3.5;
    t.hasEmbassy = true;
    t.treaties.push('embassy');
    t.relation = clamp(t.relation + 12, -100, 100);
    treatiesSigned += 1;
    msg = `Otwarto ambasadę w mieście ${t.capital}.`;
    logText = `Otwarto ambasadę w kraju ${t.name} (+12 relacji).`;
  } else if (action === 'improve') {
    if (influence < 8) return { state: prev, ok: false, msg: 'Potrzeba 8 pkt wpływów dyplomatycznych.' };
    influence -= 8;
    const gain = 14 + (t.hasEmbassy ? 4 : 0);
    t.relation = clamp(t.relation + gain, -100, 100);
    msg = `Relacje z ${t.name}: +${gain}.`;
    logText = `Misja dyplomatyczna poprawiła relacje z krajem ${t.name}.`;
  } else if (action === 'non_aggression') {
    if (t.treaties.includes('non_aggression')) return { state: prev, ok: false, msg: 'Pakt już obowiązuje.' };
    if (t.relation < 0) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. 0).' };
    if (influence < 10) return { state: prev, ok: false, msg: 'Potrzeba 10 pkt wpływów.' };
    influence -= 10;
    t.treaties.push('non_aggression');
    t.relation = clamp(t.relation + 10, -100, 100);
    treatiesSigned += 1;
    msg = `Podpisano pakt o nieagresji z ${t.name}.`;
    logText = `Podpisano pakt o nieagresji z krajem ${t.name}.`;
  } else if (action === 'trade') {
    if (t.treaties.includes('trade')) return { state: prev, ok: false, msg: 'Umowa handlowa już obowiązuje.' };
    if (t.sanctionedByPlayer) return { state: prev, ok: false, msg: 'Najpierw znieś sankcje.' };
    if (t.relation < 15) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. +15).' };
    if (influence < 12) return { state: prev, ok: false, msg: 'Potrzeba 12 pkt wpływów.' };
    influence -= 12;
    t.treaties.push('trade');
    t.relation = clamp(t.relation + 12, -100, 100);
    treatiesSigned += 1;
    msg = `Podpisano umowę handlową z ${t.name}.`;
    logText = `Zawarto umowę handlową z krajem ${t.name}.`;
  } else if (action === 'free_trade') {
    if (t.treaties.includes('free_trade')) return { state: prev, ok: false, msg: 'Strefa wolnego handlu już działa.' };
    if (!t.treaties.includes('trade')) return { state: prev, ok: false, msg: 'Najpierw podpisz zwykłą umowę handlową.' };
    if (t.relation < 40) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. +40).' };
    if (influence < 18) return { state: prev, ok: false, msg: 'Potrzeba 18 pkt wpływów.' };
    influence -= 18;
    t.treaties.push('free_trade');
    t.relation = clamp(t.relation + 10, -100, 100);
    t.gdp = Number((t.gdp * 1.02).toFixed(1));
    const playerC = nextCountries[prev.playerCountryId];
    if (playerC) {
      nextCountries[prev.playerCountryId] = {
        ...playerC,
        gdp: Number((playerC.gdp * 1.015).toFixed(1)),
      };
    }
    treatiesSigned += 1;
    pushHeadline(`Nowa strefa wolnego handlu z ${t.name} pobudza eksport.`, 'economy');
    msg = `Utworzono strefę wolnego handlu z ${t.name} (+1,5% PKB).`;
    logText = `Podpisano układ o wolnym handlu z krajem ${t.name}.`;
  } else if (action === 'research_pact') {
    if (t.treaties.includes('research_pact')) return { state: prev, ok: false, msg: 'Wymiana naukowa już trwa.' };
    if (!t.hasEmbassy) return { state: prev, ok: false, msg: 'Najpierw otwórz ambasadę.' };
    if (t.relation < 25) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. +25).' };
    if (treasury < 9 || influence < 14) return { state: prev, ok: false, msg: 'Potrzeba 9 mld $ i 14 pkt wpływów.' };
    treasury -= 9;
    influence -= 14;
    t.treaties.push('research_pact');
    researchPoints += 28;
    t.relation = clamp(t.relation + 10, -100, 100);
    treatiesSigned += 1;
    msg = `Wymiana naukowa z ${t.name}: +28 pkt badań.`;
    logText = `Zawarto porozumienie naukowe z krajem ${t.name} (+28 pkt badań).`;
  } else if (action === 'alliance') {
    if (t.treaties.includes('alliance')) return { state: prev, ok: false, msg: 'Sojusz już istnieje.' };
    if (t.relation < 45) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. +45).' };
    if (influence < 22) return { state: prev, ok: false, msg: 'Potrzeba 22 pkt wpływów.' };
    influence -= 22;
    t.treaties.push('alliance');
    t.relation = clamp(t.relation + 18, -100, 100);
    treatiesSigned += 1;
    pushHeadline(`Nowy sojusz strategiczny! ${nextCountries[prev.playerCountryId]?.name ?? 'Nasz kraj'} i ${t.name} zacieśniają obronę.`, 'diplomacy');
    msg = `Zawarto sojusz militarny z ${t.name}!`;
    logText = `Podpisano strategiczny sojusz obronny z krajem ${t.name}.`;
  } else if (action === 'foreign_aid') {
    if (treasury < 12) return { state: prev, ok: false, msg: 'Potrzeba 12 mld $ na pakiet pomocowy.' };
    treasury -= 12;
    t.relation = clamp(t.relation + 22, -100, 100);
    t.stability = clamp(t.stability + 5, 5, 100);
    unReputation = clamp(unReputation + 5, 0, 100);
    influence += 4;
    msg = `Przekazano pomoc dla ${t.name} (+22 rel., +5 ONZ).`;
    logText = `Wysłano dotację rozwojową do kraju ${t.name} (12 mld $).`;
  } else if (action === 'humanitarian') {
    if (treasury < 7) return { state: prev, ok: false, msg: 'Potrzeba 7 mld $ na misję humanitarną.' };
    treasury -= 7;
    t.relation = clamp(t.relation + 14, -100, 100);
    unReputation = clamp(unReputation + 10, 0, 100);
    approval = clamp(approval + 3, 0, 100);
    msg = `Misja humanitarna w ${t.name}: +10 ONZ, +3% poparcia.`;
    logText = `Przeprowadzono misję humanitarną w kraju ${t.name}.`;
  } else if (action === 'arms_deal') {
    if (t.sanctionedByPlayer) return { state: prev, ok: false, msg: 'Nie można eksportować broni do kraju objętego sankcjami.' };
    if (t.relation < 10) return { state: prev, ok: false, msg: 'Zbyt niskie relacje (wymagane min. +10).' };
    if (prev.turn - t.lastSabotageTurn < 2) return { state: prev, ok: false, msg: 'Odczekaj 2 miesiące przed kolejnym kontraktem.' };
    t.lastSabotageTurn = prev.turn;
    const gain = Number(Math.max(6, Math.min(18, t.gdp * 0.015)).toFixed(1));
    treasury += gain;
    t.relation = clamp(t.relation + 8, -100, 100);
    t.militaryPower = Math.round(t.militaryPower + 6);
    worldTension = clamp(worldTension + 2, 0, 100);
    msg = `Sprzedano uzbrojenie do ${t.name} (+${formatMoney(gain)}).`;
    logText = `Kontrakt zbrojeniowy z krajem ${t.name} zasilił budżet o ${formatMoney(gain)}.`;
  } else if (action === 'sanctions') {
    t.sanctionedByPlayer = true;
    t.relation = clamp(t.relation - 28, -100, 100);
    t.gdp = Number((t.gdp * 0.97).toFixed(1));
    t.treaties = t.treaties.filter(
      (tr) => tr !== 'trade' && tr !== 'free_trade' && tr !== 'alliance'
    );
    worldTension = clamp(worldTension + 3, 0, 100);
    msg = `Nałożono sankcje gospodarcze na ${t.name}.`;
    logText = `Nałożono sankcje na kraj ${t.name}.`;
  } else if (action === 'cancel_sanctions') {
    t.sanctionedByPlayer = false;
    t.relation = clamp(t.relation + 14, -100, 100);
    msg = `Zniesiono sankcje wobec ${t.name}.`;
    logText = `Cofnięto sankcje nałożone na kraj ${t.name}.`;
  } else if (action === 'spy') {
    if (t.spyNetwork) return { state: prev, ok: false, msg: 'Siatka wywiadowcza już działa.' };
    if (treasury < 6) return { state: prev, ok: false, msg: 'Potrzeba 6 mld $ na siatkę szpiegowską.' };
    treasury -= 6;
    t.spyNetwork = true;
    msg = `Założono siatkę wywiadowczą w kraju ${t.name}.`;
    logText = `Wywiad utworzył komórkę operacyjną w kraju ${t.name}.`;
  } else if (action === 'sabotage') {
    if (prev.turn - t.lastSabotageTurn < 3) return { state: prev, ok: false, msg: 'Odczekaj 3 miesiące przed kolejną akcją.' };
    if (treasury < 8) return { state: prev, ok: false, msg: 'Potrzeba 8 mld $ na operację dywersji.' };
    treasury -= 8;
    t.lastSabotageTurn = prev.turn;
    const successChance = 0.55 + (t.spyNetwork ? 0.25 : 0) + prev.ministries.security * 0.025;
    if (Math.random() < successChance) {
      t.militaryPower = Math.max(4, Math.round(t.militaryPower * 0.88));
      t.stability = clamp(t.stability - 8, 5, 100);
      msg = `Dywersja udana! Siła militarna ${t.name} spadła o 12%.`;
      logText = `Udana operacja dywersji osłabiła armię kraju ${t.name}.`;
    } else {
      t.relation = clamp(t.relation - 26, -100, 100);
      msg = `Akcja wywiadowcza w ${t.name} została wykryta.`;
      logText = `Wpadka wywiadu w kraju ${t.name} (−26 relacji).`;
    }
  } else if (action === 'cyber_attack') {
    if (prev.turn - t.lastSabotageTurn < 3) return { state: prev, ok: false, msg: 'Odczekaj 3 miesiące przed kolejną operacją.' };
    if (treasury < 10) return { state: prev, ok: false, msg: 'Potrzeba 10 mld $ na cyberatak.' };
    treasury -= 10;
    t.lastSabotageTurn = prev.turn;
    const hasCyber = (prev.unlockedTechs ?? []).includes('cyber_doctrine');
    const successChance = 0.52 + (t.spyNetwork ? 0.22 : 0) + (hasCyber ? 0.2 : 0) + prev.ministries.science * 0.02;
    if (Math.random() < successChance) {
      t.gdp = Number((t.gdp * 0.94).toFixed(1));
      t.stability = clamp(t.stability - 10, 5, 100);
      worldTension = clamp(worldTension + 3, 0, 100);
      pushHeadline(`Awaria sieci energetycznych i bankowych w kraju ${t.name}.`, 'crisis');
      msg = `Cyberatak udany! PKB ${t.name} −6%, stabilność −10.`;
      logText = `Cyberatak sparaliżował infrastrukturę kraju ${t.name}.`;
    } else {
      t.relation = clamp(t.relation - 30, -100, 100);
      unReputation = clamp(unReputation - 5, 0, 100);
      msg = `Cyberatak w ${t.name} został przypisany naszym służbom.`;
      logText = `Nieudany cyberatak na kraj ${t.name} (−30 relacji, −5 ONZ).`;
    }
  } else if (action === 'fund_opposition') {
    if (prev.turn - t.lastSabotageTurn < 3) return { state: prev, ok: false, msg: 'Odczekaj 3 miesiące przed kolejną operacją.' };
    if (treasury < 9.5) return { state: prev, ok: false, msg: 'Potrzeba 9,5 mld $ na wsparcie opozycji.' };
    treasury -= 9.5;
    t.lastSabotageTurn = prev.turn;
    const successChance = 0.5 + (t.spyNetwork ? 0.26 : 0) + prev.ministries.security * 0.02;
    if (Math.random() < successChance) {
      t.stability = clamp(t.stability - 14, 5, 100);
      t.relation = clamp(t.relation - 8, -100, 100);
      msg = `Opozycja w ${t.name} rośnie w siłę (stabilność −14).`;
      logText = `Tajne fundusze zdestabilizowały scenę polityczną w kraju ${t.name}.`;
    } else {
      t.relation = clamp(t.relation - 24, -100, 100);
      msg = `Skandal! Ujawniono finansowanie opozycji w ${t.name}.`;
      logText = `Służby kraju ${t.name} wykryły finansowanie opozycji (−24 relacji).`;
    }
  } else if (action === 'blackmail') {
    if (!t.spyNetwork) return { state: prev, ok: false, msg: 'Wymaga aktywnej siatki szpiegowskiej.' };
    if (prev.turn - t.lastSabotageTurn < 3) return { state: prev, ok: false, msg: 'Odczekaj 3 miesiące przed kolejnym szantażem.' };
    t.lastSabotageTurn = prev.turn;
    const cash = Number(Math.max(4, Math.min(16, t.gdp * 0.012)).toFixed(1));
    treasury += cash;
    influence += 14;
    t.relation = clamp(t.relation - 20, -100, 100);
    unReputation = clamp(unReputation - 4, 0, 100);
    msg = `Szantaż skuteczny: +${formatMoney(cash)} i +14 wpływów.`;
    logText = `Wykorzystano materiały wywiadowcze wobec elit kraju ${t.name}.`;
  } else if (action === 'demand_tribute') {
    const pPower = getPlayerMilitaryPower(prev);
    if (pPower < t.militaryPower * 1.45) {
      return { state: prev, ok: false, msg: 'Wymagana przewaga militarna min. 1,45×.' };
    }
    if (prev.turn - t.lastSabotageTurn < 3) {
      return { state: prev, ok: false, msg: 'Odczekaj 3 miesiące przed kolejnym ultimatum.' };
    }
    t.lastSabotageTurn = prev.turn;
    worldTension = clamp(worldTension + 5, 0, 100);
    const acceptChance = clamp(0.35 + (pPower / Math.max(1, t.militaryPower) - 1.4) * 0.25, 0.35, 0.85);
    if (Math.random() < acceptChance) {
      const tribute = Number(Math.max(10, Math.min(48, t.gdp * 0.045)).toFixed(1));
      treasury += tribute;
      t.relation = clamp(t.relation - 25, -100, 100);
      unReputation = clamp(unReputation - 6, 0, 100);
      pushHeadline(`${t.name} ugięło się pod ultimatum i wypłaciło trybut.`, 'diplomacy');
      msg = `Ultimatum przyjęte! Otrzymano trybut ${formatMoney(tribute)}.`;
      logText = `Kraj ${t.name} wypłacił trybut w wysokości ${formatMoney(tribute)}.`;
    } else {
      t.relation = clamp(t.relation - 35, -100, 100);
      msg = `Odrzucono ultimatum! Relacje z ${t.name}: −35.`;
      logText = `Rząd kraju ${t.name} odrzucił ultimatum w sprawie trybutu.`;
    }
  }

  nextCountries[targetId] = t;
  const next: GameState = {
    ...prev,
    diplomaticInfluence: Number(influence.toFixed(1)),
    researchPoints: Number(researchPoints.toFixed(1)),
    unReputation,
    approval,
    worldTension,
    economy: { ...prev.economy, treasury: Number(treasury.toFixed(2)) },
    countries: nextCountries,
    worldHeadlines: headlines,
    stats: { ...prev.stats, treatiesSigned },
  };
  return { state: addLog(next, 'diplomacy', logText), ok: true, msg };
}

export function proposePeacefulUnion(
  prev: GameState,
  targetId: string
): { state: GameState; ok: boolean; msg: string } {
  const target = prev.countries[targetId];
  const player = prev.countries[prev.playerCountryId];
  if (!target || target.ownerId !== target.id || target.id === prev.playerCountryId) {
    return { state: prev, ok: false, msg: 'Nie można zaproponować unii temu państwu.' };
  }
  if (target.atWarWithPlayer) {
    return { state: prev, ok: false, msg: 'Najpierw zakończ wojnę z tym państwem.' };
  }
  if (target.relation < 75) {
    return { state: prev, ok: false, msg: 'Wymagane relacje min. +75.' };
  }
  const pPower = getPlayerMilitaryPower(prev);
  if (player.gdp * 1.15 < target.gdp && pPower < target.militaryPower * 1.3) {
    return { state: prev, ok: false, msg: 'Państwo jest zbyt silne na pokojową integrację.' };
  }
  if (prev.diplomaticInfluence < 45) {
    return { state: prev, ok: false, msg: 'Potrzeba 45 pkt wpływów dyplomatycznych.' };
  }
  const cost = Number(Math.max(12, Math.min(85, target.gdp * 0.08)).toFixed(1));
  if (prev.economy.treasury < cost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)} na fundusz integracyjny.` };
  }

  const nextCountries = {
    ...prev.countries,
    [targetId]: {
      ...target,
      ownerId: prev.playerCountryId,
      color: player.color,
      sanctionedByPlayer: false,
      sanctioningPlayer: false,
      treaties: [],
    },
  };

  // Reassign any territories owned by target
  for (const [id, c] of Object.entries(nextCountries)) {
    if (c.ownerId === targetId) {
      nextCountries[id] = { ...c, ownerId: prev.playerCountryId, color: player.color };
    }
  }

  const hl: WorldHeadline = {
    id: `hl-union-${prev.turn}-${targetId}`,
    dateLabel: formatDatePL(prev.year, prev.month, true),
    text: `Historyczna unia! ${target.name} pokojowo integruje się z krajem ${player.name}.`,
    kind: 'diplomacy',
  };

  const next: GameState = {
    ...prev,
    diplomaticInfluence: Number((prev.diplomaticInfluence - 45).toFixed(1)),
    approval: clamp(prev.approval + 7, 0, 100),
    stability: clamp(prev.stability + 4, 0, 100),
    unReputation: clamp(prev.unReputation + 10, 0, 100),
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    countries: nextCountries,
    worldHeadlines: [hl, ...(prev.worldHeadlines ?? [])].slice(0, 8),
    stats: {
      ...prev.stats,
      countriesAnnexed: prev.stats.countriesAnnexed + 1,
      treatiesSigned: prev.stats.treatiesSigned + 1,
    },
  };
  return {
    state: addLog(next, 'diplomacy', `Historyczny sukces! Zawarto pokojową unię z krajem ${target.name} (koszt: ${formatMoney(cost)}).`),
    ok: true,
    msg: `Pokojowa unia z ${target.name}!`,
  };
}

export function declareWar(prev: GameState, targetId: string): { state: GameState; ok: boolean; msg: string } {
  const target = prev.countries[targetId];
  if (!target || target.ownerId !== target.id || target.id === prev.playerCountryId) {
    return { state: prev, ok: false, msg: 'Nie można wypowiedzieć wojny temu krajowi.' };
  }
  if (target.atWarWithPlayer) return { state: prev, ok: false, msg: 'Wojna już trwa.' };

  const updatedTarget: CountryState = {
    ...target,
    atWarWithPlayer: true,
    warProgress: 0,
    relation: -100,
    treaties: [],
  };

  const newWar: ActiveWar = {
    id: `war-${targetId}-${prev.turn}`,
    enemyId: targetId,
    startedTurn: prev.turn,
    attacker: 'player',
    progress: 0,
    playerLosses: 0,
    enemyLosses: 0,
    lastActionNote: 'Rozpoczęto mobilizację i działania wojenne.',
  };

  const nextCountries = { ...prev.countries, [targetId]: updatedTarget };
  for (const [id, c] of Object.entries(nextCountries)) {
    if (id !== targetId && id !== prev.playerCountryId && c.ownerId === id) {
      nextCountries[id] = { ...c, relation: clamp(c.relation - (c.region === target.region ? 12 : 4), -100, 100) };
    }
  }

  const next: GameState = {
    ...prev,
    countries: nextCountries,
    wars: [...prev.wars, newWar],
    worldTension: clamp(prev.worldTension + 14, 0, 100),
    unReputation: clamp(prev.unReputation - 10, 0, 100),
    stability: clamp(prev.stability - 4, 0, 100),
  };

  return {
    state: addLog(next, 'military', `Wypowiedziano wojnę państwu ${target.name}!`),
    ok: true,
    msg: `Wojna z krajem ${target.name}`,
  };
}

export function executeWarOperation(
  prev: GameState,
  enemyId: string,
  op: 'offensive' | 'airstrike' | 'nuke' | 'peace'
): { state: GameState; ok: boolean; msg: string } {
  const warIdx = prev.wars.findIndex((w) => w.enemyId === enemyId);
  const enemy = prev.countries[enemyId];
  if (warIdx === -1 || !enemy) return { state: prev, ok: false, msg: 'Brak aktywnego konfliktu.' };

  const wars = prev.wars.map((w) => ({ ...w }));
  const war = wars[warIdx];
  const countries = { ...prev.countries };
  const e = { ...enemy };
  let treasury = prev.economy.treasury;
  let nukes = prev.nuclearWarheads;
  let nukesUsed = prev.stats.nukesUsed;
  let worldTension = prev.worldTension;
  let approval = prev.approval;
  let unRep = prev.unReputation;
  let units = { ...prev.units };

  if (op === 'peace') {
    e.atWarWithPlayer = false;
    e.warProgress = 0;
    e.relation = clamp(e.relation + 20, -100, 100);
    countries[enemyId] = e;
    const next: GameState = {
      ...prev,
      countries,
      wars: wars.filter((w) => w.enemyId !== enemyId),
    };
    return { state: addLog(next, 'diplomacy', `Podpisano pokój z krajem ${e.name}.`), ok: true, msg: `Pokój z ${e.name}` };
  }

  if (op === 'offensive') {
    const cost = 5.5;
    if (treasury < cost) return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)} na ofensywę.` };
    treasury -= cost;
    const ratio = getPlayerMilitaryPower(prev) / Math.max(1, e.militaryPower);
    const gain = Math.round(clamp(16 * ratio + Math.random() * 10, 8, 42));
    war.progress = clamp(war.progress + gain, -100, 100);
    e.warProgress = war.progress;
    e.militaryPower = Math.max(4, Math.round(e.militaryPower * 0.91));
    units.infantry = Math.max(1000, units.infantry - 950);
    war.playerLosses += 950;
    war.lastActionNote = `Wielka ofensywa lądowa: +${gain} pkt postępu.`;
  } else if (op === 'airstrike') {
    const cost = 7.0;
    if (units.airforce < 4) return { state: prev, ok: false, msg: 'Potrzeba min. 4 myśliwców do nalotu.' };
    if (treasury < cost) return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)} na naloty.` };
    treasury -= cost;
    const gain = Math.round(14 + Math.min(20, units.airforce * 0.35));
    war.progress = clamp(war.progress + gain, -100, 100);
    e.warProgress = war.progress;
    e.militaryPower = Math.max(4, Math.round(e.militaryPower * 0.85));
    e.gdp = Number((e.gdp * 0.96).toFixed(1));
    war.lastActionNote = `Precyzyjne naloty lotnicze: +${gain} pkt postępu.`;
  } else if (op === 'nuke') {
    if (nukes < 1) return { state: prev, ok: false, msg: 'Brak głowic jądrowych w arsenale.' };
    nukes -= 1;
    nukesUsed += 1;
    war.progress = 100;
    e.warProgress = 100;
    e.population = Number(Math.max(0.2, e.population * 0.72).toFixed(2));
    e.gdp = Number((e.gdp * 0.55).toFixed(1));
    e.militaryPower = 4;
    worldTension = 100;
    approval = clamp(approval - 18, 0, 100);
    unRep = clamp(unRep - 40, 0, 100);
    for (const [id, c] of Object.entries(countries)) {
      if (id !== prev.playerCountryId && id !== enemyId && c.ownerId === id) {
        countries[id] = { ...c, relation: clamp(c.relation - 35, -100, 100) };
      }
    }
    war.lastActionNote = 'Uderzenie jądrowe złamało opór wroga.';
  }

  countries[enemyId] = e;
  let next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number(treasury.toFixed(2)) },
    nuclearWarheads: nukes,
    worldTension,
    approval,
    unReputation: unRep,
    units,
    countries,
    wars,
    stats: { ...prev.stats, nukesUsed },
  };

  if (war.progress >= 100) {
    const enemyRef = next.countries[enemyId];
    annexCountryMutable(next, enemyRef);
    next.wars = next.wars.filter((w) => w.enemyId !== enemyId);
    next.stats.warsWon += 1;
    next.stats.countriesAnnexed += 1;
    next.approval = clamp(next.approval + (op === 'nuke' ? 0 : 8), 0, 100);
    next.score = computeScore(next);
    return {
      state: addLog(next, 'military', `Kapitulacja i aneksja kraju ${enemyRef.name}!${op === 'nuke' ? ' (użyto broni jądrowej)' : ''}`),
      ok: true,
      msg: `Zaanektowano ${enemyRef.name}!`,
    };
  }

  next.score = computeScore(next);
  return {
    state: addLog(next, 'military', `${e.name}: ${war.lastActionNote}`),
    ok: true,
    msg: war.lastActionNote,
  };
}

export function changeIdeology(prev: GameState, newIdeology: IdeologyId): { state: GameState; ok: boolean; msg: string } {
  const player = prev.countries[prev.playerCountryId];
  if (player.ideology === newIdeology) return { state: prev, ok: false, msg: 'To już obecna ideologia.' };
  const def = IDEOLOGIES.find((i) => i.id === newIdeology)!;
  if (prev.economy.treasury < def.switchCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.switchCost)} na reformę ustroju.` };
  }
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.switchCost).toFixed(2)) },
    stability: clamp(prev.stability - 8, 10, 100),
    countries: {
      ...prev.countries,
      [player.id]: { ...player, ideology: newIdeology },
    },
  };
  return {
    state: addLog(next, 'system', `Zmieniono ideologię państwa na: ${def.name}.`),
    ok: true,
    msg: `Nowa ideologia: ${def.name}`,
  };
}

export function changeReligion(prev: GameState, newReligion: ReligionId): { state: GameState; ok: boolean; msg: string } {
  const player = prev.countries[prev.playerCountryId];
  if (player.religion === newReligion) return { state: prev, ok: false, msg: 'To już obecna polityka wyznaniowa.' };
  const def = RELIGIONS.find((r) => r.id === newReligion)!;
  if (prev.economy.treasury < def.switchCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.switchCost)} na reformę.` };
  }
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.switchCost).toFixed(2)) },
    stability: clamp(prev.stability - 5, 10, 100),
    countries: {
      ...prev.countries,
      [player.id]: { ...player, religion: newReligion },
    },
  };
  return {
    state: addLog(next, 'system', `Zmieniono status wyznaniowy na: ${def.name}.`),
    ok: true,
    msg: `Zmieniono: ${def.name}`,
  };
}

export function proposeUNResolution(
  prev: GameState,
  type: UNResolution['type'],
  targetId?: string
): { state: GameState; ok: boolean; msg: string } {
  const tpl = UN_TEMPLATES.find((t) => t.type === type)!;
  if (prev.diplomaticInfluence < tpl.influenceCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${tpl.influenceCost} pkt wpływów dyplomatycznych.` };
  }
  const target = targetId ? prev.countries[targetId] : undefined;
  if (tpl.needsTarget && !target) {
    return { state: prev, ok: false, msg: 'Wybierz państwo docelowe.' };
  }

  // Simulate UN vote weighted by reputation + diplomatic influence + bloc members
  const blocMemberIds = new Set<string>();
  for (const b of prev.blocs ?? []) {
    if (b.memberIds.includes(prev.playerCountryId)) {
      b.memberIds.forEach((id) => {
        if (id !== prev.playerCountryId) blocMemberIds.add(id);
      });
    }
  }
  const supportBase =
    48 +
    prev.unReputation * 0.35 +
    blocMemberIds.size * 3.2 +
    (type === 'common_market' || type === 'humanitarian' ? 22 : 0);
  const votesFor = Math.round(clamp(supportBase + Math.random() * 60, 25, 165));
  const votesAbstain = Math.round(clamp(12 + Math.random() * 14, 8, 28));
  const votesAgainst = Math.max(8, 193 - votesFor - votesAbstain);
  const passed = votesFor > votesAgainst;

  // Build representative supporter & opponent lists for live vote breakdown
  const sovCountries = Object.values(prev.countries).filter(
    (c) => c.ownerId === c.id && c.id !== prev.playerCountryId
  );
  const supporters = sovCountries
    .filter((c) => blocMemberIds.has(c.id) || c.treaties.includes('alliance') || c.relation >= 28)
    .sort((a, b) => (blocMemberIds.has(b.id) ? 1 : 0) - (blocMemberIds.has(a.id) ? 1 : 0) || b.relation - a.relation)
    .slice(0, 6)
    .map((c) => `${c.flag} ${c.name}`);
  const opponents = sovCountries
    .filter((c) => c.id === targetId || c.atWarWithPlayer || c.relation <= -15)
    .sort((a, b) => a.relation - b.relation)
    .slice(0, 5)
    .map((c) => `${c.flag} ${c.name}`);

  const res: UNResolution = {
    id: `un-${prev.turn}-${Date.now()}`,
    type,
    title: target ? `${tpl.title}: ${target.name}` : tpl.title,
    description: tpl.description,
    targetCountryId: targetId,
    proposedBy: prev.countries[prev.playerCountryId].name,
    votesFor,
    votesAgainst,
    votesAbstain,
    supporters,
    opponents,
    turnPassed: prev.turn,
    status: passed ? 'passed' : 'rejected',
  };

  const nextCountries = { ...prev.countries };
  let worldTension = prev.worldTension;
  let unReputation = prev.unReputation;
  let treasury = prev.economy.treasury;
  let resolutionsPassed = prev.stats.resolutionsPassed;
  let separatism = prev.crises.separatism;
  let terrorism = prev.crises.terrorism;

  if (passed) {
    resolutionsPassed += 1;
    unReputation = clamp(unReputation + 8, 0, 100);
    if (type === 'common_market') {
      treasury += 10;
      const p = { ...nextCountries[prev.playerCountryId], gdp: Number((nextCountries[prev.playerCountryId].gdp * 1.015).toFixed(1)) };
      nextCountries[p.id] = p;
    } else if (type === 'humanitarian') {
      for (const [id, c] of Object.entries(nextCountries)) {
        if (id !== prev.playerCountryId && c.ownerId === id) {
          nextCountries[id] = { ...c, relation: clamp(c.relation + 8, -100, 100) };
        }
      }
    } else if (type === 'disarmament') {
      worldTension = clamp(worldTension - 18, 5, 100);
    } else if (type === 'peacekeeping' && target) {
      separatism = clamp(separatism - 8, 0, 100);
      terrorism = clamp(terrorism - 8, 0, 100);
      nextCountries[target.id] = { ...target, stability: clamp(target.stability + 15, 0, 100) };
    } else if ((type === 'sanctions' || type === 'embargo') && target) {
      nextCountries[target.id] = {
        ...target,
        gdp: Number((target.gdp * 0.94).toFixed(1)),
        militaryPower: Math.max(4, Math.round(target.militaryPower * 0.86)),
        sanctionedByPlayer: true,
        relation: clamp(target.relation - 30, -100, 100),
      };
    }
  } else {
    unReputation = clamp(unReputation - 3, 0, 100);
  }

  const next: GameState = {
    ...prev,
    diplomaticInfluence: Number((prev.diplomaticInfluence - tpl.influenceCost).toFixed(1)),
    worldTension,
    unReputation,
    economy: { ...prev.economy, treasury: Number(treasury.toFixed(2)) },
    crises: { ...prev.crises, separatism, terrorism },
    countries: nextCountries,
    unResolutions: [res, ...prev.unResolutions].slice(0, 16),
    stats: { ...prev.stats, resolutionsPassed },
  };

  return {
    state: addLog(
      next,
      'un',
      `ONZ (${votesFor}:${votesAgainst}) — ${passed ? 'Przyjęto' : 'Odrzucono'}: ${res.title}.`
    ),
    ok: true,
    msg: passed ? `Rezolucja przyjęta (${votesFor}:${votesAgainst})` : `Rezolucja odrzucona (${votesFor}:${votesAgainst})`,
  };
}

// === TECHNOLOGIES, MEGAPROJECTS & DECREES ===

export function unlockTechnology(prev: GameState, techId: TechId): { state: GameState; ok: boolean; msg: string } {
  const def = TECHNOLOGIES.find((t) => t.id === techId)!;
  const unlocked = prev.unlockedTechs ?? [];
  if (unlocked.includes(techId)) return { state: prev, ok: false, msg: 'Technologia jest już odkryta.' };
  if (def.requires && !unlocked.includes(def.requires)) {
    return { state: prev, ok: false, msg: 'Najpierw odkryj wymaganą technologię bazową.' };
  }
  if (prev.researchPoints < def.researchCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${def.researchCost} pkt badań.` };
  }
  if (prev.economy.treasury < def.moneyCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.moneyCost)}.` };
  }

  const next: GameState = {
    ...prev,
    researchPoints: prev.researchPoints - def.researchCost,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.moneyCost).toFixed(2)) },
    unlockedTechs: [...unlocked, techId],
    crises: { ...prev.crises },
    countries: { ...prev.countries },
  };

  if (techId === 'green_grid') next.approval = clamp(next.approval + 4, 0, 100);
  if (techId === 'smart_cities') {
    next.stability = clamp(next.stability + 6, 0, 100);
    next.crises.protests = clamp(next.crises.protests - 10, 0, 100);
  }
  if (techId === 'gene_therapy') next.approval = clamp(next.approval + 8, 0, 100);
  if (techId === 'missile_shield') next.stability = clamp(next.stability + 12, 0, 100);
  if (techId === 'satellites') next.diplomaticInfluence = clamp(next.diplomaticInfluence + 8, 0, 250);
  if (techId === 'cyber_doctrine') {
    next.crises.corruption = clamp(next.crises.corruption - 15, 0, 100);
    next.crises.terrorism = clamp(next.crises.terrorism - 15, 0, 100);
  }
  if (techId === 'space_station') {
    next.unReputation = clamp(next.unReputation + 20, 0, 100);
    next.approval = clamp(next.approval + 6, 0, 100);
  }

  next.countries[next.playerCountryId] = {
    ...next.countries[next.playerCountryId],
    militaryPower: getPlayerMilitaryPower(next),
  };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'system', `Odkryto technologię: ${def.name} (${def.effectText}).`),
    ok: true,
    msg: `Odkryto: ${def.name}!`,
  };
}

export function advanceMegaproject(prev: GameState, id: MegaprojectId): { state: GameState; ok: boolean; msg: string } {
  const def = MEGAPROJECTS.find((m) => m.id === id)!;
  const current = prev.megaprojects?.[id] ?? 0;
  if (current >= 3) return { state: prev, ok: false, msg: 'Megaprojekt został już ukończony.' };
  if (prev.economy.treasury < def.stageCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.stageCost)} na ten etap.` };
  }

  const nextStage = current + 1;
  const player = { ...prev.countries[prev.playerCountryId] };
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.stageCost).toFixed(2)) },
    megaprojects: { ...(prev.megaprojects ?? {}), [id]: nextStage },
    resources: Object.fromEntries(
      Object.entries(prev.resources).map(([k, v]) => [k, { ...v }])
    ) as Record<ResourceId, ResourceState>,
    units: { ...prev.units },
    crises: { ...prev.crises },
    countries: { ...prev.countries, [player.id]: player },
  };

  if (nextStage === 3) {
    if (id === 'mega_hub') player.gdp = Number((player.gdp * 1.04).toFixed(1));
    if (id === 'next_gen_nuclear') {
      next.economy.inflation = Number(clamp(next.economy.inflation - 1.2, 0.5, 25).toFixed(2));
      next.resources.energy.stock += 40;
    }
    if (id === 'space_program') {
      next.researchPoints += 90;
      next.unReputation = clamp(next.unReputation + 15, 0, 100);
      next.approval = clamp(next.approval + 8, 0, 100);
    }
    if (id === 'air_defense_dome') {
      next.units.defense += 22;
      next.stability = clamp(next.stability + 12, 0, 100);
      next.crises.terrorism = clamp(next.crises.terrorism - 12, 0, 100);
    }
    if (id === 'tech_corridor') {
      player.gdp = Number((player.gdp * 1.05).toFixed(1));
      next.researchPoints += 60;
      next.resources.tech.stock += 20;
    }
    if (id === 'world_expo') {
      next.approval = clamp(next.approval + 12, 0, 100);
      next.diplomaticInfluence = clamp(next.diplomaticInfluence + 25, 0, 250);
      for (const [cid, c] of Object.entries(next.countries)) {
        if (cid !== next.playerCountryId && c.ownerId === cid) {
          next.countries[cid] = { ...c, relation: clamp(c.relation + 12, -100, 100) };
        }
      }
    }
    next.countries[player.id] = { ...player, militaryPower: getPlayerMilitaryPower(next) };
  }
  next.score = computeScore(next);

  const label = nextStage === 3 ? `Ukończono megaprojekt: ${def.name}!` : `${def.name}: etap ${nextStage}/3`;
  return {
    state: addLog(next, 'economy', label),
    ok: true,
    msg: label,
  };
}

export function issueDecree(prev: GameState, id: DecreeId): { state: GameState; ok: boolean; msg: string } {
  const def = DECREES.find((d) => d.id === id)!;
  const readyTurn = prev.decreeCooldowns?.[id] ?? 0;
  if (prev.turn < readyTurn) {
    return { state: prev, ok: false, msg: `Dekret dostępny ponownie za ${readyTurn - prev.turn} mies.` };
  }
  if (prev.economy.treasury < def.cost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.cost)}.` };
  }

  const player = { ...prev.countries[prev.playerCountryId] };
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.cost).toFixed(2)) },
    decreeCooldowns: { ...(prev.decreeCooldowns ?? {}), [id]: prev.turn + def.cooldownTurns },
    crises: { ...prev.crises },
    units: { ...prev.units },
    countries: { ...prev.countries, [player.id]: player },
  };

  if (id === 'address_nation') {
    next.approval = clamp(next.approval + 7, 0, 100);
    next.stability = clamp(next.stability + 4, 0, 100);
  } else if (id === 'tax_holiday') {
    player.gdp = Number((player.gdp * 1.012).toFixed(1));
    next.economy.inflation = Number(clamp(next.economy.inflation - 0.3, 0.5, 25).toFixed(2));
  } else if (id === 'military_parade') {
    next.approval = clamp(next.approval + 4, 0, 100);
    next.units.infantry = Math.round(next.units.infantry * 1.06);
    next.worldTension = clamp(next.worldTension + 3, 0, 100);
  } else if (id === 'anti_corruption_raid') {
    next.crises.corruption = clamp(next.crises.corruption - 10, 0, 100);
    next.approval = clamp(next.approval + 5, 0, 100);
  } else if (id === 'housing_push') {
    next.crises.protests = clamp(next.crises.protests - 12, 0, 100);
    next.approval = clamp(next.approval + 8, 0, 100);
  } else if (id === 'green_summit') {
    next.unReputation = clamp(next.unReputation + 12, 0, 100);
    next.diplomaticInfluence = clamp(next.diplomaticInfluence + 12, 0, 250);
    for (const [cid, c] of Object.entries(next.countries)) {
      if (cid !== next.playerCountryId && c.ownerId === cid) {
        next.countries[cid] = { ...c, relation: clamp(c.relation + 4, -100, 100) };
      }
    }
  }
  next.countries[player.id] = { ...player, militaryPower: getPlayerMilitaryPower(next) };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'system', `Wydano dekret: ${def.name} (${def.effectSummary}).`),
    ok: true,
    msg: `Wydano dekret: ${def.name}`,
  };
}

// === INTERNATIONAL BLOCS (EU / NATO), LAWS, BASES, COUNTER-INTEL & ARMS EXPORT ===

export function getBlocInviteChance(state: GameState, bloc: AllianceBloc, targetId: string): number {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetId];
  if (!player || !target || target.ownerId !== target.id || target.atWarWithPlayer || target.sanctionedByPlayer) {
    return 0;
  }
  let chance = 28 + target.relation * 0.72;
  if (target.region === player.region) chance += 16;
  if (target.ideology === player.ideology) chance += 14;
  if (target.treaties.includes('alliance')) chance += 22;
  if (target.treaties.includes('trade')) chance += 12;
  if (target.treaties.includes('free_trade')) chance += 14;
  if (target.treaties.includes('embassy')) chance += 8;
  chance += Math.min(18, (state.unReputation - 50) * 0.35);
  if (bloc.type === 'military' && target.militaryPower > player.militaryPower * 2.2) chance -= 16;
  return Math.round(clamp(chance, 5, 98));
}

export function createBloc(
  prev: GameState,
  name: string,
  acronym: string,
  type: AllianceBlocType,
  color: string,
  moneyCost = 16,
  influenceCost = 20
): { state: GameState; ok: boolean; msg: string } {
  const cleanName = name.trim();
  const cleanAcronym = acronym.trim().toUpperCase().slice(0, 6);
  if (cleanName.length < 3 || cleanAcronym.length < 2) {
    return { state: prev, ok: false, msg: 'Podaj nazwę (min. 3 znaki) i skrót (min. 2 znaki).' };
  }
  const blocs = prev.blocs ?? [];
  if (blocs.length >= 4) {
    return { state: prev, ok: false, msg: 'Możesz prowadzić maksymalnie 4 aktywne bloki jednocześnie.' };
  }
  if (blocs.some((b) => b.acronym.toUpperCase() === cleanAcronym || b.name.toLowerCase() === cleanName.toLowerCase())) {
    return { state: prev, ok: false, msg: `Organizacja ${cleanAcronym} już istnieje.` };
  }
  if (prev.economy.treasury < moneyCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(moneyCost)} na fundusz założycielski.` };
  }
  if (prev.diplomaticInfluence < influenceCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${influenceCost} pkt wpływów dyplomatycznych.` };
  }

  const newBloc: AllianceBloc = {
    id: `bloc-${prev.turn}-${Date.now()}`,
    name: cleanName,
    acronym: cleanAcronym,
    type,
    color,
    leaderId: prev.playerCountryId,
    memberIds: [prev.playerCountryId],
    level: 1,
    foundedTurn: prev.turn,
  };

  const headline: WorldHeadline = {
    id: `hl-bloc-${prev.turn}-${cleanAcronym}`,
    dateLabel: formatDatePL(prev.year, prev.month, true),
    text: `${prev.countries[prev.playerCountryId].name} powołała ${type === 'economic' ? 'unię gospodarczą' : 'pakt militarny'}: ${cleanName} (${cleanAcronym})!`,
    kind: 'diplomacy',
  };

  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - moneyCost).toFixed(2)) },
    diplomaticInfluence: Number((prev.diplomaticInfluence - influenceCost).toFixed(1)),
    unReputation: clamp(prev.unReputation + 6, 0, 100),
    approval: clamp(prev.approval + 4, 0, 100),
    blocs: [newBloc, ...blocs],
    worldHeadlines: [headline, ...(prev.worldHeadlines ?? [])].slice(0, 8),
  };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'diplomacy', `Powołano nową organizację międzynarodową: ${cleanName} (${cleanAcronym}).`),
    ok: true,
    msg: `Utworzono: ${cleanName} (${cleanAcronym})!`,
  };
}

export function inviteToBloc(
  prev: GameState,
  blocId: string,
  targetId: string
): { state: GameState; ok: boolean; msg: string } {
  const blocs = prev.blocs ?? [];
  const bloc = blocs.find((b) => b.id === blocId);
  const target = prev.countries[targetId];
  if (!bloc || !target) return { state: prev, ok: false, msg: 'Nie znaleziono bloku lub państwa.' };
  if (target.id === prev.playerCountryId || target.ownerId !== target.id) {
    return { state: prev, ok: false, msg: 'To państwo nie może dołączyć.' };
  }
  if (bloc.memberIds.includes(targetId)) {
    return { state: prev, ok: false, msg: `${target.name} należy już do ${bloc.acronym}.` };
  }
  if (target.atWarWithPlayer) {
    return { state: prev, ok: false, msg: 'Nie można zaprosić kraju w stanie wojny.' };
  }
  const influenceCost = 10;
  if (prev.diplomaticInfluence < influenceCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${influenceCost} pkt wpływów dyplomatycznych.` };
  }

  const chance = getBlocInviteChance(prev, bloc, targetId);
  const accepted = Math.random() * 100 <= chance;

  if (!accepted) {
    const nextFail: GameState = {
      ...prev,
      diplomaticInfluence: Number((prev.diplomaticInfluence - 4).toFixed(1)),
      countries: {
        ...prev.countries,
        [targetId]: { ...target, relation: clamp(target.relation - 2, -100, 100) },
      },
    };
    return {
      state: addLog(nextFail, 'diplomacy', `${target.name} odrzuciło zaproszenie do ${bloc.acronym} (szansa: ${chance}%).`),
      ok: false,
      msg: `${target.name} odrzuciło zaproszenie (${chance}% szans). Popraw relacje!`,
    };
  }

  const nextBloc: AllianceBloc = {
    ...bloc,
    memberIds: [...bloc.memberIds, targetId],
  };
  const nextTreaties = new Set<TreatyType>(target.treaties);
  if (bloc.type === 'economic') nextTreaties.add('trade');
  else nextTreaties.add('non_aggression');

  const headline: WorldHeadline = {
    id: `hl-join-${prev.turn}-${targetId}`,
    dateLabel: formatDatePL(prev.year, prev.month, true),
    text: `${target.name} przystąpiło do bloku ${bloc.name} (${bloc.acronym})!`,
    kind: 'diplomacy',
  };

  const next: GameState = {
    ...prev,
    diplomaticInfluence: Number((prev.diplomaticInfluence - influenceCost).toFixed(1)),
    blocs: blocs.map((b) => (b.id === blocId ? nextBloc : b)),
    countries: {
      ...prev.countries,
      [targetId]: {
        ...target,
        relation: clamp(target.relation + 16, -100, 100),
        treaties: Array.from(nextTreaties),
      },
    },
    stats: { ...prev.stats, treatiesSigned: prev.stats.treatiesSigned + 1 },
    worldHeadlines: [headline, ...(prev.worldHeadlines ?? [])].slice(0, 8),
  };
  next.countries[next.playerCountryId] = {
    ...next.countries[next.playerCountryId],
    militaryPower: getPlayerMilitaryPower(next),
  };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'diplomacy', `${target.name} dołączyło do organizacji ${bloc.name} (${bloc.acronym})!`),
    ok: true,
    msg: `${target.flag} ${target.name} dołączyło do ${bloc.acronym}!`,
  };
}

export function upgradeBloc(
  prev: GameState,
  blocId: string
): { state: GameState; ok: boolean; msg: string } {
  const blocs = prev.blocs ?? [];
  const bloc = blocs.find((b) => b.id === blocId);
  if (!bloc) return { state: prev, ok: false, msg: 'Nie znaleziono organizacji.' };
  if (bloc.level >= 3) return { state: prev, ok: false, msg: 'Organizacja osiągnęła najwyższy poziom integracji.' };
  const info = BLOC_LEVEL_INFO[bloc.level];
  if (bloc.memberIds.length < (bloc.level === 1 ? 2 : 3)) {
    return {
      state: prev,
      ok: false,
      msg: `Aby pogłębić integrację, potrzebujesz min. ${bloc.level === 1 ? 2 : 3} członków.`,
    };
  }
  if (prev.economy.treasury < info.upgradeCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(info.upgradeCost)}.` };
  }
  if (prev.diplomaticInfluence < info.upgradeInfluence) {
    return { state: prev, ok: false, msg: `Potrzeba ${info.upgradeInfluence} pkt wpływów.` };
  }

  const nextLevel = (bloc.level + 1) as 2 | 3;
  const nextBloc: AllianceBloc = { ...bloc, level: nextLevel };
  const nextCountries = { ...prev.countries };
  for (const mid of bloc.memberIds) {
    if (mid !== prev.playerCountryId && nextCountries[mid]) {
      nextCountries[mid] = {
        ...nextCountries[mid],
        relation: clamp(nextCountries[mid].relation + 10, -100, 100),
      };
    }
  }

  const headline: WorldHeadline = {
    id: `hl-up-${prev.turn}-${bloc.acronym}`,
    dateLabel: formatDatePL(prev.year, prev.month, true),
    text: `${bloc.name} (${bloc.acronym}) wchodzi na poziom ${nextLevel}/3: ${BLOC_LEVEL_INFO[nextLevel].title}!`,
    kind: 'diplomacy',
  };

  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - info.upgradeCost).toFixed(2)) },
    diplomaticInfluence: Number((prev.diplomaticInfluence - info.upgradeInfluence).toFixed(1)),
    unReputation: clamp(prev.unReputation + 8, 0, 100),
    approval: clamp(prev.approval + 5, 0, 100),
    blocs: blocs.map((b) => (b.id === blocId ? nextBloc : b)),
    countries: nextCountries,
    worldHeadlines: [headline, ...(prev.worldHeadlines ?? [])].slice(0, 8),
  };
  next.countries[next.playerCountryId] = {
    ...next.countries[next.playerCountryId],
    militaryPower: getPlayerMilitaryPower(next),
  };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'diplomacy', `${bloc.name}: pogłębiono integrację do poziomu ${nextLevel}/3 (${BLOC_LEVEL_INFO[nextLevel].title}).`),
    ok: true,
    msg: `${bloc.acronym} — poziom ${nextLevel}/3!`,
  };
}

export function removeFromBloc(
  prev: GameState,
  blocId: string,
  targetId: string
): { state: GameState; ok: boolean; msg: string } {
  const blocs = prev.blocs ?? [];
  const bloc = blocs.find((b) => b.id === blocId);
  if (!bloc) return { state: prev, ok: false, msg: 'Nie znaleziono organizacji.' };

  if (targetId === prev.playerCountryId) {
    const next: GameState = {
      ...prev,
      blocs: blocs.filter((b) => b.id !== blocId),
    };
    next.countries = {
      ...next.countries,
      [next.playerCountryId]: {
        ...next.countries[next.playerCountryId],
        militaryPower: getPlayerMilitaryPower(next),
      },
    };
    return {
      state: addLog(next, 'diplomacy', `Rozwiązano organizację: ${bloc.name} (${bloc.acronym}).`),
      ok: true,
      msg: `Rozwiązano: ${bloc.acronym}`,
    };
  }

  const target = prev.countries[targetId];
  const nextBloc: AllianceBloc = {
    ...bloc,
    memberIds: bloc.memberIds.filter((id) => id !== targetId),
  };
  const next: GameState = {
    ...prev,
    blocs: blocs.map((b) => (b.id === blocId ? nextBloc : b)),
    countries: target
      ? {
          ...prev.countries,
          [targetId]: { ...target, relation: clamp(target.relation - 14, -100, 100) },
        }
      : prev.countries,
  };
  next.countries[next.playerCountryId] = {
    ...next.countries[next.playerCountryId],
    militaryPower: getPlayerMilitaryPower(next),
  };
  return {
    state: addLog(next, 'diplomacy', `Usunięto kraj ${target?.name ?? targetId} z ${bloc.acronym}.`),
    ok: true,
    msg: `Usunięto z ${bloc.acronym}.`,
  };
}

export function toggleLaw(prev: GameState, lawId: LawId): { state: GameState; ok: boolean; msg: string } {
  const def = LAWS.find((l) => l.id === lawId);
  if (!def) return { state: prev, ok: false, msg: 'Nie znaleziono ustawy.' };
  const activeLaws = prev.activeLaws ?? [];
  const isActive = activeLaws.includes(lawId);

  if (isActive) {
    const next: GameState = {
      ...prev,
      activeLaws: activeLaws.filter((id) => id !== lawId),
      approval: clamp(prev.approval - 1, 0, 100),
    };
    next.countries = {
      ...next.countries,
      [next.playerCountryId]: {
        ...next.countries[next.playerCountryId],
        militaryPower: getPlayerMilitaryPower(next),
      },
    };
    next.score = computeScore(next);
    return {
      state: addLog(next, 'system', `Uchylono ustawę: ${def.name}.`),
      ok: true,
      msg: `Uchylono: ${def.name}`,
    };
  }

  if (prev.economy.treasury < def.enactCost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.enactCost)} na wdrożenie ustawy.` };
  }

  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.enactCost).toFixed(2)) },
    activeLaws: [...activeLaws, lawId],
  };
  next.countries = {
    ...next.countries,
    [next.playerCountryId]: {
      ...next.countries[next.playerCountryId],
      militaryPower: getPlayerMilitaryPower(next),
    },
  };
  next.score = computeScore(next);
  return {
    state: addLog(next, 'system', `Uchwalono ustawę: ${def.name} (${def.effectText}).`),
    ok: true,
    msg: `Uchwalono: ${def.name}!`,
  };
}

export function buildForeignBase(
  prev: GameState,
  targetId: string,
  baseType: ForeignBaseType
): { state: GameState; ok: boolean; msg: string } {
  const def = FOREIGN_BASE_TYPES[baseType];
  const target = prev.countries[targetId];
  if (!target || target.id === prev.playerCountryId || target.ownerId !== target.id) {
    return { state: prev, ok: false, msg: 'Nieprawidłowy kraj docelowy.' };
  }
  const inMilBloc = (prev.blocs ?? []).some(
    (b) => b.type === 'military' && b.memberIds.includes(prev.playerCountryId) && b.memberIds.includes(targetId)
  );
  if (!target.treaties.includes('alliance') && !inMilBloc) {
    return { state: prev, ok: false, msg: 'Wymaga sojuszu militarnego lub wspólnego paktu obronnego (np. NATO).' };
  }
  if (def.needsCoastal && !target.coastal) {
    return { state: prev, ok: false, msg: 'Baza morska wymaga kraju z dostępem do morza.' };
  }
  const bases = prev.foreignBases ?? [];
  if (bases.some((fb) => fb.countryId === targetId && fb.type === baseType)) {
    return { state: prev, ok: false, msg: `Ta baza już istnieje w kraju ${target.name}.` };
  }
  if (prev.economy.treasury < def.cost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(def.cost)}.` };
  }

  const newBase: ForeignBase = {
    id: `fb-${prev.turn}-${targetId}-${baseType}`,
    countryId: targetId,
    type: baseType,
    builtTurn: prev.turn,
  };

  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - def.cost).toFixed(2)) },
    foreignBases: [...bases, newBase],
    countries: {
      ...prev.countries,
      [targetId]: { ...target, relation: clamp(target.relation + 8, -100, 100) },
    },
  };
  next.countries[next.playerCountryId] = {
    ...next.countries[next.playerCountryId],
    militaryPower: getPlayerMilitaryPower(next),
  };
  next.score = computeScore(next);

  return {
    state: addLog(next, 'military', `Uruchomiono: ${def.name} w kraju ${target.name} (+${def.powerBonus} siły projekcji).`),
    ok: true,
    msg: `Zbudowano: ${def.name} (${target.name})!`,
  };
}

export function runCounterIntelSweep(prev: GameState): { state: GameState; ok: boolean; msg: string } {
  const cost = 7;
  const ci = prev.counterIntel ?? { spiesCaught: 0, lastSweepTurn: -10 };
  if (prev.turn - ci.lastSweepTurn < 3) {
    return { state: prev, ok: false, msg: `Następna akcja kontrwywiadu za ${3 - (prev.turn - ci.lastSweepTurn)} mies.` };
  }
  if (prev.economy.treasury < cost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)}.` };
  }
  const caught = Math.random() < 0.72 + prev.ministries.security * 0.025 ? 1 + (Math.random() < 0.35 ? 1 : 0) : 0;
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    counterIntel: { spiesCaught: ci.spiesCaught + caught, lastSweepTurn: prev.turn },
    crises: {
      ...prev.crises,
      terrorism: clamp(prev.crises.terrorism - (caught > 0 ? 7 : 2), 0, 100),
      corruption: clamp(prev.crises.corruption - (caught > 0 ? 5 : 2), 0, 100),
    },
    stability: clamp(prev.stability + (caught > 0 ? 4 : 1), 0, 100),
    researchPoints: prev.researchPoints + (caught > 0 ? 10 : 0),
  };
  const msg =
    caught > 0
      ? `Rozbito siatkę obcych agentów! Zatrzymano: ${caught}.`
      : 'Czysto — nie wykryto aktywnej infiltracji.';
  return {
    state: addLog(next, 'military', `Kontrwywiad: ${msg}`),
    ok: true,
    msg,
  };
}

export function stealTechFromCountry(
  prev: GameState,
  targetId: string
): { state: GameState; ok: boolean; msg: string } {
  const target = prev.countries[targetId];
  if (!target || !target.spyNetwork) {
    return { state: prev, ok: false, msg: 'Najpierw załóż siatkę szpiegowską w tym państwie.' };
  }
  if (prev.turn - target.lastSabotageTurn < 3) {
    return { state: prev, ok: false, msg: `Przerwa operacyjna: ${3 - (prev.turn - target.lastSabotageTurn)} mies.` };
  }
  const cost = 9;
  if (prev.economy.treasury < cost) {
    return { state: prev, ok: false, msg: `Potrzeba ${formatMoney(cost)}.` };
  }
  const cyberBonus = (prev.unlockedTechs ?? []).includes('cyber_doctrine') ? 0.2 : 0;
  const success = Math.random() < 0.62 + cyberBonus;
  const rpGain = success ? Math.round(clamp(22 + target.gdp * 0.015, 22, 65)) : 0;

  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury - cost).toFixed(2)) },
    researchPoints: prev.researchPoints + rpGain,
    countries: {
      ...prev.countries,
      [targetId]: {
        ...target,
        lastSabotageTurn: prev.turn,
        relation: clamp(target.relation - (success ? 8 : 22), -100, 100),
      },
    },
    worldTension: clamp(prev.worldTension + (success ? 1 : 4), 5, 100),
  };

  return {
    state: addLog(
      next,
      'diplomacy',
      success
        ? `Wykradziono technologie z kraju ${target.name} (+${rpGain} pkt badań).`
        : `Nieudana kradzież technologii w kraju ${target.name}! Pogorszenie relacji.`
    ),
    ok: success,
    msg: success ? `Przejęto badania: +${rpGain} pkt!` : 'Agent wykryty — operacja nieudana!',
  };
}

export function sellMilitaryEquipment(
  prev: GameState,
  unitType: UnitType,
  mult: number
): { state: GameState; ok: boolean; msg: string } {
  const def = UNITS.find((u) => u.id === unitType);
  if (!def) return { state: prev, ok: false, msg: 'Nieprawidłowy rodzaj uzbrojenia.' };
  const qty = def.batchSize * mult;
  if (prev.units[unitType] < qty) {
    return { state: prev, ok: false, msg: `Za mało jednostek na magazynie (wymaga ${qty}).` };
  }
  const saleValue = Number((getUnitBatchCost(prev, unitType) * mult * 0.78).toFixed(2));
  const next: GameState = {
    ...prev,
    economy: { ...prev.economy, treasury: Number((prev.economy.treasury + saleValue).toFixed(2)) },
    units: { ...prev.units, [unitType]: prev.units[unitType] - qty },
    diplomaticInfluence: clamp(prev.diplomaticInfluence + 1.5 * mult, 0, 250),
  };
  next.countries = {
    ...next.countries,
    [next.playerCountryId]: {
      ...next.countries[next.playerCountryId],
      militaryPower: getPlayerMilitaryPower(next),
    },
  };
  return {
    state: addLog(next, 'economy', `Eksport uzbrojenia: sprzedano ${qty} × ${def.name} za ${formatMoney(saleValue)}.`),
    ok: true,
    msg: `Sprzedano za ${formatMoney(saleValue)}!`,
  };
}

// === LOCALSTORAGE PERSISTENCE ===

export function saveAutosave(state: GameState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadAutosave(): GameState | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.playerCountryId || !parsed.countries) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function listSaves(): SaveMeta[] {
  try {
    const raw = localStorage.getItem(SAVES_META_KEY);
    return raw ? (JSON.parse(raw) as SaveMeta[]) : [];
  } catch {
    return [];
  }
}

export function saveNamedSlot(state: GameState, slotId: string): void {
  try {
    localStorage.setItem(`${SAVE_SLOT_PREFIX}${slotId}`, JSON.stringify(state));
    const player = state.countries[state.playerCountryId];
    const meta: SaveMeta = {
      slotId,
      presidentName: state.presidentName,
      countryName: player.name,
      flag: player.flag,
      dateLabel: formatDatePL(state.year, state.month),
      turn: state.turn,
      treasury: state.economy.treasury,
      savedAt: new Date().toLocaleString('pl-PL'),
    };
    const existing = listSaves().filter((s) => s.slotId !== slotId);
    localStorage.setItem(SAVES_META_KEY, JSON.stringify([meta, ...existing].slice(0, 6)));
  } catch {
    // ignore
  }
}

export function loadNamedSlot(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function deleteNamedSlot(slotId: string): void {
  try {
    localStorage.removeItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    const existing = listSaves().filter((s) => s.slotId !== slotId);
    localStorage.setItem(SAVES_META_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}
