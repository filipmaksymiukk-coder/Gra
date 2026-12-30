import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Coins,
  Cpu,
  Eye,
  Flame,
  FlaskConical,
  Gift,
  Globe,
  Handshake,
  HeartHandshake,
  Landmark,
  Megaphone,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { IDEOLOGIES, RELIGIONS } from '../data/gameContent';
import { FOREIGN_BASE_TYPES } from '../data/lawsAndBlocs';
import type { ForeignBaseType, GameState } from '../types/game';
import { getBlocInviteChance, getPlayerMilitaryPower, type DiplomacyAction } from '../game/engine';
import { formatMoney, formatPopulation, getRelationLabel } from '../utils/format';

type DrawerTab = 'diplomacy' | 'economy' | 'intel' | 'war';

interface CountryDrawerProps {
  state: GameState;
  countryId: string;
  onClose: () => void;
  onDiplomacy: (targetId: string, action: DiplomacyAction) => void;
  onProposeUnion: (targetId: string) => void;
  onDeclareWar: (targetId: string) => void;
  onWarOperation: (enemyId: string, op: 'offensive' | 'airstrike' | 'nuke' | 'peace') => void;
  onInviteToBloc: (blocId: string, targetId: string) => void;
  onStealTech: (targetId: string) => void;
  onBuildBase: (targetId: string, baseType: ForeignBaseType) => void;
}

interface ActionRowProps {
  icon: React.ReactNode;
  title: string;
  effect: string;
  costLabel: string;
  disabled?: boolean;
  active?: boolean;
  tone?: 'default' | 'gold' | 'emerald' | 'amber' | 'sky' | 'danger';
  onClick: () => void;
}

