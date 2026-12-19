export function localeFor(lang: string): string {
  if (lang === 'bn') return 'bn-BD';
  if (lang === 'zh') return 'zh-CN';
  return 'en-US';
}

export function formatNumber(value: number, lang = 'en', digits?: number): string {
  return new Intl.NumberFormat(localeFor(lang), {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
  }).format(Math.abs(value));
}

export function formatMoneyValue(amount: number, symbol: string, lang = 'en', signed = false): string {
  const sign = amount < 0 ? '-' : signed && amount > 0 ? '+' : '';
  return `${sign}${symbol}${formatNumber(amount, lang)}`;
}

export function todayISO(): string {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function monthKey(date: Date | string = new Date()): string {
  if (typeof date === 'string') return date.slice(0, 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function addMonthsKey(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
}

export function monthLabel(key: string, lang = 'en'): string {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(localeFor(lang), { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

export function shortMonthLabel(key: string, lang = 'en'): string {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(localeFor(lang), { month: 'short' }).format(new Date(y, m - 1, 1));
}

export function formatDate(iso: string | undefined | null, lang = 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function formatDateTime(iso: string | undefined | null, lang = 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(localeFor(lang), {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function relativeDay(iso: string, lang = 'en'): string {
  const today = todayISO();
  const d = new Date();
  d.setDate(d.getDate() - 1);
  if (iso === today) return lang === 'bn' ? 'আজ' : lang === 'zh' ? '今天' : 'Today';
  if (iso === toISO(d)) return lang === 'bn' ? 'গতকাল' : lang === 'zh' ? '昨天' : 'Yesterday';
  return formatDate(iso, lang);
}

export function monthDate(offset: number, day: number): string {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0).getDate();
  return toISO(new Date(now.getFullYear(), now.getMonth() + offset, Math.min(day, last)));
}

export function daysBetween(fromISO: string, toDate = new Date()): number {
  const from = new Date(`${fromISO}T00:00:00`).getTime();
  const to = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate()).getTime();
  return Math.floor((to - from) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function downloadFile(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
