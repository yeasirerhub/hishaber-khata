import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, budgetLimit, budgetSpent, byId, monthTransactions, totalsFor } from '../lib/calc';
import { formatNumber, monthKey, monthLabel } from '../lib/format';
import {
  Badge, Banner, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Money, MonthSelect,
  PageHeader, Progress, Segmented, Select,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

export function BudgetsPage() {
  const { records, activeBookId, settings, remove, update, toast } = useStore();
  const [month, setMonth] = useState(monthKey());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);
  const lang = settings.language;

  const budgets = useMemo(() => activeRows(records, 'budget', activeBookId), [records, activeBookId]);
  const currentMonth = monthKey();

  const rows = useMemo(
    () =>
      budgets
        .filter((b) => b.data.period === 'monthly' || String(b.data.month ?? month) === month)
        .map((b) => {
          const limit = budgetLimit(records, b, month);
          const spent = budgetSpent(records, b, month);
          return { budget: b, limit, spent, remaining: limit - spent, pct: limit > 0 ? spent / limit : 0 };
        }),
    [budgets, records, month],
  );

  const totalLimit = rows.reduce((sum, r) => sum + r.limit, 0);
  const monthExpense = totalsFor(monthTransactions(records, month, activeBookId)).expense;
  const totalRemaining = totalLimit - monthExpense;
  const totalPct = totalLimit > 0 ? monthExpense / totalLimit : 0;
  const overRows = rows.filter((r) => r.limit > 0 && r.spent > r.limit);

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (b: RecordRow) => { setEditing(b); setFormOpen(true); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id, true);
      toast('Budget deleted.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the budget. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const keepAsMonthly = async (b: RecordRow) => {
    try {
      await update(b.id, { data: { ...b.data, period: 'monthly', month: undefined } });
      toast('Budget kept as an every-month budget.', 'success');
    } catch {
      toast('Could not update the budget. Try again.', 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Budgets"
        description="Set spending limits and see how the month is going before it ends."
        actions={
          <>
            <MonthSelect value={month} onChange={setMonth} label="Budget month" />
            <Button icon={Plus} onClick={openNew}>Add budget</Button>
          </>
        }
      />

      {overRows.length > 0 && (
        <Banner tone="danger" icon={AlertTriangle} title="Budget Exceeded!">
          {overRows.length === 1 ? <strong>{overRows[0].budget.data.name}</strong> : `${overRows.length} budgets`} over the limit in {monthLabel(month, lang)}. Review the cards below.
        </Banner>
      )}

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Target}
            title="No Budget"
            body={`You have no budgets for ${monthLabel(month, lang)}. Add a monthly limit or a percentage of your income.`}
            action={<Button icon={Plus} onClick={openNew}>Add budget</Button>}
          />
        </div>
      ) : (
        <>
          <section className="card budget-total" aria-label="Budget summary">
            <div className="budget-total-top">
              <div>
                <span className="stat-label">Total budget · {monthLabel(month, lang)}</span>
                <Money amount={totalLimit} size="lg" />
              </div>
              <div className="budget-total-side">
                <span className="stat-label">Total remaining</span>
                <Money amount={totalRemaining} size="md" tone={totalRemaining < 0 ? 'expense' : 'income'} signed={totalRemaining < 0} />
              </div>
              <div className="budget-total-side">
                <span className="stat-label">Spent</span>
                <Money amount={monthExpense} size="md" tone="expense" signed />
              </div>
            </div>
            <Progress value={monthExpense} max={totalLimit} tone={totalPct > 1 ? 'expense' : totalPct >= 0.8 ? 'warning' : 'primary'} label="Monthly budget used" />
            <div className="budget-mini-meta">
              <span>{totalLimit > 0 ? `${Math.round(totalPct * 100)}% of total budget used` : 'No total limit'}</span>
              <span>{rows.length} {rows.length === 1 ? 'budget' : 'budgets'} this month</span>
            </div>
          </section>

          <div className="budget-grid">
            {rows.map(({ budget: b, limit, spent, remaining, pct }) => {
              const over = limit > 0 && spent > limit;
              const near = !over && pct >= 0.8;
              const ended = b.data.period === 'once' && String(b.data.month ?? '') < currentMonth;
              const cat = byId(records, b.data.categoryId);
              const tone = over ? 'expense' : near ? 'warning' : 'primary';
              return (
                <article key={b.id} className={`card budget-card ${over ? 'is-over' : ''}`}>
                  <div className="budget-card-head">
                    <div className="budget-card-title">
                      <h2>{b.data.name}</h2>
                      <div className="budget-badges">
                        <Badge tone="neutral">{b.data.type === 'percent' ? `Percentage · ${formatNumber(Number(b.data.amount), lang)}%` : 'Fixed'}</Badge>
                        <Badge tone="outline">{b.data.period === 'once' ? 'One month' : 'Every month'}</Badge>
                        {cat && <Badge tone="primary">{cat.data.name}</Badge>}
                      </div>
                    </div>
                    <div className="row-actions">
                      <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(b)} aria-label={`Edit ${b.data.name}`}>Edit</Button>
                      <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(b)} aria-label={`Delete ${b.data.name}`}><span className="sr-only">Delete</span></Button>
                    </div>
                  </div>

                  <div className="budget-amounts">
                    <div>
                      <span className="stat-label">Spent</span>
                      <Money amount={spent} size="md" tone={over ? 'expense' : 'neutral'} />
                    </div>
                    <div className="budget-limit">
                      <span className="stat-label">Limit</span>
                      <Money amount={limit} size="body" />
                    </div>
                  </div>
                  <Progress value={spent} max={limit} tone={tone} label={`${b.data.name} budget used`} />
                  <div className="budget-mini-meta">
                    <span>{limit > 0 ? `${Math.round(pct * 100)}% used` : 'No limit'}</span>
                    <span className={over ? 'tone-expense budget-status-strong' : near ? 'budget-status-strong' : ''}>
                      {over ? `Over limit · over by ${formatNumber(spent - limit, lang)}` : near ? `Within limit · ${formatNumber(remaining, lang)} left (near limit)` : `Within limit · ${formatNumber(remaining, lang)} left`}
                    </span>
                  </div>

                  {over && (
                    <div className="budget-over-box" role="status">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <div>
                        <strong>Budget Exceeded!</strong>
                        <span>Over by <Money amount={spent - limit} size="sm" tone="expense" /></span>
                      </div>
                    </div>
                  )}

                  {ended && (
                    <div className="budget-ended-box" role="status">
                      <div>
                        <strong>This one-month budget has ended.</strong>
                        <span>Keep it as an every-month budget, or delete it.</span>
                      </div>
                      <div className="budget-ended-actions">
                        <Button size="sm" variant="secondary" onClick={() => void keepAsMonthly(b)}>Keep every month</Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleting(b)}>Delete</Button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <p className="page-note">
            Budgets count expense entries only. A budget with no category watches all expenses. A percentage budget recalculates from each month&apos;s income.
          </p>
        </>
      )}

      <BudgetFormModal open={formOpen} onClose={() => setFormOpen(false)} budget={editing} defaultMonth={month} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this budget?"
        body={<div><strong>{deleting?.data.name}</strong> will be removed. Your transactions and categories stay unchanged.</div>}
        confirmLabel="Delete budget"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function BudgetFormModal({
  open,
  onClose,
  budget,
  defaultMonth,
}: {
  open: boolean;
  onClose: () => void;
  budget: RecordRow | null;
  defaultMonth: string;
}) {
  const { records, activeBookId, settings, create, update, toast } = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<'fixed' | 'percent'>('fixed');
  const [amount, setAmount] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'once'>('monthly');
  const [month, setMonth] = useState(defaultMonth);
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${budget?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(budget?.data.name ?? '');
    setType((budget?.data.type as 'fixed' | 'percent') ?? 'fixed');
    setAmount(budget ? String(budget.data.amount ?? '') : '');
    setPeriod((budget?.data.period as 'monthly' | 'once') ?? 'monthly');
    setMonth(String(budget?.data.month ?? defaultMonth));
    setCategoryId(String(budget?.data.categoryId ?? ''));
    setError('');
  }

  const categories = activeRows(records, 'category', activeBookId).filter((c) => c.data.type === 'expense' || c.data.type === 'both');
  const mainCats = categories.filter((c) => !c.data.parentName);
  const lang = settings.language;
  const previewMonth = period === 'once' ? month : defaultMonth;
  const income = totalsFor(monthTransactions(records, previewMonth, activeBookId)).income;
  const value = Number(amount) || 0;
  const computedLimit = type === 'percent' ? Math.round((income * value) / 100) : value;

  const submit = async () => {
    const clean = name.trim();
    if (!clean) { setError('Budget name is required.'); return; }
    if (!(value > 0)) { setError('Enter an amount greater than zero.'); return; }
    if (type === 'percent' && value > 100) { setError('Percentage cannot exceed 100.'); return; }
    if (period === 'once' && !month) { setError('Choose the month for this budget.'); return; }
    setSaving(true);
    try {
      const data: Record<string, any> = {
        ...(budget?.data ?? {}),
        name: clean,
        type,
        amount: value,
        period,
        categoryId,
        month: period === 'once' ? month : undefined,
      };
      if (budget) {
        await update(budget.id, { data });
        toast('Budget updated.', 'success');
      } else {
        await create('budget', data);
        toast('Budget added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the budget.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={budget ? 'Edit budget' : 'Add budget'}
      description="Choose a fixed amount or a percentage of the month's income."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{budget ? 'Save budget' : 'Add budget'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Budget name" htmlFor="budget-name" error={error}>
          <Input id="budget-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Monthly Budget, Food" aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <div className="field">
          <span className="field-label">Budget type</span>
          <Segmented
            className="segmented-block"
            ariaLabel="Budget type"
            value={type}
            onChange={setType}
            options={[
              { value: 'fixed', label: 'Fixed amount' },
              { value: 'percent', label: 'Percentage (%)' },
            ]}
          />
        </div>
        <Field
          label={type === 'percent' ? 'Percentage of income' : 'Budget amount'}
          htmlFor="budget-amount"
          hint={type === 'percent' ? "Counts this share of each month's income. Cannot exceed 100." : undefined}
        >
          <div className="input-group">
            <Input id="budget-amount" type="number" inputMode="decimal" min="0" max={type === 'percent' ? 100 : undefined} step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder="0" />
            <span className="input-addon">{type === 'percent' ? '%' : 'BDT'}</span>
          </div>
        </Field>
        <div className="field">
          <span className="field-label">Period</span>
          <Segmented
            className="segmented-block"
            ariaLabel="Budget period"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'monthly', label: 'Every month' },
              { value: 'once', label: 'One month' },
            ]}
          />
        </div>
        {period === 'once' && (
          <Field label="Budget month" htmlFor="budget-month">
            <Input id="budget-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </Field>
        )}
        <Field label="Category" htmlFor="budget-category" optional hint="Leave as all expenses to watch every expense in the month.">
          <Select id="budget-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">All expenses</option>
            {mainCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
          </Select>
        </Field>
        <div className="budget-preview-box">
          <div>
            <span className="stat-label">{type === 'percent' ? `${formatNumber(value, lang)}% of ${monthLabel(previewMonth, lang)} income` : 'This budget limit'}</span>
            <Money amount={computedLimit} size="md" />
          </div>
          {type === 'percent' ? (
            <p className="row-meta">Month income: {formatNumber(income, lang)}. Limit recalculates when income or the month changes.</p>
          ) : (
            <p className="row-meta">The limit stays the same each month unless you edit it.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}

export { Link };
