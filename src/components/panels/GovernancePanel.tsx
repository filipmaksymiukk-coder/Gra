import React, { useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Globe,
  Plus,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { IDEOLOGIES, RELIGIONS, UN_TEMPLATES } from '../../data/gameContent';
import { BLOC_COLORS, BLOC_LEVEL_INFO, BLOC_PRESETS, LAWS } from '../../data/lawsAndBlocs';
import { getBlocInviteChance } from '../../game/engine';
import type {
  AllianceBlocType,
  GameState,
  IdeologyId,
  LawId,
  ReligionId,
  UNResolution,
} from '../../types/game';
import { formatMoney, formatPopulation } from '../../utils/format';

type GovTab = 'blocs' | 'laws' | 'un';

interface GovernancePanelProps {
  state: GameState;
  onChangeIdeology: (id: IdeologyId) => void;
  onChangeReligion: (id: ReligionId) => void;
  onProposeUN: (type: UNResolution['type'], targetId?: string) => void;
  onCreateBloc: (
    name: string,
    acronym: string,
    type: AllianceBlocType,
    color: string,
    cost?: number,
    influenceCost?: number
  ) => void;
  onInviteToBloc: (blocId: string, targetId: string) => void;
  onUpgradeBloc: (blocId: string) => void;
  onRemoveFromBloc: (blocId: string, targetId: string) => void;
  onToggleLaw: (lawId: LawId) => void;
}

export const GovernancePanel: React.FC<GovernancePanelProps> = ({
  state,
  onChangeIdeology,
  onChangeReligion,
  onProposeUN,
  onCreateBloc,
  onInviteToBloc,
  onUpgradeBloc,
  onRemoveFromBloc,
  onToggleLaw,
}) => {
  const player = state.countries[state.playerCountryId];
  const otherCountries = useMemo(
    () =>
      Object.values(state.countries)
        .filter((c) => c.ownerId === c.id && c.id !== state.playerCountryId)
        .sort((a, b) => b.relation - a.relation || b.gdp - a.gdp),
    [state.countries, state.playerCountryId]
  );

  const [tab, setTab] = useState<GovTab>('blocs');
  const [selectedTarget, setSelectedTarget] = useState<string>(otherCountries[0]?.id ?? '');
  const [inviteQuery, setInviteQuery] = useState('');
  const [activeBlocId, setActiveBlocId] = useState<string>('');

  // Custom bloc creator state
  const [customName, setCustomName] = useState('');
  const [customAcronym, setCustomAcronym] = useState('');
  const [customType, setCustomType] = useState<AllianceBlocType>('economic');
  const [customColor, setCustomColor] = useState(BLOC_COLORS[0].id);

  const blocs = state.blocs ?? [];
  const activeLaws = state.activeLaws ?? [];
  const selectedBloc = blocs.find((b) => b.id === activeBlocId) ?? blocs[0] ?? null;

  const filteredCandidates = useMemo(() => {
    if (!selectedBloc) return [];
    const q = inviteQuery.trim().toLowerCase();
    return otherCountries
      .filter((c) => !selectedBloc.memberIds.includes(c.id) && !c.atWarWithPlayer)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q))
      .map((c) => ({
        country: c,
        chance: getBlocInviteChance(state, selectedBloc, c.id),
      }))
      .sort((a, b) => b.chance - a.chance || b.country.gdp - a.country.gdp)
      .slice(0, 14);
  }, [otherCountries, selectedBloc, inviteQuery, state]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customName.trim().length < 3 || customAcronym.trim().length < 2) return;
    onCreateBloc(customName, customAcronym, customType, customColor, 16, 20);
    setCustomName('');
    setCustomAcronym('');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Cinematic UN Summit Dome Banner */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/diplomacy_un_banner_1798579019963.jpg"
          alt="Kopuła sali zgromadzenia międzynarodowego"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/62 to-[#070B12]/22" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Rada Bezpieczeństwa, Unie i Ustrój</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Sojusze (UE / NATO), ustawy i ONZ
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
            <div><span className="text-slate-300">Bloki: </span><span className="font-mono font-semibold text-[#F5D78A]">{blocs.length}/4</span></div>
            <div><span className="text-slate-300">Ustawy: </span><span className="font-mono font-semibold text-emerald-400">{activeLaws.length}/{LAWS.length}</span></div>
            <div><span className="text-slate-300">ONZ: </span><span className="font-mono font-semibold text-sky-400">{Math.round(state.unReputation)}/100</span></div>
            <div><span className="text-slate-300">Wpływy: </span><span className="font-mono font-semibold text-[#E5B85C]">{Math.floor(state.diplomaticInfluence)} pkt</span></div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-5">
        {/* Segmented Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#1E2B42] pb-3">
          {(
            [
              { id: 'blocs', label: `Unie i Pakty (${blocs.length})`, icon: Users },
              { id: 'laws', label: `Ustawy i Konstytucja (${activeLaws.length})`, icon: FileText },
              { id: 'un', label: 'ONZ i Ustrój', icon: Globe },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'atlas-btn-gold shadow-lg'
                    : 'border border-[#23324B] bg-[#0D1626] text-slate-300 hover:border-[#3A5278] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* === TAB 1: UNIE I PAKTY (UE / NATO) === */}
        {tab === 'blocs' && (
          <div key="gov-blocs" className="animate-view-in space-y-6">
            {/* Active Blocs & Member Management */}
            {blocs.length > 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {blocs.map((b) => {
                    const memberCountries = b.memberIds
                      .map((id) => state.countries[id])
                      .filter((c): c is NonNullable<typeof c> => Boolean(c));
                    const totalGdp = memberCountries.reduce((s, c) => s + c.gdp, 0);
                    const totalPop = memberCountries.reduce((s, c) => s + c.population, 0);
                    const totalMil = memberCountries.reduce((s, c) => s + c.militaryPower, 0);
                    const info = BLOC_LEVEL_INFO[b.level];
                    const isFocused = selectedBloc?.id === b.id;
                    const minMembersForNext = b.level === 1 ? 2 : 3;
                    const canUpgrade =
                      b.level < 3 &&
                      b.memberIds.length >= minMembersForNext &&
                      state.economy.treasury >= info.upgradeCost &&
                      state.diplomaticInfluence >= info.upgradeInfluence;

                    return (
                      <div
                        key={b.id}
                        onClick={() => setActiveBlocId(b.id)}
                        className={`cursor-pointer rounded-xl border p-5 transition-all ${
                          isFocused
                            ? 'border-[#E5C175]/75 bg-[#101C32] shadow-[0_0_24px_rgba(229,193,117,0.12)]'
                            : 'border-[#223048] bg-[#0D1626] hover:border-[#344A6E]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-xs font-black tracking-wide text-white shadow-lg"
                              style={{
                                background: `linear-gradient(135deg, ${b.color}, #0B1220)`,
                                border: `1px solid ${b.color}`,
                              }}
                            >
                              {b.acronym}
                            </div>
                            <div>
                              <h3 className="font-display text-base font-bold text-white">{b.name}</h3>
                              <p className="text-[11px] text-slate-400">
                                {b.type === 'economic' ? 'Unia gospodarcza' : 'Pakt militarny'} · Poziom {b.level}/3 ({info.title})
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveFromBloc(b.id, state.playerCountryId);
                            }}
                            title="Rozwiąż organizację"
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-950/50 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Combined Power Metrics */}
                        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#1C2A42] bg-[#08101C] p-3 text-center text-xs tabular-nums">
                          <div>
                            <div className="text-[10px] text-slate-400">Łączne PKB</div>
                            <div className="mt-0.5 font-mono font-semibold text-emerald-400">{formatMoney(totalGdp)}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Ludność</div>
                            <div className="mt-0.5 font-mono font-semibold text-slate-100">{formatPopulation(totalPop)}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400">Siła armii</div>
                            <div className="mt-0.5 font-mono font-semibold text-[#F5D78A]">{totalMil}</div>
                          </div>
                        </div>

                        {/* Integration Level Bar */}
                        <div className="mt-3 flex items-center gap-1.5">
                          {[1, 2, 3].map((lvl) => (
                            <div
                              key={lvl}
                              className="h-1.5 flex-1 rounded-full transition-colors"
                              style={{ backgroundColor: lvl <= b.level ? b.color : '#1E2B42' }}
                            />
                          ))}
                        </div>
                        <div className="mt-1.5 text-[11px] text-slate-300">
                          {b.type === 'economic'
                            ? `Premia: +${(info.econBonus * 100 * Math.max(0, b.memberIds.length - 1)).toFixed(1)}% dywidendy handlowej i wzrostu PKB.`
                            : `Premia: +${(info.milBonus * 100 * Math.max(0, b.memberIds.length - 1)).toFixed(1)}% wspólnej siły obronnej (Art. 5).`}
                        </div>

                        {/* Member Flags */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {memberCountries.map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center gap-1.5 rounded-md border border-[#243652] bg-[#0B1322] px-2 py-1 text-[11px] text-slate-200"
                            >
                              <span>{m.flag}</span>
                              <span>{m.name}</span>
                              {m.id !== state.playerCountryId && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRemoveFromBloc(b.id, m.id);
                                  }}
                                  className="ml-0.5 text-slate-500 hover:text-red-400"
                                  title="Usuń z bloku"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Upgrade Integration Button */}
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1D2A42] pt-3">
                          {b.level < 3 ? (
                            <>
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                Awans ({minMembersForNext}+ czł.): {formatMoney(info.upgradeCost)} · {info.upgradeInfluence} wpływ.
                              </span>
                              <button
                                type="button"
                                disabled={!canUpgrade}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpgradeBloc(b.id);
                                }}
                                className="flex items-center gap-1.5 rounded-md bg-[#1D3252] px-3 py-1.5 text-[11px] font-semibold text-[#F5D78A] transition-colors hover:bg-[#27446E] disabled:opacity-40"
                              >
                                <TrendingUp className="h-3.5 w-3.5" />
                                Pogłęb integrację
                              </button>
                            </>
                          ) : (
                            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                              <Check className="h-3.5 w-3.5" /> Pełna integracja osiągnięta
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Invite Countries Panel for Focused Bloc */}
                {selectedBloc && (
                  <div className="rounded-xl border border-[#223048] bg-[#0E1728] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <UserPlus className="h-4 w-4" style={{ color: selectedBloc.color }} />
                        <h3 className="font-display text-sm font-semibold text-white">
                          Zaproś państwa do: <span style={{ color: selectedBloc.color }}>{selectedBloc.name} ({selectedBloc.acronym})</span>
                        </h3>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={inviteQuery}
                          onChange={(e) => setInviteQuery(e.target.value)}
                          placeholder="Szukaj państwa lub regionu..."
                          className="w-full rounded-md border border-[#2B3D5B] bg-[#09101C] py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#E5C175] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredCandidates.map(({ country, chance }) => {
                        const disabled = state.diplomaticInfluence < 10;
                        return (
                          <div
                            key={country.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2B42] bg-[#0A1220] px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-100">
                                <span>{country.flag}</span>
                                <span className="truncate">{country.name}</span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400 tabular-nums">
                                <span>PKB {formatMoney(country.gdp)}</span>
                                <span
                                  className={
                                    chance >= 65
                                      ? 'text-emerald-400'
                                      : chance >= 40
                                      ? 'text-amber-400'
                                      : 'text-red-400'
                                  }
                                >
                                  Szansa: {chance}%
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => onInviteToBloc(selectedBloc.id, country.id)}
                              className="shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors disabled:opacity-40"
                              style={{ backgroundColor: selectedBloc.color }}
                            >
                              Zaproś
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Koszt zaproszenia: 10 pkt wpływów dyplomatycznych. Wysokie relacje, wspólna ideologia, sojusz lub umowa handlowa zwiększają szansę przyjęcia.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Quick Launch Presets (EU, NATO, Międzymorze, UBC) */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#E5B85C]" />
                <h2 className="font-display text-base font-semibold text-white">Szybkie powołanie znanych organizacji</h2>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                {BLOC_PRESETS.map((p) => {
                  const exists = blocs.some((b) => b.acronym === p.acronym);
                  const canAfford =
                    !exists &&
                    blocs.length < 4 &&
                    state.economy.treasury >= p.cost &&
                    state.diplomaticInfluence >= p.influenceCost;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between rounded-xl border border-[#223048] bg-[#0D1626] p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[11px] font-black text-white shadow"
                            style={{ backgroundColor: p.color }}
                          >
                            {p.acronym}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-xs font-bold text-slate-100">{p.name}</h3>
                            <span className="text-[10px] text-slate-400">
                              {p.type === 'economic' ? 'Unia gospodarcza' : 'Pakt militarny'}
                            </span>
                          </div>
                        </div>
                        <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">{p.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onCreateBloc(p.name, p.acronym, p.type, p.color, p.cost, p.influenceCost)}
                        className="mt-3.5 w-full rounded-md px-3 py-2 text-[11px] font-semibold text-white transition-all hover:brightness-110 disabled:bg-[#1A2538] disabled:text-slate-500"
                        style={canAfford ? { backgroundColor: p.color } : undefined}
                      >
                        {exists ? 'Już utworzono' : `${formatMoney(p.cost)} · ${p.influenceCost} wpływ.`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Bloc Builder */}
            <form
              onSubmit={handleCreateCustom}
              className="rounded-xl border border-[#223048] bg-[#0E1728] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#E5B85C]" />
                <h2 className="font-display text-base font-semibold text-white">Stwórz własną unię lub pakt obronny</h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Nazwa organizacji</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="np. Liga Środkowoeuropejska"
                    className="w-full rounded-md border border-[#2B3D5B] bg-[#08101C] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#E5C175] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Skrót (2–6 znaków)</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={customAcronym}
                    onChange={(e) => setCustomAcronym(e.target.value.toUpperCase())}
                    placeholder="np. LŚE"
                    className="w-full rounded-md border border-[#2B3D5B] bg-[#08101C] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#E5C175] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Charakter bloku</label>
                  <select
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value as AllianceBlocType)}
                    className="w-full rounded-md border border-[#2B3D5B] bg-[#08101C] px-3 py-2 text-xs text-slate-100 focus:border-[#E5C175] focus:outline-none"
                  >
                    <option value="economic">Unia gospodarcza (handel i PKB)</option>
                    <option value="military">Pakt militarny (obrona i Art. 5)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Kolor na mapie</label>
                  <div className="flex items-center gap-2 pt-1">
                    {BLOC_COLORS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => setCustomColor(col.id)}
                        title={col.label}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          customColor === col.id ? 'scale-110 border-white' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: col.id }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-slate-400">
                  Koszt powołania własnego bloku: <strong className="text-slate-200">16 mld $</strong> oraz <strong className="text-slate-200">20 pkt wpływów</strong>.
                </span>
                <button
                  type="submit"
                  disabled={
                    blocs.length >= 4 ||
                    customName.trim().length < 3 ||
                    customAcronym.trim().length < 2 ||
                    state.economy.treasury < 16 ||
                    state.diplomaticInfluence < 20
                  }
                  className="atlas-btn-gold rounded-md px-5 py-2 text-xs font-bold disabled:opacity-40"
                >
                  Powołaj organizację
                </button>
              </div>
            </form>
          </div>
        )}

        {/* === TAB 2: USTAWY I KONSTYTUCJA === */}
        {tab === 'laws' && (
          <div key="gov-laws" className="animate-view-in space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {LAWS.map((law) => {
                const isActive = activeLaws.includes(law.id);
                const canEnact = !isActive && state.economy.treasury >= law.enactCost;
                return (
                  <div
                    key={law.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                      isActive
                        ? 'border-emerald-600/60 bg-emerald-950/15'
                        : 'border-[#223048] bg-[#0D1626]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-white">{law.name}</h3>
                            {isActive && (
                              <span className="text-[10px] font-semibold text-emerald-400">Obowiązuje</span>
                            )}
                          </div>
                          <span className="text-[10px] text-[#E5B85C]">{law.category}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {isActive ? 'Aktywna' : formatMoney(law.enactCost)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{law.description}</p>
                      <p className="mt-1.5 text-[11px] text-sky-300/90">{law.effectText}</p>
                    </div>
                    <div className="mt-4 flex justify-end border-t border-[#1E2B42] pt-3">
                      <button
                        type="button"
                        disabled={!isActive && !canEnact}
                        onClick={() => onToggleLaw(law.id)}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                          isActive
                            ? 'border border-red-800/60 bg-red-950/35 text-red-200 hover:bg-red-900/50'
                            : 'atlas-btn-gold'
                        }`}
                      >
                        {isActive ? 'Uchyl ustawę' : 'Uchwal ustawę'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === TAB 3: ONZ, KRYZYSY I USTRÓJ === */}
        {tab === 'un' && (
          <div key="gov-un" className="animate-view-in space-y-6">
            {/* Internal Crises */}
            <div className="atlas-panel rounded-xl p-5">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#D4A04A]" />
                <h2 className="font-display text-base font-semibold text-white">Zagrożenia wewnętrzne</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Separatyzm', value: state.crises.separatism, desc: 'Nastroje autonomiczne w regionach.' },
                  { label: 'Terroryzm', value: state.crises.terrorism, desc: 'Zagrożenie atakami i sabotażem.' },
                  { label: 'Korupcja', value: state.crises.corruption, desc: 'Obniża wpływy z podatków.' },
                  { label: 'Protesty społeczne', value: state.crises.protests, desc: 'Zależne od podatków i poparcia.' },
                ].map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-medium text-slate-200">{item.label}</span>
                      <span className={`font-mono font-semibold ${item.value > 55 ? 'text-red-400' : item.value > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {Math.round(item.value)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1C2A42]">
                      <div
                        className={`h-full transition-all ${item.value > 55 ? 'bg-red-500' : item.value > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, item.value)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* UN Resolutions with Live Vote Breakdown */}
            <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-semibold text-white">Zgromadzenie Ogólne ONZ</h2>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="un-target" className="text-slate-400">Państwo docelowe:</label>
                  <select
                    id="un-target"
                    value={selectedTarget}
                    onChange={(e) => setSelectedTarget(e.target.value)}
                    className="rounded-md border border-[#2B3D5B] bg-[#0D1626] px-3 py-1.5 text-xs text-slate-100"
                  >
                    {otherCountries.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {UN_TEMPLATES.map((tpl) => {
                  const disabled = state.diplomaticInfluence < tpl.influenceCost;
                  return (
                    <div key={tpl.type} className="flex flex-col justify-between rounded-md border border-[#1E2B42] bg-[#0D1626] p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">{tpl.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{tpl.description}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="font-mono text-[11px] text-slate-400">{tpl.influenceCost} pkt wpływów</span>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onProposeUN(tpl.type, tpl.needsTarget ? selectedTarget : undefined)}
                          className="rounded-md bg-[#1D3252] px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-[#26426B] disabled:opacity-40"
                        >
                          Zgłoś wniosek
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {state.unResolutions.length > 0 && (
                <div className="border-t border-[#1D2A42] pt-4 space-y-3">
                  <div className="text-xs font-medium text-slate-400">Ostatnie głosowania Zgromadzenia</div>
                  {state.unResolutions.slice(0, 5).map((r) => {
                    const abst = r.votesAbstain ?? 0;
                    const total = Math.max(1, r.votesFor + r.votesAgainst + abst);
                    const pFor = (r.votesFor / total) * 100;
                    const pAbst = (abst / total) * 100;
                    const pAgainst = (r.votesAgainst / total) * 100;
                    return (
                      <div key={r.id} className="rounded-lg border border-[#1D2A42] bg-[#0B1322] p-3.5 text-xs space-y-2 tabular-nums">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-100">{r.title}</span>
                          <span className={`font-mono font-semibold ${r.status === 'passed' ? 'text-emerald-400' : 'text-red-400'}`}>
                            {r.status === 'passed' ? 'Przyjęto' : 'Odrzucono'} · Za {r.votesFor} / Wstrz. {abst} / Przeciw {r.votesAgainst}
                          </span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#1C2A42]">
                          <div className="h-full bg-emerald-500" style={{ width: `${pFor}%` }} />
                          <div className="h-full bg-slate-400" style={{ width: `${pAbst}%` }} />
                          <div className="h-full bg-red-500" style={{ width: `${pAgainst}%` }} />
                        </div>
                        {(r.supporters?.length || r.opponents?.length) ? (
                          <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                            {r.supporters && r.supporters.length > 0 && (
                              <span>Za: <span className="text-emerald-300/90">{r.supporters.join(', ')}</span></span>
                            )}
                            {r.opponents && r.opponents.length > 0 && (
                              <span>Przeciw: <span className="text-red-300/90">{r.opponents.join(', ')}</span></span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ideology & Religion */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-[#D4A04A]" />
                  <h2 className="font-display text-base font-semibold text-white">Ideologia państwowa</h2>
                </div>
                <div className="divide-y divide-[#1A263C]">
                  {IDEOLOGIES.map((i) => {
                    const active = player.ideology === i.id;
                    return (
                      <div key={i.id} className="flex items-start justify-between gap-3 py-3">
                        <div>
                          <div className="text-sm font-medium text-slate-100">
                            {i.name}
                            {active && <span className="ml-2 text-xs text-[#D4A04A]">Obecna</span>}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">{i.desc}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{i.relationBonus}</p>
                        </div>
                        <button
                          type="button"
                          disabled={active || state.economy.treasury < i.switchCost}
                          onClick={() => onChangeIdeology(i.id)}
                          className="whitespace-nowrap shrink-0 rounded-md border border-[#2E415E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1B2942] disabled:opacity-40"
                        >
                          {active ? 'Aktywna' : formatMoney(i.switchCost)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-semibold text-white">Polityka wyznaniowa</h2>
                </div>
                <div className="divide-y divide-[#1A263C]">
                  {RELIGIONS.map((r) => {
                    const active = player.religion === r.id;
                    return (
                      <div key={r.id} className="flex items-start justify-between gap-3 py-3">
                        <div>
                          <div className="text-sm font-medium text-slate-100">
                            {r.name}
                            {active && <span className="ml-2 text-xs text-[#D4A04A]">Obecna</span>}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">{r.desc}</p>
                          <p className="mt-0.5 text-[11px] text-sky-400/90">{r.bonus}</p>
                        </div>
                        <button
                          type="button"
                          disabled={active || state.economy.treasury < r.switchCost}
                          onClick={() => onChangeReligion(r.id)}
                          className="whitespace-nowrap shrink-0 rounded-md border border-[#2E415E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1B2942] disabled:opacity-40"
                        >
                          {active ? 'Aktywna' : formatMoney(r.switchCost)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
