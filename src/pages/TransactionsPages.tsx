import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Delete,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, symbolFor, trashRows } from '../lib/calc';
import { daysBetween, formatDate, todayISO } from '../lib/format';
import { categoryIcon } from '../lib/icons';
import {
  Badge, Banner, Button, ConfirmDialog, EmptyState, Field, IconButton, Input, Modal, Money,
  PageHeader, Segmented, Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

export function evalAmount(expr: string): number {
  const cleaned = expr.replace(/[^0-9.+-]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split(/([+-])/);
  let total = parseFloat(parts[0]) || 0;
  for (let i = 1; i < parts.length; i += 2) {
    const n = parseFloat(parts[i + 1]) || 0;
    total = parts[i] === '+' ? total + n : total - n;
  }
  return Math.round(Math.max(total, 0) * 100) / 100;
}

export function Keypad({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const append = (key: string) => {
    if (key === 'back') return onChange(value.slice(0, -1));
    if (key === 'done') {
      (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    if (key === '+' || key === '-') {
      if (!value || !/[0-9.]$/.test(value)) return;
      return onChange(value + key);
    }
    if (key === '.') {
      const last = value.split(/[+-]/).pop() ?? '';
      if (last.includes('.')) return;
      return onChange((value || '0') + '.');
    }
    if (value.length >= 18) return;
    onChange(value + key);
  };
  const keys: [string, string][] = [
    ['7', '7'], ['8', '8'], ['9', '9'], ['back', '⌫'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['+', '+'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['-', '−'],
    ['00', '00'], ['0', '0'], ['.', '.'], ['done', 'Done'],
  ];
  return (
    <div className="keypad" role="group" aria-label="Calculator keypad">
      {keys.map(([key, label]) => (
        <button
          key={key}
          type="button"
          className={`keypad-key ${['+', '-', 'done', 'back'].includes(key) ? 'is-utility' : ''} ${key === 'done' ? 'is-done' : ''}`}
          aria-label={key === 'back' ? 'Backspace' : key === 'done' ? 'Done' : key === '-' ? 'Subtract' : key === '+' ? 'Add' : key}
          onClick={() => append(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function suggestCategory(rows: RecordRow[], bookId: string, type: string, note: string): RecordRow | undefined {
  const text = note.toLowerCase().trim();
  if (!text) return undefined;
  const cats = activeRows(rows, 'category', bookId).filter((c) => c.data.type === type || c.data.type === 'both');
  return cats.find((c) => {
    const name = String(c.data.name).toLowerCase();
    return text.includes(name) || name.split(/\s+/).some((w) => w.length > 3 && text.includes(w));
  });
}

/* ---------------------------------------------------------------- Add / Edit */

export function TransactionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { records, activeBookId, settings, create, update, remove, toast } = useStore();
  const existing = isEdit ? byId(records, id) : undefined;
  const [type, setType] = useState<'income' | 'expense'>(existing?.data.type === 'income' ? 'income' : 'expense');
  const [amountExpr, setAmountExpr] = useState(existing ? String(existing.data.amount ?? '') : '');
  const [walletId, setWalletId] = useState<string>(existing?.data.walletId ?? '');
  const [categoryId, setCategoryId] = useState<string>(existing?.data.categoryId ?? '');
  const [date, setDate] = useState<string>(existing?.data.date ?? todayISO());
  const [note, setNote] = useState<string>(existing?.data.note ?? '');
  const [receipt, setReceipt] = useState<string>(existing?.data.receipt ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedForQuick, setSavedForQuick] = useState<RecordRow | null>(null);
  const [quickSaving, setQuickSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [touchedCategory, setTouchedCategory] = useState(isEdit);

  const wallets = useMemo(() => activeRows(records, 'wallet', activeBookId), [records, activeBookId]);
  const allCats = useMemo(
    () => activeRows(records, 'category', activeBookId).filter((c) => c.data.type === type || c.data.type === 'both'),
    [records, activeBookId, type],
  );
  const mainCats = allCats.filter((c) => !c.data.parentName);
  const selectedCat = byId(records, categoryId);
  const parentName = selectedCat?.data.parentName as string | undefined;
  const selectedMain = mainCats.find((c) => c.data.name === (parentName || selectedCat?.data.name)) ?? mainCats.find((c) => c.id === categoryId);
  const subCats = selectedMain ? allCats.filter((c) => c.data.parentName === selectedMain.data.name && c.id !== selectedMain.id) : [];
  const symbol = symbolFor(settings);
  const suggestion = useMemo(() => suggestCategory(records, activeBookId, type, note), [records, activeBookId, type, note]);

  // Keep default wallet if none is selected.
  useEffect(() => {
    if (!walletId && wallets.length) {
      setWalletId((wallets.find((w) => w.data.isDefault) ?? wallets[0]).id);
    }
  }, [walletId, wallets]);

  // If the type changes in edit mode, drop a category that no longer fits.
  useEffect(() => {
    if (categoryId && !allCats.some((c) => c.id === categoryId) && !allCats.some((c) => c.data.name === parentName)) {
      setCategoryId('');
    }
  }, [allCats, categoryId, parentName]);

  if (isEdit && (!existing || existing.kind !== 'transaction')) {
    return (
      <EmptyState
        icon={Trash2}
        title="Entry not found"
        body="This transaction may have been deleted permanently."
        action={<Link to="/" className="btn btn-primary">Back to Home</Link>}
      />
    );
  }

  const amount = evalAmount(amountExpr);
  const computed = /[+-]/.test(amountExpr) && amountExpr.length > 1 ? amount : null;

  const handleMainCategory = (value: string) => {
    setTouchedCategory(true);
    if (value === '__none') { setCategoryId(''); return; }
    const main = mainCats.find((c) => c.id === value);
    setCategoryId(main ? main.id : value);
  };

  const handleSubCategory = (value: string) => {
    setTouchedCategory(true);
    setCategoryId(value || selectedMain?.id || '');
  };

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((e) => ({ ...e, receipt: 'Choose an image file (JPG or PNG).' }));
      return;
    }
    if (file.size > 300 * 1024) {
      setErrors((e) => ({ ...e, receipt: 'Image is too large. Choose an image under 300 KB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReceipt(String(reader.result || ''));
      setErrors((e) => ({ ...e, receipt: '' }));
    };
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!(amount > 0)) next.amount = 'Enter an amount greater than zero.';
    if (!walletId) next.walletId = 'Choose a wallet.';
    if (!categoryId) next.categoryId = 'Choose a category.';
    if (!date) next.date = 'Choose a date.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const data = {
      type,
      amount,
      walletId,
      categoryId,
      date,
      note: note.trim(),
      receipt,
    };
    try {
      if (isEdit && existing) {
        await update(existing.id, { data, deletedAt: null });
        toast('Transaction updated.', 'success');
        navigate('/');
      } else {
        const row = await create('transaction', data);
        const alreadyQuick = activeRows(records, 'quick', activeBookId).some(
          (q) => Number(q.data.amount) === amount && q.data.categoryId === categoryId,
        );
        if (alreadyQuick) {
          toast('Transaction saved.', 'success');
          navigate('/');
        } else {
          setSavedForQuick(row);
        }
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save the transaction. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const makeQuick = async () => {
    if (!savedForQuick) return;
    setQuickSaving(true);
    try {
      await create('quick', {
        label: savedForQuick.data.note?.slice(0, 28) || byId(records, savedForQuick.data.categoryId)?.data.name || 'Quick entry',
        type: savedForQuick.data.type,
        amount: savedForQuick.data.amount,
        walletId: savedForQuick.data.walletId,
        categoryId: savedForQuick.data.categoryId,
        note: savedForQuick.data.note || '',
      });
      toast('Saved as a quick entry.', 'success');
    } catch {
      toast('Saved the transaction, but could not make the quick entry.', 'error');
    } finally {
      setQuickSaving(false);
      setSavedForQuick(null);
      navigate('/');
    }
  };

  const copyEntry = async () => {
    if (!existing) return;
    setSaving(true);
    try {
      const row = await create('transaction', { ...existing.data, date: todayISO() });
      toast('Entry copied. Change any details you need.', 'success');
      navigate(`/transactions/${row.id}/edit`);
    } catch {
      toast('Could not copy the entry. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!existing) return;
    setDeleting(true);
    try {
      await remove(existing.id);
      toast('Entry moved to trash. You can restore it for 30 days.', 'success');
      navigate('/');
    } catch {
      toast('Could not delete the entry. Try again.', 'error');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit transaction' : 'Add transaction'}
        description={isEdit ? 'Change the details and save.' : 'Record money in or money out.'}
        backTo="/"
      />

      <div className="tx-layout">
        <section className="card tx-form-card">
          <div className="field">
            <span className="field-label">Type</span>
            <Segmented
              className="segmented-block"
              ariaLabel="Transaction type"
              value={type}
              onChange={(v) => setType(v)}
              options={[
                { value: 'income', label: 'Income' },
                { value: 'expense', label: 'Expense' },
              ]}
            />
          </div>

          <div className="desktop-only">
            <Field label="Note" htmlFor="tx-note" optional>
              <Textarea id="tx-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was this for? e.g. Weekly groceries" rows={2} />
            </Field>
            {suggestion && suggestion.id !== categoryId && (
              <button type="button" className="suggestion-chip" onClick={() => { setCategoryId(suggestion.id); setTouchedCategory(true); }}>
                <Sparkles size={14} aria-hidden="true" /> Suggested: {suggestion.data.name} — tap to use
              </button>
            )}
          </div>

          <div className="form-grid form-grid-2">
            <Field label="Wallet" htmlFor="tx-wallet" error={errors.walletId}>
              <Select id="tx-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)} aria-invalid={Boolean(errors.walletId)}>
                <option value="">Choose a wallet</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
              </Select>
            </Field>
            <Field label="Date" htmlFor="tx-date" error={errors.date}>
              <Input id="tx-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
            </Field>
            <Field label="Category" htmlFor="tx-category" error={errors.categoryId}>
              <Select
                id="tx-category"
                value={selectedMain?.id ?? '__none'}
                onChange={(e) => handleMainCategory(e.target.value)}
                aria-invalid={Boolean(errors.categoryId)}
              >
                <option value="__none">Choose a category</option>
                {mainCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
              </Select>
            </Field>
            <Field label="Sub-category" htmlFor="tx-sub" optional hint={!selectedMain ? 'Choose a category first.' : !subCats.length ? 'This category has no sub-categories.' : undefined}>
              <Select
                id="tx-sub"
                value={selectedCat?.data.parentName ? selectedCat.id : ''}
                onChange={(e) => handleSubCategory(e.target.value)}
                disabled={!selectedMain}
              >
                <option value="">None</option>
                {subCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
              </Select>
            </Field>
          </div>

          <div className="mobile-only">
            <Field label="Note" htmlFor="tx-note-m" optional>
              <Textarea id="tx-note-m" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was this for? e.g. Weekly groceries" rows={2} />
            </Field>
            {suggestion && suggestion.id !== categoryId && (
              <button type="button" className="suggestion-chip" onClick={() => { setCategoryId(suggestion.id); setTouchedCategory(true); }}>
                <Sparkles size={14} aria-hidden="true" /> Suggested: {suggestion.data.name} — tap to use
              </button>
            )}
          </div>

          <Field label="Receipt photo" htmlFor="tx-receipt" optional error={errors.receipt || undefined}>
            <input
              ref={fileRef}
              id="tx-receipt"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            {receipt ? (
              <div className="receipt-upload">
                <img src={receipt} alt="Receipt preview" className="receipt-thumb" />
                <div className="receipt-upload-actions">
                  <Button variant="secondary" size="sm" icon={ImagePlus} onClick={() => fileRef.current?.click()}>Change photo</Button>
                  <Button variant="ghost" size="sm" icon={X} onClick={() => setReceipt('')}>Remove</Button>
                </div>
              </div>
            ) : (
              <button type="button" className="upload-drop" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={18} aria-hidden="true" /> Add a receipt photo (under 300 KB)
              </button>
            )}
          </Field>

          <div className="desktop-only tx-form-actions">
            <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
            {isEdit && existing && (
              <>
                <Button variant="ghost" icon={Copy} onClick={() => void copyEntry()} disabled={saving}>Copy entry</Button>
                <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)} disabled={saving}>Delete</Button>
              </>
            )}
            <Button icon={Save} loading={saving} onClick={() => void submit()}>Save transaction</Button>
          </div>
        </section>

        <aside className="card tx-amount-card" aria-label="Amount">
          <div className="field">
            <label className="field-label" htmlFor="tx-amount">Amount</label>
            <div className={`amount-box ${errors.amount ? 'has-error' : ''}`}>
              <span className="amount-symbol" aria-hidden="true">{symbol}</span>
              <input
                id="tx-amount"
                className="amount-input"
                value={amountExpr}
                onChange={(e) => { setAmountExpr(e.target.value.replace(/[^0-9.+\-]/g, '').slice(0, 18)); if (errors.amount) setErrors((x) => ({ ...x, amount: '' })); }}
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                aria-invalid={Boolean(errors.amount)}
              />
            </div>
            {computed !== null && <p className="field-hint">= {symbol}{computed.toLocaleString()}</p>}
            {errors.amount && <p className="field-error" role="alert">{errors.amount}</p>}
          </div>

          <Keypad value={amountExpr} onChange={setAmountExpr} />

          <div className="tx-summary">
            <span>{type === 'income' ? 'Money in' : 'Money out'}</span>
            <Money amount={amount} tone={amount > 0 ? (type === 'income' ? 'income' : 'expense') : 'neutral'} signed size="md" />
          </div>

          {isEdit && existing && (
            <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Button variant="secondary" icon={Copy} onClick={() => void copyEntry()} disabled={saving}>Copy entry</Button>
              <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)} disabled={saving}>Delete entry</Button>
            </div>
          )}
        </aside>
      </div>

      <div className="mobile-only sticky-form-footer">
        <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
        <Button icon={Save} loading={saving} onClick={() => void submit()}>Save</Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Move this entry to trash?"
        body={<div>This entry will be moved to trash. You can restore it for 30 days.</div>}
        confirmLabel="Move to trash"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void doDelete()}
      />

      <Modal
        open={Boolean(savedForQuick)}
        onClose={() => { setSavedForQuick(null); navigate('/'); }}
        title="Transaction saved"
        description="Make it a quick entry?"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setSavedForQuick(null); navigate('/'); }}>No, thanks</Button>
            <Button icon={Check} loading={quickSaving} onClick={() => void makeQuick()}>Yes, make it quick</Button>
          </>
        }
      >
        <div className="saved-quick-preview">
          <SwatchTile color={byId(records, savedForQuick?.data.walletId)?.data.color || 'teal'} icon={categoryIcon(byId(records, savedForQuick?.data.categoryId)?.data.name)} />
          <div>
            <strong>{savedForQuick?.data.note || byId(records, savedForQuick?.data.categoryId)?.data.name || 'This entry'}</strong>
            <p>Next time, add it in one tap from Home. You can edit or delete the quick entry later.</p>
          </div>
          <Money amount={Number(savedForQuick?.data.amount) || 0} tone={savedForQuick?.data.type === 'income' ? 'income' : 'expense'} signed />
        </div>
      </Modal>
    </>
  );
}

/* ---------------------------------------------------------------- Detail */

export function TransactionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { records, create, remove, restore, toast } = useStore();
  const row = byId(records, id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [viewReceipt, setViewReceipt] = useState(false);

  if (!row || row.kind !== 'transaction') {
    return (
      <EmptyState
        icon={Trash2}
        title="Entry not found"
        body="This transaction may have been removed permanently."
        action={<Link to="/" className="btn btn-primary">Back to Home</Link>}
      />
    );
  }

  const cat = byId(records, row.data.categoryId);
  const wallet = byId(records, row.data.walletId);
  const isDeleted = Boolean(row.deletedAt);

  const copy = async () => {
    setBusy(true);
    try {
      const created = await create('transaction', { ...row.data, date: todayISO() });
      toast('Entry copied. Change any details you need.', 'success');
      navigate(`/transactions/${created.id}/edit`);
    } catch {
      toast('Could not copy the entry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const softDelete = async () => {
    setBusy(true);
    try {
      await remove(row.id);
      setConfirmDelete(false);
      toast('Entry moved to trash. You can restore it for 30 days.', 'success');
      navigate('/transactions/trash');
    } catch {
      toast('Could not delete the entry.', 'error');
      setBusy(false);
    }
  };

  const doRestore = async () => {
    setBusy(true);
    try {
      await restore(row.id);
      toast('Entry restored.', 'success');
    } catch {
      toast('Could not restore the entry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Transaction details"
        backTo={isDeleted ? '/transactions/trash' : '/'}
        backLabel={isDeleted ? 'Back to trash' : 'Back to Home'}
        actions={!isDeleted ? (
          <>
            <Link to={`/transactions/${row.id}/edit`} className="btn btn-secondary"><Pencil size={16} aria-hidden="true" /> Edit</Link>
            <Button variant="secondary" icon={Copy} loading={busy} onClick={() => void copy()}>Copy</Button>
          </>
        ) : undefined}
      />

      {isDeleted && (
        <Banner
          tone="warning"
          title="This entry is in the trash"
          action={<Button variant="secondary" size="sm" icon={RotateCcw} loading={busy} onClick={() => void doRestore()}>Restore</Button>}
        >
          Trash items are kept for 30 days from the day you delete them.
        </Banner>
      )}

      <div className="detail-grid">
        <section className="card detail-amount-card">
          <span className={`tile tile-lg ${row.data.type === 'income' ? 'swatch-green' : 'swatch-red'}`} aria-hidden="true">
            {row.data.type === 'income' ? <ArrowDownLeft size={24} /> : <ArrowUpRight size={24} />}
          </span>
          <Badge tone={row.data.type === 'income' ? 'success' : 'expense'}>{row.data.type === 'income' ? 'Income' : 'Expense'}</Badge>
          <Money amount={Number(row.data.amount)} tone={row.data.type === 'income' ? 'income' : 'expense'} signed size="hero" forceShow />
          <p>{row.data.note || 'No note added'}</p>
        </section>

        <section className="card">
          <h2 className="section-title" style={{ marginBottom: 10 }}>Details</h2>
          <div className="info-list">
            <div className="info-row"><span className="info-label">Category</span><span className="info-value">{cat?.data.name ?? 'Uncategorised'}{cat?.data.parentName ? ` · ${cat.data.parentName}` : ''}</span></div>
            <div className="info-row"><span className="info-label">Wallet</span><span className="info-value">{wallet?.data.name ?? 'No wallet'}</span></div>
            <div className="info-row"><span className="info-label">Date</span><span className="info-value">{formatDate(row.data.date)}</span></div>
            <div className="info-row"><span className="info-label">Receipt</span><span className="info-value">{row.data.receipt ? 'Attached' : 'No receipt'}</span></div>
          </div>
          {row.data.receipt && (
            <div className="receipt-view">
              <img src={row.data.receipt} alt="Receipt for this transaction" className="receipt-preview" />
              <Button variant="secondary" size="sm" icon={ImagePlus} onClick={() => setViewReceipt(true)}>View receipt</Button>
            </div>
          )}
        </section>
      </div>

      {!isDeleted && (
        <div className="detail-danger card">
          <div>
            <strong>Delete this entry?</strong>
            <p>It moves to the trash. You can restore it for 30 days.</p>
          </div>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Move this entry to trash?"
        body={<div>This entry will be moved to trash. You can restore it for 30 days.</div>}
        confirmLabel="Move to trash"
        loading={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void softDelete()}
      />

      <Modal open={viewReceipt} onClose={() => setViewReceipt(false)} title="Receipt" size="lg">
        {row.data.receipt && <img src={row.data.receipt} alt="Receipt full view" className="receipt-full" />}
      </Modal>
    </>
  );
}

/* ---------------------------------------------------------------- Trash */

export function TransactionTrashPage() {
  const { records, activeBookId, remove, restore, toast } = useStore();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<'selected' | 'all' | null>(null);
  const [busy, setBusy] = useState(false);

  const items = useMemo(
    () =>
      trashRows(records, 'transaction', activeBookId).sort((a, b) =>
        String(b.deletedAt).localeCompare(String(a.deletedAt)),
      ),
    [records, activeBookId],
  );

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => (prev.size === items.length ? new Set() : new Set(items.map((i) => i.id))));
  };

  const restoreIds = async (ids: string[]) => {
    if (!ids.length) return;
    setBusy(true);
    let done = 0;
    try {
      for (const id of ids) {
        await restore(id);
        done += 1;
      }
      toast(`${done} ${done === 1 ? 'entry' : 'entries'} restored.`, 'success');
      setSelected(new Set());
    } catch {
      toast('Could not restore every entry. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const deleteIds = async (permanent: boolean) => {
    const ids = confirm === 'all' ? items.map((i) => i.id) : [...selected];
    if (!ids.length) return;
    setBusy(true);
    try {
      for (const id of ids) await remove(id, permanent);
      toast(permanent ? 'Deleted forever.' : 'Moved to trash.', 'success');
      setSelected(new Set());
      setConfirm(null);
    } catch {
      toast('Could not delete every entry. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const selectedItems = items.filter((i) => selected.has(i.id));
  const nameOf = (id?: string) => byId(records, id)?.data.name as string | undefined;
  const catName = (id?: string) => byId(records, id)?.data.name as string | undefined;

  return (
    <>
      <PageHeader
        title="Transaction trash"
        description="Deleted entries stay here for 30 days. Restore them or delete them forever."
        backTo="/"
        backLabel="Back to Home"
      />

      <Banner tone="info" icon={RotateCcw}>
        Trash keeps entries for 30 days. After that, they are removed automatically.
      </Banner>

      {items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Trash2}
            title="Trash is empty"
            body="Deleted transactions will appear here for 30 days before they are removed."
            action={<Link to="/" className="btn btn-primary">Back to Home</Link>}
          />
        </div>
      ) : (
        <>
          <div className="selection-bar card">
            <label className="check-row" style={{ padding: 0 }}>
              <input type="checkbox" checked={selected.size === items.length && items.length > 0} onChange={toggleAll} />
              <span>Select all ({items.length})</span>
            </label>
            <div className="selection-actions">
              <Button variant="secondary" size="sm" icon={RotateCcw} disabled={!selected.size || busy} onClick={() => void restoreIds([...selected])}>
                Restore selected
              </Button>
              <Button variant="secondary" size="sm" icon={RotateCcw} disabled={busy} onClick={() => void restoreIds(items.map((i) => i.id))}>
                Restore all
              </Button>
              <Button variant="danger" size="sm" icon={Trash2} disabled={!selected.size || busy} onClick={() => setConfirm('selected')}>
                Delete forever
              </Button>
            </div>
          </div>

          <div className="desktop-only table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 44 }}><span className="sr-only">Select</span></th>
                  <th>Transaction</th>
                  <th>Category</th>
                  <th>Deleted</th>
                  <th>Days left</th>
                  <th className="num">Amount</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => {
                  const daysLeft = Math.max(0, 30 - daysBetween(String(t.deletedAt).slice(0, 10)));
                  return (
                    <tr key={t.id}>
                      <td><input type="checkbox" aria-label={`Select ${t.data.note || 'transaction'}`} checked={selected.has(t.id)} onChange={() => toggle(t.id)} style={{ width: 18, height: 18, accentColor: 'var(--color-primary)' }} /></td>
                      <td>
                        <span className="cell-main">{t.data.note || 'No note'}</span>
                        <span className="cell-sub">{nameOf(t.data.walletId) || 'No wallet'} · {formatDate(t.data.date)}</span>
                      </td>
                      <td>{catName(t.data.categoryId) || 'Uncategorised'}</td>
                      <td>{formatDate(String(t.deletedAt).slice(0, 10))}</td>
                      <td><Badge tone={daysLeft <= 1 ? 'danger' : 'neutral'}>{daysLeft <= 0 ? 'Last day' : `${daysLeft} days`}</Badge></td>
                      <td className="num"><Money amount={Number(t.data.amount)} tone={t.data.type === 'income' ? 'income' : 'expense'} signed /></td>
                      <td className="actions-col">
                        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void restoreIds([t.id])}>Restore</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-only card card-flush">
            <div className="list">
              {items.map((t) => {
                const daysLeft = Math.max(0, 30 - daysBetween(String(t.deletedAt).slice(0, 10)));
                return (
                  <div key={t.id} className="list-row list-row-px">
                    <input type="checkbox" aria-label={`Select ${t.data.note || 'transaction'}`} checked={selected.has(t.id)} onChange={() => toggle(t.id)} style={{ width: 20, height: 20, accentColor: 'var(--color-primary)', flex: 'none' }} />
                    <span className="row-main">
                      <span className="row-title">{t.data.note || catName(t.data.categoryId) || 'Transaction'}</span>
                      <span className="row-meta">{daysLeft <= 0 ? 'Last day' : `${daysLeft} days left`} · {formatDate(t.data.date)}</span>
                    </span>
                    <span className="row-end">
                      <Money amount={Number(t.data.amount)} tone={t.data.type === 'income' ? 'income' : 'expense'} signed size="body" />
                      <button type="button" className="text-link" disabled={busy} onClick={() => void restoreIds([t.id])}>Restore</button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title="Delete forever?"
        body={
          <div>
            <strong>{confirm === 'all' ? `All ${items.length} entries` : `${selectedItems.length} selected ${selectedItems.length === 1 ? 'entry' : 'entries'}`}</strong> will be removed permanently. This cannot be undone.
          </div>
        }
        confirmLabel="Delete forever"
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void deleteIds(true)}
      />
    </>
  );
}

export { IconButton };
