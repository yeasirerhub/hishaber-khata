import type { Book, RecordRow, Settings } from './types';
import { monthKey } from './format';

export type Rows = RecordRow[];

export function activeRows(rows: Rows, kind?: string, bookId?: string | null): RecordRow[] {
  return rows.filter((r) => !r.deletedAt && (!kind || r.kind === kind) && (bookId === undefined || r.bookId === bookId));
}

export function trashRows(rows: Rows, kind: string, bookId?: string | null): RecordRow[] {
  return rows.filter((r) => Boolean(r.deletedAt) && r.kind === kind && (bookId === undefined || r.bookId === bookId));
}

export function byId(rows: Rows, id: string | null | undefined): RecordRow | undefined {
  if (!id) return undefined;
  return rows.find((r) => r.id === id);
}

export function walletBalance(rows: Rows, walletId: string): number {
  const wallet = byId(rows, walletId);
  if (!wallet || wallet.kind !== 'wallet') return 0;
  let balance = Number(wallet.data.openingBalance) || 0;
  for (const r of rows) {
    if (r.deletedAt) continue;
    if (r.kind === 'transaction' && r.data.walletId === walletId) {
      const amount = Number(r.data.amount) || 0;
      balance += r.data.type === 'income' ? amount : -amount;
    } else if (r.kind === 'transfer') {
      const amount = Number(r.data.amount) || 0;
      if (r.data.toWalletId === walletId) balance += amount;
      if (r.data.fromWalletId === walletId) balance -= amount;
    } else if (r.kind === 'due' && r.data.walletId === walletId && r.data.settled) {
      const amount = Number(r.data.amount) || 0;
      balance += r.data.type === 'receive' ? amount : -amount;
    }
  }
  return balance;
}

export function totalWalletBalance(rows: Rows, wallets: RecordRow[]): number {
  return wallets.reduce((sum, w) => sum + walletBalance(rows, w.id), 0);
}

export function monthTransactions(rows: Rows, month: string, bookId: string): RecordRow[] {
  return rows.filter(
    (r) => !r.deletedAt && r.kind === 'transaction' && r.bookId === bookId && String(r.data.date ?? '').slice(0, 7) === month,
  );
}

export function totalsFor(transactions: RecordRow[]): { income: number; expense: number } {
  let income = 0;
  let expense = 0;
  for (const r of transactions) {
    const amount = Number(r.data.amount) || 0;
    if (r.data.type === 'income') income += amount;
    else expense += amount;
  }
  return { income, expense };
}

/** Category id plus all its sub-categories. */
export function categoryFamily(rows: Rows, categoryId: string): Set<string> {
  const all = rows.filter((r) => r.kind === 'category' && !r.deletedAt);
  const names = new Set<string>();
  const target = all.find((c) => c.id === categoryId);
  if (target) names.add(target.data.name);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of all) {
      if (c.data.parentName && names.has(c.data.parentName) && !names.has(c.data.name)) {
        names.add(c.data.name);
        changed = true;
      }
    }
  }
  return new Set(all.filter((c) => names.has(c.data.name)).map((c) => c.id));
}

export function budgetLimit(rows: Rows, budget: RecordRow, month: string): number {
  if (budget.data.type === 'percent') {
    const income = totalsFor(monthTransactions(rows, month, budget.bookId ?? '')).income;
    return Math.round((income * (Number(budget.data.amount) || 0)) / 100);
  }
  return Number(budget.data.amount) || 0;
}

export function budgetSpent(rows: Rows, budget: RecordRow, month: string): number {
  const txs = monthTransactions(rows, month, budget.bookId ?? '').filter((t) => t.data.type === 'expense');
  const categoryId = budget.data.categoryId as string | undefined;
  if (!categoryId) return totalsFor(txs).expense;
  const family = categoryFamily(rows, categoryId);
  return txs.filter((t) => family.has(t.data.categoryId)).reduce((sum, t) => sum + (Number(t.data.amount) || 0), 0);
}

export function goalSaved(rows: Rows, goalId: string): number {
  return rows
    .filter((r) => !r.deletedAt && r.kind === 'saving' && r.data.goalId === goalId)
    .reduce((sum, r) => sum + (Number(r.data.amount) || 0), 0);
}

export function personBalance(rows: Rows, personId: string): number {
  return rows
    .filter((r) => !r.deletedAt && r.kind === 'due' && r.data.personId === personId)
    .reduce((sum, r) => sum + (r.data.type === 'give' ? 1 : -1) * (Number(r.data.amount) || 0), 0);
}

export function symbolFor(settings: Settings): string {
  if (settings.useCustomSymbol && settings.customSymbol.trim()) return settings.customSymbol.trim().slice(0, 4);
  return settings.currencySymbol;
}

export function nextRecurringDate(rule: RecordRow): string | null {
  if (rule.data.active === false) return null;
  const today = new Date();
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const start = String(rule.data.startDate || todayISO);
  if (rule.data.endDate && String(rule.data.endDate) < todayISO) return null;
  const freq = rule.data.frequency as string;
  const time = String(rule.data.time || '09:00');
  const startDate = new Date(`${start}T${time}:00`);
  let next = new Date(startDate);
  if (freq === 'daily') {
    while (next < today) next.setDate(next.getDate() + 1);
  } else if (freq === 'weekly') {
    const targetDay = startDate.getDay();
    while (next < today || next.getDay() !== targetDay) next.setDate(next.getDate() + 1);
  } else if (freq === 'monthly') {
    const day = Math.min(Number(rule.data.day) || startDate.getDate(), 28);
    next = new Date(today.getFullYear(), today.getMonth(), day, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
    if (next < today) next = new Date(today.getFullYear(), today.getMonth() + 1, day, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
  } else if (freq === 'yearly') {
    const d = startDate;
    next = new Date(today.getFullYear(), d.getMonth(), d.getDate(), Number(time.slice(0, 2)), Number(time.slice(3, 5)));
    if (next < today) next = new Date(today.getFullYear() + 1, d.getMonth(), d.getDate());
  }
  return next.toISOString();
}

export function monthOptions(count = 12): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
}

export function bookName(books: Book[], id: string): string {
  return books.find((b) => b.id === id)?.name ?? 'Personal Account';
}
