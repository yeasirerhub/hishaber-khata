import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, BookOpen, CalendarRange, Download, FileText, HandCoins,
  ListChecks, PiggyBank, Printer, Repeat2, StickyNote, Table2, Tags, Target, Wallet, Zap,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, categoryFamily, monthTransactions, totalsFor } from '../lib/calc';
import {
  addMonthsKey, downloadFile, formatDate, formatNumber, monthKey, monthLabel, shortMonthLabel, todayISO,
} from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Money, MonthSelect, PageHeader, Segmented, Select,
} from '../components/ui';

/* ---------------------------------------------------------------- helpers */

function monthRange(key: string): { start: string; end: string } {
  const [y, m] = key.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { start: `${key}-01`, end: `${key}-${String(last).padStart(2, '0')}` };
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/* ---------------------------------------------------------------- Reports */

type Period = 'month' | 'year' | 'custom';
type ReportStyle = 'summary' | 'detailed' | 'category';

export function ReportsPage() {
  const { records, activeBookId, activeBook, books, settings } = useStore();
  const [params] = useSearchParams();
  const initialMonth = /^\d{4}-\d{2}$/.test(params.get('month') ?? '') ? (params.get('month') as string) : monthKey();
  const [period, setPeriod] = useState<Period>('month');
  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [from, setFrom] = useState(monthRange(initialMonth).start);
  const [to, setTo] = useState(monthRange(initialMonth).end);
  const [txType, setTxType] = useState<'both' | 'income' | 'expense'>('both');
  const [style, setStyle] = useState<ReportStyle>('summary');
  const [categoryId, setCategoryId] = useState('');
  const lang = settings.language;
  const symbol = settings.useCustomSymbol && settings.customSymbol.trim() ? settings.customSymbol.trim() : settings.currencySymbol;

  const range = useMemo(() => {
    if (period === 'month') return { ...monthRange(month), label: monthLabel(month, lang), valid: true, error: '' };
    if (period === 'year') return { start: `${year}-01-01`, end: `${year}-12-31`, label: `Year ${year}`, valid: true, error: '' };
    if (!from || !to) return { start: from, end: to, label: 'Custom range', valid: false, error: 'Choose both a start date and an end date.' };
    if (from > to) return { start: from, end: to, label: 'Custom range', valid: false, error: 'The start date must be on or before the end date.' };
    return { start: from, end: to, label: `${formatDate(from, lang)} – ${formatDate(to, lang)}`, valid: true, error: '' };
  }, [period, month, year, from, to, lang]);

  const allCats = useMemo(() => activeRows(records, 'category', activeBookId), [records, activeBookId]);

  const report = useMemo(() => {
    const base = activeRows(records, 'transaction', activeBookId).filter((t) => {
      const d = String(t.data.date ?? '');
      if (!range.valid || d < range.start || d > range.end) return false;
      if (txType !== 'both' && t.data.type !== txType) return false;
      if (style === 'category' && categoryId) {
        const family = categoryFamily(records, categoryId);
        if (!family.has(t.data.categoryId)) return false;
      }
      return true;
    });
    const sorted = [...base].sort((a, b) => String(a.data.date).localeCompare(String(b.data.date)) || a.createdAt.localeCompare(b.createdAt));
    const totals = totalsFor(sorted);
    const catMap = new Map<string, { name: string; type: string; count: number; total: number }>();
    for (const t of sorted) {
      const cat = byId(records, t.data.categoryId);
      const key = t.data.categoryId || 'none';
      const existing = catMap.get(key) ?? { name: cat?.data.name || 'Uncategorised', type: t.data.type, count: 0, total: 0 };
      existing.count += 1;
      existing.total += Number(t.data.amount) || 0;
      catMap.set(key, existing);
    }
    const categories = [...catMap.values()].sort((a, b) => b.total - a.total);
    return { txs: sorted, totals, net: totals.income - totals.expense, categories };
  }, [records, activeBookId, range, txType, style, categoryId]);

  const downloadCsv = () => {
    if (!range.valid || report.txs.length === 0) return;
    const rows = [
      ['Date', 'Type', 'Category', 'Wallet', 'Note', 'Amount'],
      ...report.txs.map((t) => [
        String(t.data.date ?? ''),
        t.data.type === 'income' ? 'Income' : 'Expense',
        String(byId(records, t.data.categoryId)?.data.name ?? 'Uncategorised'),
        String(byId(records, t.data.walletId)?.data.name ?? 'No wallet'),
        String(t.data.note ?? ''),
        String(Number(t.data.amount) || 0),
      ]),
    ];
    downloadFile(
      `ay-bay-report-${range.start}-to-${range.end}.csv`,
      `\ufeff${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}`,
      'text/csv;charset=utf-8',
    );
  };

  const maxCat = report.categories.reduce((m, c) => Math.max(m, c.total), 1);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Build an income, expense, or category report for any month, year, or date range."
        actions={
          <>
            <Button variant="secondary" icon={Download} disabled={!range.valid || report.txs.length === 0} onClick={downloadCsv}>Download CSV</Button>
            <Button icon={Printer} disabled={!range.valid || report.txs.length === 0} onClick={() => window.print()}>Print / Save PDF</Button>
          </>
        }
      />

      <div className="report-layout">
        <section className="card report-options" aria-labelledby="report-options-title">
          <div className="card-head">
            <div>
              <h2 id="report-options-title">Report options</h2>
              <p>Choose the period and style. The preview updates at once.</p>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <span className="field-label">Period</span>
              <Segmented
                ariaLabel="Report period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: 'month', label: 'Monthly' },
                  { value: 'year', label: 'By year' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
            </div>

            {period === 'month' && (
              <div className="field">
                <span className="field-label">Month</span>
                <MonthSelect value={month} onChange={setMonth} label="Report month" />
              </div>
            )}
            {period === 'year' && (
              <Field label="Year" htmlFor="report-year">
                <Select id="report-year" value={year} onChange={(e) => setYear(e.target.value)}>
                  {Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() - i)).map((y) => <option key={y} value={y}>{y}</option>)}
                </Select>
              </Field>
            )}
            {period === 'custom' && (
              <div className="form-grid form-grid-2">
                <Field label="From date" htmlFor="report-from">
                  <Input id="report-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </Field>
                <Field label="To date" htmlFor="report-to" error={range.error || undefined}>
                  <Input id="report-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={!range.valid} />
                </Field>
              </div>
            )}

            <div className="field">
              <span className="field-label">Include</span>
              <Segmented
                ariaLabel="Transaction types to include"
                value={txType}
                onChange={setTxType}
                options={[
                  { value: 'both', label: 'Both' },
                  { value: 'income', label: 'Income' },
                  { value: 'expense', label: 'Expense' },
                ]}
              />
            </div>

            <div className="field">
              <span className="field-label">Report style</span>
              <Segmented
                ariaLabel="Report style"
                value={style}
                onChange={setStyle}
                options={[
                  { value: 'summary', label: 'Summary' },
                  { value: 'category', label: 'Category' },
                  { value: 'detailed', label: 'Detailed' },
                ]}
              />
            </div>

            {style === 'category' && (
              <Field label="Category" htmlFor="report-cat" hint="Leave as all categories to see every category in the period.">
                <Select id="report-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">All categories</option>
                  {allCats.filter((c) => !c.data.parentName).map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
                </Select>
              </Field>
            )}

            <div className="report-order-note">
              <ListChecks size={16} aria-hidden="true" />
              <span>Entries are listed oldest first, income and expense together. Amounts use your currency symbol.</span>
            </div>
          </div>
        </section>

        <section className="report-preview-wrap" aria-labelledby="report-preview-title">
          <div className="report-preview-head">
            <h2 id="report-preview-title" className="section-title">Report preview</h2>
            <Badge tone="neutral">{range.label}</Badge>
          </div>
          <div className="report-paper" data-theme="light">
            <header className="report-paper-head">
              <div>
                <p className="report-overline">Hishaber Khata · {activeBook?.name ?? 'Personal Account'}</p>
                <h2>{style === 'detailed' ? 'Income & Expense Report' : style === 'category' ? 'Category Report' : 'Monthly Summary Report'}</h2>
                <p className="report-period">{range.label}</p>
              </div>
              <div className="report-paper-stamp">
                <span>Generated</span>
                <strong>{formatDate(todayISO(), 'en')}</strong>
              </div>
            </header>

            {!range.valid ? (
              <div className="report-empty">{range.error}</div>
            ) : report.txs.length === 0 ? (
              <div className="report-empty">
                <FileText size={28} aria-hidden="true" />
                <strong>No transactions in this period</strong>
                <p>Change the period, include both types, or add an entry to build this report.</p>
                <Link to="/transactions/new" className="btn btn-primary btn-sm">Add transaction</Link>
              </div>
            ) : (
              <>
                <div className="report-totals">
                  <div><span>Income</span><strong className="tone-income">+ {symbol}{formatNumber(report.totals.income, lang)}</strong></div>
                  <div><span>Expense</span><strong className="tone-expense">− {symbol}{formatNumber(report.totals.expense, lang)}</strong></div>
                  <div><span>Net saved</span><strong>{symbol}{formatNumber(report.net, lang)}</strong></div>
                </div>

                {style === 'detailed' ? (
                  <table className="report-table">
                    <thead><tr><th>Date</th><th>Details</th><th>Category</th><th>Wallet</th><th className="num">Amount</th></tr></thead>
                    <tbody>
                      {report.txs.map((t) => (
                        <tr key={t.id}>
                          <td>{formatDate(t.data.date, lang)}</td>
                          <td>{t.data.note || (t.data.type === 'income' ? 'Income' : 'Expense')}</td>
                          <td>{byId(records, t.data.categoryId)?.data.name || 'Uncategorised'}</td>
                          <td>{byId(records, t.data.walletId)?.data.name || 'No wallet'}</td>
                          <td className={`num ${t.data.type === 'income' ? 'tone-income' : 'tone-expense'}`}>{t.data.type === 'income' ? '+' : '−'} {symbol}{formatNumber(Number(t.data.amount), lang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <>
                    <h3 className="report-subtitle">{style === 'category' ? 'Category breakdown' : 'Category ratio'}</h3>
                    <table className="report-table">
                      <thead><tr><th>Category</th><th>Type</th><th className="num">Entries</th><th className="num">Amount</th><th>Share</th></tr></thead>
                      <tbody>
                        {report.categories.map((c) => (
                          <tr key={`${c.name}-${c.type}`}>
                            <td>{c.name}</td>
                            <td>{c.type === 'income' ? 'Income' : 'Expense'}</td>
                            <td className="num">{c.count}</td>
                            <td className={`num ${c.type === 'income' ? 'tone-income' : 'tone-expense'}`}>{symbol}{formatNumber(c.total, lang)}</td>
                            <td><span className="report-share"><span style={{ width: `${Math.round((c.total / maxCat) * 100)}%` }} /></span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {style === 'summary' && (
                      <>
                        <h3 className="report-subtitle">Recent entries</h3>
                        <table className="report-table">
                          <thead><tr><th>Date</th><th>Details</th><th className="num">Amount</th></tr></thead>
                          <tbody>
                            {report.txs.slice(-8).reverse().map((t) => (
                              <tr key={t.id}>
                                <td>{formatDate(t.data.date, lang)}</td>
                                <td>{t.data.note || byId(records, t.data.categoryId)?.data.name || 'Entry'}</td>
                                <td className={`num ${t.data.type === 'income' ? 'tone-income' : 'tone-expense'}`}>{t.data.type === 'income' ? '+' : '−'} {symbol}{formatNumber(Number(t.data.amount), lang)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    )}
                  </>
                )}

                <footer className="report-paper-foot">
                  <span>{report.txs.length} entries · {books.find((b) => b.id === activeBookId)?.name ?? 'Personal Account'}</span>
                  <span>Made with Hishaber Khata</span>
                </footer>
              </>
            )}
          </div>
          <p className="page-note desktop-only">Use “Print / Save PDF” to save this page as a PDF from your browser&apos;s print dialog.</p>
        </section>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Graph */

export function GraphPage() {
  const { records, activeBookId, settings } = useStore();
  const [range, setRange] = useState<'6m' | 'year'>('6m');
  const [showData, setShowData] = useState(false);
  const lang = settings.language;
  const currentYear = new Date().getFullYear();

  const months = useMemo(() => {
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, i) => `${currentYear}-${String(i + 1).padStart(2, '0')}`);
    }
    const start = addMonthsKey(monthKey(), -5);
    return Array.from({ length: 6 }, (_, i) => addMonthsKey(start, i));
  }, [range, currentYear]);

  const data = months.map((m) => {
    const totals = totalsFor(monthTransactions(records, m, activeBookId));
    return { key: m, label: shortMonthLabel(m, lang), ...totals };
  });
  const maxValue = data.reduce((m, d) => Math.max(m, d.income, d.expense), 0);
  const totalIncome = data.reduce((s, d) => s + d.income, 0);
  const totalExpense = data.reduce((s, d) => s + d.expense, 0);
  const hasData = maxValue > 0;

  return (
    <>
      <PageHeader
        title="Income Expense Graph"
        description="Compare money coming in with money going out."
        actions={
          <>
            <Segmented
              ariaLabel="Graph period"
              value={range}
              onChange={setRange}
              options={[
                { value: '6m', label: 'Last 6 months' },
                { value: 'year', label: `${currentYear}` },
              ]}
            />
            <Button variant="secondary" icon={Table2} onClick={() => setShowData((v) => !v)}>{showData ? 'Hide data' : 'View data'}</Button>
          </>
        }
      />

      <section className="stat-grid" aria-label="Graph totals">
        <div className="card stat-card"><span className="stat-label"><ArrowDownLeft size={14} aria-hidden="true" /> Income</span><Money amount={totalIncome} tone="income" signed size="lg" /><span className="stat-meta">{range === '6m' ? 'Last 6 months' : currentYear}</span></div>
        <div className="card stat-card"><span className="stat-label"><ArrowUpRight size={14} aria-hidden="true" /> Expense</span><Money amount={totalExpense} tone="expense" signed size="lg" /><span className="stat-meta">{range === '6m' ? 'Last 6 months' : currentYear}</span></div>
      </section>

      <section className="card chart-card">
        <div className="card-head">
          <div>
            <h2>Income and expense by month</h2>
            <p>Hover or tap a bar to see the exact amount.</p>
          </div>
          <div className="chart-legend" aria-label="Legend">
            <span><i className="legend-dot income" /> Income</span>
            <span><i className="legend-dot expense" /> Expense</span>
          </div>
        </div>
        {!hasData ? (
          <EmptyState icon={BarChart3} title="No data for this period" body="Add income or expense entries to see the graph." action={<Link to="/transactions/new" className="btn btn-primary">Add transaction</Link>} />
        ) : (
          <>
            <div className="bar-chart" role="img" aria-label={`Income and expense bar chart for ${range === '6m' ? 'the last 6 months' : currentYear}`}>
              {data.map((d) => (
                <div key={d.key} className="bar-col">
                  <div className="bar-pair">
                    <span
                      className="bar bar-income"
                      style={{ height: `${Math.max((d.income / maxValue) * 100, d.income > 0 ? 3 : 0)}%` }}
                      title={`${monthLabel(d.key, lang)} income: ${formatNumber(d.income, lang)}`}
                    />
                    <span
                      className="bar bar-expense"
                      style={{ height: `${Math.max((d.expense / maxValue) * 100, d.expense > 0 ? 3 : 0)}%` }}
                      title={`${monthLabel(d.key, lang)} expense: ${formatNumber(d.expense, lang)}`}
                    />
                  </div>
                  <span className="bar-label">{shortMonthLabel(d.key, lang)}</span>
                </div>
              ))}
            </div>
            <div className="chart-axis" aria-hidden="true"><span>0</span><span>{formatNumber(maxValue, lang)}</span></div>
          </>
        )}
      </section>

      <section className={`card ${showData ? '' : 'mobile-only'}`} aria-labelledby="graph-data-title">
        <div className="section-head" style={{ marginBottom: 8 }}>
          <h2 id="graph-data-title" className="section-title">Month by month</h2>
          <Badge tone="neutral">{data.length} months</Badge>
        </div>
        <div className="table-wrap table-wrap-plain">
          <table className="data-table">
            <thead><tr><th>Month</th><th className="num">Income</th><th className="num">Expense</th><th className="num">Net</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.key}>
                  <td className="cell-main">{monthLabel(d.key, lang)}</td>
                  <td className="num"><Money amount={d.income} tone="income" signed /></td>
                  <td className="num"><Money amount={d.expense} tone="expense" signed /></td>
                  <td className="num"><Money amount={d.income - d.expense} tone={d.income - d.expense < 0 ? 'expense' : 'neutral'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- Year at a glance */

export function YearGlancePage() {
  const { records, activeBookId, settings } = useStore();
  const lang = settings.language;
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const years = Array.from({ length: 6 }, (_, i) => currentYear - i);

  const months = Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    const totals = totalsFor(monthTransactions(records, key, activeBookId));
    return { key, ...totals, net: totals.income - totals.expense };
  });
  const totalIncome = months.reduce((s, m) => s + m.income, 0);
  const totalExpense = months.reduce((s, m) => s + m.expense, 0);
  const hasData = months.some((m) => m.income > 0 || m.expense > 0);
  const currentMonthKey = monthKey();

  return (
    <>
      <PageHeader
        title="Year at a Glance"
        description="See every month of the year side by side. Open a month to build its report."
        actions={
          <div className="field field-inline">
            <label className="field-label sr-only" htmlFor="glance-year">Year</label>
            <Select id="glance-year" value={String(year)} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
        }
      />

      <section className="stat-grid stat-grid-3" aria-label="Year totals">
        <div className="card stat-card"><span className="stat-label">Income · {year}</span><Money amount={totalIncome} tone="income" signed size="lg" /></div>
        <div className="card stat-card"><span className="stat-label">Expense · {year}</span><Money amount={totalExpense} tone="expense" signed size="lg" /></div>
        <div className="card stat-card"><span className="stat-label">Net saved · {year}</span><Money amount={totalIncome - totalExpense} tone={totalIncome - totalExpense < 0 ? 'expense' : 'income'} size="lg" /></div>
      </section>

      {!hasData ? (
        <div className="card">
          <EmptyState icon={CalendarRange} title={`No data for ${year}`} body="Add transactions with dates in this year, then come back to compare all twelve months." action={<Link to="/transactions/new" className="btn btn-primary">Add transaction</Link>} />
        </div>
      ) : (
        <div className="year-grid">
          {months.map((m) => {
            const active = m.income > 0 || m.expense > 0;
            const isNow = m.key === currentMonthKey;
            return (
              <Link key={m.key} to={`/reports?month=${m.key}`} className={`card year-cell ${active ? '' : 'is-empty'} ${isNow ? 'is-current' : ''}`} aria-label={`${monthLabel(m.key, lang)}: income ${formatNumber(m.income, lang)}, expense ${formatNumber(m.expense, lang)}. Open report.`}>
                <div className="year-cell-head">
                  <h2>{shortMonthLabel(m.key, lang)}</h2>
                  {isNow && <Badge tone="primary">This month</Badge>}
                </div>
                {active ? (
                  <>
                    <div className="year-line"><span>Income</span><Money amount={m.income} tone="income" size="sm" /></div>
                    <div className="year-line"><span>Expense</span><Money amount={m.expense} tone="expense" size="sm" /></div>
                    <div className="year-line year-net-line"><span>Net</span><Money amount={m.net} tone={m.net < 0 ? 'expense' : 'income'} signed size="sm" /></div>
                  </>
                ) : (
                  <p className="year-empty-text">No activity</p>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <p className="page-note">Select a month card to open its report. Net is income minus expense.</p>
    </>
  );
}

/* ---------------------------------------------------------------- My activity */

export function ActivityPage() {
  const { records, activeBookId, books, settings } = useStore();
  const [month, setMonth] = useState(monthKey());
  const lang = settings.language;
  const [y, m] = month.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const firstWeekday = new Date(y, m - 1, 1).getDay();

  const txs = activeRows(records, 'transaction', activeBookId);
  const dues = activeRows(records, 'due', activeBookId);
  const dayCounts = new Map<number, number>();
  const addDay = (date: string) => {
    if (date.slice(0, 7) !== month) return;
    const day = Number(date.slice(8, 10));
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
  };
  txs.forEach((t) => addDay(String(t.data.date ?? '')));
  dues.forEach((d) => addDay(String(d.data.date ?? '')));
  const activeDays = dayCounts.size;
  const monthTxCount = txs.filter((t) => String(t.data.date ?? '').slice(0, 7) === month).length;
  const monthDueCount = dues.filter((d) => String(d.data.date ?? '').slice(0, 7) === month).length;

  const counters = [
    { label: 'Transactions this month', value: monthTxCount, icon: Wallet },
    { label: 'Dues entries this month', value: monthDueCount, icon: HandCoins },
    { label: 'Wallets', value: activeRows(records, 'wallet', activeBookId).length, icon: Wallet },
    { label: 'Categories', value: activeRows(records, 'category', activeBookId).length, icon: Tags },
    { label: 'Budgets', value: activeRows(records, 'budget', activeBookId).length, icon: Target },
    { label: 'Savings goals', value: activeRows(records, 'goal', activeBookId).length, icon: PiggyBank },
    { label: 'Notes', value: activeRows(records, 'note', activeBookId).length, icon: StickyNote },
    { label: 'Tasks', value: activeRows(records, 'task', activeBookId).length, icon: ListChecks },
    { label: 'Recurring rules', value: activeRows(records, 'recurring', activeBookId).length, icon: Repeat2 },
    { label: 'Quick entries', value: activeRows(records, 'quick', activeBookId).length, icon: Zap },
    { label: 'Books', value: books.length, icon: BookOpen },
  ];

  return (
    <>
      <PageHeader
        title="My Activity"
        description="See the days you used Hishaber Khata and the records you have built."
        actions={<MonthSelect value={month} onChange={setMonth} label="Activity month" />}
      />

      {activeDays === 0 && (
        <div className="card">
          <EmptyState compact icon={Activity} title={`No activity in ${monthLabel(month, lang)}`} body="No transactions or dues entries are dated in this month. Your saved records still count below." />
        </div>
      )}

      <div className="activity-layout">
        <section className="card" aria-labelledby="calendar-title">
          <div className="card-head">
            <div>
              <h2 id="calendar-title">{monthLabel(month, lang)}</h2>
              <p>{activeDays} active {activeDays === 1 ? 'day' : 'days'} this month</p>
            </div>
            <Badge tone="primary">{activeDays} / {daysInMonth} days</Badge>
          </div>
          <div className="calendar-grid" role="grid" aria-label={`Activity calendar for ${monthLabel(month, lang)}`}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className="calendar-weekday" role="columnheader">{d.slice(0, 1)}</span>)}
            {Array.from({ length: firstWeekday }).map((_, i) => <span key={`blank-${i}`} className="calendar-day is-blank" aria-hidden="true" />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const count = dayCounts.get(day) ?? 0;
              const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
              const iso = `${month}-${String(day).padStart(2, '0')}`;
              const label = `${formatDate(iso, lang)}: ${count} ${count === 1 ? 'entry' : 'entries'}`;
              return (
                <span key={day} className={`calendar-day level-${level} ${iso === todayISO() ? 'is-today' : ''}`} title={label} role="gridcell" aria-label={label}>
                  {day}
                </span>
              );
            })}
          </div>
          <div className="calendar-legend" aria-hidden="true">
            <span>Less</span>
            <i className="calendar-swatch level-0" /><i className="calendar-swatch level-1" /><i className="calendar-swatch level-2" /><i className="calendar-swatch level-3" />
            <span>More</span>
          </div>
        </section>

        <section className="card" aria-labelledby="counters-title">
          <div className="card-head">
            <div>
              <h2 id="counters-title">Your records</h2>
              <p>Counts for the active book{books.find((b) => b.id === activeBookId) ? `: ${books.find((b) => b.id === activeBookId)?.name}` : ''}.</p>
            </div>
          </div>
          <div className="counter-grid">
            {counters.map(({ label, value, icon: Icon }) => (
              <div key={label} className="counter-item">
                <span className="tile tile-sm swatch-teal" aria-hidden="true"><Icon size={16} /></span>
                <div>
                  <strong>{formatNumber(value, lang)}</strong>
                  <span>{label}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <p className="page-note">An active day has at least one transaction or dues entry dated on that day. Shading shows how many entries the day has.</p>
    </>
  );
}
