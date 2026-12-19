import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, goalSaved } from '../lib/calc';
import { formatDate, todayISO } from '../lib/format';
import {
  Badge, Button, ColorPicker, ConfirmDialog, EmptyState, Field, Input, Modal, Money,
  PageHeader, Progress, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow, Swatch } from '../lib/types';

export function SavingsPage() {
  const { records, activeBookId, remove, toast } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const goals = useMemo(() => activeRows(records, 'goal', activeBookId), [records, activeBookId]);
  const withSaved = goals.map((g) => ({ goal: g, saved: goalSaved(records, g.id), target: Number(g.data.target) || 0 }));
  const ongoing = withSaved.filter((g) => g.saved < g.target);
  const completed = withSaved.filter((g) => g.saved >= g.target);
  const totalSaved = withSaved.reduce((sum, g) => sum + g.saved, 0);
  const totalTarget = withSaved.reduce((sum, g) => sum + g.target, 0);
  const pct = totalTarget > 0 ? totalSaved / totalTarget : 0;

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (g: RecordRow) => { setEditing(g); setFormOpen(true); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      const deposits = records.filter((r) => r.kind === 'saving' && r.data.goalId === deleting.id);
      for (const d of deposits) await remove(d.id, true);
      await remove(deleting.id, true);
      toast('Savings goal deleted.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the goal. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const GoalCard = ({ item }: { item: (typeof withSaved)[number] }) => {
    const { goal, saved, target } = item;
    const complete = saved >= target && target > 0;
    const p = target > 0 ? Math.min(1, saved / target) : 0;
    return (
      <article className={`card goal-card ${complete ? 'is-complete' : ''}`}>
        <div className="goal-card-head">
          <SwatchTile color={goal.data.color} icon={PiggyBank} />
          <div className="row-main">
            <h2>{goal.data.name}</h2>
            <div className="row-meta">{goal.data.note || (complete ? 'Goal achieved' : 'Keep going, little by little.')}</div>
          </div>
          {complete && <Badge tone="success" icon={CheckCircle2}>Goal Achieved</Badge>}
        </div>
        <div className="goal-amounts">
          <div><span className="stat-label">Saved</span><Money amount={saved} size="lg" tone="income" /></div>
          <div className="goal-target"><span className="stat-label">Target</span><Money amount={target} size="body" /></div>
        </div>
        <Progress value={saved} max={target} tone={complete ? 'income' : 'primary'} label={`${goal.data.name} progress`} />
        <div className="budget-mini-meta">
          <span>{Math.round(p * 100)}% saved</span>
          <span>{complete ? 'Completed' : `${(target - saved).toLocaleString('en-US', { maximumFractionDigits: 2 })} to go`}</span>
        </div>
        <div className="goal-actions">
          <Link to={`/savings/${goal.id}`} className="btn btn-primary btn-sm">Open goal</Link>
          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(goal)}>Edit</Button>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(goal)} aria-label={`Delete ${goal.data.name}`}><span className="sr-only">Delete</span></Button>
        </div>
      </article>
    );
  };

  return (
    <>
      <PageHeader
        title="Savings"
        description="Small deposits add up. Track each goal from first taka to achieved."
        actions={<Button icon={Plus} onClick={openNew}>New goal</Button>}
      />

      {goals.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={PiggyBank}
            title="No savings category"
            body="Create a goal like Emergency Fund or New Laptop, then add deposits as you save."
            action={<Button icon={Plus} onClick={openNew}>Create a goal</Button>}
          />
        </div>
      ) : (
        <>
          <section className="card savings-summary" aria-label="Savings summary">
            <div className="savings-summary-top">
              <div>
                <span className="stat-label">Total saved</span>
                <Money amount={totalSaved} size="hero" tone="income" />
              </div>
              <div className="savings-summary-side">
                <span className="stat-label">Total target</span>
                <Money amount={totalTarget} size="md" />
              </div>
            </div>
            <Progress value={totalSaved} max={totalTarget} tone="income" label="All savings progress" />
            <div className="budget-mini-meta">
              <span>{totalTarget > 0 ? `${Math.round(pct * 100)}% of all targets saved` : 'No targets yet'}</span>
              <span>{completed.length} of {goals.length} {goals.length === 1 ? 'goal' : 'goals'} completed</span>
            </div>
          </section>

          <section aria-labelledby="ongoing-title">
            <div className="section-head">
              <h2 id="ongoing-title" className="section-title">Ongoing</h2>
              <span className="row-sub">{ongoing.length} {ongoing.length === 1 ? 'goal' : 'goals'}</span>
            </div>
            {ongoing.length === 0 ? (
              <div className="card"><EmptyState compact icon={PiggyBank} title="No ongoing savings category" body="All goals are complete. Start a new one when you are ready." /></div>
            ) : (
              <div className="goal-grid">{ongoing.map((g) => <GoalCard key={g.goal.id} item={g} />)}</div>
            )}
          </section>

          <section aria-labelledby="completed-title">
            <div className="section-head">
              <h2 id="completed-title" className="section-title">Completed</h2>
              <span className="row-sub">{completed.length}</span>
            </div>
            {completed.length === 0 ? (
              <div className="card"><EmptyState compact icon={CheckCircle2} title="No completed savings category" body="Finished goals will sit here with a Goal Achieved badge." /></div>
            ) : (
              <div className="goal-grid">{completed.map((g) => <GoalCard key={g.goal.id} item={g} />)}</div>
            )}
          </section>

          <p className="page-note">Savings deposits are tracked in their own goal and do not change wallet balances.</p>
        </>
      )}

      <GoalFormModal open={formOpen} onClose={() => setFormOpen(false)} goal={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this savings goal?"
        body={<div><strong>{deleting?.data.name}</strong> and its deposit history will be removed permanently. This cannot be undone.</div>}
        confirmLabel="Delete goal"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function GoalFormModal({ open, onClose, goal }: { open: boolean; onClose: () => void; goal: RecordRow | null }) {
  const { create, update, toast } = useStore();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState<Swatch>('green');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${goal?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(goal?.data.name ?? '');
    setTarget(goal ? String(goal.data.target ?? '') : '');
    setNote(goal?.data.note ?? '');
    setColor((goal?.data.color as Swatch) ?? 'green');
    setError('');
  }

  const submit = async () => {
    const clean = name.trim();
    const value = Number(target);
    if (!clean) { setError('Goal name is required.'); return; }
    if (!(value > 0)) { setError('Enter a target amount greater than zero.'); return; }
    setSaving(true);
    try {
      const data = { ...(goal?.data ?? {}), name: clean, target: value, note: note.trim(), color };
      if (goal) {
        await update(goal.id, { data });
        toast('Goal updated.', 'success');
      } else {
        await create('goal', data);
        toast('Savings goal created.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the goal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit savings goal' : 'New savings goal'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{goal ? 'Save goal' : 'Create goal'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Goal name" htmlFor="goal-name" error={error}>
          <Input id="goal-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Emergency Fund" aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <Field label="Target amount" htmlFor="goal-target" hint="How much you want to save in total.">
          <div className="input-group">
            <Input id="goal-target" type="number" inputMode="decimal" min="0" step="0.01" value={target} onChange={(e) => { setTarget(e.target.value); setError(''); }} placeholder="0" />
            <span className="input-addon">BDT</span>
          </div>
        </Field>
        <Field label="Note" htmlFor="goal-note" optional>
          <Textarea id="goal-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why does this goal matter?" rows={2} />
        </Field>
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} label="Goal colour" />
        </div>
      </div>
    </Modal>
  );
}

export function SavingsDetailPage() {
  const { id } = useParams();
  const { records, activeBookId, remove, update, toast } = useStore();
  const goal = byId(records, id);
  const [depositOpen, setDepositOpen] = useState(false);
  const [editingDeposit, setEditingDeposit] = useState<RecordRow | null>(null);
  const [deletingDeposit, setDeletingDeposit] = useState<RecordRow | null>(null);
  const [goalEditOpen, setGoalEditOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!goal || goal.kind !== 'goal') {
    return (
      <EmptyState
        icon={PiggyBank}
        title="Savings goal not found"
        body="This goal may have been deleted."
        action={<Link to="/savings" className="btn btn-primary">Back to savings</Link>}
      />
    );
  }

  const deposits = activeRows(records, 'saving', activeBookId)
    .filter((d) => d.data.goalId === goal.id)
    .sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)) || b.createdAt.localeCompare(a.createdAt));
  const saved = goalSaved(records, goal.id);
  const target = Number(goal.data.target) || 0;
  const complete = saved >= target && target > 0;
  const pct = target > 0 ? Math.min(1, saved / target) : 0;

  const deleteDeposit = async () => {
    if (!deletingDeposit) return;
    setBusy(true);
    try {
      await remove(deletingDeposit.id, true);
      toast('Deposit removed.', 'success');
      setDeletingDeposit(null);
    } catch {
      toast('Could not remove the deposit.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openAdd = () => { setEditingDeposit(null); setDepositOpen(true); };
  const openEdit = (d: RecordRow) => { setEditingDeposit(d); setDepositOpen(true); };

  return (
    <>
      <PageHeader
        title={goal.data.name}
        description={goal.data.note || 'A savings goal you are growing step by step.'}
        backTo="/savings"
        backLabel="Back to savings"
        actions={
          <>
            <Button variant="secondary" icon={Pencil} onClick={() => setGoalEditOpen(true)}>Edit goal</Button>
            <Button icon={Plus} onClick={openAdd}>Add saving</Button>
          </>
        }
      />

      <section className="card savings-detail-card">
        <div className="goal-card-head">
          <SwatchTile color={goal.data.color} icon={PiggyBank} size="lg" />
          <div className="row-main">
            <span className="stat-label">Saved so far</span>
            <Money amount={saved} size="hero" tone="income" />
            <span className="row-sub">of {target.toLocaleString('en-US', { maximumFractionDigits: 2 })} target</span>
          </div>
          {complete && <Badge tone="success" icon={CheckCircle2}>Goal Achieved</Badge>}
        </div>
        <Progress value={saved} max={target} tone={complete ? 'income' : 'primary'} label={`${goal.data.name} progress`} />
        <div className="budget-mini-meta">
          <span>{Math.round(pct * 100)}% saved</span>
          <span>{complete ? 'Goal achieved. Well done!' : `${(target - saved).toLocaleString('en-US', { maximumFractionDigits: 2 })} still to save`}</span>
        </div>
      </section>

      <section className="card card-flush" aria-labelledby="deposits-title">
        <div className="card-head home-card-pad" style={{ marginBottom: 0 }}>
          <div>
            <h2 id="deposits-title">Deposit history</h2>
            <p>{deposits.length} {deposits.length === 1 ? 'deposit' : 'deposits'}</p>
          </div>
          <Button size="sm" icon={Plus} onClick={openAdd}>Add saving</Button>
        </div>
        {deposits.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title="No deposits yet"
            body="Add your first saving toward this goal."
            action={<Button icon={Plus} onClick={openAdd}>Add saving</Button>}
          />
        ) : (
          <div className="list">
            {deposits.map((d) => (
              <div key={d.id} className="list-row list-row-px">
                <span className="tile tile-sm swatch-green" aria-hidden="true"><PiggyBank size={16} /></span>
                <div className="row-main">
                  <div className="row-title">{d.data.note || 'Saving deposit'}</div>
                  <div className="row-meta">{formatDate(d.data.date)}</div>
                </div>
                <div className="row-end">
                  <Money amount={Number(d.data.amount)} tone="income" signed size="body" />
                </div>
                <div className="row-actions">
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(d)} aria-label={`Edit deposit ${d.data.note || ''}`}><span className="sr-only">Edit</span></Button>
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeletingDeposit(d)} aria-label="Delete deposit"><span className="sr-only">Delete</span></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} goalId={goal.id} deposit={editingDeposit} goalName={goal.data.name} />
      <GoalFormModal open={goalEditOpen} onClose={() => setGoalEditOpen(false)} goal={goal} />

      <ConfirmDialog
        open={Boolean(deletingDeposit)}
        title="Delete this deposit?"
        body={<div><Money amount={Number(deletingDeposit?.data.amount) || 0} /> will be removed from <strong>{goal.data.name}</strong>. This cannot be undone.</div>}
        confirmLabel="Delete deposit"
        loading={busy}
        onCancel={() => setDeletingDeposit(null)}
        onConfirm={() => void deleteDeposit()}
      />
    </>
  );
}

function DepositModal({ open, onClose, goalId, deposit, goalName }: { open: boolean; onClose: () => void; goalId: string; deposit: RecordRow | null; goalName: string }) {
  const { create, update, toast } = useStore();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${deposit?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setAmount(deposit ? String(deposit.data.amount ?? '') : '');
    setDate(deposit?.data.date ?? todayISO());
    setNote(deposit?.data.note ?? '');
    setError('');
  }

  const submit = async () => {
    const value = Number(amount);
    if (!(value > 0)) { setError('Enter an amount greater than zero.'); return; }
    if (!date) { setError('Choose a date.'); return; }
    setSaving(true);
    try {
      const data = { ...(deposit?.data ?? {}), goalId, amount: value, date, note: note.trim() };
      if (deposit) {
        await update(deposit.id, { data });
        toast('Deposit updated.', 'success');
      } else {
        await create('saving', data);
        toast('Saving added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the deposit.');
    } finally {
      setSaving(false);
    }
  };

  void update;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deposit ? 'Edit saving' : `Add saving to ${goalName}`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{deposit ? 'Save saving' : 'Add saving'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Amount" htmlFor="saving-amount" error={error}>
          <div className="input-group">
            <Input id="saving-amount" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder="0" aria-invalid={Boolean(error)} data-autofocus />
            <span className="input-addon">BDT</span>
          </div>
        </Field>
        <Field label="Date" htmlFor="saving-date">
          <Input id="saving-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Note" htmlFor="saving-note" optional>
          <Input id="saving-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Freelance saving" />
        </Field>
      </div>
    </Modal>
  );
}
