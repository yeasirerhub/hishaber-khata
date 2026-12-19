import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Pause, Pencil, Play, Plus, Repeat2, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, nextRecurringDate } from '../lib/calc';
import { formatDate, formatDateTime, formatNumber, todayISO } from '../lib/format';
import { categoryIcon } from '../lib/icons';
import {
  Badge, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Money, PageHeader, Segmented,
  Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** The latest scheduled date on or before today that is not before the start date. */
function latestDue(rule: RecordRow): { iso: string; key: string } | null {
  if (rule.data.active === false) return null;
  const start = String(rule.data.startDate || todayISO());
  const freq = String(rule.data.frequency || 'monthly');
  const time = String(rule.data.time || '09:00');
  const endDate = rule.data.endDate ? String(rule.data.endDate) : '';
  const today = new Date();
  const hh = Number(time.slice(0, 2)) || 9;
  const mm = Number(time.slice(3, 5)) || 0;
  let latest: Date | null = null;

  if (freq === 'monthly') {
    const day = Number(rule.data.day) || Number(start.slice(8, 10)) || 1;
    let y = Number(start.slice(0, 4));
    let m = Number(start.slice(5, 7)) - 1;
    for (let guard = 0; guard < 600; guard += 1) {
      const last = new Date(y, m + 1, 0).getDate();
      const d = new Date(y, m, Math.min(day, last), hh, mm);
      if (d > today) break;
      const iso = `${y}-${pad(m + 1)}-${pad(Math.min(day, last))}`;
      if (iso >= start && (!endDate || iso <= endDate)) latest = d;
      m += 1;
      if (m > 11) { m = 0; y += 1; }
    }
  } else {
    const d = new Date(`${start}T${pad(hh)}:${pad(mm)}:00`);
    for (let guard = 0; guard < 2000 && d <= today; guard += 1) {
      const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (!endDate || iso <= endDate) latest = new Date(d);
      if (freq === 'daily') d.setDate(d.getDate() + 1);
      else if (freq === 'weekly') d.setDate(d.getDate() + 7);
      else if (freq === 'yearly') d.setFullYear(d.getFullYear() + 1);
      else break;
    }
  }
  if (!latest) return null;
  const iso = `${latest.getFullYear()}-${pad(latest.getMonth() + 1)}-${pad(latest.getDate())}`;
  return { iso, key: freq === 'monthly' ? iso.slice(0, 7) : iso };
}

function scheduleText(rule: RecordRow, lang: string): string {
  const time = String(rule.data.time || '09:00');
  const freq = String(rule.data.frequency || 'monthly');
  const start = String(rule.data.startDate || todayISO());
  if (freq === 'daily') return `Every day at ${time}`;
  if (freq === 'weekly') {
    const day = new Date(`${start}T00:00:00`).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { weekday: 'long' });
    return `Every week on ${day} at ${time}`;
  }
  if (freq === 'yearly') return `Every year on ${formatDate(start, lang)} at ${time}`;
  return `Every month on day ${Number(rule.data.day) || Number(start.slice(8, 10))} at ${time}`;
}

