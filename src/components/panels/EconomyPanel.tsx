import React from 'react';
import { Factory, Landmark, Swords } from 'lucide-react';
import { RESOURCES, UNITS } from '../../data/gameContent';
import type { GameState, ResourceId, UnitType } from '../../types/game';
import {
  computeMonthlyFinances,
  getFactoryCost,
  getPlayerTotalGdp,
  getUnitBatchCost,
} from '../../game/engine';
import { formatInt, formatMoney, formatPercent } from '../../utils/format';

interface EconomyPanelProps {
  state: GameState;
  onUpdatePolicy: (patch: Partial<Pick<GameState['economy'], 'taxRate' | 'socialSpending' | 'militaryBudget' | 'researchBudget'>>) => void;
  onBuildFactory: (id: ResourceId) => void;
  onTrade: (id: ResourceId, amount: number, mode: 'buy' | 'sell') => void;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (amount: number) => void;
  onSellArms: (unitType: UnitType, mult: number) => void;
}

function PriceSparkline({ values, base }: { values: number[]; base: number }) {
  const arr = values.length >= 2 ? values : [base, base];
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const range = Math.max(0.01, max - min);
  const last = arr[arr.length - 1];
  const first = arr[0];
  const stroke = last >= first ? '#34D399' : '#F87171';
  const pts = arr
    .map((v, i) => {
      const x = (i / Math.max(1, arr.length - 1)) * 56;
      const y = 18 - ((v - min) / range) * 14;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 56 22" className="inline-block h-5 w-14 align-middle">
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AreaChart({
  values,
  color,
  id,
}: {
  values: number[];
  color: string;
  id: string;
}) {
  if (values.length < 2) {
    return (
      <div className="flex h-16 w-full items-center justify-center rounded bg-[#0D1626] text-[11px] text-slate-500">
        Przewiń kolejną turę, aby zobaczyć wykres
      </div>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(0.01, max - min);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 88 - ((v - min) / range) * 72;
    return [x, y] as const;
  });
  const line = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `0,100 ${line} 100,100`;
  const [lastX, lastY] = pts[pts.length - 1];

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-16 w-full overflow-visible">
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.38" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#grad-${id})`} />
      <polyline fill="none" stroke={color} strokeWidth={2.2} vectorEffect="non-scaling-stroke" points={line} />
      <circle cx={lastX} cy={lastY} r={2.2} fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export const EconomyPanel: React.FC<EconomyPanelProps> = ({
  state,
  onUpdatePolicy,
  onBuildFactory,
  onTrade,
  onTakeLoan,
  onRepayLoan,
  onSellArms,
}) => {
  const fin = computeMonthlyFinances(state);
  const totalGdp = getPlayerTotalGdp(state);
  const debtRatio = (state.economy.debt / Math.max(1, totalGdp)) * 100;

  return (
    <div className="h-full overflow-y-auto bg-[#070B12] animate-view-in">
      {/* Cinematic Central Bank Banner */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[#D8A94E]/20 sm:h-48">
        <img
          src="/src/assets/images/economy_treasury_banner_1798579019427.jpg"
          alt="Bank centralny i dzielnica finansowa o zmierzchu"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/65 to-[#070B12]/25" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E5B85C]">Skarb Państwa i Bank Centralny</p>
            <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F6F2E9] sm:text-3xl">
              Gospodarka, podatki i surowce
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
            <div>
              <div className="text-slate-300">PKB całkowite</div>
              <div className="font-mono text-base font-semibold text-white">{formatMoney(totalGdp)}</div>
            </div>
            <div>
              <div className="text-slate-300">Wzrost roczny</div>
              <div className={`font-mono text-base font-semibold ${state.economy.gdpGrowthAnnual >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {formatPercent(state.economy.gdpGrowthAnnual, true)}
              </div>
            </div>
            <div>
              <div className="text-slate-300">Inflacja</div>
              <div className={`font-mono text-base font-semibold ${state.economy.inflation <= 4.5 ? 'text-slate-100' : 'text-amber-400'}`}>
                {formatPercent(state.economy.inflation)}
              </div>
            </div>
            <div>
              <div className="text-slate-300">Bilans miesięczny</div>
              <div className={`font-mono text-base font-semibold ${fin.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {formatMoney(fin.balance, true)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-6 py-6">
        {/* Row 1: Fiscal Policy + Monthly Breakdown + Central Bank */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Policy Sliders */}
          <div className="atlas-panel rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">Polityka fiskalna</h2>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Stawka podatkowa</span>
                <span className="font-mono font-semibold text-[#D4A04A] tabular-nums">{state.economy.taxRate}%</span>
              </div>
              <input
                type="range"
                min={8}
                max={42}
                value={state.economy.taxRate}
                onChange={(e) => onUpdatePolicy({ taxRate: Number(e.target.value) })}
                className="wn-slider mt-2 w-full"
              />
              <p className="mt-1 text-[11px] text-slate-400">Wyższe podatki zwiększają dochody, ale hamują PKB i poparcie.</p>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Wydatki socjalne</span>
                <span className="font-mono font-semibold text-sky-400 tabular-nums">{state.economy.socialSpending}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={state.economy.socialSpending}
                onChange={(e) => onUpdatePolicy({ socialSpending: Number(e.target.value) })}
                className="wn-slider mt-2 w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Budżet obronny</span>
                <span className="font-mono font-semibold text-amber-400 tabular-nums">{state.economy.militaryBudget}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={state.economy.militaryBudget}
                onChange={(e) => onUpdatePolicy({ militaryBudget: Number(e.target.value) })}
                className="wn-slider mt-2 w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Finansowanie badań</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">{state.economy.researchBudget}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={state.economy.researchBudget}
                onChange={(e) => onUpdatePolicy({ researchBudget: Number(e.target.value) })}
                className="wn-slider mt-2 w-full"
              />
            </div>
          </div>

          {/* Budget Breakdown & Sparklines */}
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-3 text-xs tabular-nums">
            <h2 className="font-display text-base font-semibold text-white">Struktura budżetu (mies.)</h2>
            <div className="space-y-1.5 border-b border-[#1D2A42] pb-3">
              <div className="flex justify-between"><span className="text-slate-400">Podatki</span><span className="font-mono text-emerald-400">{formatMoney(fin.taxIncome, true)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Umowy handlowe</span><span className="font-mono text-emerald-400">{formatMoney(fin.tradeIncome, true)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Turystyka</span><span className="font-mono text-emerald-400">{formatMoney(fin.tourismIncome, true)}</span></div>
              <div className="flex justify-between pt-1 font-medium"><span className="text-slate-200">Dochody razem</span><span className="font-mono text-emerald-300">{formatMoney(fin.income)}</span></div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between"><span className="text-slate-400">Ministerstwa</span><span className="font-mono text-red-400">−{formatMoney(fin.ministryExpense)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Programy socjalne</span><span className="font-mono text-red-400">−{formatMoney(fin.socialExpense)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Utrzymanie armii</span><span className="font-mono text-red-400">−{formatMoney(fin.militaryExpense)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Nauka i badania</span><span className="font-mono text-red-400">−{formatMoney(fin.researchExpense)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Odsetki od długu</span><span className="font-mono text-red-400">−{formatMoney(fin.debtInterest)}</span></div>
              <div className="flex justify-between pt-1 font-medium"><span className="text-slate-200">Wydatki razem</span><span className="font-mono text-red-300">−{formatMoney(fin.expense)}</span></div>
            </div>

            <div className="border-t border-[#1D2A42] pt-3">
              <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>Trend skarbu państwa</span>
                <span className="font-mono text-slate-200">{formatMoney(state.economy.treasury)}</span>
              </div>
              <AreaChart values={state.economy.historyTreasury} color="#D4A04A" id="treasury-inline" />
            </div>
          </div>

          {/* Central Bank */}
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#D4A04A]" />
                <h2 className="font-display text-base font-semibold text-white">Bank Centralny</h2>
              </div>
              <div className="mt-4 space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">Dług publiczny</span>
                  <span className="font-mono font-semibold text-slate-100">{formatMoney(state.economy.debt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Relacja dług / PKB</span>
                  <span className={`font-mono font-semibold ${debtRatio > 80 ? 'text-red-400' : debtRatio > 55 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {formatPercent(debtRatio)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Oprocentowanie</span>
                  <span className="font-mono text-slate-100">{formatPercent(state.economy.interestRate)}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-[#1D2A42] pt-4">
              <div className="text-[11px] text-slate-400">Emisja obligacji (pożyczka)</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTakeLoan(25)}
                  className="rounded-md bg-[#1B2942] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-[#263856]"
                >
                  Pożycz 25 mld $
                </button>
                <button
                  type="button"
                  onClick={() => onTakeLoan(75)}
                  className="rounded-md bg-[#1B2942] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-[#263856]"
                >
                  Pożycz 75 mld $
                </button>
              </div>
              <div className="pt-1 text-[11px] text-slate-400">Spłata zadłużenia</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={state.economy.debt < 1 || state.economy.treasury < 10}
                  onClick={() => onRepayLoan(25)}
                  className="rounded-md border border-[#304260] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#19263C] disabled:opacity-40"
                >
                  Spłać 25 mld $
                </button>
                <button
                  type="button"
                  disabled={state.economy.debt < 1 || state.economy.treasury < 25}
                  onClick={() => onRepayLoan(75)}
                  className="rounded-md border border-[#304260] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#19263C] disabled:opacity-40"
                >
                  Spłać 75 mld $
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Historical Trends Strip */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-4">
            <div className="mb-2 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-400">Skarb państwa</span>
              <span className="font-mono font-semibold text-[#D4A04A]">{formatMoney(state.economy.treasury)}</span>
            </div>
            <AreaChart values={state.economy.historyTreasury} color="#D4A04A" id="hist-treasury" />
          </div>
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-4">
            <div className="mb-2 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-400">Wzrost PKB</span>
              <span className="font-mono font-semibold text-emerald-400">{formatMoney(totalGdp)}</span>
            </div>
            <AreaChart values={state.economy.historyGdp} color="#10B981" id="hist-gdp" />
          </div>
          <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-4">
            <div className="mb-2 flex items-baseline justify-between text-xs tabular-nums">
              <span className="text-slate-400">Poparcie społeczne</span>
              <span className="font-mono font-semibold text-sky-400">{Math.round(state.approval)}%</span>
            </div>
            <AreaChart values={state.economy.historyApproval} color="#38BDF8" id="hist-approval" />
          </div>
        </div>

        {/* Row 2: Resources & Factories */}
        <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Factory className="h-4 w-4 text-[#D4A04A]" />
            <h2 className="font-display text-base font-semibold text-white">Produkcja i handel surowcami</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#223048] text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Surowiec</th>
                  <th className="py-2.5 px-3 font-medium text-right">Zapas</th>
                  <th className="py-2.5 px-3 font-medium text-right">Bilans / mies.</th>
                  <th className="py-2.5 px-3 font-medium text-right">Cena rynk.</th>
                  <th className="py-2.5 px-3 font-medium text-center">Trend (12 m-cy)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Zakłady</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Działania</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A263C]">
                {RESOURCES.map((def) => {
                  const res = state.resources[def.id];
                  const net = res.production - res.consumption;
                  const fCost = getFactoryCost(state, def.id);
                  const hist = state.priceHistory?.[def.id] ?? [res.price];
                  return (
                    <tr key={def.id} className="hover:bg-[#142035]">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-100">{def.name}</div>
                        <div className="text-[11px] text-slate-400">{def.factoryName}</div>
                      </td>
                      <td className="px-3 text-right font-mono text-slate-200">
                        {res.stock.toFixed(0)} <span className="text-slate-400">{def.unit}</span>
                      </td>
                      <td className={`px-3 text-right font-mono font-medium ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {net >= 0 ? '+' : '−'}{Math.abs(net).toFixed(1)}
                      </td>
                      <td className="px-3 text-right font-mono text-slate-300">
                        {formatMoney(res.price)}
                      </td>
                      <td className="px-3 text-center">
                        <PriceSparkline values={hist} base={def.basePrice} />
                      </td>
                      <td className="px-3 text-right font-mono text-slate-100">{res.factories}</td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onTrade(def.id, 15, 'buy')}
                            disabled={state.economy.treasury < res.price * 15}
                            className="rounded border border-[#2E415E] px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:bg-[#1D2B42] disabled:opacity-40"
                          >
                            Kup 15
                          </button>
                          <button
                            type="button"
                            onClick={() => onTrade(def.id, 15, 'sell')}
                            disabled={res.stock < 15}
                            className="rounded border border-[#2E415E] px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:bg-[#1D2B42] disabled:opacity-40"
                          >
                            Sprzedaj 15
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuildFactory(def.id)}
                            disabled={state.economy.treasury < fCost}
                            className="rounded bg-[#D4A04A] px-2.5 py-1 text-[11px] font-semibold text-[#0B1220] transition-colors hover:bg-[#E0AF5E] disabled:bg-[#1E2B42] disabled:text-slate-500"
                          >
                            Buduj · {formatMoney(fCost)}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Row 3: Arms Export Market */}
        <div className="rounded-lg border border-[#223048] bg-[#101A2C] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-[#D4A04A]" />
              <h2 className="font-display text-base font-semibold text-white">Rynek eksportu uzbrojenia</h2>
            </div>
            <span className="text-[11px] text-slate-400">
              Sprzedaż nadwyżek z magazynów zasila skarb (78% wartości produkcji) i dodaje +1,5 pkt wpływów.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {UNITS.map((u) => {
              const owned = state.units[u.id];
              const price1 = Number((getUnitBatchCost(state, u.id) * 0.78).toFixed(2));
              const canSell = owned >= u.batchSize;
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#1E2B42] bg-[#0B1322] p-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-100">{u.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      Stan: {formatInt(owned)} · partia {formatInt(u.batchSize)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canSell}
                    onClick={() => onSellArms(u.id, 1)}
                    className="shrink-0 rounded-md border border-[#D4A04A]/45 bg-[#D4A04A]/12 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F4CD78] transition-colors hover:bg-[#D4A04A]/22 disabled:opacity-40"
                  >
                    +{formatMoney(price1)}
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
