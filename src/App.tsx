import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  Coins,
  Cpu,
  FastForward,
  Globe,
  Handshake,
  HelpCircle,
  Home,
  Map as MapIcon,
  Menu,
  Pause,
  Play,
  Scale,
  ScrollText,
  Smile,
  Star,
  StepForward,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CountryDrawer } from './components/CountryDrawer';
import { ElectionModal } from './components/ElectionModal';
import { EndScreen } from './components/EndScreen';
import { EventModal } from './components/EventModal';
import { DiplomacyPanel } from './components/panels/DiplomacyPanel';
import { EconomyPanel } from './components/panels/EconomyPanel';
import { GovernancePanel } from './components/panels/GovernancePanel';
import { LogPanel } from './components/panels/LogPanel';
import { MilitaryPanel } from './components/panels/MilitaryPanel';
import { MinistriesPanel } from './components/panels/MinistriesPanel';
import { RankingPanel } from './components/panels/RankingPanel';
import { ResearchPanel } from './components/panels/ResearchPanel';
import { StoryPanel } from './components/panels/StoryPanel';
import { TitleScreen } from './components/TitleScreen';
import { WorldMap } from './components/WorldMap';
import {
  advanceMegaproject,
  advanceNuclearProgram,
  advanceTurn,
  buildForeignBase,
  buildMilitaryStructure,
  buildResourceFactory,
  changeIdeology,
  changeReligion,
  claimStoryMission,
  computeMonthlyFinances,
  createBloc,
  createNewGame,
  declareWar,
  executeWarOperation,
  getPlayerMilitaryPower,
  getPlayerTerritoryCount,
  getPlayerTotalPopulation,
  inviteToBloc,
  issueDecree,
  loadAutosave,
  performDiplomacy,
  type DiplomacyAction,
  proposePeacefulUnion,
  proposeUNResolution,
  recruitUnits,
  removeFromBloc,
  repayLoan,
  resolveElection,
  resolveEventChoice,
  runCounterIntelSweep,
  saveAutosave,
  sellMilitaryEquipment,
  stealTechFromCountry,
  takeLoan,
  toggleLaw,
  tradeResource,
  triggerNextStoryEvent,
  unlockTechnology,
  upgradeBloc,
  upgradeMinistry,
} from './game/engine';
import type {
  AllianceBlocType,
  DecreeId,
  Difficulty,
  ForeignBaseType,
  GameEventChoice,
  GameState,
  IdeologyId,
  LawId,
  MapFxEvent,
  MapMode,
  MegaprojectId,
  MilitaryBuildings,
  MinistryId,
  NavTab,
  ReligionId,
  ResourceId,
  ScreenMode,
  TechId,
  UNResolution,
  UnitType,
} from './types/game';
import { STORY_MISSIONS } from './data/storyContent';
import { sound } from './utils/audio';
import { formatDatePL, formatMoney, formatPopulation } from './utils/format';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'map', label: 'Mapa', icon: MapIcon },
  { id: 'ministries', label: 'Ministerstwa', icon: Building2 },
  { id: 'economy', label: 'Gospodarka', icon: Coins },
  { id: 'military', label: 'Armia', icon: Swords },
  { id: 'research', label: 'Technologie', icon: Cpu },
  { id: 'diplomacy', label: 'Dyplomacja', icon: Handshake },
  { id: 'governance', label: 'ONZ i Ustrój', icon: Scale },
  { id: 'story', label: 'Fabuła', icon: BookOpen },
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'log', label: 'Dziennik', icon: ScrollText },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [autosave, setAutosave] = useState<GameState | null>(() => loadAutosave());
  const [state, setState] = useState<GameState | null>(null);
  const [tab, setTab] = useState<NavTab>('map');
  const [mapMode, setMapMode] = useState<MapMode>('political');
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<0 | 1 | 2>(0);
  const [muted, setMuted] = useState<boolean>(sound.muted);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const [fxEvents, setFxEvents] = useState<MapFxEvent[]>([]);

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind });
  }, []);

  const triggerMapFx = useCallback((countryId: string, kind: MapFxEvent['kind']) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFxEvents((prev) => [...prev, { id, countryId, kind, createdAt: Date.now() }]);
    window.setTimeout(() => {
      setFxEvents((prev) => prev.filter((e) => e.id !== id));
    }, 1250);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (state) {
      saveAutosave(state);
      setAutosave(state);
    }
  }, [state]);

  const handleNextTurn = useCallback(() => {
    setState((prev) => {
      if (!prev || prev.gameOver || prev.activeEvent || prev.activeElection) return prev;
      const next = advanceTurn(prev);

      // Detect newly annexed countries for shockwave FX
      for (const id of Object.keys(next.countries)) {
        if (
          prev.countries[id].ownerId !== prev.playerCountryId &&
          next.countries[id].ownerId === next.playerCountryId
        ) {
          triggerMapFx(id, 'annex');
        }
      }

      if (next.gameOver) {
        setSpeed(0);
        if (next.gameOver.victory) sound.victory();
        else sound.alert();
      } else if (next.activeElection && !prev.activeElection) {
        setSpeed(0);
        sound.electionResult(next.activeElection.won);
      } else if ((next.storyChapter ?? 1) > (prev.storyChapter ?? 1)) {
        sound.chapterAdvance();
        if (next.activeEvent) setSpeed(0);
      } else if (next.activeEvent) {
        setSpeed(0);
        sound.alert();
      } else {
        sound.turn();
      }
      return next;
    });
  }, [triggerMapFx]);

  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      !state ||
      speed === 0 ||
      state.activeEvent ||
      state.activeElection ||
      state.gameOver
    ) {
      return;
    }
    const ms = speed === 2 ? 1500 : 3200;
    const timer = window.setInterval(handleNextTurn, ms);
    return () => window.clearInterval(timer);
  }, [screen, speed, state?.activeEvent, state?.activeElection, state?.gameOver, handleNextTurn]);

  useEffect(() => {
    if (screen !== 'PLAYING' || !state) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpeed((s) => (s === 0 ? 1 : 0));
      } else if (
        e.key === 'n' ||
        e.key === 'N' ||
        (e.key === 'Enter' && !state.activeEvent && !state.activeElection)
      ) {
        if (!state.activeEvent && !state.activeElection && !state.gameOver) handleNextTurn();
      } else if (e.key === 'Escape') {
        setSelectedCountryId(null);
        setShowShortcuts(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, state, handleNextTurn]);

  const handleStartNew = (countryId: string, presidentName: string, difficulty: Difficulty) => {
    const fresh = createNewGame(countryId, presidentName, difficulty);
    setState(fresh);
    setSelectedCountryId(null);
    setTab('map');
    setSpeed(0);
    setScreen('PLAYING');
    sound.diplomacy();
  };

  const handleContinue = () => {
    const saved = loadAutosave();
    if (!saved) return;
    setState(saved);
    setSelectedCountryId(null);
    setTab('map');
    setSpeed(0);
    setScreen('PLAYING');
    sound.click();
  };

  const handleToggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  };

  const handleUpgradeMinistry = (id: MinistryId) => {
    if (!state) return;
    const res = upgradeMinistry(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.coin();
    else sound.alert();
  };

  const handleIssueDecree = (id: DecreeId) => {
    if (!state) return;
    const res = issueDecree(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.diplomacy();
      triggerMapFx(state.playerCountryId, 'treaty');
    } else sound.alert();
  };

  const handleUnlockTech = (id: TechId) => {
    if (!state) return;
    const res = unlockTechnology(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.techUnlock();
    else sound.alert();
  };

  const handleAdvanceMegaproject = (id: MegaprojectId) => {
    if (!state) return;
    const res = advanceMegaproject(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.coin();
      if ((res.state.megaprojects?.[id] ?? 0) >= 3) {
        sound.victory();
        triggerMapFx(state.playerCountryId, 'annex');
      }
    } else sound.alert();
  };

  const handleBuildFactory = (id: ResourceId) => {
    if (!state) return;
    const res = buildResourceFactory(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.coin();
  };

  const handleTrade = (id: ResourceId, amount: number, mode: 'buy' | 'sell') => {
    if (!state) return;
    const res = tradeResource(state, id, amount, mode);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.coin();
  };

  const handleRecruit = (id: UnitType, mult: number) => {
    if (!state) return;
    const res = recruitUnits(state, id, mult);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.click();
  };

  const handleBuildMilStructure = (id: keyof MilitaryBuildings) => {
    if (!state) return;
    const res = buildMilitaryStructure(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.coin();
  };

  const handleAdvanceNuclear = () => {
    if (!state) return;
    const res = advanceNuclearProgram(state);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.alert();
  };

  const handleDiplomacy = (targetId: string, action: DiplomacyAction) => {
    if (!state) return;
    const res = performDiplomacy(state, targetId, action);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      if (['sabotage', 'cyber_attack', 'fund_opposition', 'blackmail', 'demand_tribute', 'sanctions'].includes(action)) {
        sound.alert();
        if (action === 'cyber_attack' || action === 'sabotage') {
          triggerMapFx(targetId, 'airstrike');
        }
      } else {
        sound.diplomacy();
        if (['embassy', 'trade', 'free_trade', 'research_pact', 'alliance', 'non_aggression', 'foreign_aid', 'humanitarian'].includes(action)) {
          triggerMapFx(targetId, 'treaty');
        }
      }
    } else {
      sound.alert();
    }
  };

  const handleProposeUnion = (targetId: string) => {
    if (!state) return;
    const res = proposePeacefulUnion(state, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.peacefulUnion();
      triggerMapFx(targetId, 'annex');
    } else {
      sound.alert();
    }
  };

  const handleDeclareWar = (targetId: string) => {
    if (!state) return;
    const res = declareWar(state, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.war();
      triggerMapFx(targetId, 'war');
    }
  };

  const handleWarOperation = (enemyId: string, op: 'offensive' | 'airstrike' | 'nuke' | 'peace') => {
    if (!state) return;
    const res = executeWarOperation(state, enemyId, op);
    const annexed =
      res.ok && res.state.countries[enemyId]?.ownerId === res.state.playerCountryId;
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      if (op === 'peace') {
        sound.diplomacy();
        triggerMapFx(enemyId, 'treaty');
      } else if (op === 'nuke') {
        sound.war();
        triggerMapFx(enemyId, 'nuke');
      } else if (annexed) {
        sound.victory();
        triggerMapFx(enemyId, 'annex');
      } else {
        sound.war();
        triggerMapFx(enemyId, 'airstrike');
      }
    }
  };

  const handleChangeIdeology = (id: IdeologyId) => {
    if (!state) return;
    const res = changeIdeology(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.diplomacy();
  };

  const handleChangeReligion = (id: ReligionId) => {
    if (!state) return;
    const res = changeReligion(state, id);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.diplomacy();
  };

  const handleProposeUN = (type: UNResolution['type'], targetId?: string) => {
    if (!state) return;
    const res = proposeUNResolution(state, type, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.diplomacy();
  };

  const handleCreateBloc = (
    name: string,
    acronym: string,
    type: AllianceBlocType,
    color: string,
    cost = 16,
    influenceCost = 20
  ) => {
    if (!state) return;
    const res = createBloc(state, name, acronym, type, color, cost, influenceCost);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.victory();
      triggerMapFx(state.playerCountryId, 'treaty');
    } else {
      sound.alert();
    }
  };

  const handleInviteToBloc = (blocId: string, targetId: string) => {
    if (!state) return;
    const res = inviteToBloc(state, blocId, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.diplomacy();
      triggerMapFx(targetId, 'treaty');
    } else {
      sound.alert();
    }
  };

  const handleUpgradeBloc = (blocId: string) => {
    if (!state) return;
    const res = upgradeBloc(state, blocId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.chapterAdvance();
      triggerMapFx(state.playerCountryId, 'treaty');
    } else {
      sound.alert();
    }
  };

  const handleRemoveFromBloc = (blocId: string, targetId: string) => {
    if (!state) return;
    const res = removeFromBloc(state, blocId, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.click();
  };

  const handleToggleLaw = (lawId: LawId) => {
    if (!state) return;
    const res = toggleLaw(state, lawId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.diplomacy();
    else sound.alert();
  };

  const handleBuildBase = (targetId: string, baseType: ForeignBaseType) => {
    if (!state) return;
    const res = buildForeignBase(state, targetId, baseType);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) {
      sound.coin();
      triggerMapFx(targetId, 'treaty');
    } else {
      sound.alert();
    }
  };

  const handleCounterIntelSweep = () => {
    if (!state) return;
    const res = runCounterIntelSweep(state);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.click();
    else sound.alert();
  };

  const handleStealTech = (targetId: string) => {
    if (!state) return;
    const res = stealTechFromCountry(state, targetId);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.diplomacy();
    else sound.alert();
  };

  const handleSellArms = (unitType: UnitType, mult: number) => {
    if (!state) return;
    const res = sellMilitaryEquipment(state, unitType, mult);
    setState(res.state);
    notify(res.msg, res.ok ? 'ok' : 'err');
    if (res.ok) sound.coin();
    else sound.alert();
  };

  const handleEventChoice = (choice: GameEventChoice) => {
    if (!state) return;
    setState(resolveEventChoice(state, choice));
    sound.click();
  };

  if (screen === 'TITLE' || !state) {
    return (
      <TitleScreen
        autosave={autosave}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
      />
    );
  }

  const player = state.countries[state.playerCountryId];
  const fin = computeMonthlyFinances(state);
  const totalPop = getPlayerTotalPopulation(state);
  const power = getPlayerMilitaryPower(state);
  const territories = getPlayerTerritoryCount(state);

  const shortMonthDate = `${String(state.month + 1).padStart(2, '0')}.${state.year}`;
  const isMapView = tab === 'map';
  const claimedMissions = state.claimedMissions ?? [];
  const readyMissionCount = STORY_MISSIONS.filter((m) => {
    if (claimedMissions.includes(m.id)) return false;
    const p = m.progress(state);
    return p.current >= p.target;
  }).length;

  const openPanel = (target: NavTab) => {
    setTab((prev) => (prev === target && target !== 'map' ? 'map' : target));
    setMenuOpen(false);
    sound.click();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#071525] text-[#F2EFE8]">
      {/* FULL-SCREEN LIVE SATELLITE MAP LAYER */}
      <div className="absolute inset-0 z-0">
        <WorldMap
          state={state}
          mapMode={mapMode}
          onChangeMapMode={setMapMode}
          selectedCountryId={selectedCountryId}
          onSelectCountry={(id) => {
            setSelectedCountryId(id);
            sound.click();
          }}
          onWarOperation={handleWarOperation}
          fxEvents={fxEvents}
        />
      </div>

      {/* FLOATING SUB-PANEL OVERLAY (when not viewing raw map) */}
      {!isMapView && (
        <div className="absolute inset-x-0 top-12 bottom-0 z-25 overflow-hidden bg-[#070B12]/94 shadow-2xl backdrop-blur-md animate-view-in">
          <div className="h-full w-full overflow-hidden pb-20 sm:pb-24">
            {tab === 'ministries' && (
              <MinistriesPanel
                state={state}
                onUpgrade={handleUpgradeMinistry}
                onIssueDecree={handleIssueDecree}
              />
            )}
            {tab === 'economy' && (
              <EconomyPanel
                state={state}
                onUpdatePolicy={(patch) =>
                  setState((prev) => (prev ? { ...prev, economy: { ...prev.economy, ...patch } } : prev))
                }
                onBuildFactory={handleBuildFactory}
                onTrade={handleTrade}
                onTakeLoan={(amt) => {
                  setState((prev) => (prev ? takeLoan(prev, amt) : prev));
                  notify(`Pożyczono ${formatMoney(amt)}.`);
                  sound.coin();
                }}
                onRepayLoan={(amt) => {
                  setState((prev) => (prev ? repayLoan(prev, amt) : prev));
                  notify(`Spłacono ${formatMoney(amt)} długu.`);
                  sound.coin();
                }}
                onSellArms={handleSellArms}
              />
            )}
            {tab === 'military' && (
              <MilitaryPanel
                state={state}
                onRecruit={handleRecruit}
                onBuildStructure={handleBuildMilStructure}
                onAdvanceNuclear={handleAdvanceNuclear}
                onWarOperation={handleWarOperation}
                onSelectEnemy={(id) => {
                  setSelectedCountryId(id);
                  setTab('map');
                }}
                onCounterIntelSweep={handleCounterIntelSweep}
              />
            )}
            {tab === 'research' && (
              <ResearchPanel
                state={state}
                onUnlockTech={handleUnlockTech}
                onAdvanceMegaproject={handleAdvanceMegaproject}
              />
            )}
            {tab === 'diplomacy' && (
              <DiplomacyPanel
                state={state}
                onSelectCountry={(id) => {
                  setSelectedCountryId(id);
                  sound.click();
                }}
                onQuickAction={handleDiplomacy}
              />
            )}
            {tab === 'governance' && (
              <GovernancePanel
                state={state}
                onChangeIdeology={handleChangeIdeology}
                onChangeReligion={handleChangeReligion}
                onProposeUN={handleProposeUN}
                onCreateBloc={handleCreateBloc}
                onInviteToBloc={handleInviteToBloc}
                onUpgradeBloc={handleUpgradeBloc}
                onRemoveFromBloc={handleRemoveFromBloc}
                onToggleLaw={handleToggleLaw}
              />
            )}
            {tab === 'story' && (
              <StoryPanel
                state={state}
                onTriggerBriefing={() => {
                  const res = triggerNextStoryEvent(state);
                  setState(res.state);
                  if (res.ok) {
                    setSpeed(0);
                    sound.alert();
                  } else {
                    notify(res.msg, 'err');
                  }
                }}
                onClaimMission={(missionId) => {
                  const res = claimStoryMission(state, missionId);
                  setState(res.state);
                  notify(res.msg, res.ok ? 'ok' : 'err');
                  if (res.ok) {
                    sound.victory();
                    triggerMapFx(state.playerCountryId, 'treaty');
                  } else {
                    sound.alert();
                  }
                }}
              />
            )}
            {tab === 'ranking' && (
              <RankingPanel
                state={state}
                onSelectCountry={(id) => {
                  setSelectedCountryId(id);
                  setTab('map');
                  sound.click();
                }}
              />
            )}
            {tab === 'log' && (
              <LogPanel
                state={state}
                onLoadSave={(loaded) => {
                  setState(loaded);
                  setSelectedCountryId(null);
                  setTab('map');
                  setSpeed(0);
                }}
                onNotify={(m) => notify(m, 'ok')}
              />
            )}
          </div>
        </div>
      )}

      {/* WN2 TOP STEEL-BLUE RIBBON */}
      <header className="wn-topbar pointer-events-auto absolute inset-x-0 top-0 z-30 flex h-12 items-center justify-between gap-2 px-2.5 sm:px-4">
        {/* Left: President Shield Crest + Approval Bar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openPanel('story')}
            title={`Prezydent ${state.presidentName} · Akt ${['I', 'II', 'III', 'IV'][(state.storyChapter ?? 1) - 1] ?? 'I'}`}
            className="wn-shield relative -mb-5 flex h-14 w-12 shrink-0 flex-col items-center justify-center pt-0.5 text-center transition-transform hover:scale-105 sm:h-16 sm:w-14"
          >
            <span className="text-xl leading-none drop-shadow sm:text-2xl">{player.flag}</span>
            <span className="mt-0.5 font-mono text-[9px] font-bold tracking-wide text-[#F5D78A]">
              K{state.termNumber ?? 1}
            </span>
          </button>

          <div className="hidden flex-col justify-center sm:flex">
            <div className="flex items-center gap-1.5 text-xs font-bold leading-none text-[#F7DC94]">
              <span className="max-w-[140px] truncate font-display">{state.presidentName}</span>
              <span className="font-mono text-[10px] text-emerald-300">{Math.round(state.approval)}%</span>
            </div>
            <div className="mt-1 h-2 w-28 overflow-hidden rounded-full border border-[#D4A64A]/65 bg-[#0A1322] shadow-inner">
              <div
                className={`h-full transition-all duration-300 ${
                  state.approval < 35 ? 'bg-red-500' : state.approval < 55 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, state.approval))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center: Iconic Resource Counters (Treasury, Research, Influence) */}
        <div className="flex items-center gap-3 overflow-x-auto text-xs font-bold tabular-nums sm:gap-5 md:text-sm">
          <button
            type="button"
            onClick={() => openPanel('economy')}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-transform hover:scale-105"
            title="Skarb państwa i bilans miesięczny"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#FFE68A] to-[#C89128] text-[10px] font-black text-[#261905] shadow">
              $
            </span>
            <span className="font-mono text-white drop-shadow">{formatMoney(state.economy.treasury)}</span>
            <span className={`hidden font-mono text-[11px] font-semibold sm:inline ${fin.balance >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
              {formatMoney(fin.balance, true)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openPanel('research')}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap transition-transform hover:scale-105"
            title="Punkty badań technologicznych"
          >
            <Cpu className="h-4 w-4 text-rose-400 drop-shadow" />
            <span className="font-mono text-white drop-shadow">{Math.floor(state.researchPoints)}</span>
          </button>

          <button
            type="button"
            onClick={() => openPanel('diplomacy')}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap transition-transform hover:scale-105"
            title="Wpływy dyplomatyczne"
          >
            <Star className="h-4 w-4 fill-amber-400 text-amber-300 drop-shadow" />
            <span className="font-mono text-white drop-shadow">{Math.floor(state.diplomaticInfluence)}</span>
          </button>

          <button
            type="button"
            onClick={() => openPanel('governance')}
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap transition-transform hover:scale-105 md:flex"
            title="Stabilność państwa"
          >
            <Smile className={`h-4 w-4 ${state.stability >= 65 ? 'text-emerald-300' : state.stability >= 40 ? 'text-amber-300' : 'text-red-400'}`} />
            <span className="font-mono text-white drop-shadow">{Math.round(state.stability)}%</span>
          </button>
        </div>

        {/* Right: Utility Medallions + Flag Banner */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            className="wn-medallion-parch flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-700" /> : <Volume2 className="h-3.5 w-3.5 text-slate-800" />}
          </button>

          <button
            type="button"
            onClick={() => setShowShortcuts((v) => !v)}
            aria-label="Skróty klawiszowe"
            title="Skróty klawiszowe"
            className="wn-medallion-parch hidden h-8 w-8 shrink-0 items-center justify-center rounded-full sm:flex"
          >
            <HelpCircle className="h-4 w-4 text-sky-800" />
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('map');
              setSelectedCountryId(player.id);
              sound.click();
            }}
            title={`${player.name} — kliknij, aby otworzyć kartę państwa`}
            className="flex items-center gap-1.5 rounded-md border border-[#E5C175]/75 bg-[#0F1E33]/90 px-2.5 py-1 shadow-lg transition-transform hover:scale-105"
          >
            <span className="text-xl leading-none">{player.flag}</span>
            <span className="hidden font-display text-xs font-bold tracking-wide text-white lg:inline">
              {player.name}
            </span>
          </button>
        </div>
      </header>

      {/* TOP-RIGHT STACKED PARCHMENT STAT RIBBONS (Population & Army Power, WN2 style!) */}
      <div className="pointer-events-auto absolute top-14 right-0 z-25 flex flex-col items-end gap-1 sm:top-13">
        <button
          type="button"
          onClick={() => {
            setTab('map');
            setSelectedCountryId(player.id);
          }}
          className="wn-ribbon-parch flex items-center gap-2 rounded-l-md py-1 pr-3 pl-3 text-xs font-bold tabular-nums transition-transform hover:-translate-x-0.5"
        >
          <span className="text-[10px] font-semibold text-slate-600">{territories} ter.</span>
          <span className="font-mono text-slate-900">{formatPopulation(totalPop)}</span>
          <Users className="h-3.5 w-3.5 text-amber-700" />
        </button>
        <button
          type="button"
          onClick={() => openPanel('military')}
          className="wn-ribbon-parch flex items-center gap-2 rounded-l-md py-1 pr-3 pl-3 text-xs font-bold tabular-nums transition-transform hover:-translate-x-0.5"
        >
          <span className="font-mono text-slate-900">{power}</span>
          <Swords className="h-3.5 w-3.5 text-red-700" />
        </button>
      </div>

      {/* RIGHT-EDGE FLOATING MEDALLIONS (Ranking & Kronika/News) */}
      <div className="pointer-events-auto absolute top-32 right-3 z-25 flex flex-col items-center gap-2.5 sm:top-34">
        <button
          type="button"
          onClick={() => openPanel('ranking')}
          title="Ranking światowy"
          className={`wn-medallion-parch flex h-11 w-11 items-center justify-center rounded-full ${tab === 'ranking' ? 'wn-medallion-active' : ''}`}
        >
          <Trophy className="h-5 w-5 text-amber-700" />
        </button>
        <button
          type="button"
          onClick={() => openPanel('log')}
          title="Dziennik zdarzeń i zapisy"
          className={`wn-medallion-parch flex h-11 w-11 items-center justify-center rounded-full ${tab === 'log' ? 'wn-medallion-active' : ''}`}
        >
          <ScrollText className="h-5 w-5 text-slate-800" />
        </button>
      </div>

      {/* BOTTOM-LEFT WN2 MEDALLION CLUSTER (Menu, Armia, Fabuła, Ministerstwa, Badania, Gospodarka, Dyplomacja, Ustrój) */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-30 flex items-end gap-2">
        <div className="relative flex flex-col items-start gap-2">
          {/* Upper arc row */}
          <div className="flex items-center gap-2 pl-1">
            <button
              type="button"
              onClick={() => openPanel('economy')}
              title="Gospodarka i budżet"
              className={`wn-medallion-parch flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${tab === 'economy' ? 'wn-medallion-active' : ''}`}
            >
              <Coins className="h-5 w-5 text-amber-700" />
            </button>
            <button
              type="button"
              onClick={() => openPanel('research')}
              title="Technologie i megaprojekty"
              className={`wn-medallion-parch flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${tab === 'research' ? 'wn-medallion-active' : ''}`}
            >
              <Cpu className="h-5 w-5 text-rose-700" />
            </button>
            <button
              type="button"
              onClick={() => openPanel('ministries')}
              title="Ministerstwa i dekrety"
              className={`wn-medallion-parch flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${tab === 'ministries' ? 'wn-medallion-active' : ''}`}
            >
              <Building2 className="h-5 w-5 text-slate-800" />
            </button>
          </div>

          {/* Main bottom row */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              title="Menu gry"
              className={`wn-medallion-gold flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14 ${menuOpen ? 'wn-medallion-active' : ''}`}
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <button
              type="button"
              onClick={() => openPanel('military')}
              title="Armia i wojny"
              className={`wn-medallion-parch relative flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${tab === 'military' ? 'wn-medallion-active' : ''}`}
            >
              <Swords className="h-5 w-5 text-slate-900" />
              {state.wars.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-red-600 font-mono text-[9px] font-bold text-white">
                  {state.wars.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openPanel('story')}
              title="Księga misji i fabuła"
              className={`wn-medallion-parch relative flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${tab === 'story' ? 'wn-medallion-active' : ''}`}
            >
              <BookOpen className="h-5 w-5 text-amber-800" />
              {readyMissionCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-amber-500 font-mono text-[9px] font-bold text-[#1B1204]">
                  {readyMissionCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openPanel('diplomacy')}
              title="Dyplomacja światowa"
              className={`wn-medallion-gold flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${tab === 'diplomacy' ? 'wn-medallion-active' : ''}`}
            >
              <Handshake className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => openPanel('governance')}
              title="ONZ i ustrój państwa"
              className={`wn-medallion-parch hidden h-11 w-11 items-center justify-center rounded-full sm:flex sm:h-12 sm:w-12 ${tab === 'governance' ? 'wn-medallion-active' : ''}`}
            >
              <Scale className="h-5 w-5 text-indigo-900" />
            </button>
          </div>

          {/* Floating Quick Menu Popover */}
          {menuOpen && (
            <div className="absolute bottom-28 left-0 z-50 w-56 rounded-xl border border-[#D8A94E]/45 bg-[#0D1728]/96 p-2 shadow-2xl backdrop-blur-md animate-modal-in">
              <div className="mb-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F0CB78]">
                Nawigacja państwa
              </div>
              <div className="grid grid-cols-1 gap-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openPanel(item.id)}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                        tab === item.id
                          ? 'bg-[#D8A94E]/20 text-[#F8DB92]'
                          : 'text-slate-200 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    setSpeed(0);
                    setMenuOpen(false);
                    setScreen('TITLE');
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-white/8 hover:text-white"
                >
                  <Home className="h-3.5 w-3.5 shrink-0" />
                  <span>Menu główne</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM-RIGHT WN2 GOLD TIME MEDALLIONS & DATE RIBBON */}
      <div className="pointer-events-auto absolute right-3 bottom-3 z-30 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpeed(0)}
            aria-label="Pauza"
            title="Pauza (Spacja)"
            className={`wn-medallion-gold flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${speed === 0 ? 'wn-medallion-active' : 'opacity-90'}`}
          >
            <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={() => setSpeed(2)}
            aria-label="Szybkie tempo"
            title="Szybkie tempo"
            className={`wn-medallion-gold flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 ${speed === 2 ? 'wn-medallion-active' : 'opacity-90'}`}
          >
            <FastForward className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpeed(1)}
            aria-label="Normalne tempo"
            title="Normalne tempo"
            className={`wn-medallion-gold flex h-11 w-11 items-center justify-center rounded-full sm:h-12 sm:w-12 ${speed === 1 ? 'wn-medallion-active' : 'opacity-95'}`}
          >
            <Play className="ml-0.5 h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleNextTurn}
            aria-label="Następny miesiąc"
            title="Następny miesiąc (N / Enter)"
            className="wn-medallion-gold flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14"
          >
            <StepForward className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
          <button
            type="button"
            onClick={() => openPanel(isMapView ? 'ministries' : 'map')}
            aria-label={isMapView ? 'Otwórz ministerstwa' : 'Wróć do mapy'}
            title={isMapView ? 'Ministerstwa i budowa' : 'Wróć do mapy świata'}
            className={`wn-medallion-parch flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14 ${!isMapView ? 'wn-medallion-active' : ''}`}
          >
            {isMapView ? <Building2 className="h-5 w-5 text-sky-900 sm:h-6 sm:w-6" /> : <MapIcon className="h-5 w-5 text-sky-900 sm:h-6 sm:w-6" />}
          </button>
        </div>

        {/* Parchment Date Ribbon */}
        <div
          title={formatDatePL(state.year, state.month)}
          className="wn-ribbon-parch -mr-3 rounded-l-md py-0.5 pr-4 pl-3 font-mono text-xs font-bold tracking-wider text-slate-900 tabular-nums"
        >
          {shortMonthDate}
        </div>
      </div>

      {/* Shortcuts Popover */}
      {showShortcuts && (
        <div className="absolute top-14 right-14 z-50 w-60 rounded-xl border border-[#D8A94E]/45 bg-[#0B1424]/96 p-3 text-xs shadow-2xl backdrop-blur-md animate-modal-in">
          <div className="mb-2 flex items-center justify-between font-semibold text-[#F0CB78]">
            <span>Skróty klawiszowe</span>
            <button type="button" onClick={() => setShowShortcuts(false)} className="text-slate-400 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1.5 text-slate-300">
            <div className="flex justify-between">
              <span>Następny miesiąc</span>
              <span className="font-mono text-slate-400">N / Enter</span>
            </div>
            <div className="flex justify-between">
              <span>Pauza / tempo</span>
              <span className="font-mono text-slate-400">Spacja</span>
            </div>
            <div className="flex justify-between">
              <span>Szukaj państwa</span>
              <span className="font-mono text-slate-400">Ctrl+K</span>
            </div>
            <div className="flex justify-between">
              <span>Zamknij panel</span>
              <span className="font-mono text-slate-400">Esc</span>
            </div>
          </div>
        </div>
      )}

      {/* Country Drawer (slides cleanly on right edge above map) */}
      {selectedCountryId && (
        <div className="fixed inset-y-12 right-0 z-40 w-full sm:w-auto animate-view-in">
          <CountryDrawer
            state={state}
            countryId={selectedCountryId}
            onClose={() => setSelectedCountryId(null)}
            onDiplomacy={handleDiplomacy}
            onProposeUnion={handleProposeUnion}
            onDeclareWar={handleDeclareWar}
            onWarOperation={handleWarOperation}
            onInviteToBloc={handleInviteToBloc}
            onStealTech={handleStealTech}
            onBuildBase={handleBuildBase}
          />
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`animate-toast-in pointer-events-none absolute top-24 left-1/2 z-50 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-2xl backdrop-blur-md ${
            toast.kind === 'err'
              ? 'border-red-700/80 bg-red-950/94 text-red-100'
              : 'border-[#E5C175]/60 bg-[#14233A]/95 text-[#FCE8B2]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {state.activeEvent && !state.activeElection && !state.gameOver && (
        <EventModal event={state.activeEvent} onChoose={handleEventChoice} />
      )}

      {state.activeElection && !state.gameOver && (
        <ElectionModal
          election={state.activeElection}
          presidentName={state.presidentName}
          countryName={player.name}
          countryFlag={player.flag}
          onContinue={() => {
            const won = state.activeElection?.won ?? false;
            setState((prev) => (prev ? resolveElection(prev) : prev));
            if (won) sound.victory();
            else sound.alert();
          }}
        />
      )}

      {state.gameOver && (
        <EndScreen
          state={state}
          onRestart={() => handleStartNew(state.playerCountryId, state.presidentName, state.difficulty)}
          onReturnToMenu={() => {
            setSpeed(0);
            setScreen('TITLE');
          }}
        />
      )}
    </div>
  );
}