const ActionRow: React.FC<ActionRowProps> = ({
  icon,
  title,
  effect,
  costLabel,
  disabled,
  active,
  tone = 'default',
  onClick,
}) => {
  const toneClasses: Record<NonNullable<ActionRowProps['tone']>, string> = {
    default: 'border-[#1E2B42] bg-[#0F1828] hover:border-[#344A6E] hover:bg-[#142138] text-slate-100',
    gold: 'border-[#D8A94E]/40 bg-[#D8A94E]/10 hover:border-[#E9C16D]/70 hover:bg-[#D8A94E]/16 text-[#F5D78A]',
    emerald: 'border-emerald-800/50 bg-emerald-950/20 hover:border-emerald-600/60 hover:bg-emerald-950/35 text-emerald-100',
    amber: 'border-amber-800/50 bg-amber-950/20 hover:border-amber-600/60 hover:bg-amber-950/35 text-amber-100',
    sky: 'border-sky-800/50 bg-sky-950/20 hover:border-sky-600/60 hover:bg-sky-950/35 text-sky-100',
    danger: 'border-red-900/60 bg-red-950/25 hover:border-red-700/70 hover:bg-red-950/45 text-red-100',
  };

  return (
    <button
      type="button"
      disabled={disabled || active}
      onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-150 ${
        active
          ? 'border-emerald-700/45 bg-emerald-950/15 text-emerald-200 cursor-default'
          : `${toneClasses[tone]} disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[#0F1828] disabled:hover:border-[#1E2B42]`
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
          active
            ? 'border-emerald-700/40 bg-emerald-900/25 text-emerald-300'
            : tone === 'gold'
            ? 'border-[#D8A94E]/35 bg-[#D8A94E]/12 text-[#F2CA74]'
            : tone === 'danger'
            ? 'border-red-800/45 bg-red-900/25 text-red-300'
            : tone === 'sky'
            ? 'border-sky-800/45 bg-sky-900/25 text-sky-300'
            : tone === 'amber'
            ? 'border-amber-800/45 bg-amber-900/25 text-amber-300'
            : tone === 'emerald'
            ? 'border-emerald-800/45 bg-emerald-900/25 text-emerald-300'
            : 'border-[#253652] bg-[#142138] text-slate-300 group-hover:text-[#F0C870]'
        }`}
      >
        {active ? <Check className="h-4 w-4" /> : icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold leading-tight">{title}</div>
        <div className="mt-0.5 truncate text-[11px] text-slate-400">{effect}</div>
      </div>
      <div className="shrink-0 text-right font-mono text-[10px] font-medium text-slate-300 tabular-nums">
        {active ? 'Aktywne' : costLabel}
      </div>
    </button>
  );
};

export const CountryDrawer: React.FC<CountryDrawerProps> = ({
  state,
  countryId,
  onClose,
  onDiplomacy,
  onProposeUnion,
  onDeclareWar,
  onWarOperation,
  onInviteToBloc,
  onStealTech,
  onBuildBase,
}) => {
  const [confirmWar, setConfirmWar] = useState(false);
  const [confirmNuke, setConfirmNuke] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('diplomacy');

  const country = state.countries[countryId];
  useEffect(() => {
    setConfirmWar(false);
    setConfirmNuke(false);
    if (state.countries[countryId]?.atWarWithPlayer) {
      setActiveTab('war');
    } else {
      setActiveTab('diplomacy');
    }
  }, [countryId]);

  if (!country) return null;

  const isPlayer = country.id === state.playerCountryId;
  const isAnnexed = country.ownerId !== country.id;
  const owner = state.countries[country.ownerId];
  const war = state.wars.find((w) => w.enemyId === countryId);
  const playerPower = getPlayerMilitaryPower(state);
  const relMeta = getRelationLabel(country.relation);
  const ideoName = IDEOLOGIES.find((i) => i.id === country.ideology)?.name ?? country.ideology;
  const relName = RELIGIONS.find((r) => r.id === country.religion)?.name ?? country.religion;

  const powerRatio = playerPower / Math.max(1, country.militaryPower);
  const powerShare = Math.max(8, Math.min(92, (playerPower / Math.max(1, playerPower + country.militaryPower)) * 100));
  const unionCost = Number(Math.max(12, Math.min(85, country.gdp * 0.08)).toFixed(1));
  const playerCountry = state.countries[state.playerCountryId];
  const unionStrongEnough =
    playerCountry.gdp * 1.15 >= country.gdp || playerPower >= country.militaryPower * 1.3;
  const canUnion =
    !isPlayer &&
    !isAnnexed &&
    !country.atWarWithPlayer &&
    country.relation >= 75 &&
    unionStrongEnough &&
    state.diplomaticInfluence >= 45 &&
    state.economy.treasury >= unionCost;

  const covertCooldown = Math.max(0, 3 - (state.turn - country.lastSabotageTurn));
  const armsCooldown = Math.max(0, 2 - (state.turn - country.lastSabotageTurn));
  const armsGain = Number(Math.max(6, Math.min(18, country.gdp * 0.015)).toFixed(1));
  const tributeEstimate = Number(Math.max(10, Math.min(48, country.gdp * 0.045)).toFixed(1));
  const blackmailGain = Number(Math.max(4, Math.min(16, country.gdp * 0.012)).toFixed(1));

  const treatyLabel = (t: string) => {
    if (t === 'embassy') return 'Ambasada';
    if (t === 'non_aggression') return 'Nieagresja';
    if (t === 'trade') return 'Handel';
    if (t === 'free_trade') return 'Wolny handel';
    if (t === 'research_pact') return 'Wymiana naukowa';
    return 'Sojusz';
  };

  return (
    <aside className="animate-view-in flex h-full w-full shrink-0 flex-col border-l border-[#D8A94E]/20 bg-[#080E18] shadow-[-16px_0_40px_rgba(0,0,0,0.55)] sm:w-[392px]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#D8A94E]/15 bg-gradient-to-b from-[#0E1728] to-[#09101C] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl leading-none drop-shadow">{country.flag}</span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-semibold tracking-wide text-[#F7F3EA]">
                {country.name}
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                {country.capital} · {country.region}
                {isPlayer && ' · Twoje państwo'}
                {isAnnexed && owner && ` · Pod kontrolą: ${owner.name}`}
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij panel państwa"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-[#1B2942] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Compact Intel Strip */}
      <div className="grid grid-cols-4 border-b border-[#1A263C] bg-[#0B1220] px-3 py-2.5 text-center tabular-nums">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">PKB</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-slate-100">{formatMoney(country.gdp)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Ludność</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-slate-100">{formatPopulation(country.population)}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Armia</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-slate-100">{country.militaryPower}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Stabiln.</div>
          <div
            className={`mt-0.5 font-mono text-xs font-semibold ${
              country.stability >= 70
                ? 'text-emerald-400'
                : country.stability >= 45
                ? 'text-amber-400'
                : 'text-red-400'
            }`}
          >
            {Math.round(country.stability)}%
          </div>
        </div>
      </div>

      {/* Secondary Meta + Relations */}
      {!isPlayer && !isAnnexed && (
        <div className="border-b border-[#1A263C] bg-[#090F1A] px-5 py-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{ideoName} · {relName}</span>
            <span className="font-mono text-slate-300 tabular-nums">Atom: {country.nuclearWarheads}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-400">Relacje</span>
            <span className={`font-semibold tabular-nums ${country.atWarWithPlayer ? 'text-red-400' : relMeta.colorClass}`}>
              {country.atWarWithPlayer ? 'Stan wojny' : `${relMeta.label} (${country.relation > 0 ? `+${country.relation}` : country.relation})`}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#162338]">
            <div
              className={`h-full transition-all duration-300 ${
                country.atWarWithPlayer
                  ? 'bg-red-500'
                  : country.relation >= 45
                  ? 'bg-emerald-500'
                  : country.relation >= 0
                  ? 'bg-sky-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${Math.max(4, (country.relation + 100) / 2)}%` }}
            />
          </div>
          {(country.treaties.length > 0 || country.sanctionedByPlayer || country.spyNetwork) && (
            <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-slate-300">
              {country.treaties.length > 0 && (
                <span>{country.treaties.map(treatyLabel).join(' · ')}</span>
              )}
              {country.spyNetwork && <span className="text-sky-400">Siatka wywiadu</span>}
              {country.sanctionedByPlayer && <span className="text-amber-400">Sankcje</span>}
            </div>
          )}
        </div>
      )}

      {/* WN2-style Category Tabs */}
      {!isPlayer && !isAnnexed && !country.atWarWithPlayer && (
        <div className="grid grid-cols-4 border-b border-[#1E2B42] bg-[#0B1322] p-1.5 gap-1">
          {(
            [
              { id: 'diplomacy', label: 'Dyplomacja', icon: Handshake },
              { id: 'economy', label: 'Współpraca', icon: Globe },
              { id: 'intel', label: 'Wywiad', icon: Eye },
              { id: 'war', label: 'Wojna', icon: Swords },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setConfirmWar(false);
                  setActiveTab(t.id);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-[10px] font-semibold tracking-wide transition-all ${
                  active
                    ? t.id === 'war'
                      ? 'bg-red-950/60 text-red-200 ring-1 ring-red-700/60'
                      : 'atlas-btn-gold'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Scrollable Action Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {/* Active War Panel */}
        {war && !isAnnexed && (
          <div className="animate-view-in space-y-3 rounded-lg border border-red-900/60 bg-red-950/25 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-300">
                <Swords className="h-4 w-4" />
                <span>Front wojenny</span>
              </div>
              <span className="font-mono text-xs text-red-200 tabular-nums">
                {war.progress > 0 ? `+${war.progress}` : war.progress} / 100
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#1C2A42]">
              <div
                className={`h-full transition-all duration-300 ${war.progress >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                style={{ width: `${Math.max(2, Math.min(100, (war.progress + 100) / 2))}%` }}
              />
            </div>

            <p className="text-xs leading-relaxed text-slate-300">{war.lastActionNote}</p>

            <div className="space-y-2 pt-1">
              <ActionRow
                icon={<Swords className="h-4 w-4" />}
                title="Ofensywa lądowa"
                effect="Przełamuje linię frontu i osłabia wroga"
                costLabel="5,5 mld $"
                disabled={state.economy.treasury < 5.5}
                tone="danger"
                onClick={() => onWarOperation(country.id, 'offensive')}
              />
              <ActionRow
                icon={<Zap className="h-4 w-4" />}
                title="Naloty lotnicze"
                effect="Wymaga min. 4 eskadr lotnictwa"
                costLabel="7,0 mld $"
                disabled={state.economy.treasury < 7 || state.units.airforce < 4}
                tone="danger"
                onClick={() => onWarOperation(country.id, 'airstrike')}
              />
              <ActionRow
                icon={<Flame className="h-4 w-4" />}
                title={confirmNuke ? 'Potwierdź uderzenie atomowe!' : 'Uderzenie jądrowe'}
                effect="Ogromne zniszczenia · spadek reputacji ONZ"
                costLabel={`${state.nuclearWarheads} głow.`}
                disabled={state.nuclearWarheads < 1}
                tone="amber"
                onClick={() => {
                  if (!confirmNuke) {
                    setConfirmNuke(true);
                    return;
                  }
                  setConfirmNuke(false);
                  onWarOperation(country.id, 'nuke');
                }}
              />
              <ActionRow
                icon={<Handshake className="h-4 w-4" />}
                title="Zaproponuj zawieszenie broni"
                effect="Zakończ działania zbrojne i negocjuj pokój"
                costLabel="Negocjacje"
                onClick={() => onWarOperation(country.id, 'peace')}
              />
            </div>
          </div>
        )}

        {/* TAB 1: Dyplomacja */}
        {!isPlayer && !isAnnexed && !country.atWarWithPlayer && activeTab === 'diplomacy' && (
          <div key="tab-diplomacy" className="animate-view-in space-y-2">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-slate-400">
              <span>Traktaty i relacje</span>
              <span className="font-mono text-[#E8BC61] tabular-nums">
                Wpływy: {Math.floor(state.diplomaticInfluence)} pkt
              </span>
            </div>

            <ActionRow
              icon={<Landmark className="h-4 w-4" />}
              title="Otwórz ambasadę"
              effect="+12 relacji · odblokowuje wymianę naukową"
              costLabel="3,5 mld $"
              active={country.hasEmbassy}
              disabled={state.economy.treasury < 3.5}
              onClick={() => onDiplomacy(country.id, 'embassy')}
            />
            <ActionRow
              icon={<Sparkles className="h-4 w-4" />}
              title="Misja dyplomatyczna"
              effect={`Natychmiast poprawia relacje (+${country.hasEmbassy ? 18 : 14})`}
              costLabel="8 wpływ."
              disabled={state.diplomaticInfluence < 8}
              onClick={() => onDiplomacy(country.id, 'improve')}
            />
            <ActionRow
              icon={<Shield className="h-4 w-4" />}
              title="Pakt o nieagresji"
              effect="+10 relacji · zmniejsza ryzyko wojny"
              costLabel="10 wpływ."
              active={country.treaties.includes('non_aggression')}
              disabled={country.relation < 0 || state.diplomaticInfluence < 10}
              onClick={() => onDiplomacy(country.id, 'non_aggression')}
            />
            <ActionRow
              icon={<Handshake className="h-4 w-4" />}
              title="Sojusz militarny"
              effect="Wsparcie w wojnie · wymaga rel. ≥ +45"
              costLabel="22 wpływ."
              active={country.treaties.includes('alliance')}
              disabled={country.relation < 45 || state.diplomaticInfluence < 22}
              tone="emerald"
              onClick={() => onDiplomacy(country.id, 'alliance')}
            />
            <ActionRow
              icon={<Globe className="h-4 w-4" />}
              title="Pokojowa unia (integracja)"
              effect="Włącz państwo bez wojny · rel. ≥ +75"
              costLabel={`${formatMoney(unionCost)}`}
              disabled={!canUnion}
              tone="gold"
              onClick={() => onProposeUnion(country.id)}
            />
            {(state.blocs ?? []).map((b) => {
              const already = b.memberIds.includes(country.id);
              const chance = getBlocInviteChance(state, b, country.id);
              return (
                <ActionRow
                  key={b.id}
                  icon={<Users className="h-4 w-4" />}
                  title={`Zaproś do: ${b.acronym}`}
                  effect={`${b.name} · szansa przyjęcia: ${chance}%`}
                  costLabel="10 wpływ."
                  active={already}
                  disabled={!already && state.diplomaticInfluence < 10}
                  tone={b.type === 'military' ? 'sky' : 'gold'}
                  onClick={() => onInviteToBloc(b.id, country.id)}
                />
              );
            })}
            <div className="pt-2">
              <ActionRow
                icon={<Ban className="h-4 w-4" />}
                title={country.sanctionedByPlayer ? 'Znieś sankcje gospodarcze' : 'Nałóż sankcje gospodarcze'}
                effect={
                  country.sanctionedByPlayer
                    ? 'Przywraca +14 relacji i możliwość handlu'
                    : '−28 rel. · osłabia PKB celu o 3% · zrywa sojusze'
                }
                costLabel={country.sanctionedByPlayer ? 'Cofnij' : 'Presja'}
                tone="amber"
                onClick={() =>
                  onDiplomacy(country.id, country.sanctionedByPlayer ? 'cancel_sanctions' : 'sanctions')
                }
              />
            </div>
          </div>
        )}

        {/* TAB 2: Współpraca (Gospodarka, Pomoc, Handel, Nauka) */}
        {!isPlayer && !isAnnexed && !country.atWarWithPlayer && activeTab === 'economy' && (
          <div key="tab-economy" className="animate-view-in space-y-2">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-slate-400">
              <span>Handel, pomoc i badania</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                Skarb: {formatMoney(state.economy.treasury)}
              </span>
            </div>

            <ActionRow
              icon={<Coins className="h-4 w-4" />}
              title="Umowa handlowa"
              effect="Stały miesięczny dochód z eksportu (rel. ≥ +15)"
              costLabel="12 wpływ."
              active={country.treaties.includes('trade')}
              disabled={country.sanctionedByPlayer || country.relation < 15 || state.diplomaticInfluence < 12}
              tone="emerald"
              onClick={() => onDiplomacy(country.id, 'trade')}
            />
            <ActionRow
              icon={<Scale className="h-4 w-4" />}
              title="Strefa wolnego handlu"
              effect="+1,5% PKB i wysoki dochód · wymaga umowy handl."
              costLabel="18 wpływ."
              active={country.treaties.includes('free_trade')}
              disabled={
                !country.treaties.includes('trade') ||
                country.relation < 40 ||
                state.diplomaticInfluence < 18
              }
              tone="gold"
              onClick={() => onDiplomacy(country.id, 'free_trade')}
            />
            <ActionRow
              icon={<FlaskConical className="h-4 w-4" />}
              title="Wymiana naukowa"
              effect="+28 pkt badań · wymaga ambasady i rel. ≥ +25"
              costLabel="9 mld $"
              active={country.treaties.includes('research_pact')}
              disabled={
                !country.hasEmbassy ||
                country.relation < 25 ||
                state.economy.treasury < 9 ||
                state.diplomaticInfluence < 14
              }
              tone="sky"
              onClick={() => onDiplomacy(country.id, 'research_pact')}
            />
            <ActionRow
              icon={<Gift className="h-4 w-4" />}
              title="Pomoc finansowa (dotacja)"
              effect="+22 relacji · +5 ONZ · +4 wpływów"
              costLabel="12 mld $"
              disabled={state.economy.treasury < 12}
              onClick={() => onDiplomacy(country.id, 'foreign_aid')}
            />
            <ActionRow
              icon={<HeartHandshake className="h-4 w-4" />}
              title="Misja humanitarna"
              effect="+14 relacji · +10 ONZ · +3% poparcia"
              costLabel="7 mld $"
              disabled={state.economy.treasury < 7}
              onClick={() => onDiplomacy(country.id, 'humanitarian')}
            />
            <ActionRow
              icon={<Swords className="h-4 w-4" />}
              title="Eksport uzbrojenia"
              effect={`Zysk +${formatMoney(armsGain)} · +8 rel. · +6 armii celu`}
              costLabel={armsCooldown > 0 ? `${armsCooldown} m-ce` : `+${formatMoney(armsGain)}`}
              disabled={country.sanctionedByPlayer || country.relation < 10 || armsCooldown > 0}
              tone="amber"
              onClick={() => onDiplomacy(country.id, 'arms_deal')}
            />
          </div>
        )}

        {/* TAB 3: Wywiad i operacje specjalne */}
        {!isPlayer && !isAnnexed && !country.atWarWithPlayer && activeTab === 'intel' && (
          <div key="tab-intel" className="animate-view-in space-y-2">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-slate-400">
              <span>Operacje wywiadowcze</span>
              <span className="font-mono text-sky-400 tabular-nums">
                {covertCooldown > 0 ? `Przerwa: ${covertCooldown} m-ce` : 'Gotowość operacyjna'}
              </span>
            </div>

            <ActionRow
              icon={<Eye className="h-4 w-4" />}
              title="Załóż siatkę szpiegowską"
              effect="Zwiększa skuteczność dywersji i odblokowuje szantaż"
              costLabel="6,0 mld $"
              active={country.spyNetwork}
              disabled={state.economy.treasury < 6}
              tone="sky"
              onClick={() => onDiplomacy(country.id, 'spy')}
            />
            <ActionRow
              icon={<Zap className="h-4 w-4" />}
              title="Akcja dywersyjna"
              effect="Osłabia siłę militarną celu o 12% i stabilność"
              costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : '8,0 mld $'}
              disabled={covertCooldown > 0 || state.economy.treasury < 8}
              onClick={() => onDiplomacy(country.id, 'sabotage')}
            />
            <ActionRow
              icon={<Cpu className="h-4 w-4" />}
              title="Cyberatak na infrastrukturę"
              effect="PKB celu −6% i stabilność −10 (premia z Cyberdoktryny)"
              costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : '10 mld $'}
              disabled={covertCooldown > 0 || state.economy.treasury < 10}
              tone="amber"
              onClick={() => onDiplomacy(country.id, 'cyber_attack')}
            />
            <ActionRow
              icon={<Megaphone className="h-4 w-4" />}
              title="Finansowanie opozycji"
              effect="Głęboka destabilizacja rządu celu (stabilność −14)"
              costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : '9,5 mld $'}
              disabled={covertCooldown > 0 || state.economy.treasury < 9.5}
              onClick={() => onDiplomacy(country.id, 'fund_opposition')}
            />
            <ActionRow
              icon={<Users className="h-4 w-4" />}
              title="Szantaż dyplomatyczny"
              effect={`Wymaga siatki · zysk +${formatMoney(blackmailGain)} i +14 wpływ.`}
              costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : `+${formatMoney(blackmailGain)}`}
              disabled={!country.spyNetwork || covertCooldown > 0}
              tone="danger"
              onClick={() => onDiplomacy(country.id, 'blackmail')}
            />
            <ActionRow
              icon={<FlaskConical className="h-4 w-4" />}
              title="Wykradnij technologię"
              effect="Wymaga siatki · kradnie 22–65 pkt badań"
              costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : '9,0 mld $'}
              disabled={!country.spyNetwork || covertCooldown > 0 || state.economy.treasury < 9}
              tone="sky"
              onClick={() => onStealTech(country.id)}
            />
          </div>
        )}

        {/* TAB 4: Wojna i ultimatum */}
        {!isPlayer && !isAnnexed && !country.atWarWithPlayer && activeTab === 'war' && (
          <div key="tab-war" className="animate-view-in space-y-4">
            {/* Power Balance Comparison */}
            <div className="rounded-lg border border-[#1E2B42] bg-[#0D1626] p-3.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Twoja siła</div>
                  <div className="font-mono text-base font-bold text-[#F3CA72]">{playerPower}</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Stosunek</div>
                  <div
                    className={`font-mono text-sm font-semibold ${
                      powerRatio >= 1.25
                        ? 'text-emerald-400'
                        : powerRatio >= 0.85
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    {powerRatio >= 1 ? `${powerRatio.toFixed(2)}×` : `${Math.round(powerRatio * 100)}%`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">{country.name}</div>
                  <div className="font-mono text-base font-bold text-red-400">{country.militaryPower}</div>
                </div>
              </div>
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-red-950/70">
                <div
                  className="h-full bg-gradient-to-r from-[#C8963E] to-[#F3CA72] transition-all duration-300"
                  style={{ width: `${powerShare}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {(() => {
                const inMilBloc = (state.blocs ?? []).some(
                  (b) =>
                    b.type === 'military' &&
                    b.memberIds.includes(state.playerCountryId) &&
                    b.memberIds.includes(country.id)
                );
                const canHostBase = country.treaties.includes('alliance') || inMilBloc;
                if (!canHostBase) return null;
                return (
                  <div className="space-y-1.5 rounded-lg border border-sky-800/45 bg-sky-950/15 p-3">
                    <div className="text-[11px] font-semibold text-sky-300">Bazy wojskowe na terytorium sojusznika</div>
                    {(['air', 'army', 'naval'] as ForeignBaseType[]).map((bt) => {
                      const def = FOREIGN_BASE_TYPES[bt];
                      const built = (state.foreignBases ?? []).some(
                        (fb) => fb.countryId === country.id && fb.type === bt
                      );
                      const blocked = (def.needsCoastal && !country.coastal) || state.economy.treasury < def.cost;
                      return (
                        <ActionRow
                          key={bt}
                          icon={<Shield className="h-4 w-4" />}
                          title={def.name}
                          effect={def.desc}
                          costLabel={formatMoney(def.cost)}
                          active={built}
                          disabled={blocked}
                          tone="sky"
                          onClick={() => onBuildBase(country.id, bt)}
                        />
                      );
                    })}
                  </div>
                );
              })()}

              <ActionRow
                icon={<Coins className="h-4 w-4" />}
                title="Ultimatum: zażądaj trybutu"
                effect={`Wymaga przewagi 1,45× · zysk do ${formatMoney(tributeEstimate)}`}
                costLabel={covertCooldown > 0 ? `${covertCooldown} m-ce` : 'Ryzyko'}
                disabled={powerRatio < 1.45 || covertCooldown > 0}
                tone="amber"
                onClick={() => onDiplomacy(country.id, 'demand_tribute')}
              />

              <button
                type="button"
                onClick={() => {
                  if (!confirmWar) {
                    setConfirmWar(true);
                    return;
                  }
                  setConfirmWar(false);
                  onDeclareWar(country.id);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-800/75 bg-red-950/40 px-3 py-3 text-xs font-semibold text-red-100 transition-colors hover:bg-red-900/60"
              >
                <ShieldAlert className="h-4 w-4" />
                {confirmWar ? `Potwierdź wypowiedzenie wojny: ${country.name}` : 'Wypowiedz wojnę'}
              </button>
              {confirmWar && (
                <button
                  type="button"
                  onClick={() => setConfirmWar(false)}
                  className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Anuluj decyzję
                </button>
              )}
            </div>
          </div>
        )}

        {isPlayer && (
          <div className="rounded-lg border border-[#D8A94E]/25 bg-[#0F1828] p-4 text-xs leading-relaxed text-slate-300">
            <p className="font-semibold text-[#F4CD78]">Twoja siedziba główna</p>
            <p className="mt-1.5">
              Zarządzaj budżetem, armią, badaniami i dekretami w menu bocznym albo kliknij dowolne państwo na mapie, aby otworzyć pełny panel dyplomacji, handlu, wywiadu i wojny.
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-[#1E2B42] pt-2.5 text-[11px] text-slate-400">
              <span>Ustrój: {ideoName}</span>
              <span className="font-mono text-slate-200">Atom: {state.nuclearWarheads}</span>
            </div>
          </div>
        )}

        {isAnnexed && (
          <div className="rounded-lg border border-[#D8A94E]/30 bg-[#D8A94E]/10 p-4 text-xs leading-relaxed text-[#F5D78A]">
            Terytorium zostało zintegrowane z Twoim państwem i zasila Twój budżet, ludność oraz produkcję surowców.
          </div>
        )}
      </div>
    </aside>
  );
};
