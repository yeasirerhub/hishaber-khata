import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDownLeft, ArrowUpRight, Check, Copy, FileText, HandCoins, MessageCircle, Pencil, Phone, Plus,
  RotateCcw, Share2, Trash2, UserPlus, Users,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, personBalance, trashRows, walletBalance } from '../lib/calc';
import { daysBetween, formatDate, formatNumber, initials, todayISO } from '../lib/format';
import { categoryIcon } from '../lib/icons';
import {
  Avatar, Badge, Banner, Button, ColorPicker, ConfirmDialog, EmptyState, Field, IconButton, Input,
  Modal, Money, PageHeader, SearchInput, Segmented, Select, SwatchTile, Textarea,
} from '../components/ui';
import { Keypad, evalAmount } from './TransactionsPages';
import type { RecordRow, Swatch } from '../lib/types';

/* ---------------------------------------------------------------- Pabodibo home */

export function DuesHomePage() {
  const { records, activeBookId, settings } = useStore();
  const [search, setSearch] = useState('');
  const lang = settings.language;

  const people = useMemo(() => activeRows(records, 'person', activeBookId), [records, activeBookId]);
  const peopleWithBalance = people
    .map((p) => ({ person: p, balance: personBalance(records, p.id) }))
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  const totalReceive = peopleWithBalance.filter((p) => p.balance > 0).reduce((s, p) => s + p.balance, 0);
  const totalGive = peopleWithBalance.filter((p) => p.balance < 0).reduce((s, p) => s + Math.abs(p.balance), 0);
  const q = search.trim().toLowerCase();
  const filtered = peopleWithBalance.filter(({ person }) => {
    if (!q) return true;
    return String(person.data.name ?? '').toLowerCase().includes(q) || String(person.data.phone ?? '').includes(q);
  });

  return (
    <>
      <PageHeader
        title="Pabodibo"
        description="Remember who owes you and whom you owe. Every person has a simple running ledger."
        actions={
          <>
            <Link to="/dues/trash" className="btn btn-secondary"><Trash2 size={16} aria-hidden="true" /> Trash</Link>
            <Link to="/dues/person/new" className="btn btn-primary"><UserPlus size={16} aria-hidden="true" /> Add person</Link>
          </>
        }
      />

      <section className="stat-grid" aria-label="Dues summary">
        <div className="card stat-card">
          <span className="stat-label"><ArrowDownLeft size={14} aria-hidden="true" /> To receive</span>
          <Money amount={totalReceive} tone="income" size="lg" />
          <span className="stat-meta">Money people owe you</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label"><ArrowUpRight size={14} aria-hidden="true" /> To give</span>
          <Money amount={totalGive} tone="expense" size="lg" />
          <span className="stat-meta">Money you owe others</span>
        </div>
      </section>

      <div className="toolbar-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or phone…" label="Search people" />
        <Link to="/dues/sharing" className="btn btn-secondary"><Share2 size={16} aria-hidden="true" /> Dues sharing</Link>
      </div>

      {people.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title="No people yet"
            body="Add a person to start a dues ledger. You can record money you gave or received, and see the balance at a glance."
            action={<Link to="/dues/person/new" className="btn btn-primary"><UserPlus size={16} aria-hidden="true" /> Add person</Link>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={HandCoins}
            title="No persons found"
            body={`No person matches “${search}”. Try another name or phone number.`}
            action={<Button variant="secondary" onClick={() => setSearch('')}>Clear search</Button>}
          />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="list">
            {filtered.map(({ person, balance }) => {
              const positive = balance > 0.004;
              const negative = balance < -0.004;
              return (
                <Link key={person.id} to={`/dues/person/${person.id}`} className="list-row list-row-px">
                  <span className={`avatar avatar-lg swatch-${person.data.color || 'teal'}`} aria-hidden="true">{initials(String(person.data.name || 'P'))}</span>
                  <div className="row-main">
                    <div className="row-title">{person.data.name}</div>
                    <div className="row-meta">
                      {person.data.phone ? <span>{person.data.phone}</span> : <span>No phone number</span>}
                      <Badge tone={positive ? 'success' : negative ? 'expense' : 'neutral'}>{positive ? 'To receive' : negative ? 'To give' : 'Settled'}</Badge>
                    </div>
                  </div>
                  <div className="row-end">
                    <Money amount={Math.abs(balance)} tone={positive ? 'income' : negative ? 'expense' : 'neutral'} size="md" />
                    {!positive && !negative && <span className="row-sub">All settled</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {people.length > 0 && peopleWithBalance.every((p) => Math.abs(p.balance) < 0.005) && (
        <Banner tone="success" icon={Check}>No one owes you and you owe no one right now. Every ledger is settled.</Banner>
      )}

      <p className="page-note">Pabodibo entries are separate from your income and expense report unless you turn on “Dues in income and expense” in Settings.</p>
    </>
  );
}

/* ---------------------------------------------------------------- Person form */

export function PersonFormPage() {
  const navigate = useNavigate();
  const { create, toast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState<Swatch>('teal');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Name is required.';
    if (phone.trim() && !/^01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''))) next.phone = 'Use an 11-digit Bangladesh mobile number, e.g. 01712345678.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const row = await create('person', {
        name: name.trim(), phone: phone.replace(/[\s-]/g, ''), email: email.trim(), note: note.trim(), color,
      });
      toast('Person added. Add the first dues entry now.', 'success');
      navigate(`/dues/person/${row.id}`, { replace: true });
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Could not save the person.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Add person" description="Create a ledger for someone you lend to or borrow from." backTo="/dues" backLabel="Back to Pabodibo" />
      {errors.form && <Banner tone="danger">{errors.form}</Banner>}
      <section className="card form-card-narrow">
        <div className="form-grid">
          <Field label="Name" htmlFor="person-name" error={errors.name}>
            <Input id="person-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahim Uddin" autoComplete="off" aria-invalid={Boolean(errors.name)} data-autofocus />
          </Field>
          <div className="form-grid form-grid-2">
            <Field label="Phone number" htmlFor="person-phone" optional error={errors.phone} hint="Bangladesh number. Used for reminders.">
              <Input id="person-phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01712345678" aria-invalid={Boolean(errors.phone)} />
            </Field>
            <Field label="Email" htmlFor="person-email" optional error={errors.email} hint="Used to share the ledger later.">
              <Input id="person-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-invalid={Boolean(errors.email)} />
            </Field>
          </div>
          <Field label="Note" htmlFor="person-note" optional>
            <Textarea id="person-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="How do you know this person?" rows={2} />
          </Field>
          <div className="field">
            <span className="field-label">Colour</span>
            <ColorPicker value={color} onChange={setColor} label="Person colour" />
          </div>
        </div>
        <div className="form-actions" style={{ marginTop: 20 }}>
          <Link to="/dues" className="btn btn-secondary">Cancel</Link>
          <Button icon={Check} loading={saving} onClick={() => void submit()}>Add person</Button>
        </div>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- Person ledger */

interface LedgerRow {
  entry: RecordRow;
  delta: number;
  balance: number;
}

export function PersonLedgerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { records, activeBookId, settings, create, update, remove, toast } = useStore();
  const person = byId(records, id);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [remindOpen, setRemindOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deletePersonOpen, setDeletePersonOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const lang = settings.language;

  const allEntries = useMemo(
    () => (person ? activeRows(records, 'due', activeBookId).filter((d) => d.data.personId === person.id) : []),
    [records, activeBookId, person],
  );

  if (!person || person.kind !== 'person' || person.deletedAt) {
    return (
      <EmptyState
        icon={HandCoins}
        title="Person not found"
        body="This person may have been deleted."
        action={<Link to="/dues" className="btn btn-primary">Back to Pabodibo</Link>}
      />
    );
  }

  const sortedAsc = [...allEntries].sort((a, b) => String(a.data.date).localeCompare(String(b.data.date)) || a.createdAt.localeCompare(b.createdAt));
  let running = 0;
  const ledgerAsc: LedgerRow[] = sortedAsc.map((entry) => {
    const delta = (Number(entry.data.amount) || 0) * (entry.data.type === 'give' ? 1 : -1);
    running += delta;
    return { entry, delta, balance: running };
  });
  const ledger = [...ledgerAsc].reverse();
  const balance = personBalance(records, person.id);
  const positive = balance > 0.004;
  const negative = balance < -0.004;
  const totalGiven = allEntries.filter((d) => d.data.type === 'give').reduce((s, d) => s + (Number(d.data.amount) || 0), 0);
  const totalReceived = allEntries.filter((d) => d.data.type === 'receive').reduce((s, d) => s + (Number(d.data.amount) || 0), 0);
  const balanceLabel = positive ? 'To receive' : negative ? 'To give' : 'Settled';
  const balanceText = positive
    ? `${person.data.name} owes you ${formatNumber(Math.abs(balance), lang)}.`
    : negative
      ? `You owe ${person.data.name} ${formatNumber(Math.abs(balance), lang)}.`
      : `No balance with ${person.data.name}. All settled.`;

  const reminderMessage = `Assalamu Alaikum ${person.data.name || ''}, this is a gentle reminder about your due of ${formatNumber(Math.abs(balance), lang)}. Thank you.`;

  const confirmDeleteEntry = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id);
      toast('Entry moved to trash.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the entry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeletePerson = async () => {
    setBusy(true);
    try {
      for (const e of allEntries) await remove(e.id);
      await remove(person.id);
      toast(`${person.data.name} moved to trash.`, 'success');
      navigate('/dues');
    } catch {
      toast('Could not delete the person.', 'error');
      setBusy(false);
      setDeletePersonOpen(false);
    }
  };

  const copyLedger = async () => {
    const lines = [
      `Pabodibo ledger — ${person.data.name}`,
      `Balance: ${balanceLabel} ${formatNumber(Math.abs(balance), lang)}`,
      ...ledger.map(({ entry, delta }) => `${formatDate(entry.data.date, lang)} · ${entry.data.type === 'give' ? 'Given' : 'Received'} ${formatNumber(Number(entry.data.amount), lang)}${entry.data.note ? ` · ${entry.data.note}` : ''} · balance ${formatNumber(Math.abs(delta), lang)}`),
    ];
    const text = lines.join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: `Ledger with ${person.data.name}`, text });
        toast('Ledger shared.', 'success');
      } else {
        await navigator.clipboard.writeText(text);
        toast('Ledger copied to clipboard.', 'success');
      }
    } catch {
      toast('Sharing was cancelled.', 'info');
    }
  };

  return (
    <>
      <PageHeader
        title={person.data.name}
        description={[person.data.phone, person.data.email].filter(Boolean).join(' · ') || person.data.note || 'Pabodibo ledger'}
        backTo="/dues"
        backLabel="Back to Pabodibo"
        actions={
          <>
            <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>Edit</Button>
            <Button variant="ghost" icon={Trash2} onClick={() => setDeletePersonOpen(true)}>Delete</Button>
            <Link to={`/dues/person/${person.id}/entry/new`} className="btn btn-primary"><Plus size={16} aria-hidden="true" /> Add entry</Link>
          </>
        }
      />

      <section className={`card ledger-summary ${positive ? 'is-receive' : negative ? 'is-give' : ''}`}>
        <div className="ledger-person">
          <span className={`avatar avatar-lg swatch-${person.data.color || 'teal'}`} aria-hidden="true">{initials(String(person.data.name || 'P'))}</span>
          <div>
            <span className="stat-label">{balanceLabel}</span>
            <Money amount={Math.abs(balance)} tone={positive ? 'income' : negative ? 'expense' : 'neutral'} size="hero" />
            <p>{balanceText}</p>
          </div>
        </div>
        <div className="ledger-totals">
          <div><span className="stat-label">Given</span><Money amount={totalGiven} tone="expense" size="body" /></div>
          <div><span className="stat-label">Received</span><Money amount={totalReceived} tone="income" size="body" /></div>
        </div>
        <div className="ledger-actions">
          <Button variant="secondary" size="sm" icon={MessageCircle} onClick={() => setRemindOpen(true)} disabled={!person.data.phone && !person.data.email}>Remind</Button>
          <Button variant="secondary" size="sm" icon={Share2} onClick={() => void copyLedger()}>Share ledger</Button>
          <Link to={`/invoices/person/${person.id}`} className="btn btn-secondary btn-sm"><FileText size={16} aria-hidden="true" /> Invoice</Link>
        </div>
      </section>

      <section className="card card-flush" aria-labelledby="ledger-title">
        <div className="card-head home-card-pad" style={{ marginBottom: 0 }}>
          <div>
            <h2 id="ledger-title">Ledger</h2>
            <p>{allEntries.length} {allEntries.length === 1 ? 'entry' : 'entries'} · newest first</p>
          </div>
          <Link to={`/dues/person/${person.id}/entry/new`} className="btn btn-secondary btn-sm"><Plus size={14} aria-hidden="true" /> Add entry</Link>
        </div>
        {ledger.length === 0 ? (
          <EmptyState
            icon={HandCoins}
            title="No entries yet"
            body="Add the first entry: money you gave to this person, or money you received from them."
            action={<Link to={`/dues/person/${person.id}/entry/new`} className="btn btn-primary"><Plus size={16} aria-hidden="true" /> Add entry</Link>}
          />
        ) : (
          <div className="ledger-list">
            {ledger.map(({ entry, balance: rowBalance }) => {
              const given = entry.data.type === 'give';
              const wallet = byId(records, entry.data.walletId);
              const rowPositive = rowBalance > 0.004;
              const rowNegative = rowBalance < -0.004;
              return (
                <div key={entry.id} className="ledger-row">
                  <span className={`ledger-dot ${given ? 'is-given' : 'is-received'}`} aria-hidden="true">
                    {given ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                  </span>
                  <div className="row-main">
                    <div className="row-title">{entry.data.note || (given ? 'Given' : 'Received')}</div>
                    <div className="row-meta">
                      <span>{formatDate(entry.data.date, lang)}</span>
                      <span>{given ? 'Given' : 'Received'}</span>
                      {wallet && <span>{wallet.data.name}</span>}
                      {entry.data.settled && wallet && <Badge tone="neutral">Wallet updated</Badge>}
                    </div>
                  </div>
                  <div className="row-end">
                    <Money amount={Number(entry.data.amount)} tone={given ? 'expense' : 'income'} signed size="body" />
                    <span className={`running-chip ${rowPositive ? 'is-positive' : rowNegative ? 'is-negative' : ''}`}>
                      {rowPositive ? 'To receive ' : rowNegative ? 'To give ' : 'Settled '}
                      {rowPositive || rowNegative ? formatNumber(Math.abs(rowBalance), lang) : ''}
                    </span>
                  </div>
                  <div className="row-actions">
                    <Link to={`/dues/person/${person.id}/entry/${entry.id}/edit`} className="icon-btn" aria-label={`Edit ${entry.data.note || 'entry'}`} title="Edit entry"><Pencil size={18} /></Link>
                    <IconButton label={`Delete ${entry.data.note || 'entry'}`} icon={Trash2} onClick={() => setDeleting(entry)} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="page-note">{person.data.note && `Note: ${person.data.note}. `}Deleting an entry moves it to <Link to="/dues/trash">Dues trash</Link>.</p>

      <Modal
        open={remindOpen}
        onClose={() => setRemindOpen(false)}
        title={`Send a reminder to ${person.data.name}`}
        description="Your phone's SMS or WhatsApp app opens with the message ready. Nothing is sent automatically, and no SMS credit is used."
        size="md"
      >
        <div className="form-grid">
          <div className="sms-preview-box" aria-label="Message preview">
            <p>{reminderMessage}</p>
          </div>
          <div className="remind-actions">
            {person.data.phone && (
              <>
                <a className="btn btn-primary" href={`sms:${person.data.phone}?body=${encodeURIComponent(reminderMessage)}`} onClick={() => setRemindOpen(false)}>
                  <Phone size={16} aria-hidden="true" /> Open SMS app
                </a>
                <a className="btn btn-secondary" href={`https://wa.me/${String(person.data.phone).replace(/^0/, '880')}?text=${encodeURIComponent(reminderMessage)}`} target="_blank" rel="noreferrer" onClick={() => setRemindOpen(false)}>
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </a>
              </>
            )}
            <Button
              variant="secondary"
              icon={Copy}
              onClick={async () => {
                try { await navigator.clipboard.writeText(reminderMessage); toast('Message copied.', 'success'); } catch { toast('Could not copy the message.', 'error'); }
              }}
            >
              Copy message
            </Button>
          </div>
          {!person.data.phone && <p className="field-hint">Add a phone number to this person to open SMS or WhatsApp.</p>}
        </div>
      </Modal>

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share ledger"
        size="md"
        footer={<Button onClick={() => setShareOpen(false)}>Done</Button>}
      >
        <div className="prose">
          <p>Share a read-only text copy of this ledger with {person.data.name} using your phone&apos;s share sheet or clipboard.</p>
        </div>
      </Modal>

      <PersonEditModal open={editOpen} onClose={() => setEditOpen(false)} person={person} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Move this entry to trash?"
        body={<div>This entry will be moved to trash. Continue? You can restore it from Dues trash.</div>}
        confirmLabel="Move to trash"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDeleteEntry()}
      />

      <ConfirmDialog
        open={deletePersonOpen}
        title={`Delete ${person.data.name}?`}
        body={<div><strong>{person.data.name}</strong> and {allEntries.length} ledger {allEntries.length === 1 ? 'entry' : 'entries'} will be moved to trash. You can restore entries, but not the person, from Dues trash.</div>}
        confirmLabel="Delete person"
        loading={busy}
        onCancel={() => setDeletePersonOpen(false)}
        onConfirm={() => void confirmDeletePerson()}
      />
    </>
  );
}

function PersonEditModal({ open, onClose, person }: { open: boolean; onClose: () => void; person: RecordRow }) {
  const { update, toast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState<Swatch>('teal');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastOpen, setLastOpen] = useState(false);

  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      setName(person.data.name ?? '');
      setPhone(person.data.phone ?? '');
      setEmail(person.data.email ?? '');
      setNote(person.data.note ?? '');
      setColor((person.data.color as Swatch) || 'teal');
      setError('');
    }
  }

  const submit = async () => {
    if (!name.trim()) { setError('Name is required.'); return; }
    if (phone.trim() && !/^01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''))) { setError('Use an 11-digit Bangladesh mobile number.'); return; }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    setSaving(true);
    try {
      await update(person.id, { data: { ...person.data, name: name.trim(), phone: phone.replace(/[\s-]/g, ''), email: email.trim(), note: note.trim(), color } });
      toast('Person updated.', 'success');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the person.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit person"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>Save person</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Name" htmlFor="edit-person-name" error={error}>
          <Input id="edit-person-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} data-autofocus />
        </Field>
        <div className="form-grid form-grid-2">
          <Field label="Phone number" htmlFor="edit-person-phone" optional>
            <Input id="edit-person-phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(''); }} />
          </Field>
          <Field label="Email" htmlFor="edit-person-email" optional>
            <Input id="edit-person-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          </Field>
        </div>
        <Field label="Note" htmlFor="edit-person-note" optional>
          <Textarea id="edit-person-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </Field>
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} label="Person colour" />
        </div>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- Dues entry */

export function DueEntryFormPage() {
  const { id, entryId } = useParams();
  const navigate = useNavigate();
  const { records, activeBookId, settings, create, update, remove, toast } = useStore();
  const person = byId(records, id);
  const existing = entryId ? byId(records, entryId) : undefined;
  const isEdit = Boolean(entryId);

  const [type, setType] = useState<'give' | 'receive'>(existing?.data.type === 'receive' ? 'receive' : 'give');
  const [amountExpr, setAmountExpr] = useState(existing ? String(existing.data.amount ?? '') : '');
  const [date, setDate] = useState<string>(existing?.data.date ?? todayISO());
  const [note, setNote] = useState<string>(existing?.data.note ?? '');
  const [walletId, setWalletId] = useState<string>(existing?.data.walletId ?? '');
  const [settled, setSettled] = useState<boolean>(Boolean(existing?.data.settled));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const wallets = useMemo(() => activeRows(records, 'wallet', activeBookId), [records, activeBookId]);

  if (!person || person.kind !== 'person' || person.deletedAt) {
    return <EmptyState icon={HandCoins} title="Person not found" body="Go back to Pabodibo and choose a person." action={<Link to="/dues" className="btn btn-primary">Back to Pabodibo</Link>} />;
  }
  if (isEdit && (!existing || existing.kind !== 'due')) {
    return <EmptyState icon={HandCoins} title="Entry not found" body="This dues entry may have been deleted." action={<Link to={`/dues/person/${person.id}`} className="btn btn-primary">Back to ledger</Link>} />;
  }

  const amount = evalAmount(amountExpr);
  const computed = /[+-]/.test(amountExpr) && amountExpr.length > 1 ? amount : null;
  const personName = String(person.data.name || 'this person');

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!(amount > 0)) next.amount = 'Enter an amount greater than zero.';
    if (!date) next.date = 'Choose a date.';
    if (settled && walletId && type === 'give') {
      const wName = byId(records, walletId)?.data.name ?? 'this wallet';
      if (amount > walletBalance(records, walletId)) next.wallet = `Not enough balance in ${wName}.`;
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    if (!isEdit) {
    }

    setSaving(true);
    const data = {
      ...(existing?.data ?? {}),
      personId: person.id,
      type,
      amount,
      date,
      note: note.trim(),
      walletId: walletId || '',
      settled: Boolean(walletId && settled),
    };
    try {
      if (isEdit && existing) {
        await update(existing.id, { data, deletedAt: null });
        toast('Entry updated.', 'success');
      } else {
        await create('due', data);
        toast(`Entry saved for ${personName}.`, 'success');
      }
      navigate(`/dues/person/${person.id}`);
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Could not save the entry. Try again.' });
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!existing) return;
    setDeleting(true);
    try {
      await remove(existing.id);
      toast('Entry moved to trash.', 'success');
      navigate(`/dues/person/${person.id}`);
    } catch {
      toast('Could not delete the entry.', 'error');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit dues entry' : 'Add dues entry'}
        description={`For ${personName} · money given or received.`}
        backTo={`/dues/person/${person.id}`}
        backLabel="Back to ledger"
      />

      {errors.form && <Banner tone="danger">{errors.form}</Banner>}

      <div className="tx-layout">
        <section className="card tx-form-card">
          <div className="field">
            <span className="field-label">What happened?</span>
            <Segmented
              className="segmented-block"
              ariaLabel="Dues entry type"
              value={type}
              onChange={(v) => setType(v)}
              options={[
                { value: 'give', label: 'I gave money' },
                { value: 'receive', label: 'I received money' },
              ]}
            />
            <p className="field-hint">
              {type === 'give' ? `${personName} now owes you more (To receive).` : `You now owe ${personName} more (To give).`}
            </p>
          </div>

          <Field label="Note" htmlFor="due-note" optional>
            <Textarea id="due-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === 'give' ? 'e.g. Lent for medicine' : 'e.g. Part payment'} rows={2} />
          </Field>

          <div className="form-grid form-grid-2">
            <Field label="Date" htmlFor="due-date" error={errors.date}>
              <Input id="due-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.date)} />
            </Field>
            <Field label="Linked wallet" htmlFor="due-wallet" optional error={errors.wallet}>
              <Select id="due-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)} aria-invalid={Boolean(errors.wallet)}>
                <option value="">No wallet</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
              </Select>
            </Field>
          </div>

          {walletId && (
            <div className="switch-row">
              <div className="switch-text">
                <strong>Update wallet balance now</strong>
                <span>{type === 'give' ? 'Subtract this amount from the wallet now.' : 'Add this amount to the wallet now.'} Leave off if the money moved earlier.</span>
              </div>
              <button type="button" role="switch" aria-checked={settled} aria-label="Update wallet balance now" className="switch" onClick={() => setSettled((v) => !v)} />
            </div>
          )}

          <div className="desktop-only form-actions" style={{ marginTop: 8 }}>
            <Link to={`/dues/person/${person.id}`} className="btn btn-secondary">Cancel</Link>
            {isEdit && existing && <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>}
            <Button loading={saving} onClick={() => void submit()}>{isEdit ? 'Save entry' : 'Save entry'}</Button>
          </div>
        </section>

        <aside className="card tx-amount-card" aria-label="Amount">
          <div className="field">
            <label className="field-label" htmlFor="due-amount">Amount</label>
            <div className={`amount-box ${errors.amount ? 'has-error' : ''}`}>
              <span className="amount-symbol" aria-hidden="true">{settings.currencySymbol}</span>
              <input
                id="due-amount"
                className="amount-input"
                value={amountExpr}
                onChange={(e) => { setAmountExpr(e.target.value.replace(/[^0-9.+\-]/g, '').slice(0, 18)); setErrors((x) => ({ ...x, amount: '' })); }}
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                aria-invalid={Boolean(errors.amount)}
              />
            </div>
            {computed !== null && <p className="field-hint">= {settings.currencySymbol}{formatNumber(computed, settings.language)}</p>}
            {errors.amount && <p className="field-error" role="alert">{errors.amount}</p>}
          </div>
          <Keypad value={amountExpr} onChange={setAmountExpr} />
          <div className="tx-summary">
            <span>{type === 'give' ? 'Given to' : 'Received from'} {personName}</span>
            <Money amount={amount} tone={type === 'give' ? 'expense' : 'income'} signed size="md" />
          </div>
        </aside>
      </div>

      <div className="mobile-only sticky-form-footer">
        <Link to={`/dues/person/${person.id}`} className="btn btn-secondary">Cancel</Link>
        <Button loading={saving} onClick={() => void submit()}>Save entry</Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Move this entry to trash?"
        body={<div>This entry will be moved to trash. Continue?</div>}
        confirmLabel="Move to trash"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void doDelete()}
      />
    </>
  );
}

/* ---------------------------------------------------------------- Dues trash */

export function DuesTrashPage() {
  const { records, activeBookId, remove, restore, toast } = useStore();
  const [confirm, setConfirm] = useState<'all' | RecordRow | null>(null);
  const [busy, setBusy] = useState(false);
  const items = useMemo(
    () => trashRows(records, 'due', activeBookId).sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt))),
    [records, activeBookId],
  );

  const doRestore = async (item: RecordRow) => {
    setBusy(true);
    try {
      await restore(item.id);
      toast('Entry restored to its ledger.', 'success');
    } catch { toast('Could not restore the entry.', 'error'); } finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm === 'all') {
        for (const i of items) await remove(i.id, true);
        toast('Dues trash emptied.', 'success');
      } else {
        await remove(confirm.id, true);
        toast('Entry deleted forever.', 'success');
      }
      setConfirm(null);
    } catch { toast('Could not delete the entry.', 'error'); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader
        title="Dues trash"
        description="Deleted Pabodibo entries stay here until you restore them or remove them forever."
        backTo="/dues"
        backLabel="Back to Pabodibo"
        actions={items.length > 0 ? <Button variant="danger" icon={Trash2} onClick={() => setConfirm('all')}>Delete all</Button> : undefined}
      />

      {items.length === 0 ? (
        <div className="card">
          <EmptyState icon={Trash2} title="Dues trash is empty" body="Deleted dues entries will appear here." action={<Link to="/dues" className="btn btn-primary">Back to Pabodibo</Link>} />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="list">
            {items.map((item) => {
              const person = byId(records, item.data.personId);
              const given = item.data.type === 'give';
              return (
                <div key={item.id} className="list-row list-row-px">
                  <SwatchTile color={person?.data.color || 'slate'} icon={HandCoins} size="sm" />
                  <div className="row-main">
                    <div className="row-title">{item.data.note || (given ? 'Given' : 'Received')}</div>
                    <div className="row-meta">
                      <span>{person?.data.name || 'Unknown person'}</span>
                      <span>{formatDate(item.data.date)}</span>
                      <Badge tone="neutral">{given ? 'Given' : 'Received'}</Badge>
                    </div>
                  </div>
                  <div className="row-end">
                    <Money amount={Number(item.data.amount)} tone={given ? 'expense' : 'income'} signed size="body" />
                  </div>
                  <div className="row-actions">
                    <Button variant="secondary" size="sm" icon={RotateCcw} disabled={busy} onClick={() => void doRestore(item)}>Restore</Button>
                    <Button variant="ghost" size="sm" icon={Trash2} disabled={busy} onClick={() => setConfirm(item)} aria-label="Delete entry forever"><span className="sr-only">Delete forever</span></Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title="Delete forever?"
        body={<div>{confirm === 'all' ? `All ${items.length} entries in Dues trash` : `This entry for ${(confirm as RecordRow | null)?.data.note || 'dues'}`} will be removed permanently. This cannot be undone.</div>}
        confirmLabel="Delete forever"
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void doDelete()}
      />
    </>
  );
}

/* ---------------------------------------------------------------- helpers */

export { categoryIcon, ActiveBookNote };

function ActiveBookNote() {
  const { activeBookId } = useStore();
  return <span className="sr-only">Book {activeBookId}</span>;
}
