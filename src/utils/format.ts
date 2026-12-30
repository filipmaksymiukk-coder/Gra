const MONTHS_PL = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];

const MONTHS_SHORT_PL = [
  'Sty',
  'Lut',
  'Mar',
  'Kwi',
  'Maj',
  'Cze',
  'Lip',
  'Sie',
  'Wrz',
  'Paź',
  'Lis',
  'Gru',
];

export function formatDatePL(year: number, month: number, short = false): string {
  const m = ((month % 12) + 12) % 12;
  return `${short ? MONTHS_SHORT_PL[m] : MONTHS_PL[m]} ${year}`;
}

/**
 * Formats billions USD concisely in Polish (e.g. "12,4 mld $", "420 mln $", "1,8 bln $").
 */
export function formatMoney(billions: number, showSign = false): string {
  const sign = showSign ? (billions > 0.0005 ? '+' : billions < -0.0005 ? '−' : '') : billions < -0.0005 ? '−' : '';
  const abs = Math.abs(billions);

  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(2).replace('.', ',')} bln $`;
  }
  if (abs >= 1) {
    return `${sign}${abs.toFixed(abs >= 100 ? 0 : abs >= 10 ? 1 : 2).replace('.', ',')} mld $`;
  }
  if (abs >= 0.001) {
    return `${sign}${(abs * 1000).toFixed(abs >= 0.1 ? 0 : 1).replace('.', ',')} mln $`;
  }
  return `${sign}0 $`;
}

/**
 * Formats population in millions to readable Polish text.
 */
export function formatPopulation(millions: number): string {
  if (millions >= 1000) {
    return `${(millions / 1000).toFixed(2).replace('.', ',')} mld`;
  }
  if (millions >= 1) {
    return `${millions.toFixed(millions >= 100 ? 0 : 1).replace('.', ',')} mln`;
  }
  return `${Math.round(millions * 1000)} tys.`;
}

export function formatInt(value: number): string {
  return Math.round(value).toLocaleString('pl-PL');
}

export function formatPercent(value: number, showSign = false, decimals = 1): string {
  const sign = showSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals).replace('.', ',')}%`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getRelationLabel(rel: number): { label: string; colorClass: string } {
  if (rel >= 60) return { label: 'Sojusznik', colorClass: 'text-emerald-400' };
  if (rel >= 25) return { label: 'Przyjazne', colorClass: 'text-sky-400' };
  if (rel >= -20) return { label: 'Neutralne', colorClass: 'text-slate-300' };
  if (rel >= -55) return { label: 'Chłodne', colorClass: 'text-amber-400' };
  return { label: 'Wrogie', colorClass: 'text-red-400' };
}

export function getStabilityLabel(stability: number): string {
  if (stability >= 80) return 'Wysoka';
  if (stability >= 60) return 'Stabilna';
  if (stability >= 40) return 'Napięta';
  if (stability >= 20) return 'Kryzys';
  return 'Zapaść';
}

export function getApprovalLabel(approval: number): string {
  if (approval >= 75) return 'Silne poparcie';
  if (approval >= 55) return 'Stabilne';
  if (approval >= 35) return 'Spadek';
  if (approval >= 18) return 'Niezadowolenie';
  return 'Zagrożenie';
}
