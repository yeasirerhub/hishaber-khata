import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2, Zap } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, symbolFor } from '../lib/calc';
import { todayISO } from '../lib/format';
import { categoryIcon } from '../lib/icons';
import {
  Badge, Button, ConfirmDialog, EmptyState, Field, Input, Modal, Money, PageHeader, Segmented,
  Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

export function QuickEntriesPage() {
  const { records, activeBookId, create, remove, toast } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const entries = useMemo(() => activeRows(records, 'quick', activeBookId), [records, activeBookId]);

  const runEntry = async (q: RecordRow) => {
    try {
      await create('transaction', {
        type: q.data.type,
        amount: Number(q.data.amount) || 0,
        walletId: q.data.walletId,
        categoryId: q.data.categoryId,
        date: todayISO(),
        note: q.data.note || q.data.label,
        quickId: q.id,
      });
      toast(`Added: ${q.data.label}.`, 'success');
    } catch {
      toast('Could not add the quick entry. Try again.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id, true);
      toast('Quick entry deleted.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the quick entry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Quick Entries"
        description="Save common entries once, then add them in one tap from Home or here."
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>Make a quick entry</Button>}
      />

      {entries.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Zap}
            title="No Quick Entries"
            body="Make a quick entry for things you add often, like tea, bus fare or daily savings."
            action={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>Make a quick entry</Button>}
          />
        </div>
      ) : (
        <div className="quick-grid">
          {entries.map((q) => {
            const wallet = byId(records, q.data.walletId);
            const cat = byId(records, q.data.categoryId);
            return (
              <article key={q.id} className="card quick-card">
                <div className="quick-card-head">
                  <SwatchTile color={wallet?.data.color || 'teal'} icon={categoryIcon(cat?.data.name)} />
                  <div className="row-main">
                    <h2>{q.data.label}</h2>
                    <div className="row-meta">{wallet?.data.name || 'No wallet'} · {cat?.data.name || 'Uncategorised'}</div>
                  </div>
                  <Money amount={Number(q.data.amount)} tone={q.data.type === 'income' ? 'income' : 'expense'} signed size="md" />
                </div>
                {q.data.note && <p className="quick-note">{q.data.note}</p>}
                <div className="quick-card-foot">
                  <Badge tone={q.data.type === 'income' ? 'success' : 'expense'}>{q.data.type === 'income' ? 'Income' : 'Expense'}</Badge>
                  <div className="row-actions">
                    <Button variant="ghost" size="sm" icon={Pencil} onClick={() => { setEditing(q); setFormOpen(true); }} aria-label={`Edit ${q.data.label}`}><span className="sr-only">Edit</span></Button>
                    <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(q)} aria-label={`Delete ${q.data.label}`}><span className="sr-only">Delete</span></Button>
                    <Button size="sm" icon={Zap} onClick={() => void runEntry(q)}>Add now</Button>
                  </div>
                </div>
              </article>
            );
          })}
          <button type="button" className="card-add quick-add" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={18} aria-hidden="true" /> Make a quick entry
          </button>
        </div>
      )}

      <p className="page-note">“Add now” creates a transaction dated today with the saved amount, wallet and category. Quick entries save time on repeat transactions.</p>

      <QuickFormModal open={formOpen} onClose={() => setFormOpen(false)} entry={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this quick entry?"
        body={<div><strong>{deleting?.data.label}</strong> will be removed from your quick list. Transactions already added stay in your books.</div>}
        confirmLabel="Delete quick entry"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function QuickFormModal({ open, onClose, entry }: { open: boolean; onClose: () => void; entry: RecordRow | null }) {
  const { records, activeBookId, settings, create, update, toast } = useStore();
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${entry?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setLabel(entry?.data.label ?? '');
    setType((entry?.data.type as 'income' | 'expense') ?? 'expense');
    setAmount(entry ? String(entry.data.amount ?? '') : '');
    setWalletId(String(entry?.data.walletId ?? ''));
    setCategoryId(String(entry?.data.categoryId ?? ''));
    setNote(entry?.data.note ?? '');
    setError('');
  }

  const wallets = activeRows(records, 'wallet', activeBookId);
  const cats = activeRows(records, 'category', activeBookId).filter((c) => c.data.type === type || c.data.type === 'both');
  const mainCats = cats.filter((c) => !c.data.parentName);
  const subCats = cats.filter((c) => c.data.parentName);

  useEffect(() => {
    if (open && !walletId && wallets.length) setWalletId((wallets.find((w) => w.data.isDefault) ?? wallets[0]).id);
  }, [open, walletId, wallets]);

  const submit = async () => {
    const clean = label.trim();
    const value = Number(amount);
    if (!(value > 0)) { setError('Enter an amount greater than zero.'); return; }
    if (!walletId) { setError('Choose a wallet.'); return; }
    if (!categoryId) { setError('Choose a category.'); return; }
    if (!clean && !byId(records, categoryId)?.data?.name) { setError('Give this quick entry a short label.'); return; }
    setSaving(true);
    try {
      const data = { ...(entry?.data ?? {}), label: clean, type, amount: value, walletId, categoryId, note: note.trim() };
      if (entry) {
        await update(entry.id, { data });
        toast('Quick entry updated.', 'success');
      } else {
        await create('quick', data);
        toast('Quick entry saved.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the quick entry.');
    } finally {
      setSaving(false);
    }
  };

  void settings;
  void symbolFor;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={entry ? 'Edit quick entry' : 'Make a quick entry'}
      description="Save the usual amount and details. You can change them later."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} icon={Sparkles} onClick={() => void submit()}>{entry ? 'Save quick entry' : 'Save quick entry'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Short label" htmlFor="quick-label" error={error}>
          <Input id="quick-label" value={label} onChange={(e) => { setLabel(e.target.value); setError(''); }} placeholder="e.g. Tea & snack" maxLength={28} aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <div className="field">
          <span className="field-label">Type</span>
          <Segmented className="segmented-block" ariaLabel="Quick entry type" value={type} onChange={setType} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
        </div>
        <div className="form-grid form-grid-2">
          <Field label="Amount" htmlFor="quick-amount">
            <Input id="quick-amount" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder="0" />
          </Field>
          <Field label="Wallet" htmlFor="quick-wallet">
            <Select id="quick-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)}>
              <option value="">Choose a wallet</option>
              {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
            </Select>
          </Field>
          <Field label="Category" htmlFor="quick-cat">
            <Select id="quick-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Choose a category</option>
              {mainCats.length > 0 && <optgroup label="Main categories">{mainCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}</optgroup>}
              {subCats.length > 0 && <optgroup label="Sub-categories">{subCats.map((c) => <option key={c.id} value={c.id}>{c.data.parentName} · {c.data.name}</option>)}</optgroup>}
            </Select>
          </Field>
          <Field label="Note" htmlFor="quick-note" optional>
            <Textarea id="quick-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Text added to the transaction note" rows={2} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
