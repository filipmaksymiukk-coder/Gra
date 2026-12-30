import React from 'react';
import { Flame, Globe, Radar, Shield, Swords } from 'lucide-react';
import { MILITARY_BUILDINGS, UNITS } from '../../data/gameContent';
import { FOREIGN_BASE_TYPES } from '../../data/lawsAndBlocs';
import type { GameState, MilitaryBuildings, UnitType } from '../../types/game';
import {
  getMilitaryBuildingCost,
  getPlayerMilitaryPower,
  getUnitBatchCost,
} from '../../game/engine';
import { formatInt, formatMoney } from '../../utils/format';

interface MilitaryPanelProps {
  state: GameState;
  onRecruit: (id: UnitType, mult: number) => void;
  onBuildStructure: (id: keyof MilitaryBuildings) => void;
  onAdvanceNuclear: () => void;
  onWarOperation: (enemyId: string, op: 'offensive' | 'airstrike' | 'nuke' | 'peace') => void;
  onSelectEnemy: (id: string) => void;
  onCounterIntelSweep: () => void;
}

export const MilitaryPanel: React.FC<MilitaryPanelProps> = ({
  state,
  onRecruit,
  onBuildStructure,
  onAdvanceNuclear,
  onWarOperation,
  onSelectEnemy,
  onCounterIntelSweep,
}) => {
  const player = state.countries[state.playerCountryId];
  const power = getPlayerMilitaryPower(state);
  const nukeCost = state.nuclearProgramLevel < 3 ? 25 * (state.nuclearProgramLevel + 1) : 22;
  const nukeResearchReq = state.nuclearProgramLevel < 3 ? 60 * (state.nuclearProgramLevel + 1) : 0;

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Banner */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/military_fleet_banner_1798574284045.jpg"
          alt="Flota wojenna i lotnictwo na morzu o zmierzchu"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/62 to-[#070B12]/22" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Sztab Generalny Sił Zbrojnych</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Armia, przemysł obronny i wojny
            </h1>
          </div>
          <div className="flex items-center gap-6 text-right text-xs tabular-nums">
            <div>
              <div className="text-slate-300">Potencjał bojowy</div>
              <div className="font-mono text-xl font-semibold text-white">{power}</div>
            </div>
            <div>
              <div className="text-slate-300">Głowice jądrowe</div>
              <div className="font-mono text-xl font-semibold text-amber-400">{state.nuclearWarheads}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* Active Wars */}
        {state.wars.length > 0 && (
          <div className="rounded-lg border border-red-900/60 bg-red-950/20 p-5 space-y-4">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-red-200">
              <Swords className="h-4 w-4" />
              <span>Aktywne konflikty zbrojne ({state.wars.length})</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {state.wars.map((w) => {
                const enemy = state.countries[w.enemyId];
                if (!enemy) return null;
                return (
                  <div
                    key={w.id}
                    className="rounded-lg border border-red-900/40 bg-[#101829] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectEnemy(enemy.id)}
                        className="flex items-center gap-2 text-sm font-semibold text-white hover:text-[#D4A04A]"
                      >
                        <span className="text-lg">{enemy.flag}</span>
                        <span>{enemy.name}</span>
                      </button>
                      <span className="font-mono text-xs text-red-300 tabular-nums">
                        Postęp: {w.progress > 0 ? `+${w.progress}` : w.progress}/100
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1C2A42]">
                      <div
                        className={`h-full transition-all ${w.progress >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ width: `${Math.max(3, (w.progress + 100) / 2)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400">{w.lastActionNote}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onWarOperation(enemy.id, 'offensive')}
                        disabled={state.economy.treasury < 5.5}
                        className="rounded bg-[#1E2E4A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#283D61] disabled:opacity-40"
                      >
                        Ofensywa (5,5 mld)
                      </button>
                      <button
                        type="button"
                        onClick={() => onWarOperation(enemy.id, 'airstrike')}
                        disabled={state.economy.treasury < 7 || state.units.airforce < 4}
                        className="rounded bg-[#1E2E4A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#283D61] disabled:opacity-40"
                      >
                        Naloty (7 mld)
                      </button>
                      <button
                        type="button"
                        onClick={() => onWarOperation(enemy.id, 'peace')}
                        className="rounded border border-[#304260] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#19263C]"
                      >
                        Pokój
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recruitment */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {UNITS.map((u) => {
            const count = state.units[u.id];
            const cost1 = getUnitBatchCost(state, u.id);
            const cost5 = Number((cost1 * 5).toFixed(2));
            const blocked = Boolean(u.requiresCoastal && !player.coastal);

            return (
              <div
                key={u.id}
                className="flex flex-col justify-between rounded-lg border border-[#223048] bg-[#101A2C] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-white">{u.name}</h2>
                    <span className="font-mono text-base font-semibold text-[#D4A04A] tabular-nums">
                      {formatInt(count)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{u.desc}</p>
                  {blocked && (
                    <p className="mt-2 text-[11px] text-amber-400">Wymaga dostępu do morza.</p>
                  )}
                </div>

                <div className="mt-4 flex gap-2 border-t border-[#1D2A42] pt-3">
                  <button
                    type="button"
                    disabled={blocked || state.economy.treasury < cost1}
                    onClick={() => onRecruit(u.id, 1)}
                    className="flex-1 rounded-md bg-[#D4A04A] px-2.5 py-2 text-[11px] font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E] disabled:bg-[#1E2B42] disabled:text-slate-500"
                  >
                    +{formatInt(u.batchSize)} · {formatMoney(cost1)}
                  </button>
                  <button
                    type="button"
                    disabled={blocked || state.economy.treasury < cost5}
                    onClick={() => onRecruit(u.id, 5)}
                    className="rounded-md border border-[#304260] px-2.5 py-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-[#19263C] disabled:opacity-40"
                  >
                    ×5
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Military Infrastructure & Nuclear Program */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-lg border border-[#223048] bg-[#101A2C] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#D4A04A]" />
              <h2 className="font-display text-base font-semibold text-white">Bazy i przemysł zbrojeniowy</h2>
            </div>
            <div className="divide-y divide-[#1A263C]">
              {MILITARY_BUILDINGS.map((b) => {
                const lvl = state.buildings[b.id];
                const cost = getMilitaryBuildingCost(state, b.id);
                return (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <div className="text-sm font-medium text-slate-100">
                        {b.name} <span className="ml-2 font-mono text-xs text-[#D4A04A]">poz. {lvl}</span>
                      </div>
                      <div className="text-xs text-slate-400">{b.effect}</div>
                    </div>
                    <button
                      type="button"
                      disabled={state.economy.treasury < cost}
                      onClick={() => onBuildStructure(b.id)}
                      className="whitespace-nowrap shrink-0 rounded-md bg-[#1B2942] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-[#263856] disabled:opacity-40"
                    >
                      Buduj · {formatMoney(cost)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Nuclear Program */}
          <div className="rounded-lg border border-[#3B2A26] bg-[#171620] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-400" />
                <h2 className="font-display text-base font-semibold text-white">Program jądrowy</h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Broń jądrowa stanowi potężne odstraszanie militarne i ostateczny środek w czasie wojny. Jej rozwój i użycie silnie obniżają relacje międzynarodowe.
              </p>

              <div className="mt-4 space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">Etap programu</span>
                  <span className="font-mono font-semibold text-amber-400">{state.nuclearProgramLevel} / 3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Głowice gotowe</span>
                  <span className="font-mono font-semibold text-white">{state.nuclearWarheads}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Dostępne badania</span>
                  <span className="font-mono text-sky-400">{state.researchPoints} pkt</span>
                </div>
              </div>

              <div className="mt-3 flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`h-2 flex-1 rounded-sm ${i < state.nuclearProgramLevel ? 'bg-amber-500' : 'bg-[#2A2635]'}`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={state.economy.treasury < nukeCost || state.researchPoints < nukeResearchReq}
              onClick={onAdvanceNuclear}
              className="mt-5 w-full rounded-md bg-amber-600 px-3 py-2.5 text-xs font-semibold text-[#0B1220] transition-colors hover:bg-amber-500 disabled:bg-[#23202E] disabled:text-slate-500"
            >
              {state.nuclearProgramLevel < 3
                ? `Rozwiń etap ${state.nuclearProgramLevel + 1} · ${formatMoney(nukeCost)} / ${nukeResearchReq} pkt`
                : `Zbuduj głowicę · ${formatMoney(nukeCost)}`}
            </button>
          </div>
        </div>

        {/* Counter-Intelligence & Foreign Bases */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-lg border border-[#223048] bg-[#101A2C] p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radar className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-semibold text-white">Kontrwywiad</h2>
                </div>
                <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                  Zatrzymani agenci: {state.counterIntel?.spiesCaught ?? 0}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Przeskanuj struktury państwowe pod kątem obcych siatek wywiadowczych. Udana obława obniża terroryzm i korupcję oraz może przynieść dodatkowe dane badawcze.
              </p>
            </div>
            {(() => {
              const cd = Math.max(0, 3 - (state.turn - (state.counterIntel?.lastSweepTurn ?? -10)));
              const disabled = cd > 0 || state.economy.treasury < 7;
              return (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onCounterIntelSweep}
                  className="mt-4 w-full rounded-md border border-sky-700/60 bg-sky-950/35 px-3 py-2.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-900/50 disabled:opacity-40"
                >
                  {cd > 0 ? `Kolejne skanowanie za ${cd} mies.` : 'Przeskanuj służby · 7 mld $'}
                </button>
              );
            })()}
          </div>

          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#D4A04A]" />
                <h2 className="font-display text-base font-semibold text-white">Bazy zagraniczne ({state.foreignBases?.length ?? 0})</h2>
              </div>
              <span className="font-mono text-[11px] text-[#F4CD78] tabular-nums">
                +{(state.foreignBases ?? []).reduce((s, fb) => s + (FOREIGN_BASE_TYPES[fb.type]?.powerBonus ?? 12), 0)} siły
              </span>
            </div>
            {(state.foreignBases?.length ?? 0) === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Brak wysuniętych baz. Kliknij państwo sojusznicze lub członka Twojego paktu obronnego (np. NATO) na mapie i otwórz zakładkę <span className="text-slate-200">Wojna</span>, aby wybudować bazę lotniczą, lądową lub morską.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {(state.foreignBases ?? []).map((fb) => {
                  const host = state.countries[fb.countryId];
                  const def = FOREIGN_BASE_TYPES[fb.type];
                  return (
                    <button
                      key={fb.id}
                      type="button"
                      onClick={() => onSelectEnemy(fb.countryId)}
                      className="flex w-full items-center justify-between rounded-md border border-[#1E2B42] bg-[#0B1322] px-3 py-2 text-left text-xs transition-colors hover:border-[#D4A04A]/50"
                    >
                      <span className="flex items-center gap-2 text-slate-100">
                        <span>{host?.flag ?? '🌍'}</span>
                        <span>{host?.name ?? fb.countryId}</span>
                        <span className="text-slate-400">· {def.name}</span>
                      </span>
                      <span className="font-mono text-[#F4CD78]">+{def.powerBonus}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
