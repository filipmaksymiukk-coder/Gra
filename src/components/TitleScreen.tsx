import React, { useMemo, useState } from 'react';
import { ChevronRight, Play, Search } from 'lucide-react';
import { COUNTRIES_DATA } from '../data/countries';
import { FEATURED_COUNTRY_IDS } from '../data/gameContent';
import type { Difficulty, GameState } from '../types/game';
import { formatDatePL, formatMoney, formatPopulation } from '../utils/format';

interface TitleScreenProps {
  autosave: GameState | null;
  onStartNew: (countryId: string, presidentName: string, difficulty: Difficulty) => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  autosave,
  onStartNew,
  onContinue,
}) => {
  const [selectedId, setSelectedId] = useState<string>('616'); // Polska default
  const [presidentName, setPresidentName] = useState<string>('Jan Nowak');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [search, setSearch] = useState<string>('');
  const [showAll, setShowAll] = useState<boolean>(false);

  const selected = useMemo(
    () => COUNTRIES_DATA.find((c) => c.id === selectedId) ?? COUNTRIES_DATA[0],
    [selectedId]
  );

  const featured = useMemo(
    () =>
      FEATURED_COUNTRY_IDS.map((id) => COUNTRIES_DATA.find((c) => c.id === id)).filter(
        (x): x is NonNullable<typeof x> => Boolean(x)
      ),
    []
  );

  const filteredAll = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...COUNTRIES_DATA]
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'pl'));
  }, [search]);

  const savedCountry = autosave ? autosave.countries[autosave.playerCountryId] : null;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#06090F]">
      {/* Cinematic Presidential Situation Room hero backdrop with gentle drift */}
      <img
        src="/src/assets/images/title_palace_hero_1798579018748.jpg"
        alt="Prezydencka sala dowodzenia z podświetlaną mapą świata"
        referrerPolicy="no-referrer"
        className="animate-hero-drift pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06090F]/82 via-[#06090F]/48 to-[#06090F]/94" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06090F]/85 via-[#06090F]/30 to-[#06090F]/72" />
      <div className="pointer-events-none absolute inset-0 atlas-vignette" />

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-8 overflow-y-auto max-h-full lg:flex-row lg:items-stretch">
        {/* Left: Hero Branding & Start */}
        <div className="flex flex-1 flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[#E5B85C] uppercase">
              Strategia geopolityczna
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-wide atlas-gold-text sm:text-5xl [text-wrap:balance] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              Wiek Nowoczesności
            </h1>
            <p className="mt-1.5 font-display text-lg font-semibold tracking-[0.08em] text-[#E7E2D8]">
              Symulator Prezydenta
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
              Objęcie urzędu w jednym ze 176 państw świata. Ustalaj podatki, rozbudowuj ministerstwa, prowadź dyplomację i głosowania w ONZ, rozwijaj armię i zmieniaj granice na prawdziwej mapie.
            </p>
          </div>

          {/* Selected country summary & CTA */}
          <div className="atlas-panel space-y-4 rounded-xl p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#1E2B42] pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-3xl leading-none">{selected.flag}</span>
                <div className="min-w-0">
                  <div className="truncate font-display text-lg font-semibold text-white">
                    {selected.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {selected.capital} · {selected.region}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-xs text-slate-200 tabular-nums">
                <div>PKB: {formatMoney(selected.gdp)}</div>
                <div className="text-slate-400">Armia: {selected.militaryPower} · {formatPopulation(selected.population)}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="president-name" className="block text-[11px] font-medium text-slate-400">
                  Imię i nazwisko prezydenta
                </label>
                <input
                  id="president-name"
                  type="text"
                  value={presidentName}
                  maxLength={32}
                  onChange={(e) => setPresidentName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#2B3D5B] bg-[#09111E] px-3 py-2 text-sm text-white focus:border-[#D4A04A]"
                />
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-400">Poziom trudności</span>
                <div className="mt-1 grid grid-cols-3 gap-1 rounded-md border border-[#2B3D5B] bg-[#09111E] p-0.5">
                  {(
                    [
                      { id: 'easy', label: 'Łatwy' },
                      { id: 'normal', label: 'Normalny' },
                      { id: 'hard', label: 'Trudny' },
                    ] as { id: Difficulty; label: string }[]
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                        difficulty === d.id
                          ? 'bg-[#D4A04A] text-[#0B1220]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartNew(selected.id, presidentName, difficulty)}
                className="atlas-btn-gold inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Rozpocznij grę</span>
              </button>

              {autosave && savedCountry && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D8A94E]/30 bg-[#121A28]/90 px-4 py-3 text-sm font-medium text-[#F2EFE8] transition-colors hover:border-[#D8A94E]/60 hover:bg-[#192438]"
                >
                  <span>
                    Kontynuuj ({savedCountry.flag} {formatDatePL(autosave.year, autosave.month, true)})
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Nation Picker */}
        <div className="atlas-panel flex w-full flex-col rounded-xl p-5 backdrop-blur-xl lg:w-[400px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1E2B42]">
            <h2 className="font-display text-sm font-semibold text-white">
              {showAll ? `Wszystkie państwa (${COUNTRIES_DATA.length})` : 'Popularne państwa'}
            </h2>
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="text-xs font-medium text-[#D4A04A] hover:text-amber-300"
            >
              {showAll ? 'Pokaż polecane' : 'Pokaż wszystkie 176'}
            </button>
          </div>

          {showAll && (
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Szukaj państwa..."
                className="w-full rounded-md border border-[#2B3D5B] bg-[#09111E] py-2 pr-3 pl-8 text-xs text-white placeholder:text-slate-500"
              />
            </div>
          )}

          <div className="mt-3 grid max-h-[340px] flex-1 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
            {(showAll ? filteredAll : featured).map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#D4A04A] bg-[#D4A04A]/15 text-white'
                      : 'border-transparent bg-[#131F35]/70 text-slate-200 hover:border-[#2C3E5C] hover:bg-[#182640]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-lg leading-none">{c.flag}</span>
                    <span className="truncate text-xs font-medium">{c.name}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatMoney(c.gdp)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
