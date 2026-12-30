import React, { useEffect, useState } from 'react';
import { Award, TrendingDown, Vote } from 'lucide-react';
import type { ElectionResult } from '../types/game';

interface ElectionModalProps {
  election: ElectionResult;
  presidentName: string;
  countryName: string;
  countryFlag: string;
  onContinue: () => void;
}

export const ElectionModal: React.FC<ElectionModalProps> = ({
  election,
  presidentName,
  countryName,
  countryFlag,
  onContinue,
}) => {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setRevealed(true), 220);
    return () => window.clearTimeout(t);
  }, []);

  const playerBar = revealed ? election.playerVotePct : 50;
  const oppBar = revealed ? election.opponentVotePct : 50;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070D]/85 p-4 backdrop-blur-md">
      <div className="atlas-panel animate-modal-in w-full max-w-xl overflow-hidden rounded-xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8A94E]/18 bg-[#080D16] px-6 py-3 text-xs">
          <span className="flex items-center gap-2 font-medium text-[#D4A04A]">
            <Vote className="h-3.5 w-3.5" />
            Wieczór wyborczy · Wybory prezydenckie {election.year}
          </span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            Frekwencja: {election.turnoutPct.toFixed(1).replace('.', ',')}%
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3">
            <span className="text-3xl leading-none">{countryFlag}</span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                {election.won ? 'Reelekcja! Zwycięstwo w wyborach' : 'Porażka wyborcza'}
              </h2>
              <p className="text-xs text-slate-400">
                {countryName} · Koniec {election.termNumber}. kadencji
              </p>
            </div>
          </div>

          {/* Animated vote split */}
          <div className="mt-6 rounded-lg border border-[#24344F] bg-[#131F35] p-4">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">Urzędujący prezydent</div>
                <div className="truncate text-sm font-semibold text-white">{presidentName}</div>
                <div
                  className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                    election.won ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {election.playerVotePct.toFixed(1).replace('.', ',')}%
                </div>
              </div>
              <div className="min-w-0 text-right">
                <div className="text-[11px] text-slate-400">Kandydat opozycji</div>
                <div className="truncate text-sm font-semibold text-slate-200">
                  {election.opponentName}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-slate-300 tabular-nums">
                  {election.opponentVotePct.toFixed(1).replace('.', ',')}%
                </div>
              </div>
            </div>

            <div className="relative mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-[#1C2A42]">
              <div
                className={`h-full transition-all duration-1000 ease-out ${
                  election.won ? 'bg-emerald-500' : 'bg-[#D4A04A]'
                }`}
                style={{ width: `${playerBar}%` }}
              />
              <div
                className="h-full bg-slate-500 transition-all duration-1000 ease-out"
                style={{ width: `${oppBar}%` }}
              />
              <div
                className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/75"
                aria-hidden="true"
              />
            </div>
            <div className="mt-1.5 text-center text-[11px] text-slate-400">
              Próg zwycięstwa: 50% głosów
            </div>
          </div>

          {/* Factor breakdown */}
          <div className="mt-4 space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Co zdecydowało o wyniku:</div>
            <div className="divide-y divide-[#1E2B42] rounded-lg border border-[#223048] bg-[#0B1424]/70">
              {election.breakdown.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-3.5 py-2 text-xs"
                >
                  <span className="text-slate-300">{item.label}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      item.delta >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {item.delta > 0 ? `+${item.delta}` : item.delta} pkt
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className={`mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
              election.won
                ? 'bg-[#D4A04A] text-[#0B1220] hover:bg-[#E0AF5E]'
                : 'bg-[#1D2B42] text-white hover:bg-[#273A58]'
            }`}
          >
            {election.won ? (
              <>
                <Award className="h-4 w-4" />
                Rozpocznij {election.termNumber + 1}. kadencję (+10% poparcia)
              </>
            ) : (
              <>
                <TrendingDown className="h-4 w-4" />
                Zobacz podsumowanie kadencji
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
