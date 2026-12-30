import React, { useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import type { GameState, SaveMeta } from '../../types/game';
import { deleteNamedSlot, listSaves, loadNamedSlot, saveNamedSlot } from '../../game/engine';
import { formatMoney } from '../../utils/format';

interface LogPanelProps {
  state: GameState;
  onLoadSave: (loaded: GameState) => void;
  onNotify: (msg: string) => void;
}

const CAT_LABELS: Record<GameState['log'][number]['category'], { label: string; color: string }> = {
  system: { label: 'Kancelaria', color: 'text-slate-300' },
  economy: { label: 'Gospodarka', color: 'text-emerald-400' },
  diplomacy: { label: 'Dyplomacja', color: 'text-sky-400' },
  military: { label: 'Wojsko', color: 'text-red-400' },
  event: { label: 'Wydarzenie', color: 'text-[#D4A04A]' },
  un: { label: 'ONZ', color: 'text-indigo-300' },
};

export const LogPanel: React.FC<LogPanelProps> = ({ state, onLoadSave, onNotify }) => {
  const [saves, setSaves] = useState<SaveMeta[]>(() => listSaves());

  const handleSave = (slotId: string) => {
    saveNamedSlot(state, slotId);
    setSaves(listSaves());
    onNotify('Zapisano stan gry w przeglądarce.');
  };

  const handleLoad = (slotId: string) => {
    const loaded = loadNamedSlot(slotId);
    if (loaded) {
      onLoadSave(loaded);
      onNotify('Wczytano zapisaną kampanię.');
    }
  };

  const handleDelete = (slotId: string) => {
    deleteNamedSlot(slotId);
    setSaves(listSaves());
  };

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] px-6 py-6 animate-view-in">
      <div className="mx-auto max-w-6xl grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chronicle */}
        <div className="atlas-panel lg:col-span-2 rounded-xl p-5">
          <div className="mb-4 border-b border-[#D8A94E]/15 pb-3">
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Kronika prezydentury</p>
            <h1 className="font-display text-xl font-bold text-[#F6F2E9]">Dziennik decyzji i wydarzeń</h1>
          </div>

          <div className="divide-y divide-[#1A263C] text-xs">
            {state.log.map((entry) => {
              const cat = CAT_LABELS[entry.category];
              return (
                <div key={entry.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-24 shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {entry.dateLabel}
                  </span>
                  <span className={`w-24 shrink-0 font-medium ${cat.color}`}>{cat.label}</span>
                  <span className="flex-1 text-slate-200">{entry.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Local Saves */}
        <div className="atlas-panel rounded-xl p-5 space-y-4 h-fit">
          <div className="border-b border-[#1E2B42] pb-3">
            <h2 className="font-display text-base font-semibold text-white">Zapisy gry</h2>
            <p className="mt-0.5 text-xs text-slate-400">Automatyczny zapis wykonuje się po każdej turze.</p>
          </div>

          <button
            type="button"
            onClick={() => handleSave(`slot-${Date.now()}`)}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D4A04A] px-3 py-2.5 text-xs font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E]"
          >
            <Save className="h-4 w-4" />
            <span>Utwórz nowy zapis</span>
          </button>

          <div className="space-y-2">
            {saves.length === 0 && (
              <p className="py-4 text-center text-xs text-slate-400">
                Brak ręcznych zapisów.
              </p>
            )}
            {saves.map((s) => (
              <div
                key={s.slotId}
                className="flex items-center justify-between gap-2 rounded-md border border-[#1E2B42] bg-[#0D1626] p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-100">
                    {s.flag} {s.countryName} · {s.dateLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatMoney(s.treasury)} · Tura {s.turn}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleLoad(s.slotId)}
                    className="rounded bg-[#1B2942] px-2.5 py-1.5 text-[11px] font-medium text-slate-100 hover:bg-[#263856]"
                  >
                    Wczytaj
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s.slotId)}
                    aria-label="Usuń zapis"
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-[#1B2942] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