export function RecurringPage() {
  const { records, activeBookId, settings, create, update, remove, toast } = useStore();
  const lang = settings.language;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);
  const ranRef = useRef(false);

  const rules = useMemo(() => activeRows(records, 'recurring', activeBookId), [records, activeBookId]);

  // Add one catch-up entry per due rule, once per visit.
  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    void (async () => {
      let added = 0;
      for (const rule of activeRows(records, 'recurring', activeBookId)) {
        const due = latestDue(rule);
        if (!due) continue;
        const lastKey = String(rule.data.lastRunKey || '');
        if (lastKey && due.key <= lastKey) continue;
        try {
          await create('transaction', {
            type: rule.data.type,
            amount: Number(rule.data.amount) || 0,
            walletId: rule.data.walletId,
            categoryId: rule.data.categoryId,
            date: due.iso,
            note: rule.data.note || 'Recurring entry',
            recurringId: rule.id,
          });
          await update(rule.id, { data: { ...rule.data, lastRunKey: due.key } });
          added += 1;
        } catch {
          // A failed catch-up should not block the page.
        }
      }
      if (added > 0) toast(`${added} recurring ${added === 1 ? 'entry was' : 'entries were'} added.`, 'success');
    })();
  }, [records, activeBookId, create, update, toast]);

  const togglePause = async (rule: RecordRow) => {
    try {
      await update(rule.id, { data: { ...rule.data, active: rule.data.active === false } });
      toast(rule.data.active === false ? 'Recurring rule resumed.' : 'Recurring rule paused.', 'success');
    } catch {
      toast('Could not update the rule. Try again.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id, true);
      toast('Recurring rule deleted. Entries already added stay in your books.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the rule.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Recurring transactions"
        description="Save rent, bills, salary and other regular entries once. Hishaber Khata adds them when they are due."
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>Add recurring</Button>}
      />

      {rules.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Repeat2}
            title="No recurring entries yet"
            body="Add a rule for rent, internet, salary or any regular amount. When you open this page on or after the due date, a due entry is added."
            action={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>Add recurring</Button>}
          />
        </div>
      ) : (
        <div className="rule-grid">
          {rules.map((rule) => {
            const next = nextRecurringDate(rule);
            const paused = rule.data.active === false;
            const cat = byId(records, rule.data.categoryId);
            const wallet = byId(records, rule.data.walletId);
            return (
              <article key={rule.id} className={`card rule-card ${paused ? 'is-paused' : ''}`}>
                <div className="rule-card-head">
                  <SwatchTile color={wallet?.data.color || 'teal'} icon={categoryIcon(cat?.data.name)} />
                  <div className="row-main">
                    <h2>{rule.data.note || cat?.data.name || 'Recurring entry'}</h2>
                    <div className="row-meta">{scheduleText(rule, lang)}</div>
                  </div>
                  <Badge tone={paused ? 'neutral' : 'success'}>{paused ? 'Paused' : 'Active'}</Badge>
                </div>
                <div className="rule-amount-row">
                  <span className="stat-label">{rule.data.type === 'income' ? 'Income' : 'Expense'}</span>
                  <Money amount={Number(rule.data.amount)} tone={rule.data.type === 'income' ? 'income' : 'expense'} signed size="lg" />
                </div>
                <div className="rule-meta-list">
                  <div><span>Wallet</span><strong>{wallet?.data.name || 'No wallet'}</strong></div>
                  <div><span>Category</span><strong>{cat?.data.name || 'Uncategorised'}</strong></div>
                  <div><span>Next run</span><strong>{paused ? 'Paused' : next ? formatDateTime(next, lang) : 'Ended'}</strong></div>
                  {rule.data.endDate && <div><span>Ends</span><strong>{formatDate(rule.data.endDate, lang)}</strong></div>}
                </div>
                <div className="rule-actions">
                  <Button variant="secondary" size="sm" icon={paused ? Play : Pause} onClick={() => void togglePause(rule)}>{paused ? 'Resume' : 'Pause'}</Button>
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => { setEditing(rule); setFormOpen(true); }}>Edit</Button>
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(rule)} aria-label={`Delete ${rule.data.note || 'rule'}`}><span className="sr-only">Delete</span></Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="page-note">Due entries are added when you open this page. One catch-up entry is added per rule if you were away. Free daily limits apply to manual entries only.</p>

      <RecurringFormModal open={formOpen} onClose={() => setFormOpen(false)} rule={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this recurring rule?"
        body={<div><strong>{deleting?.data.note || 'This rule'}</strong> will stop adding new entries. Entries already added stay in your books.</div>}
        confirmLabel="Delete rule"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function RecurringFormModal({ open, onClose, rule }: { open: boolean; onClose: () => void; rule: RecordRow | null }) {
  const { records, activeBookId, create, update, toast } = useStore();
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [day, setDay] = useState(String(new Date().getDate()));
  const [startDate, setStartDate] = useState(todayISO());
  const [time, setTime] = useState('09:00');
  const [endDate, setEndDate] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${rule?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setType((rule?.data.type as 'income' | 'expense') ?? 'expense');
    setAmount(rule ? String(rule.data.amount ?? '') : '');
    setWalletId(String(rule?.data.walletId ?? ''));
    setCategoryId(String(rule?.data.categoryId ?? ''));
    setNote(rule?.data.note ?? '');
    setFrequency((rule?.data.frequency as 'daily' | 'weekly' | 'monthly' | 'yearly') ?? 'monthly');
    setDay(String(rule?.data.day ?? new Date().getDate()));
    setStartDate(rule?.data.startDate ?? todayISO());
    setTime(rule?.data.time ?? '09:00');
    setEndDate(rule?.data.endDate ?? '');
    setActive(rule ? rule.data.active !== false : true);
    setError('');
  }

  const wallets = activeRows(records, 'wallet', activeBookId);
  const cats = activeRows(records, 'category', activeBookId).filter((c) => c.data.type === type || c.data.type === 'both');
  const mainCats = cats.filter((c) => !c.data.parentName);

  // Default wallet when opening a new rule.
  useEffect(() => {
    if (open && !walletId && wallets.length) setWalletId((wallets.find((w) => w.data.isDefault) ?? wallets[0]).id);
  }, [open, walletId, wallets]);

  const submit = async () => {
    const value = Number(amount);
    if (!(value > 0)) { setError('Enter an amount greater than zero.'); return; }
    if (!walletId) { setError('Choose a wallet.'); return; }
    if (!categoryId) { setError('Choose a category.'); return; }
    if (!startDate) { setError('Choose a start date.'); return; }
    if (frequency === 'monthly' && !(Number(day) >= 1 && Number(day) <= 31)) { setError('Day of month must be between 1 and 31.'); return; }
    if (endDate && endDate < startDate) { setError('End date cannot be before the start date.'); return; }
    setSaving(true);
    try {
      const data: Record<string, any> = {
        ...(rule?.data ?? {}),
        type, amount: value, walletId, categoryId, note: note.trim(), frequency,
        day: frequency === 'monthly' ? Math.min(Number(day), 31) : undefined,
        startDate, time, endDate: endDate || '', active,
        lastRunKey: rule?.data.lastRunKey ?? '',
      };
      if (rule) {
        await update(rule.id, { data });
        toast('Recurring rule updated.', 'success');
        onClose();
        return;
      }
      const created = await create('recurring', data);
      const due = latestDue(created);
      if (due) {
        await create('transaction', {
          type, amount: value, walletId, categoryId, date: due.iso, note: data.note || 'Recurring entry', recurringId: created.id,
        });
        await update(created.id, { data: { ...data, lastRunKey: due.key } });
        toast('Recurring rule added and the due entry was saved.', 'success');
      } else {
        toast('Recurring rule added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the rule.');
    } finally {
      setSaving(false);
    }
  };

  void formatNumber;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={rule ? 'Edit recurring rule' : 'Add recurring rule'}
      description="Set the amount and schedule. A plain-language preview shows when it will run."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{rule ? 'Save rule' : 'Add rule'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <span className="field-label">Type</span>
          <Segmented
            className="segmented-block"
            ariaLabel="Recurring type"
            value={type}
            onChange={setType}
            options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]}
          />
        </div>
        <div className="form-grid form-grid-2">
          <Field label="Amount" htmlFor="rec-amount" error={error}>
            <div className="input-group">
              <Input id="rec-amount" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder="0" aria-invalid={Boolean(error)} data-autofocus />
              <span className="input-addon">BDT</span>
            </div>
          </Field>
          <Field label="Note" htmlFor="rec-note" optional>
            <Input id="rec-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. House rent" />
          </Field>
          <Field label="Wallet" htmlFor="rec-wallet">
            <Select id="rec-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)}>
              <option value="">Choose a wallet</option>
              {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
            </Select>
          </Field>
          <Field label="Category" htmlFor="rec-cat">
            <Select id="rec-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Choose a category</option>
              {mainCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="form-grid form-grid-2">
          <Field label="Frequency" htmlFor="rec-freq">
            <Select id="rec-freq" value={frequency} onChange={(e) => setFrequency(e.target.value as typeof frequency)}>
              <option value="daily">Every day</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
              <option value="yearly">Every year</option>
            </Select>
          </Field>
          {frequency === 'monthly' && (
            <Field label="Day of month" htmlFor="rec-day" hint="If a month is shorter, the last day is used.">
              <Input id="rec-day" type="number" min="1" max="31" value={day} onChange={(e) => setDay(e.target.value)} />
            </Field>
          )}
          <Field label="Start date" htmlFor="rec-start">
            <Input id="rec-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="Time" htmlFor="rec-time">
            <Input id="rec-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          <Field label="End date" htmlFor="rec-end" optional hint="Leave empty to run with no end date.">
            <Input id="rec-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        </div>
        <div className="switch-row">
          <div className="switch-text">
            <strong>Rule is active</strong>
            <span>Paused rules do not add new entries.</span>
          </div>
          <button type="button" role="switch" aria-checked={active} aria-label="Rule is active" className="switch" onClick={() => setActive((v) => !v)} />
        </div>
        <div className="schedule-preview">
          <CalendarClock size={18} aria-hidden="true" />
          <div>
            <strong>Schedule preview</strong>
            <p>
              {frequency === 'daily' && `Every day at ${time}`}
              {frequency === 'weekly' && `Every week on ${new Date(`${startDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })} at ${time}`}
              {frequency === 'monthly' && `Every month on day ${day || 1} at ${time}`}
              {frequency === 'yearly' && `Every year on ${startDate ? formatDate(startDate) : 'the start date'} at ${time}`}
              {endDate ? `, until ${formatDate(endDate)}.` : ', with no end date.'}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
