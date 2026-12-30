import React from 'react';
import { RotateCcw, Trophy, AlertTriangle } from 'lucide-react';
import { computeLegacyEpilogue } from '../data/storyContent';
import type { GameState } from '../types/game';
import { getPlayerTerritoryCount, getPlayerTotalGdp } from '../game/engine';
import { formatDatePL, formatMoney } from '../utils/format';

interface EndScreenProps {
  state: GameState;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

export const EndScreen: React.FC<EndScreenProps> = ({ state, onRestart, onReturnToMenu }) => {
  const result = state.gameOver;
  if (!result) return null;
  const player = state.countries[state.playerCountryId];
  const legacy = computeLegacyEpilogue(state);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A14]/84 p-4 backdrop-blur-sm">
      <div className="animate-modal-in w-full max-w-xl rounded-xl border border-[#314463] bg-[#0F192B] p-7 text-center shadow-2xl">
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${result.victory ? 'bg-[#D4A04A]/20 text-[#D4A04A]' : 'bg-red-900/35 text-red-400'}`}>
          {result.victory ? <Trophy className="h-7 w-7" /> : <AlertTriangle className="h-7 w-7" />}
        </div>

        <p className="mt-4 text-xs font-medium text-[#D4A04A]">
          Tytuł historyczny: {legacy.title}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">
          {result.reasonTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {result.reasonText}
        </p>

        <div className="mt-4 rounded-lg border border-[#22324D] bg-[#0B1424] p-4 text-xs leading-relaxed italic text-slate-300">
          {legacy.epilogue}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#1F2D46] py-4 text-xs tabular-nums">
          <div>
            <div className="text-slate-400">Państwo</div>
            <div className="mt-0.5 font-semibold text-white">{player.flag} {player.name}</div>
          </div>
          <div>
            <div className="text-slate-400">Data zakończenia</div>
            <div className="mt-0.5 font-mono text-white">{formatDatePL(state.year, state.month)}</div>
          </div>
          <div>
            <div className="text-slate-400">PKB całkowite</div>
            <div className="mt-0.5 font-mono text-white">{formatMoney(getPlayerTotalGdp(state))}</div>
          </div>
          <div>
            <div className="text-slate-400">Terytoria / Wygrane wojny</div>
            <div className="mt-0.5 font-mono text-white">
              {getPlayerTerritoryCount(state)} / {state.stats.warsWon}
            </div>
          </div>
          <div className="col-span-2 pt-1">
            <div className="text-slate-400">Wynik końcowy</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-[#D4A04A]">{result.score.toLocaleString('pl-PL')} pkt</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 rounded-md bg-[#D4A04A] px-5 py-2.5 text-sm font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Zagraj ponownie</span>
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="rounded-md border border-[#304260] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#19263C]"
          >
            Wybór państwa
          </button>
        </div>
      </div>
    </div>
  );
};
