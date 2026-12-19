import type { Book, InvoiceSettings, Kind, Profile, RecordRow, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';
import { monthDate, todayISO } from './format';

export interface AppData {
  profile: Profile;
  settings: Settings;
  books: Book[];
  records: RecordRow[];
}

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

function rec(n: number, kind: Kind, bookId: string | null, data: Record<string, any>, deletedAt: string | null = null): RecordRow {
  const now = new Date().toISOString();
  return { id: id(n), kind, bookId, data, deletedAt, createdAt: now, updatedAt: now };
}

export function defaultCategories(bookId: string, start = 0): RecordRow[] {
  const rows: [string, 'income' | 'expense', string, string | null][] = [
    ['Food', 'expense', 'amber', null],
    ['Groceries', 'expense', 'amber', 'Food'],
    ['Eating out', 'expense', 'amber', 'Food'],
    ['Rent', 'expense', 'clay', null],
    ['Transport', 'expense', 'blue', null],
    ['Bus', 'expense', 'blue', 'Transport'],
    ['Ride', 'expense', 'blue', 'Transport'],
    ['Shopping', 'expense', 'rose', null],
    ['Bills', 'expense', 'red', null],
    ['Health', 'expense', 'green', null],
    ['Education', 'expense', 'slate', null],
    ['Family', 'expense', 'olive', null],
    ['Salary', 'income', 'green', null],
    ['Freelance', 'income', 'teal', null],
    ['Business', 'income', 'blue', null],
    ['Gift', 'income', 'rose', null],
    ['Other Income', 'income', 'slate', null],
  ];
  return rows.map(([name, type, color, parent], i) =>
    rec(start + i + 1, 'category', bookId, { name, type, color, parentName: parent }),
  );
}

export function defaultProfile(): Profile {
  return {
    name: '',
    email: '',
    phone: '',
    profession: '',
    district: '',
    birthday: '',
    publicId: `AB-${Math.floor(100000 + Math.random() * 899999)}`,
    avatar: '',
  };
}

export function makeSettings(activeBookId: string): Settings {
  return { ...DEFAULT_SETTINGS, activeBookId, invoice: { ...DEFAULT_SETTINGS.invoice } };
}

export function createDemoData(): AppData {
  const bookId = id(9001);
  const book2 = id(9002);
  const books: Book[] = [
    { id: bookId, name: 'Personal Account', description: 'Daily income, expense and savings.', position: 0 },
    { id: book2, name: 'Business', description: 'Shop income and costs.', position: 1 },
  ];
  const records: RecordRow[] = [];
  let n = 0;
  const add = (kind: Kind, data: Record<string, any>, b = bookId, deletedAt: string | null = null) => {
    n += 1;
    const r = rec(n, kind, b, data, deletedAt);
    records.push(r);
    return r;
  };

  // Categories
  const cats = defaultCategories(bookId);
  // shift IDs after our own counter range: re-id to sequential below 500
  cats.forEach((c, i) => {
    c.id = id(100 + i);
  });
  // keep our counters independent from seed IDs by replacing records at the end
  const catByName = (name: string) => cats.find((c) => c.data.name === name)!.id;

  const salary = catByName('Salary');
  const freelance = catByName('Freelance');
  const food = catByName('Food');
  const groceries = catByName('Groceries');
  const eatingOut = catByName('Eating out');
  const rent = catByName('Rent');
  const transport = catByName('Transport');
  const bus = catByName('Bus');
  const shopping = catByName('Shopping');
  const bills = catByName('Bills');
  const health = catByName('Health');
  const education = catByName('Education');

  const wCash = id(201);
  const wBkash = id(202);
  const wBank = id(203);
  const wallets: RecordRow[] = [
    rec(201, 'wallet', bookId, { name: 'Cash', openingBalance: 5000, color: 'teal', isDefault: true }),
    rec(202, 'wallet', bookId, { name: 'bKash', openingBalance: 6000, color: 'rose', isDefault: false }),
    rec(203, 'wallet', bookId, { name: 'Bank', openingBalance: 20000, color: 'blue', isDefault: false }),
  ];

  const txRows: RecordRow[] = [];
  let txN = 300;
  const tx = (type: 'income' | 'expense', amount: number, walletId: string, categoryId: string, date: string, note: string) => {
    txN += 1;
    txRows.push(rec(txN, 'transaction', bookId, { type, amount, walletId, categoryId, date, note }));
  };
  tx('income', 45000, wBank, salary, monthDate(0, 1), 'Monthly salary');
  tx('income', 8500, wBkash, freelance, monthDate(0, 8), 'Logo design project');
  tx('expense', 12000, wBank, rent, monthDate(0, 3), 'House rent');
  tx('expense', 3240, wCash, groceries, monthDate(0, Math.min(5, new Date().getDate())), 'Weekly groceries');
  tx('expense', 780, wBkash, eatingOut, monthDate(0, Math.min(6, new Date().getDate())), 'Lunch with team');
  tx('expense', 120, wCash, bus, todayISO(), 'Bus fare');
  tx('expense', 599, wBkash, bills, monthDate(0, 9), 'Mobile bill');
  tx('expense', 850, wCash, health, monthDate(0, 11), 'Pharmacy');
  tx('expense', 1200, wBank, education, monthDate(0, 12), 'Online course');
  tx('expense', 2450, wBank, shopping, monthDate(0, 14), 'New shirt');
  // last month
  tx('income', 45000, wBank, salary, monthDate(-1, 1), 'Monthly salary');
  tx('income', 6200, wBkash, freelance, monthDate(-1, 12), 'Social media banner');
  tx('expense', 12000, wBank, rent, monthDate(-1, 3), 'House rent');
  tx('expense', 4100, wCash, food, monthDate(-1, 10), 'Groceries and food');
  tx('expense', 990, wBkash, bills, monthDate(-1, 9), 'Internet bill');

  const transfer = rec(390, 'transfer', bookId, { fromWalletId: wBank, toWalletId: wCash, amount: 3000, date: monthDate(0, 5), note: 'Cash withdrawal' });

  const budgetRows: RecordRow[] = [
    rec(401, 'budget', bookId, { name: 'Monthly Budget', type: 'fixed', amount: 35000, period: 'monthly', categoryId: '', color: 'teal' }),
    rec(402, 'budget', bookId, { name: 'Food & Groceries', type: 'fixed', amount: 8000, period: 'monthly', categoryId: food, color: 'amber' }),
    rec(403, 'budget', bookId, { name: 'Transport', type: 'fixed', amount: 3000, period: 'monthly', categoryId: transport, color: 'blue' }),
  ];

  const goalRows: RecordRow[] = [
    rec(501, 'goal', bookId, { name: 'Emergency Fund', target: 100000, color: 'green', note: 'Six months of peace of mind.' }),
    rec(502, 'goal', bookId, { name: 'New Laptop', target: 80000, color: 'blue', note: 'For design work.' }),
    rec(503, 'goal', bookId, { name: 'Umrah Fund', target: 30000, color: 'amber', note: 'Completed with thanks.' }),
  ];
  const savingRows: RecordRow[] = [
    rec(511, 'saving', bookId, { goalId: id(501), amount: 12000, date: monthDate(-1, 20), note: 'Monthly savings' }),
    rec(512, 'saving', bookId, { goalId: id(501), amount: 8000, date: monthDate(0, 2), note: 'Freelance saving' }),
    rec(513, 'saving', bookId, { goalId: id(502), amount: 20000, date: monthDate(0, 4), note: 'First deposit' }),
    rec(514, 'saving', bookId, { goalId: id(503), amount: 30000, date: monthDate(-2, 15), note: 'Completed' }),
  ];

  const recurringRows: RecordRow[] = [
    rec(601, 'recurring', bookId, {
      type: 'expense', amount: 12000, walletId: wBank, categoryId: rent, note: 'House rent',
      frequency: 'monthly', day: 3, time: '09:00', startDate: monthDate(-3, 3), active: true,
      lastRunKey: monthKeyFor(monthDate(0, 3)),
    }),
    rec(602, 'recurring', bookId, {
      type: 'expense', amount: 1200, walletId: wBkash, categoryId: bills, note: 'Internet bill',
      frequency: 'monthly', day: 10, time: '10:00', startDate: monthDate(-2, 10), active: true,
      lastRunKey: monthKeyFor(monthDate(0, Math.min(10, new Date().getDate()))),
    }),
  ];

  const quickRows: RecordRow[] = [
    rec(701, 'quick', bookId, { label: 'Tea & snack', type: 'expense', amount: 60, walletId: wCash, categoryId: eatingOut, note: 'Tea and snack' }),
    rec(702, 'quick', bookId, { label: 'CNG fare', type: 'expense', amount: 150, walletId: wCash, categoryId: bus, note: 'CNG fare' }),
    rec(703, 'quick', bookId, { label: 'Daily savings', type: 'expense', amount: 100, walletId: wCash, categoryId: food, note: 'Daily savings set-aside' }),
  ];

  const taskRows: RecordRow[] = [
    rec(801, 'task', bookId, { title: 'Pay electricity bill', description: 'Pay before the 20th.', done: false, reminder: { repeat: 'monthly', time: '10:00', date: monthDate(0, 20) } }),
    rec(802, 'task', bookId, { title: 'Call Rahim about dues', description: '', done: false, reminder: null }),
    rec(803, 'task', bookId, { title: 'Renew passport', description: 'Take old passport and photo.', done: false, reminder: { repeat: 'once', time: '09:00', date: monthDate(0, 25) } }),
    rec(804, 'task', bookId, { title: 'Backup phone photos', description: '', done: true, reminder: null }),
  ];

  const labels: RecordRow[] = [
    rec(851, 'label', bookId, { name: 'Personal', color: 'teal' }),
    rec(852, 'label', bookId, { name: 'Work', color: 'blue' }),
    rec(853, 'label', bookId, { name: 'Ideas', color: 'amber' }),
  ];

  const noteRows: RecordRow[] = [
    rec(861, 'note', bookId, {
      title: 'Monthly checklist', body: 'Keep the month tidy.', color: 'teal', labelId: id(851),
      checklist: [{ id: 'c1', text: 'Pay rent', done: true }, { id: 'c2', text: 'Pay mobile bill', done: true }, { id: 'c3', text: 'Move 10% to savings', done: false }],
    }),
    rec(862, 'note', bookId, {
      title: 'Gift ideas for Ammu', body: 'Something warm for winter.', color: 'rose', labelId: id(851),
      checklist: [{ id: 'c4', text: 'Check handloom shop', done: false }],
    }),
    rec(863, 'note', bookId, {
      title: 'Shop stock plan', body: 'Next month stock list for the shop.', color: 'blue', labelId: id(852),
      checklist: [{ id: 'c5', text: 'Rice 50kg', done: false }, { id: 'c6', text: 'Oil 20L', done: false }],
    }),
    rec(864, 'note', bookId, { title: 'Old note', body: 'Moved to recycle bin.', color: 'amber', labelId: '', checklist: [] }, new Date(Date.now() - 2 * 86400000).toISOString()),
  ];

  const p1 = id(1001);
  const p2 = id(1002);
  const personRows: RecordRow[] = [
    rec(1001, 'person', bookId, { name: 'Rahim Uddin', phone: '01712345678', email: 'rahim@example.com', color: 'green', note: 'Neighbour and business partner.' }),
    rec(1002, 'person', bookId, { name: 'Karim Mia', phone: '01898765432', email: '', color: 'blue', note: 'Local supplier.' }),
  ];
  const dueRows: RecordRow[] = [
    rec(1101, 'due', bookId, { personId: p1, type: 'give', amount: 2000, walletId: wCash, date: monthDate(0, 4), note: 'Lent for medicine' }),
    rec(1102, 'due', bookId, { personId: p1, type: 'receive', amount: 500, walletId: wCash, date: monthDate(0, 9), note: 'Part payment' }),
    rec(1103, 'due', bookId, { personId: p2, type: 'receive', amount: 1000, walletId: wBank, date: monthDate(0, 7), note: 'Advance for stock' }),
  ];

  const notifRows: RecordRow[] = [
    rec(1201, 'notification', bookId, { title: 'Welcome to Hishaber Khata', body: 'Your khata is ready. Add your first entry and set a monthly budget.', tone: 'info', read: false, route: '/transactions/new' }),
    rec(1202, 'notification', bookId, { title: 'Food budget is near its limit', body: 'You have used most of your Food & Groceries budget this month.', tone: 'warning', read: false, route: '/budgets' }),
    rec(1203, 'notification', bookId, { title: 'Rahim Uddin has a due balance', body: '৳1,500 is still to receive from Rahim Uddin.', tone: 'warning', read: true, route: `/dues/person/${p1}` }),
  ];

  const allSeed: RecordRow[] = [
    ...cats, ...wallets, ...txRows, transfer, ...budgetRows, ...goalRows, ...savingRows,
    ...recurringRows, ...quickRows, ...taskRows, ...labels, ...noteRows, ...personRows, ...dueRows,
    ...notifRows,
  ];

  // Remove any id collisions from the tiny counter scheme by changing generic ids only if needed.
  // Core records above have explicit ids in 100..1402 range; sequential `rec` calls with n are not used.
  void add;

  const profile: Profile = {
    name: 'Demo User',
    email: 'demo@aybay.app',
    phone: '01700000000',
    profession: 'Freelance designer',
    district: 'Dhaka',
    birthday: '1994-06-15',
    publicId: 'AB-240815',
    avatar: '',
  };
  const settings: Settings = {
    ...makeSettings(bookId),
    organizationName: 'Hishaber Khata Store',
  };
  return { profile, settings, books, records: allSeed };
}

function monthKeyFor(date: string): string {
  return date.slice(0, 7);
}

export function createMinimalSeed(bookId: string): RecordRow[] {
  const rows = defaultCategories(bookId);
  rows.forEach((r, i) => {
    r.id = id(2000 + i);
  });
  return rows.concat(rec(2100, 'wallet', bookId, { name: 'Cash', openingBalance: 0, color: 'teal', isDefault: true }));
}
