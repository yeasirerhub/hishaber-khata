import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  HandCoins,
  Headphones,
  PiggyBank,
  Plus,
  ReceiptText,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import {
  activeRows, budgetLimit, budgetSpent, byId, goalSaved, monthTransactions, totalsFor,
  totalWalletBalance,
} from '../lib/calc';
import {
  addMonthsKey, formatDate, formatNumber, monthKey, monthLabel, relativeDay, shortMonthLabel, todayISO,
} from '../lib/format';
import { categoryIcon, greetingWord } from '../lib/icons';
import {
  Badge, Button, EmptyState, IconButton, Money, MonthSelect, PageHeader, Progress, Segmented, SwatchTile,
} from '../components/ui';

export function HomePage() {
  const store = useStore();
  const {
    records, activeBookId, settings, updateSettings, profile, create, toast, books,
  } = store;
  const [month, setMonth] = useState(monthKey());
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [suggestionHidden, setSuggestionHidden] = useState(false);

  const txs = useMemo(() => activeRows(records, 'transaction', activeBookId), [records, activeBookId]);
  const monthTxs = useMemo(() => monthTransactions(records, month, activeBookId), [records, month, activeBookId]);
  const totals = useMemo(() => totalsFor(monthTxs), [monthTxs]);
  const wallets = useMemo(() => activeRows(records, 'wallet', activeBookId), [records, activeBookId]);
  const balance = useMemo(() => totalWalletBalance(records, wallets), [records, wallets]);
  const prevKey = addMonthsKey(month, -1);
  const prevTotals = useMemo(() => totalsFor(monthTransactions(records, prevKey, activeBookId)), [records, prevKey, activeBookId]);

  const filteredTxs = useMemo(() => {
    return [...monthTxs]
      .filter((t) => typeFilter === 'all' || t.data.type === typeFilter)
      .sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)) || b.createdAt.localeCompare(a.createdAt));
  }, [monthTxs, typeFilter]);

  const quickEntries = useMemo(() => activeRows(records, 'quick', activeBookId), [records, activeBookId]);
  const budgets = useMemo(() => activeRows(records, 'budget', activeBookId), [records, activeBookId]);
  const budgetRows = useMemo(
    () =>
      budgets
        .filter((b) => b.data.period === 'monthly' || String(b.data.month ?? month) === month)
        .map((b) => {
          const limit = budgetLimit(records, b, month);
          const spent = budgetSpent(records, b, month);
          return { budget: b, limit, spent, pct: limit > 0 ? spent / limit : 0 };
        })
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3),
    [budgets, records, month],
  );
  const goals = useMemo(() => activeRows(records, 'goal', activeBookId), [records, activeBookId]);
  const goalSavedTotal = goals.reduce((sum, g) => sum + goalSaved(records, g.id), 0);

  const latestTx = [...monthTxs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const quickExists = latestTx && quickEntries.some(
    (q) => q.data.amount === latestTx.data.amount && q.data.categoryId === latestTx.data.categoryId,
  );
  const showSuggestion = Boolean(latestTx) && !quickExists && !suggestionHidden;

  const catName = (id?: string) => byId(records, id)?.data.name as string | undefined;
  const walletName = (id?: string) => byId(records, id)?.data.name as string | undefined;
  const walletColor = (id?: string) => (byId(records, id)?.data.color as string) || 'slate';
  const firstName = (profile.name || '').split(' ')[0] || 'there';
  const lang = settings.language;

  const makeQuickFromLatest = async () => {
    if (!latestTx) return;
    try {
      await create('quick', {
        label: latestTx.data.note?.slice(0, 28) || catName(latestTx.data.categoryId) || 'Quick entry',
        type: latestTx.data.type,
        amount: latestTx.data.amount,
        walletId: latestTx.data.walletId,
        categoryId: latestTx.data.categoryId,
        note: latestTx.data.note || '',
      });
      setSuggestionHidden(true);
      toast('Saved as a quick entry. Next time it is one tap.', 'success');
    } catch {
      toast('Could not save the quick entry. Try again.', 'error');
    }
  };

  const runQuick = async (q: (typeof quickEntries)[number]) => {
    try {
      await create('transaction', {
        type: q.data.type,
        amount: Number(q.data.amount) || 0,
        walletId: q.data.walletId,
        categoryId: q.data.categoryId,
        date: todayISO(),
        note: q.data.note || q.data.label,
      });
      toast(`Added: ${q.data.label}.`, 'success');
    } catch {
      toast('Could not add the quick entry. Try again.', 'error');
    }
  };

  const monthTitle = monthLabel(month, lang);

  return (
    <>
      <PageHeader
        title={`${greetingWord(lang)}, ${firstName}`}
        description={`Here is your khata for ${books.find((b) => b.id === activeBookId)?.name ?? 'your book'}.`}
        actions={
          <>
            <MonthSelect value={month} onChange={setMonth} label="Choose month" />
            <Link to="/reports" className="btn btn-secondary">Reports</Link>
          </>
        }
      />

      <section className="home-stats" aria-label="Money summary">
        <div className="stat-hero">
          <div className="stat-hero-top">
            <span className="stat-label"><Wallet size={14} aria-hidden="true" /> Total balance</span>
            <span className="stat-hero-actions">
              <MonthSelect value={month} onChange={setMonth} label="Choose month" />
              <IconButton
                label={settings.privacy ? 'Turn off privacy mode' : 'Turn on privacy mode'}
                icon={settings.privacy ? X : Eye}
                className="stat-hero-eye"
                onClick={async () => {
                  if (settings.privacy) {
                    await updateSettings({ privacy: false });
                  } else {
                    await updateSettings({ privacy: true });
                    toast('Privacy mode is on. Amounts now show as ***.', 'info');
                  }
                }}
              />
            </span>
          </div>
          <Money amount={balance} size="hero" className="hero-amount" />
          <span className="stat-meta">
            Across {wallets.length} {wallets.length === 1 ? 'wallet' : 'wallets'} · {monthTitle}
          </span>
        </div>

        <div className="card stat-card stat-income">
          <span className="stat-label"><ArrowDownLeft size={14} aria-hidden="true" /> Income</span>
          <Money amount={totals.income} tone="income" signed size="lg" />
          <span className="stat-meta">{monthTxs.filter((t) => t.data.type === 'income').length} entries this month</span>
        </div>

        <div className="card stat-card stat-expense">
          <span className="stat-label"><ArrowUpRight size={14} aria-hidden="true" /> Expense</span>
          <Money amount={totals.expense} tone="expense" signed size="lg" />
          <span className="stat-meta">{monthTxs.filter((t) => t.data.type === 'expense').length} entries this month</span>
        </div>
      </section>

      <div className="home-grid">
        <div className="home-left">
          <section className="card card-flush" aria-labelledby="recent-title">
            <div className="home-card-pad card-head" style={{ marginBottom: 0 }}>
              <div>
                <h2 id="recent-title">Recent transactions</h2>
                <p>{monthTitle} · {filteredTxs.length} {filteredTxs.length === 1 ? 'entry' : 'entries'}</p>
              </div>
              <div className="home-tx-tools">
                <Segmented
                  ariaLabel="Filter transactions by type"
                  value={typeFilter}
                  onChange={setTypeFilter}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'income', label: 'Income' },
                    { value: 'expense', label: 'Expense' },
                  ]}
                />
              </div>
            </div>

            {filteredTxs.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title={typeFilter === 'all' ? 'No entries this month yet' : `No ${typeFilter} entries this month`}
                body="Add your first entry for this month and it will appear here."
                action={<Link to="/transactions/new" className="btn btn-primary"><Plus size={16} aria-hidden="true" /> Add transaction</Link>}
              />
            ) : (
              <>
                <div className="desktop-only" style={{ padding: '0 0 4px' }}>
                  <div className="table-wrap home-table">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Transaction</th>
                          <th>Category</th>
                          <th>Wallet</th>
                          <th>Date</th>
                          <th className="num">Amount</th>
                          <th className="actions-col"><span className="sr-only">Open</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTxs.slice(0, 8).map((t) => {
                          const cn = catName(t.data.categoryId);
                          return (
                            <tr key={t.id}>
                              <td>
                                <Link to={`/transactions/${t.id}`} className="tx-cell">
                                  <SwatchTile color={walletColor(t.data.walletId)} icon={categoryIcon(cn)} size="sm" />
                                  <span>
                                    <span className="cell-main">{t.data.note || (t.data.type === 'income' ? 'Income' : 'Expense')}</span>
                                    <span className="cell-sub">{t.data.type === 'income' ? 'Income' : 'Expense'}</span>
                                  </span>
                                </Link>
                              </td>
                              <td>{cn || 'Uncategorised'}</td>
                              <td>{walletName(t.data.walletId) || 'No wallet'}</td>
                              <td>{formatDate(t.data.date, lang)}</td>
                              <td className="num">
                                <Money amount={Number(t.data.amount)} tone={t.data.type === 'income' ? 'income' : 'expense'} signed />
                              </td>
                              <td className="actions-col">
                                <Link to={`/transactions/${t.id}/edit`} className="btn btn-ghost btn-sm" aria-label={`Edit ${t.data.note || 'transaction'}`}>Edit</Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mobile-only list home-mobile-list">
                  {filteredTxs.slice(0, 8).map((t) => {
                    const cn = catName(t.data.categoryId);
                    return (
                      <Link key={t.id} to={`/transactions/${t.id}`} className="list-row list-row-px">
                        <SwatchTile color={walletColor(t.data.walletId)} icon={categoryIcon(cn)} />
                        <span className="row-main">
                          <span className="row-title">{t.data.note || cn || (t.data.type === 'income' ? 'Income' : 'Expense')}</span>
                          <span className="row-meta">{relativeDay(String(t.data.date), lang)} · {walletName(t.data.walletId) || 'No wallet'}</span>
                        </span>
                        <span className="row-end">
                          <Money amount={Number(t.data.amount)} tone={t.data.type === 'income' ? 'income' : 'expense'} signed size="body" />
                        </span>
                      </Link>
                    );
                  })}
                </div>

                <div className="home-card-foot">
                  <Link to="/reports" className="card-link">View report <ArrowRight size={14} aria-hidden="true" /></Link>
                  <Link to="/transactions/trash" className="card-link subtle-link">Trash</Link>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="home-right">
          <section className="card" aria-labelledby="quick-title">
            <div className="card-head">
              <div>
                <h2 id="quick-title">Quick entries</h2>
                <p>One tap to add a common entry.</p>
              </div>
              <Link to="/quick-entries" className="card-link">Manage</Link>
            </div>
            {quickEntries.length === 0 ? (
              <EmptyState
                compact
                icon={Sparkles}
                title="No quick entries yet"
                body="Save a common expense to add it in one tap."
                action={<Link to="/quick-entries" className="btn btn-secondary btn-sm">Make a quick entry</Link>}
              />
            ) : (
              <div className="quick-scroll">
                {quickEntries.map((q) => {
                  const cn = catName(q.data.categoryId);
                  return (
                    <button key={q.id} type="button" className="quick-chip" onClick={() => void runQuick(q)} aria-label={`Add ${q.data.label}, amount ${formatNumber(Number(q.data.amount), lang)}`}>
                      <SwatchTile color={walletColor(q.data.walletId)} icon={categoryIcon(cn)} size="sm" />
                      <span className="quick-chip-text">
                        <strong>{q.data.label}</strong>
                        <span>{q.data.type === 'income' ? '+' : '−'} {formatNumber(Number(q.data.amount), lang)}</span>
                      </span>
                      <Plus size={16} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {showSuggestion && latestTx && (
            <section className="card suggestion-card" aria-label="Entry suggestion">
              <div className="suggestion-head">
                <span className="tile tile-sm swatch-amber" aria-hidden="true"><Sparkles size={16} /></span>
                <div>
                  <strong>Save this as a quick entry?</strong>
                  <p>
                    “{latestTx.data.note || catName(latestTx.data.categoryId) || 'Last entry'}” for {formatNumber(Number(latestTx.data.amount), lang)} — next time it is one tap.
                  </p>
                </div>
                <IconButton label="Dismiss suggestion" icon={X} onClick={() => setSuggestionHidden(true)} />
              </div>
              <div className="suggestion-actions">
                <Button size="sm" icon={Check} onClick={() => void makeQuickFromLatest()}>Make it a quick entry</Button>
                <Button size="sm" variant="ghost" onClick={() => setSuggestionHidden(true)}>Not now</Button>
              </div>
            </section>
          )}

          <section className="card" aria-labelledby="budget-title">
            <div className="card-head">
              <div>
                <h2 id="budget-title">Budget progress</h2>
                <p>{monthTitle}</p>
              </div>
              <Link to="/budgets" className="card-link">All budgets</Link>
            </div>
            {budgetRows.length === 0 ? (
              <EmptyState
                compact
                icon={Target}
                title="No budget for this month"
                body="Set a spending limit to see your progress here."
                action={<Link to="/budgets" className="btn btn-secondary btn-sm">Set a budget</Link>}
              />
            ) : (
              <div className="budget-mini-list">
                {budgetRows.map(({ budget, limit, spent, pct }) => {
                  const over = spent > limit && limit > 0;
                  const tone = over ? 'expense' : pct >= 0.8 ? 'warning' : 'primary';
                  return (
                    <div key={budget.id} className="budget-mini">
                      <div className="budget-mini-top">
                        <strong>{budget.data.name}</strong>
                        <span className="budget-mini-amounts">
                          <Money amount={spent} size="sm" tone={over ? 'expense' : 'neutral'} /> / {formatNumber(limit, lang)}
                        </span>
                      </div>
                      <Progress value={spent} max={limit} tone={tone} label={`${budget.data.name} budget used`} />
                      <div className="budget-mini-meta">
                        <span>{limit > 0 ? `${Math.round(pct * 100)}% used` : 'No limit'}</span>
                        <span className={over ? 'tone-expense' : ''}>
                          {over ? `${formatNumber(spent - limit, lang)} over` : `${formatNumber(Math.max(limit - spent, 0), lang)} left`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card live-card" aria-label="Live support">
            <span className="tile swatch-teal" aria-hidden="true"><Headphones size={20} /></span>
            <div className="live-card-text">
              <strong>Need a hand?</strong>
              <p>Ask Qora about budgets, dues, or how to read your reports.</p>
            </div>
            <Link to="/support" className="btn btn-secondary btn-sm">Live chat</Link>
          </section>

          <section className="card card-muted" aria-labelledby="last-month-title">
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div>
                <h2 id="last-month-title">Last month</h2>
                <p>{monthLabel(prevKey, lang)}</p>
              </div>
              <Link to="/year-glance" className="card-link">Year view</Link>
            </div>
            <div className="mini-summary-grid">
              <div><span>Income</span><Money amount={prevTotals.income} tone="income" signed size="sm" /></div>
              <div><span>Expense</span><Money amount={prevTotals.expense} tone="expense" signed size="sm" /></div>
              <div><span>Saved</span><Money amount={prevTotals.income - prevTotals.expense} size="sm" /></div>
            </div>
            <div className="savings-mini">
              <span className="savings-mini-icon" aria-hidden="true"><PiggyBank size={16} /></span>
              <span>
                <strong>Savings goals</strong>
                <span>{formatNumber(goalSavedTotal, lang)} saved across {goals.length} {goals.length === 1 ? 'goal' : 'goals'}</span>
              </span>
              <Link to="/savings" className="card-link">Open</Link>
            </div>
          </section>

          <section className="home-due-link">
            <span className="tile tile-sm swatch-green" aria-hidden="true"><HandCoins size={16} /></span>
            <span>
              <strong>Pabodibo</strong>
              <span>{activeRows(records, 'person', activeBookId).length} people in your dues book</span>
            </span>
            <Link to="/dues" className="btn btn-secondary btn-sm">Open</Link>
          </section>
        </div>
      </div>
    </>
  );
}

export function notFoundText(month: string) {
  return `${shortMonthLabel(month)} has no entries yet.`;
}
