import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import type { GameState } from '../../types/game';
import { getPlayerMilitaryPower, getPlayerTotalGdp, getPlayerTotalPopulation } from '../../game/engine';
import { formatMoney, formatPopulation } from '../../utils/format';

interface RankingPanelProps {
  state: GameState;
  onSelectCountry: (id: string) => void;
}

type SortKey = 'power' | 'gdp' | 'military' | 'population';

export const RankingPanel: React.FC<RankingPanelProps> = ({ state, onSelectCountry }) => {
  const [sortBy, setSortBy] = useState<SortKey>('power');

  const rows = useMemo(() => {
    const playerGdp = getPlayerTotalGdp(state);
    const playerMil = getPlayerMilitaryPower(state);
    const playerPop = getPlayerTotalPopulation(state);

    const list = Object.values(state.countries)
      .filter((c) => c.ownerId === c.id)
      .map((c) => {
        const isPlayer = c.id === state.playerCountryId;
        const gdp = isPlayer ? playerGdp : c.gdp;
        const military = isPlayer ? playerMil : c.militaryPower;
        const population = isPlayer ? playerPop : c.population;
        const powerScore = Math.round(gdp * 0.25 + military * 8 + population * 1.2 + c.nuclearWarheads * 25);
        return { id: c.id, name: c.name, flag: c.flag, region: c.region, gdp, military, population, nukes: isPlayer ? state.nuclearWarheads : c.nuclearWarheads, powerScore, isPlayer };
      });

    return list.sort((a, b) => {
      if (sortBy === 'gdp') return b.gdp - a.gdp;
      if (sortBy === 'military') return b.military - a.military;
      if (sortBy === 'population') return b.population - a.population;
      return b.powerScore - a.powerScore;
    });
  }, [state, sortBy]);

  const playerIdx = rows.findIndex((r) => r.isPlayer);

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] px-6 py-6 animate-view-in">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#223048] pb-4">
          <div>
            <p className="text-xs text-[#D4A04A]">Klasyfikacja światowa</p>
            <h1 className="mt-0.5 font-display text-2xl font-semibold text-white">
              Ranking mocarstw
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <Trophy className="h-4 w-4 text-[#D4A04A]" />
            <span className="text-slate-300">
              Twoja pozycja:{' '}
              <span className="font-mono text-base font-semibold text-[#D4A04A]">#{playerIdx + 1}</span>
              {' '}/ {rows.length} państw
            </span>
          </div>
        </div>

        {/* Sort selector */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#223048] bg-[#101A2C] p-1 w-fit">
          {(
            [
              { id: 'power', label: 'Potęga łączna' },
              { id: 'gdp', label: 'PKB' },
              { id: 'military', label: 'Siła armii' },
              { id: 'population', label: 'Ludność' },
            ] as { id: SortKey; label: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSortBy(s.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                sortBy === s.id
                  ? 'bg-[#D4A04A] text-[#0B1220]'
                  : 'text-slate-300 hover:bg-[#1B2942] hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="atlas-panel rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#223048] text-slate-400">
                  <th className="py-3 pl-4 pr-2 font-medium w-14">Poz.</th>
                  <th className="py-3 px-3 font-medium">Państwo</th>
                  <th className="py-3 px-3 font-medium">Region</th>
                  <th className="py-3 px-3 font-medium text-right">PKB</th>
                  <th className="py-3 px-3 font-medium text-right">Armia</th>
                  <th className="py-3 px-3 font-medium text-right">Głowice</th>
                  <th className="py-3 px-3 font-medium text-right">Ludność</th>
                  <th className="py-3 pl-3 pr-4 font-medium text-right">Potęga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A263C]">
                {rows.slice(0, 40).map((r, idx) => (
                  <tr
                    key={r.id}
                    className={`transition-colors ${
                      r.isPlayer ? 'bg-[#D4A04A]/12' : 'hover:bg-[#142035]'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono font-semibold text-slate-300">
                      {idx < 3 ? <span className="text-[#D4A04A]">#{idx + 1}</span> : `#${idx + 1}`}
                    </td>
                    <td className="px-3">
                      <button
                        type="button"
                        onClick={() => onSelectCountry(r.id)}
                        className="flex items-center gap-2 font-medium text-slate-100 hover:text-[#D4A04A]"
                      >
                        <span className="text-base leading-none">{r.flag}</span>
                        <span>{r.name}</span>
                        {r.isPlayer && <span className="text-[11px] font-semibold text-[#D4A04A]">(Ty)</span>}
                      </button>
                    </td>
                    <td className="px-3 text-slate-400">{r.region}</td>
                    <td className="px-3 text-right font-mono text-slate-200">{formatMoney(r.gdp)}</td>
                    <td className="px-3 text-right font-mono text-slate-200">{r.military}</td>
                    <td className="px-3 text-right font-mono text-amber-300">{r.nukes}</td>
                    <td className="px-3 text-right font-mono text-slate-300">{formatPopulation(r.population)}</td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono font-semibold text-white">
                      {r.powerScore.toLocaleString('pl-PL')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
