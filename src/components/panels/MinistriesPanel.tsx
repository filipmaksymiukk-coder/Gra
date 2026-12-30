import React from 'react';
import { ArrowUpRight, Scroll } from 'lucide-react';
import { DECREES, MINISTRIES } from '../../data/gameContent';
import type { DecreeId, GameState, MinistryId } from '../../types/game';
import { getMinistryUpgradeCost } from '../../game/engine';
import { formatMoney } from '../../utils/format';

interface MinistriesPanelProps {
  state: GameState;
  onUpgrade: (id: MinistryId) => void;
  onIssueDecree: (id: DecreeId) => void;
}

export const MinistriesPanel: React.FC<MinistriesPanelProps> = ({
  state,
  onUpgrade,
  onIssueDecree,
}) => {
  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Banner header */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/cabinet_hall_banner_1798574284575.jpg"
          alt="Wnętrze pałacu prezydenckiego i rady ministrów"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/62 to-[#070B12]/22" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Gabinet Prezydenta</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Ministerstwa i dekrety prezydenckie
            </h1>
          </div>
          <div className="text-right text-xs text-slate-300 tabular-nums">
            <div>Dostępny budżet</div>
            <div className="font-mono text-lg font-semibold text-white">
              {formatMoney(state.economy.treasury)}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* Presidential Decrees */}
        <div className="atlas-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2A42] pb-2.5">
            <Scroll className="h-4 w-4 text-[#D4A04A]" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">Dekrety prezydenckie</h2>
              <p className="text-xs text-slate-400">Natychmiastowe decyzje specjalne z krótkim okresem odnowienia.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {DECREES.map((d) => {
              const readyTurn = state.decreeCooldowns?.[d.id] ?? 0;
              const wait = Math.max(0, readyTurn - state.turn);
              const canUse = wait === 0 && state.economy.treasury >= d.cost;

              return (
                <div
                  key={d.id}
                  className="flex flex-col justify-between rounded-md border border-[#1E2B42] bg-[#0D1626] p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-100">{d.name}</h3>
                      {wait > 0 && (
                        <span className="shrink-0 font-mono text-[11px] text-amber-400 tabular-nums">
                          {wait} mies.
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{d.desc}</p>
                    <p className="mt-1.5 text-[11px] font-medium text-emerald-300/90">{d.effectSummary}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canUse}
                    onClick={() => onIssueDecree(d.id)}
                    className="mt-3 w-full rounded-md bg-[#1B2A44] px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-[#253A5E] disabled:opacity-40"
                  >
                    {wait > 0 ? `Odnowienie za ${wait} mies.` : `Wydaj dekret · ${formatMoney(d.cost)}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ministries grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {MINISTRIES.map((m) => {
            const level = state.ministries[m.id];
            const cost = getMinistryUpgradeCost(state, m.id);
            const isMax = level >= 10;
            const canAfford = !isMax && state.economy.treasury >= cost;

            return (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-lg border border-[#223048] bg-[#101A2C] p-5 transition-colors hover:border-[#314566]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-100">
                        {m.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">{m.shortDesc}</p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-[#D4A04A] tabular-nums">
                      Poz. {level}/10
                    </span>
                  </div>

                  {/* Clean progress bar */}
                  <div className="mt-4 flex gap-1">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 flex-1 rounded-sm transition-colors duration-300 ${
                          idx < level ? 'bg-[#D4A04A]' : 'bg-[#1D2B42]'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    {m.bonusText}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#1D2A42] pt-3.5">
                  <div className="text-xs text-slate-400 tabular-nums">
                    Utrzymanie: <span className="font-mono text-slate-200">{formatMoney(level * m.monthlyUpkeep)}/mies.</span>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgrade(m.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A04A] px-3.5 py-2 text-xs font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E] disabled:bg-[#1E2B42] disabled:text-slate-500"
                  >
                    <span>{isMax ? 'Maksymalny' : `Rozbuduj · ${formatMoney(cost)}`}</span>
                    {!isMax && <ArrowUpRight className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
