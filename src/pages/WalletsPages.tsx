import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  History,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, totalWalletBalance, walletBalance } from '../lib/calc';
import { formatDate, todayISO } from '../lib/format';
import {
  Badge, Button, ColorPicker, ConfirmDialog, EmptyState, Field, Input, Modal, Money,
  PageHeader, Progress, Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow, Swatch } from '../lib/types';

/* ---------------------------------------------------------------- Modals */

export function WalletFormModal({
  open,
  onClose,
  wallet,
}: {
  open: boolean;
  onClose: () => void;
  wallet?: RecordRow;
}) {
  const { records, activeBookId, create, update, updateSettings, settings, toast } = useStore();
  const [name, setName] = useState(wallet?.data.name ?? '');
  const [balance, setBalance] = useState(wallet ? String(walletBalance(records, wallet.id)) : '');
  const [starting, setStarting] = useState(wallet ? String(wallet.data.openingBalance ?? 0) : '');
  const [color, setColor] = useState<Swatch>((wallet?.data.color as Swatch) || 'teal');
  const [isDefault, setIsDefault] = useState(Boolean(wallet?.data.isDefault) || activeRows(records, 'wallet', activeBookId).length === 0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const wallets = activeRows(records, 'wallet', activeBookId);
  const editing = Boolean(wallet);

  // Keep form values in sync when modal switches between new and edit.
  const [lastKey, setLastKey] = useState('');
  const key = `${open}-${wallet?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(wallet?.data.name ?? '');
    setBalance(wallet ? String(walletBalance(records, wallet.id)) : '');
    setStarting(wallet ? String(wallet.data.openingBalance ?? 0) : '');
    setColor((wallet?.data.color as Swatch) || 'teal');
    setIsDefault(Boolean(wallet?.data.isDefault) || wallets.length === 0);
    setError('');
  }

  const submit = async () => {
    const clean = name.trim();
    if (!clean) { setError('Wallet name is required.'); return; }
    if (wallets.some((w) => w.id !== wallet?.id && String(w.data.name).toLowerCase() === clean.toLowerCase())) {
      setError('A wallet with this name already exists.');
      return;
    }
    const opening = Number(editing ? starting : balance);
    if (Number.isNaN(opening)) { setError('Enter a valid balance.'); return; }
    setSaving(true);
    try {
      // If the current balance was changed in edit mode, move the starting balance by the difference.
      let openingBalance = opening;
      if (editing && wallet) {
        const current = walletBalance(records, wallet.id);
        const desired = Number(balance);
        if (!Number.isNaN(desired) && desired !== current) openingBalance = Number(wallet.data.openingBalance ?? 0) + (desired - current);
      }
      const data = { name: clean, openingBalance: Math.round(openingBalance * 100) / 100, color, isDefault };
      if (isDefault) {
        for (const w of wallets) {
          if (w.id !== wallet?.id && w.data.isDefault) await update(w.id, { data: { ...w.data, isDefault: false } });
        }
      }
      if (editing && wallet) {
        await update(wallet.id, { data: { ...wallet.data, ...data } });
        toast('Wallet updated.', 'success');
      } else {
        await create('wallet', data);
        if (isDefault) {
          for (const w of wallets) {
            if (w.data.isDefault) await update(w.id, { data: { ...w.data, isDefault: false } });
          }
        }
        toast('Wallet added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the wallet. Try again.');
    } finally {
      setSaving(false);
    }
  };

  void settings;
  void updateSettings;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit wallet' : 'New wallet'}
      description="Wallets hold your money: cash, mobile wallet, or bank account."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{editing ? 'Save wallet' : 'Add wallet'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Wallet name" htmlFor="wallet-name" error={error}>
          <Input id="wallet-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Cash, bKash, Bank" aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <Field
          label={editing ? 'Current balance' : 'Starting balance'}
          htmlFor="wallet-balance"
          hint={editing ? 'Change it to adjust the wallet balance. The difference is saved in the starting balance.' : 'Money already in this wallet before you add entries.'}
        >
          <div className="input-group">
            <Input id="wallet-balance" type="number" inputMode="decimal" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0" />
            <span className="input-addon">BDT</span>
          </div>
        </Field>
        {editing && (
          <Field label="Starting balance" htmlFor="wallet-starting" hint="Used to calculate the current balance together with entries.">
            <Input id="wallet-starting" type="number" inputMode="decimal" step="0.01" value={starting} onChange={(e) => setStarting(e.target.value)} />
          </Field>
        )}
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} label="Wallet colour" />
        </div>
        <div className="switch-row">
          <div className="switch-text">
            <strong>Default wallet</strong>
            <span>New transactions pick this wallet first.</span>
          </div>
          <button type="button" role="switch" aria-checked={isDefault} aria-label="Default wallet" className="switch" onClick={() => setIsDefault((v) => !v)} />
        </div>
      </div>
    </Modal>
  );
}

export function TransferModal({
  open,
  onClose,
  fromWalletId,
}: {
  open: boolean;
  onClose: () => void;
  fromWalletId?: string;
}) {
  const { records, activeBookId, create, toast } = useStore();
  const wallets = activeRows(records, 'wallet', activeBookId);
  const [from, setFrom] = useState(fromWalletId ?? wallets[0]?.id ?? '');
  const [to, setTo] = useState(wallets.find((w) => w.id !== (fromWalletId ?? wallets[0]?.id))?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      const f = fromWalletId && wallets.some((w) => w.id === fromWalletId) ? fromWalletId : wallets[0]?.id ?? '';
      setFrom(f);
      setTo(wallets.find((w) => w.id !== f)?.id ?? '');
      setAmount(''); setDate(todayISO()); setNote(''); setError('');
    }
  }

  const fromBalance = from ? walletBalance(records, from) : 0;
  const value = Number(amount) || 0;

  const submit = async () => {
    if (wallets.length < 2) { setError('At least 2 wallets are required to transfer.'); return; }
    if (!from || !to) { setError('Choose both wallets.'); return; }
    if (from === to) { setError('Choose two different wallets.'); return; }
    if (!(value > 0)) { setError('Enter an amount greater than zero.'); return; }
    if (value > fromBalance) { setError(`Not enough balance in ${byId(records, from)?.data.name ?? 'this wallet'}. Available: ${fromBalance.toLocaleString()}.`); return; }
    setSaving(true);
    try {
      await create('transfer', { fromWalletId: from, toWalletId: to, amount: value, date, note: note.trim() });
      toast('Transfer saved.', 'success');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the transfer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer money"
      description="Move money between two of your wallets. Transfers do not count as income or expense."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={wallets.length < 2} onClick={() => void submit()}>Transfer</Button>
        </>
      }
    >
      {wallets.length < 2 ? (
        <EmptyState compact icon={ArrowLeftRight} title="At least 2 wallets are required to transfer" body="Add another wallet first, then move money between them." />
      ) : (
        <div className="form-grid">
          <div className="form-grid form-grid-2">
            <Field label="From wallet" htmlFor="transfer-from">
              <Select id="transfer-from" value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value === to) setTo(wallets.find((w) => w.id !== e.target.value)?.id ?? ''); }}>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
              </Select>
            </Field>
            <Field label="To wallet" htmlFor="transfer-to">
              <Select id="transfer-to" value={to} onChange={(e) => setTo(e.target.value)}>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
              </Select>
            </Field>
          </div>
          {from && (
            <p className="transfer-preview">
              <span>{byId(records, from)?.data.name} balance: <strong>{fromBalance.toLocaleString()}</strong></span>
              <span aria-hidden="true">→</span>
              <span>After transfer: <strong>{(fromBalance - value).toLocaleString()}</strong></span>
            </p>
          )}
          <Field label="Amount" htmlFor="transfer-amount" error={error}>
            <Input id="transfer-amount" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} placeholder="0" aria-invalid={Boolean(error)} />
          </Field>
          <Field label="Date" htmlFor="transfer-date">
            <Input id="transfer-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Note" htmlFor="transfer-note" optional>
            <Textarea id="transfer-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Cash withdrawal" rows={2} />
          </Field>
        </div>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------- Wallets */

export function WalletsPage() {
  const { records, activeBookId, remove, update, toast } = useStore();
  const navigate = useNavigate();
  const wallets = useMemo(() => activeRows(records, 'wallet', activeBookId), [records, activeBookId]);
  const total = useMemo(() => totalWalletBalance(records, wallets), [records, wallets]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | undefined>();
  const [transferOpen, setTransferOpen] = useState(false);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const defaultWallet = wallets.find((w) => w.data.isDefault) ?? wallets[0];

  const openNew = () => { setEditing(undefined); setFormOpen(true); };
  const openEdit = (w: RecordRow) => { setEditing(w); setFormOpen(true); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id, true);
      const rest = wallets.filter((w) => w.id !== deleting.id);
      if (deleting.data.isDefault && rest.length) {
        await update(rest[0].id, { data: { ...rest[0].data, isDefault: true } });
      }
      toast('Wallet deleted.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the wallet. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Wallets"
        description="Cash, mobile wallets and bank accounts — all in one place."
        actions={
          <>
            <Button variant="secondary" icon={ArrowLeftRight} onClick={() => setTransferOpen(true)}>Transfer</Button>
            <Button icon={Plus} onClick={openNew}>New wallet</Button>
          </>
        }
      />

      <section className="stat-grid stat-grid-3" aria-label="Wallet summary">
        <div className="stat-hero" style={{ gridColumn: '1 / -1' }}>
          <span className="stat-label"><Wallet size={14} aria-hidden="true" /> Total balance</span>
          <Money amount={total} size="hero" />
          <span className="stat-meta">Across {wallets.length} {wallets.length === 1 ? 'wallet' : 'wallets'}</span>
        </div>
      </section>

      {wallets.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Wallet}
            title="No wallets yet"
            body="Add your first wallet to start tracking balances. Cash is a good start."
            action={<Button icon={Plus} onClick={openNew}>New wallet</Button>}
          />
        </div>
      ) : (
        <div className="wallet-grid">
          {wallets.map((w) => {
            const balance = walletBalance(records, w.id);
            const txCount = activeRows(records, 'transaction', activeBookId).filter((t) => t.data.walletId === w.id).length;
            return (
              <article key={w.id} className={`card wallet-card ${w.data.isDefault ? 'is-default' : ''}`}>
                <div className="wallet-card-top">
                  <SwatchTile color={w.data.color} icon={Wallet} size="lg" />
                  <div className="wallet-card-name">
                    <h2>{w.data.name}</h2>
                    <div className="wallet-badges">
                      {w.data.isDefault && <Badge tone="primary">Default</Badge>}
                      <span className="row-sub">{txCount} {txCount === 1 ? 'entry' : 'entries'}</span>
                    </div>
                  </div>
                </div>
                <div className="wallet-balance">
                  <span className="stat-label">Current balance</span>
                  <Money amount={balance} size="lg" tone={balance < 0 ? 'expense' : 'neutral'} />
                </div>
                <div className="wallet-card-actions">
                  <Button variant="secondary" size="sm" icon={History} onClick={() => navigate(`/wallets/${w.id}/history`)}>History</Button>
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(w)}>Edit</Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    aria-label={`Delete ${w.data.name}`}
                    onClick={() => setDeleting(w)}
                    disabled={wallets.length <= 1}
                    title={wallets.length <= 1 ? 'Keep at least one wallet.' : undefined}
                  >
                    <span className="sr-only">Delete</span>
                  </Button>
                </div>
              </article>
            );
          })}
          <button type="button" className="card-add wallet-add" onClick={openNew}>
            <Plus size={18} aria-hidden="true" /> Add another wallet
          </button>
        </div>
      )}

      {defaultWallet && (
        <p className="page-note">New transactions use <strong>{defaultWallet.data.name}</strong> first. You can change the default wallet in Edit.</p>
      )}

      <WalletFormModal open={formOpen} onClose={() => setFormOpen(false)} wallet={editing} />
      <TransferModal open={transferOpen} onClose={() => setTransferOpen(false)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this wallet?"
        body={<div><strong>{deleting?.data.name}</strong> will be removed. Entries that use it stay in your books, but they will show “No wallet”. This cannot be undone.</div>}
        confirmLabel="Delete wallet"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

/* ---------------------------------------------------------------- Wallet history */

interface WalletEvent {
  key: string;
  date: string;
  sort: string;
  title: string;
  meta: string;
  amount: number; // signed change to this wallet
  kind: 'in' | 'out' | 'start';
  link?: string;
}

export function WalletHistoryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { records, activeBookId, update, toast } = useStore();
  const wallet = byId(records, id);
  const [transferOpen, setTransferOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustMode, setAdjustMode] = useState<'add' | 'subtract'>('add');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustError, setAdjustError] = useState('');
  const [busy, setBusy] = useState(false);

  const events = useMemo<WalletEvent[]>(() => {
    if (!wallet) return [];
    const list: WalletEvent[] = [];
    list.push({
      key: 'start',
      date: String(wallet.createdAt).slice(0, 10),
      sort: `0000-${wallet.createdAt}`,
      title: 'Starting balance',
      meta: 'Opening balance',
      amount: Number(wallet.data.openingBalance) || 0,
      kind: 'start',
    });
    for (const r of records) {
      if (r.deletedAt) continue;
      if (r.kind === 'transaction' && r.data.walletId === wallet.id) {
        const amt = (Number(r.data.amount) || 0) * (r.data.type === 'income' ? 1 : -1);
        list.push({
          key: r.id,
          date: String(r.data.date),
          sort: `${r.data.date}-${r.createdAt}`,
          title: r.data.note || (r.data.type === 'income' ? 'Income' : 'Expense'),
          meta: `${r.data.type === 'income' ? 'Income' : 'Expense'}${r.data.date ? ' · ' + formatDate(r.data.date) : ''}`,
          amount: amt,
          kind: amt >= 0 ? 'in' : 'out',
          link: `/transactions/${r.id}`,
        });
      } else if (r.kind === 'transfer') {
        const amt = Number(r.data.amount) || 0;
        if (r.data.toWalletId === wallet.id) {
          list.push({ key: r.id, date: String(r.data.date), sort: `${r.data.date}-${r.createdAt}`, title: r.data.note || 'Transfer received', meta: `Transfer from ${byId(records, r.data.fromWalletId)?.data.name ?? 'wallet'}`, amount: amt, kind: 'in' });
        }
        if (r.data.fromWalletId === wallet.id) {
          list.push({ key: r.id, date: String(r.data.date), sort: `${r.data.date}-${r.createdAt}`, title: r.data.note || 'Transfer sent', meta: `Transfer to ${byId(records, r.data.toWalletId)?.data.name ?? 'wallet'}`, amount: -amt, kind: 'out' });
        }
      } else if (r.kind === 'due' && r.data.walletId === wallet.id && r.data.settled) {
        const amt = (Number(r.data.amount) || 0) * (r.data.type === 'receive' ? 1 : -1);
        list.push({ key: r.id, date: String(r.data.date), sort: `${r.data.date}-${r.createdAt}`, title: r.data.note || (r.data.type === 'receive' ? 'Dues received' : 'Dues given'), meta: 'Pabodibo entry', amount: amt, kind: amt >= 0 ? 'in' : 'out', link: `/dues/person/${r.data.personId}` });
      }
    }
    return list.sort((a, b) => a.sort.localeCompare(b.sort));
  }, [records, wallet]);

  let running = 0;
  const withRunning = events.map((e) => {
    running += e.amount;
    return { ...e, balance: running };
  });
  const displayEvents = [...withRunning].reverse();

  if (!wallet || wallet.kind !== 'wallet') {
    return (
      <EmptyState
        icon={Wallet}
        title="Wallet not found"
        body="This wallet may have been deleted."
        action={<Link to="/wallets" className="btn btn-primary">Back to wallets</Link>}
      />
    );
  }

  const balance = walletBalance(records, wallet.id);

  const submitAdjust = async () => {
    const value = Number(adjustAmount);
    if (!(value > 0)) { setAdjustError('Enter an amount greater than zero.'); return; }
    if (adjustMode === 'subtract' && value > balance) { setAdjustError('You cannot subtract more than the current balance.'); return; }
    setBusy(true);
    try {
      const opening = Number(wallet.data.openingBalance) || 0;
      await update(wallet.id, { data: { ...wallet.data, openingBalance: opening + (adjustMode === 'add' ? value : -value) } });
      toast(adjustMode === 'add' ? 'Money added to this wallet.' : 'Money subtracted from this wallet.', 'success');
      setAdjustOpen(false);
      setAdjustAmount('');
    } catch {
      setAdjustError('Could not adjust the balance. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={`${wallet.data.name} history`}
        description="Every change to this wallet balance, newest first."
        backTo="/wallets"
        backLabel="Back to wallets"
        actions={
          <>
            <Button variant="secondary" icon={SlidersHorizontal} onClick={() => { setAdjustMode('add'); setAdjustAmount(''); setAdjustError(''); setAdjustOpen(true); }}>Adjust balance</Button>
            <Button icon={ArrowLeftRight} onClick={() => setTransferOpen(true)}>Transfer</Button>
          </>
        }
      />

      <section className="card wallet-history-summary">
        <SwatchTile color={wallet.data.color} icon={Wallet} size="lg" />
        <div className="wallet-history-total">
          <span className="stat-label">Current balance</span>
          <Money amount={balance} size="lg" tone={balance < 0 ? 'expense' : 'neutral'} />
          <span className="row-sub">Starting balance {Number(wallet.data.openingBalance).toLocaleString()}</span>
        </div>
        <div className="wallet-history-bar" aria-hidden="true">
          <Progress value={Math.max(balance, 0)} max={Math.max(balance, Number(wallet.data.openingBalance), 1)} tone="primary" label="Wallet balance scale" />
        </div>
      </section>

      <section className="card card-flush">
        <div className="list">
          {displayEvents.map((e, i) => (
            <div key={`${e.key}-${i}`} className="list-row list-row-px">
              <span className={`tile tile-sm ${e.kind === 'in' ? 'swatch-green' : e.kind === 'out' ? 'swatch-red' : 'swatch-slate'}`} aria-hidden="true">
                {e.kind === 'in' ? <ArrowDownLeft size={16} /> : e.kind === 'out' ? <ArrowUpRight size={16} /> : <Wallet size={16} />}
              </span>
              <div className="row-main">
                <div className="row-title">
                  {e.link ? <Link to={e.link}>{e.title}</Link> : e.title}
                </div>
                <div className="row-meta">{e.meta}</div>
              </div>
              <div className="row-end">
                {e.kind !== 'start' ? (
                  <Money amount={Math.abs(e.amount)} tone={e.amount >= 0 ? 'income' : 'expense'} signed size="body" />
                ) : (
                  <Money amount={e.amount} size="body" />
                )}
                <span className="running-chip">Balance {Math.round(e.balance * 100) / 100 < 0 ? '−' : ''}{new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Math.abs(Math.round(e.balance * 100) / 100))}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="desktop-only form-actions">
        <Button variant="secondary" onClick={() => navigate('/wallets')}>Back to wallets</Button>
        <Button variant="ghost" icon={Check} onClick={() => navigate('/')}>Done</Button>
      </div>

      <TransferModal open={transferOpen} onClose={() => setTransferOpen(false)} fromWalletId={wallet.id} />

      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Adjust wallet balance"
        description="Use this when the real cash in your hand does not match the app."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjustOpen(false)}>Cancel</Button>
            <Button loading={busy} onClick={() => void submitAdjust()}>Save adjustment</Button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field">
            <span className="field-label">Direction</span>
            <div className="segmented segmented-block" role="group" aria-label="Adjustment direction">
              <button type="button" className={`segmented-item ${adjustMode === 'add' ? 'is-selected' : ''}`} aria-pressed={adjustMode === 'add'} onClick={() => { setAdjustMode('add'); setAdjustError(''); }}>Add money</button>
              <button type="button" className={`segmented-item ${adjustMode === 'subtract' ? 'is-selected' : ''}`} aria-pressed={adjustMode === 'subtract'} onClick={() => { setAdjustMode('subtract'); setAdjustError(''); }}>Subtract money</button>
            </div>
          </div>
          <Field label="Amount" htmlFor="adjust-amount" error={adjustError} hint={`Current balance: ${balance.toLocaleString()}`}>
            <Input id="adjust-amount" type="number" inputMode="decimal" min="0" step="0.01" value={adjustAmount} onChange={(e) => { setAdjustAmount(e.target.value); setAdjustError(''); }} placeholder="0" aria-invalid={Boolean(adjustError)} data-autofocus />
          </Field>
          <p className="page-note">This changes the wallet&apos;s starting balance. It is not added as income or expense.</p>
        </div>
      </Modal>
    </>
  );
}
