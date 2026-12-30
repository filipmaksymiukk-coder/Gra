import React from 'react';
import { Award, BookOpen, Check, Clock, MessageSquare, Sparkles } from 'lucide-react';
import { ADVISORS, CHAPTERS, computeLegacyEpilogue, STORY_MISSIONS } from '../../data/storyContent';
import type { AdvisorId, GameState } from '../../types/game';

interface StoryPanelProps {
  state: GameState;
  onTriggerBriefing: () => void;
  onClaimMission: (missionId: string) => void;
}

export const StoryPanel: React.FC<StoryPanelProps> = ({ state, onTriggerBriefing, onClaimMission }) => {
  const chapterId = state.storyChapter ?? 1;
  const currentChapter = CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
  const history = state.storyHistory ?? [];
  const scheduled = state.scheduledEvents ?? [];
  const claimed = state.claimedMissions ?? [];
  const traits = state.storyTraits ?? { reform: 0, iron: 0, diplomacy: 0, science: 0 };
  const legacy = computeLegacyEpilogue(state);
  const advisorList = Object.values(ADVISORS);

  const traitItems = [
    { label: 'Gospodarka i reformy', value: traits.reform, color: 'bg-emerald-500' },
    { label: 'Twarda ręka i armia', value: traits.iron, color: 'bg-red-500' },
    { label: 'Dyplomacja i pokój', value: traits.diplomacy, color: 'bg-sky-500' },
    { label: 'Nauka i innowacje', value: traits.science, color: 'bg-indigo-400' },
  ];
  const maxTrait = Math.max(4, ...traitItems.map((t) => t.value));

  const readyCount = STORY_MISSIONS.filter((m) => {
    if (claimed.includes(m.id)) return false;
    const p = m.progress(state);
    return p.current >= p.target;
  }).length;

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Cinematic Executive Office Banner */}
      <div className="relative h-44 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-52">
        <img
          src="/src/assets/images/story_oval_banner_1798579020552.jpg"
          alt="Gabinet prezydenta nocą podczas deszczu"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/60 to-[#070B12]/18" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Kampania i misje prezydenckie</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Akt {currentChapter.roman}: {currentChapter.title}
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-slate-300">
              {currentChapter.subtitle}
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(state.activeEvent)}
            onClick={onTriggerBriefing}
            className="atlas-btn-gold inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-xs font-bold disabled:opacity-45"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Zwołaj naradę fabularną</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* WN2-style Presidential Mission Book */}
        <section className="rounded-lg border border-[#D8A94E]/30 bg-[#0D1626] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2B42] pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#F0C870]" />
              <h2 className="font-display text-base font-semibold text-white">
                Księga Misji Prezydenta
              </h2>
            </div>
            <div className="font-mono text-xs text-slate-300 tabular-nums">
              Ukończono: <span className="text-emerald-400">{claimed.length}</span> / {STORY_MISSIONS.length}
              {readyCount > 0 && (
                <span className="ml-2 font-semibold text-[#F4CD78]">· {readyCount} do odbioru</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {STORY_MISSIONS.map((m) => {
              const isClaimed = claimed.includes(m.id);
              const prog = m.progress(state);
              const isDone = prog.current >= prog.target;
              const pct = Math.max(0, Math.min(100, (prog.current / Math.max(1, prog.target)) * 100));

              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-lg border p-3.5 transition-all ${
                    isClaimed
                      ? 'border-emerald-900/50 bg-emerald-950/12 opacity-75'
                      : isDone
                      ? 'border-[#E5B85C]/80 bg-[#D8A94E]/12 shadow-[0_0_20px_-8px_rgba(229,184,92,0.55)]'
                      : 'border-[#1E2B42] bg-[#0B1220]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>AKT {['I', 'II', 'III', 'IV'][m.chapter - 1] ?? m.chapter}</span>
                      <span className="tabular-nums">
                        {Math.min(prog.current, prog.target)} / {prog.target}
                      </span>
                    </div>
                    <h3 className="mt-1 text-xs font-semibold text-slate-100">{m.title}</h3>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{m.description}</p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1B283E]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isClaimed || isDone ? 'bg-[#E5B85C]' : 'bg-sky-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[10px] text-[#E8BC61]">{m.rewardLabel}</span>
                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        Odebrano
                      </span>
                    ) : isDone ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m.id)}
                        className="atlas-btn-gold rounded-md px-2.5 py-1 text-[11px] font-bold"
                      >
                        Odbierz
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500">W toku</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chapters Progress Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CHAPTERS.map((ch) => {
            const isCurrent = ch.id === chapterId;
            const isDone = ch.id < chapterId;
            return (
              <div
                key={ch.id}
                className={`rounded-lg border p-4 transition-colors ${
                  isCurrent
                    ? 'border-[#D4A04A] bg-[#D4A04A]/10'
                    : isDone
                    ? 'border-emerald-800/60 bg-emerald-950/15'
                    : 'border-[#1E2B42] bg-[#0D1626] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={isCurrent ? 'text-[#D4A04A]' : isDone ? 'text-emerald-400' : 'text-slate-400'}>
                    AKT {ch.roman}
                  </span>
                  <span className="text-slate-400">
                    {isDone ? 'Zakończony' : isCurrent ? 'Trwa' : `Od ${ch.startTurn} mies.`}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-sm font-semibold text-white">{ch.title}</h2>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{ch.subtitle}</p>
              </div>
            );
          })}
        </div>

        {/* Profile & Advisors */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Leader Legacy Profile */}
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#1D2A42] pb-2.5">
              <Sparkles className="h-4 w-4 text-[#D4A04A]" />
              <h2 className="font-display text-base font-semibold text-white">Profil przywódcy</h2>
            </div>

            <div>
              <div className="text-[11px] text-slate-400">Przewidywany tytuł w historii</div>
              <div className="mt-0.5 font-display text-lg font-semibold text-[#D4A04A]">
                {legacy.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {legacy.epilogue}
              </p>
            </div>

            <div className="space-y-3 border-t border-[#1D2A42] pt-3">
              {traitItems.map((t) => (
                <div key={t.label} className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="text-slate-300">{t.label}</span>
                    <span className="font-mono text-slate-200">{t.value}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2A42]">
                    <div
                      className={`h-full transition-all duration-300 ${t.color}`}
                      style={{ width: `${Math.min(100, (t.value / maxTrait) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cabinet Advisors */}
          <div className="lg:col-span-2 rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
            <div className="border-b border-[#1D2A42] pb-2.5">
              <h2 className="font-display text-base font-semibold text-white">Gabinet i doradcy</h2>
              <p className="text-xs text-slate-400">
                Każdy członek rządu wprowadza własne kryzysy, okazje i wątki fabularne.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {advisorList.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-md border border-[#1E2B42] bg-[#0D1626] p-3"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-[#0B1220]"
                    style={{ backgroundColor: a.accentColor }}
                  >
                    {a.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-100">{a.name}</div>
                    <div className="truncate text-[11px] text-slate-400">{a.role}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Active / Pending follow-up storylines */}
            {scheduled.length > 0 && (
              <div className="border-t border-[#1D2A42] pt-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber-300">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Oczekujące następstwa Twoich decyzji ({scheduled.length})</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {scheduled.map((s) => (
                    <div
                      key={s.eventId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#0D1626] px-3 py-2 text-slate-300"
                    >
                      <span>Wątek po: {s.originTitle}</span>
                      <span className="font-mono text-[11px] text-[#D4A04A] tabular-nums">
                        za {Math.max(1, s.triggerTurn - state.turn)} mies.
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Story Decision Timeline */}
        <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2A42] pb-2.5">
            <BookOpen className="h-4 w-4 text-[#D4A04A]" />
            <h2 className="font-display text-base font-semibold text-white">
              Oś czasu kluczowych decyzji ({history.length})
            </h2>
          </div>

          {history.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Nie podjęto jeszcze żadnej kluczowej decyzji fabularnej. Kliknij „Zwołaj naradę fabularną” lub przewiń do następnego miesiąca, aby rozpocząć Akt I.
            </div>
          ) : (
            <div className="divide-y divide-[#1A263C]">
              {history.map((item, idx) => {
                const adv = item.advisorId ? ADVISORS[item.advisorId as AdvisorId] : null;
                return (
                  <div key={`${item.eventId}-${idx}`} className="py-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-100">{item.eventTitle}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        Akt {item.chapter} · {item.dateLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#D4A04A]">
                      Decyzja: „{item.choiceLabel}”
                    </div>
                    <p className="text-xs text-slate-400">
                      {item.consequenceNote}
                      {adv && ` — Doradca: ${adv.name}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
