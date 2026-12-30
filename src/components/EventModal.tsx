import React from 'react';
import { ADVISORS, CHAPTERS } from '../data/storyContent';
import type { GameEvent, GameEventChoice } from '../types/game';

interface EventModalProps {
  event: GameEvent;
  onChoose: (choice: GameEventChoice) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onChoose }) => {
  const advisor = event.advisorId ? ADVISORS[event.advisorId] : null;
  const chapter = event.chapter ? CHAPTERS.find((c) => c.id === event.chapter) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070D]/82 p-4 backdrop-blur-md">
      <div className="atlas-panel animate-modal-in w-full max-w-2xl rounded-xl overflow-hidden">
        {/* Top chapter / category bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8A94E]/18 bg-[#080D16] px-6 py-3 text-xs">
          <span className="font-medium text-[#D4A04A]">
            {event.isStoryEvent && chapter
              ? `Fabuła główna · Akt ${chapter.roman}: ${chapter.title}`
              : `Decyzja prezydencka · ${event.category}`}
          </span>
          {event.isStoryEvent && (
            <span className="text-[11px] text-slate-400">
              Wpływa na dalsze rozdziały kadencji
            </span>
          )}
        </div>

        <div className="p-6">
          <h2 className="font-display text-2xl font-semibold text-white">
            {event.title}
          </h2>

          {/* Advisor dialogue block */}
          {advisor && event.advisorQuote && (
            <div className="mt-4 flex items-start gap-3.5 rounded-lg border border-[#24344F] bg-[#131F35] p-4">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-[#0B1220]"
                style={{ backgroundColor: advisor.accentColor }}
                aria-hidden="true"
              >
                {advisor.initials}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-semibold text-slate-100">{advisor.name}</span>
                  <span className="text-[11px] text-slate-400">{advisor.role}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed italic text-slate-300">
                  {event.advisorQuote}
                </p>
              </div>
            </div>
          )}

          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            {event.description}
          </p>

          <div className="mt-5 space-y-2.5">
            {event.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChoose(c)}
                className="group w-full rounded-lg border border-[#263652] bg-[#142035] px-4 py-3.5 text-left transition-colors hover:border-[#D4A04A] hover:bg-[#1B2B46]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100 group-hover:text-white">
                    {c.label}
                  </span>
                  {c.scheduleEventId && (
                    <span className="text-[11px] font-medium text-[#D4A04A]">
                      Odblokuje ciąg dalszy
                    </span>
                  )}
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  {c.effectSummary}
                </div>
                {c.consequenceNote && (
                  <div className="mt-1.5 text-[11px] text-slate-300/85">
                    {c.consequenceNote}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
