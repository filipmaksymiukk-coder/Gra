import React from 'react';
import { Check, Cpu, Lock, Rocket } from 'lucide-react';
import { MEGAPROJECTS, TECHNOLOGIES } from '../../data/gameContent';
import type { GameState, MegaprojectId, TechId } from '../../types/game';
import { formatMoney } from '../../utils/format';

interface ResearchPanelProps {
  state: GameState;
  onUnlockTech: (id: TechId) => void;
  onAdvanceMegaproject: (id: MegaprojectId) => void;
}

const BRANCHES: Array<'Gospodarka' | 'Armia' | 'Społeczeństwo' | 'Kosmos i Wywiad'> = [
  'Gospodarka',
  'Armia',
  'Społeczeństwo',
  'Kosmos i Wywiad',
];

export const ResearchPanel: React.FC<ResearchPanelProps> = ({
  state,
  onUnlockTech,
  onAdvanceMegaproject,
}) => {
  const unlocked = state.unlockedTechs ?? [];
  const megas = state.megaprojects ?? {};

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Cinematic Aerospace Banner */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/research_space_banner_1798579019866.jpg"
          alt="Kosmodrom i centrum badań satelitarnych nocą"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/62 to-[#070B12]/20" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Rada Innowacji i Rozwoju</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Drzewko technologii i megaprojekty
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
            <div>
              <span className="text-slate-300">Punkty badań: </span>
              <span className="font-mono text-base font-semibold text-sky-400">{state.researchPoints} pkt</span>
            </div>
            <div>
              <span className="text-slate-300">Odkryte: </span>
              <span className="font-mono text-base font-semibold text-[#E5B85C]">{unlocked.length}/{TECHNOLOGIES.length}</span>
            </div>
            <div>
              <span className="text-slate-300">Skarb: </span>
              <span className="font-mono text-base font-semibold text-white">{formatMoney(state.economy.treasury)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* 4-Branch Technology Tree */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {BRANCHES.map((branch) => {
            const list = TECHNOLOGIES.filter((t) => t.branch === branch);
            return (
              <div
                key={branch}
                className="atlas-panel rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2 border-b border-[#1D2A42] pb-2.5">
                  <Cpu className="h-4 w-4 text-sky-400" />
                  <h2 className="font-display text-base font-semibold text-white">{branch}</h2>
                </div>

                <div className="space-y-3">
                  {list.map((tech, idx) => {
                    const isDone = unlocked.includes(tech.id);
                    const reqMet = !tech.requires || unlocked.includes(tech.requires);
                    const canBuy =
                      !isDone &&
                      reqMet &&
                      state.researchPoints >= tech.researchCost &&
                      state.economy.treasury >= tech.moneyCost;

                    return (
                      <div
                        key={tech.id}
                        className={`rounded-md border p-3.5 transition-colors ${
                          isDone
                            ? 'border-emerald-700/60 bg-emerald-950/20'
                            : reqMet
                            ? 'border-[#253652] bg-[#0D1626] hover:border-[#3A527A]'
                            : 'border-[#1B263B] bg-[#0A111D]/70 opacity-65'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] text-slate-400">0{idx + 1}.</span>
                              <h3 className="text-sm font-semibold text-slate-100">{tech.name}</h3>
                            </div>
                            <p className="mt-1 text-xs text-slate-400">{tech.desc}</p>
                            <p className="mt-1.5 text-[11px] font-medium text-sky-300/95">{tech.effectText}</p>
                          </div>

                          <div className="shrink-0">
                            {isDone ? (
                              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-400">
                                <Check className="h-3.5 w-3.5" />
                                Gotowe
                              </span>
                            ) : !reqMet ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <Lock className="h-3.5 w-3.5" />
                                Zablokowane
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => onUnlockTech(tech.id)}
                                className="whitespace-nowrap rounded-md bg-[#D4A04A] px-3 py-1.5 text-[11px] font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E] disabled:bg-[#1E2B42] disabled:text-slate-500"
                              >
                                {tech.researchCost} pkt · {formatMoney(tech.moneyCost)}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* National Megaprojects */}
        <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2A42] pb-3">
            <Rocket className="h-4 w-4 text-[#D4A04A]" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">Megaprojekty narodowe</h2>
              <p className="text-xs text-slate-400">
                Trzyetapowe inwestycje strategiczne dające potężne, stałe premie po ukończeniu.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {MEGAPROJECTS.map((mp) => {
              const stage = megas[mp.id] ?? 0;
              const isDone = stage >= 3;
              const canFund = !isDone && state.economy.treasury >= mp.stageCost;

              return (
                <div
                  key={mp.id}
                  className={`flex flex-col justify-between rounded-lg border p-4 transition-colors ${
                    isDone
                      ? 'border-[#D4A04A]/60 bg-[#D4A04A]/10'
                      : 'border-[#1E2B42] bg-[#0D1626]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{mp.name}</h3>
                      <span className="shrink-0 font-mono text-xs text-[#D4A04A] tabular-nums">
                        {stage}/3
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{mp.desc}</p>
                    <p className="mt-2 text-[11px] font-medium text-emerald-300">{mp.bonusText}</p>

                    <div className="mt-3 flex gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className={`h-2 flex-1 rounded-sm transition-colors duration-300 ${
                            i < stage ? 'bg-[#D4A04A]' : 'bg-[#1D2B42]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canFund}
                    onClick={() => onAdvanceMegaproject(mp.id)}
                    className="mt-4 w-full rounded-md bg-[#D4A04A] px-3 py-2 text-xs font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E] disabled:bg-[#1E2B42] disabled:text-slate-500"
                  >
                    {isDone
                      ? 'Projekt ukończony'
                      : `Finansuj etap ${stage + 1}/3 · ${formatMoney(mp.stageCost)}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
