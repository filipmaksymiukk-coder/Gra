import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { GameState, Region } from '../../types/game';
import { formatMoney, getRelationLabel } from '../../utils/format';

interface DiplomacyPanelProps {
  state: GameState;
  onSelectCountry: (id: string) => void;
  onQuickAction: (
    targetId: string,
    action: 'embassy' | 'improve' | 'trade' | 'alliance'
  ) => void;
}

const REGIONS: ('Wszystkie' | Region)[] = [
  'Wszystkie',
  'Europa',
  'Ameryka Północna',
  'Ameryka Południowa',
  'Azja',
  'Bliski Wschód',
  'Afryka',
  'Oceania',
];

export const DiplomacyPanel: React.FC<DiplomacyPanelProps> = ({
  state,
  onSelectCountry,
  onQuickAction,
}) => {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'Wszystkie' | Region>('Wszystkie');
  const [filterMode, setFilterMode] = useState<'all' | 'allies' | 'trade' | 'enemies' | 'embassy'>('all');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(state.countries)
      .filter((c) => c.ownerId === c.id && c.id !== state.playerCountryId)
      .filter((c) => (region === 'Wszystkie' ? true : c.region === region))
      .filter((c) => {
        if (filterMode === 'allies') return c.treaties.includes('alliance');
        if (filterMode === 'trade') return c.treaties.includes('trade');
        if (filterMode === 'embassy') return c.hasEmbassy;
        if (filterMode === 'enemies') return c.atWarWithPlayer || c.relation <= -25 || c.sanctionedByPlayer;
        return true;
      })
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q))
      .sort((a, b) => b.gdp - a.gdp);
  }, [state.countries, state.playerCountryId, query, region, filterMode]);

  const embassyCount = Object.values(state.countries).filter((c) => c.ownerId === c.id && c.hasEmbassy).length;
  const allyCount = Object.values(state.countries).filter((c) => c.ownerId === c.id && c.treaties.includes('alliance')).length;
  const tradeCount = Object.values(state.countries).filter((c) => c.ownerId === c.id && c.treaties.includes('trade')).length;

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Cinematic UN Summit Hall Banner */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/diplomacy_un_banner_1798579019963.jpg"
          alt="Sala zgromadzenia ogólnego narodów"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/62 to-[#070B12]/22" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Ministerstwo Spraw Zagranicznych</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Dyplomacja i relacje światowe
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
            <div><span className="text-slate-300">Wpływy: </span><span className="font-mono font-semibold text-[#E5B85C]">{Math.floor(state.diplomaticInfluence)} pkt</span></div>
            <div><span className="text-slate-300">Ambasady: </span><span className="font-mono font-semibold text-white">{embassyCount}</span></div>
            <div><span className="text-slate-300">Handel: </span><span className="font-mono font-semibold text-sky-400">{tradeCount}</span></div>
            <div><span className="text-slate-300">Sojusze: </span><span className="font-mono font-semibold text-emerald-400">{allyCount}</span></div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Szukaj państwa lub stolicy..."
                className="w-60 rounded-md border border-[#24324A] bg-[#101A2C] py-2 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#D4A04A]"
              />
            </div>

            <select
              value={region}
              onChange={(e) => setRegion(e.target.value as 'Wszystkie' | Region)}
              className="rounded-md border border-[#24324A] bg-[#101A2C] px-3 py-2 text-xs text-slate-200"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#223048] bg-[#101A2C] p-1">
            {(
              [
                { id: 'all', label: 'Wszystkie' },
                { id: 'embassy', label: 'Ambasady' },
                { id: 'trade', label: 'Handel' },
                { id: 'allies', label: 'Sojusze' },
                { id: 'enemies', label: 'Napięte' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterMode === f.id
                    ? 'bg-[#D4A04A] text-[#0B1220]'
                    : 'text-slate-300 hover:bg-[#1B2942] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Directory Table */}
        <div className="rounded-lg border border-[#223048] bg-[#101A2C]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#223048] text-slate-400">
                  <th className="py-3 pl-4 pr-3 font-medium">Państwo</th>
                  <th className="py-3 px-3 font-medium">Region</th>
                  <th className="py-3 px-3 font-medium text-right">PKB</th>
                  <th className="py-3 px-3 font-medium text-right">Armia</th>
                  <th className="py-3 px-3 font-medium text-right">Relacje</th>
                  <th className="py-3 px-3 font-medium">Traktaty</th>
                  <th className="py-3 pl-3 pr-4 font-medium text-right">Szybkie akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A263C]">
                {list.slice(0, 65).map((c) => {
                  const rel = getRelationLabel(c.relation);
                  return (
                    <tr key={c.id} className="hover:bg-[#142035]">
                      <td className="py-2.5 pl-4 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectCountry(c.id)}
                          className="flex items-center gap-2 text-left font-medium text-slate-100 hover:text-[#D4A04A]"
                        >
                          <span className="text-base leading-none">{c.flag}</span>
                          <span>{c.name}</span>
                        </button>
                      </td>
                      <td className="px-3 text-slate-400">{c.region}</td>
                      <td className="px-3 text-right font-mono text-slate-200">{formatMoney(c.gdp)}</td>
                      <td className="px-3 text-right font-mono text-slate-200">{c.militaryPower}</td>
                      <td className={`px-3 text-right font-medium ${c.atWarWithPlayer ? 'text-red-400' : rel.colorClass}`}>
                        {c.atWarWithPlayer ? 'Wojna' : `${rel.label} (${c.relation})`}
                      </td>
                      <td className="px-3 text-slate-400">
                        {c.treaties.length === 0
                          ? '—'
                          : c.treaties
                              .map((t) =>
                                t === 'embassy'
                                  ? 'Emb'
                                  : t === 'non_aggression'
                                  ? 'Pakt'
                                  : t === 'trade'
                                  ? 'Handel'
                                  : t === 'free_trade'
                                  ? 'W. Handel'
                                  : t === 'research_pact'
                                  ? 'Nauka'
                                  : 'Sojusz'
                              )
                              .join(' · ')}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!c.atWarWithPlayer && !c.hasEmbassy && (
                            <button
                              type="button"
                              disabled={state.economy.treasury < 3.5}
                              onClick={() => onQuickAction(c.id, 'embassy')}
                              className="rounded border border-[#2E415E] px-2 py-1 text-[11px] text-slate-200 hover:bg-[#1D2B42] disabled:opacity-40"
                            >
                              Ambasada
                            </button>
                          )}
                          {!c.atWarWithPlayer && (
                            <button
                              type="button"
                              disabled={state.diplomaticInfluence < 8}
                              onClick={() => onQuickAction(c.id, 'improve')}
                              className="rounded border border-[#2E415E] px-2 py-1 text-[11px] text-slate-200 hover:bg-[#1D2B42] disabled:opacity-40"
                            >
                              +Relacje
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectCountry(c.id)}
                            className="rounded bg-[#1B2942] px-2.5 py-1 text-[11px] font-medium text-[#D4A04A] hover:bg-[#263856]"
                          >
                            Szczegóły
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {list.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Nie znaleziono państw pasujących do wyszukiwania.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {list.length > 65 && (
            <div className="border-t border-[#1E2B42] px-4 py-2.5 text-center text-[11px] text-slate-400">
              Wyświetlono 65 z {list.length} państw. Użyj wyszukiwarki lub filtrów regionu, aby zawęzić listę.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
