import { useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows } from '../lib/calc';
import { Badge, Button, ConfirmDialog, Field, Input, Modal, PageHeader, Textarea } from '../components/ui';
import type { Book } from '../lib/types';

export function AccountsPage() {
  const { books, records, activeBookId, updateSettings, updateBook, deleteBook, toast } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState<Book | null>(null);
  const [busy, setBusy] = useState(false);

  const ordered = [...books].sort((a, b) => a.position - b.position);

  const switchBook = async (b: Book) => {
    if (b.id === activeBookId) return;
    try {
      await updateSettings({ activeBookId: b.id });
      toast(`Switched to ${b.name}.`, 'info');
    } catch {
      toast('Could not switch book. Try again.', 'error');
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= ordered.length) return;
    const a = ordered[index];
    const b = ordered[target];
    try {
      await updateBook(a.id, { position: b.position });
      await updateBook(b.id, { position: a.position });
    } catch {
      toast('Could not save the new order.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteBook(deleting.id);
      toast('Book deleted.', 'success');
      setDeleting(null);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete the book.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Multi-Account (Books)"
        description="Keep separate ledgers for personal life, family, or business. Each book has its own wallets, entries, budgets and dues."
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>Add book</Button>}
      />

      <div className="book-grid">
        {ordered.map((b, index) => {
          const count = activeRows(records, undefined, b.id).length;
          const isCurrent = b.id === activeBookId;
          return (
            <article key={b.id} className={`card book-card ${isCurrent ? 'is-current' : ''}`}>
              <div className="book-card-head">
                <span className={`tile tile-lg ${isCurrent ? 'swatch-teal' : 'swatch-slate'}`} aria-hidden="true"><BookOpen size={22} /></span>
                <div className="row-main">
                  <h2>{b.name}</h2>
                  <p>{b.description || 'No description'}</p>
                </div>
                {isCurrent && <Badge tone="primary" icon={Check}>Current</Badge>}
              </div>
              <div className="book-card-meta">
                <span>{count} {count === 1 ? 'record' : 'records'}</span>
                <span>Book ID: {b.id.slice(0, 8)}</span>
              </div>
              <div className="book-card-actions">
                {isCurrent ? (
                  <span className="book-current-note"><Check size={15} aria-hidden="true" /> Active book</span>
                ) : (
                  <Button size="sm" onClick={() => void switchBook(b)}>Switch to this book</Button>
                )}
                <div className="row-actions">
                  <Button variant="ghost" size="sm" icon={ArrowUp} disabled={index === 0} onClick={() => void move(index, -1)} aria-label={`Move ${b.name} up`}><span className="sr-only">Up</span></Button>
                  <Button variant="ghost" size="sm" icon={ArrowDown} disabled={index === ordered.length - 1} onClick={() => void move(index, 1)} aria-label={`Move ${b.name} down`}><span className="sr-only">Down</span></Button>
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => { setEditing(b); setFormOpen(true); }} aria-label={`Edit ${b.name}`}>Edit</Button>
                  <Button variant="ghost" size="sm" icon={Trash2} disabled={ordered.length <= 1} onClick={() => setDeleting(b)} aria-label={`Delete ${b.name}`}><span className="sr-only">Delete</span></Button>
                </div>
              </div>
            </article>
          );
        })}
        <button type="button" className="card-add book-add" onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={18} aria-hidden="true" /> New book
        </button>
      </div>

      <p className="page-note">Switching books only changes what you see. It does not move or mix records. A deleted book removes all records inside it, so export first if you need a copy.</p>

      <BookFormModal open={formOpen} onClose={() => setFormOpen(false)} book={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this book?"
        body={<div><strong>{deleting?.name}</strong> and all records inside it will be deleted permanently. This cannot be undone.</div>}
        confirmLabel="Delete book"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function BookFormModal({ open, onClose, book }: { open: boolean; onClose: () => void; book: Book | null }) {
  const { createBook, updateBook, updateSettings, toast } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [makeActive, setMakeActive] = useState(true);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${book?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(book?.name ?? '');
    setDescription(book?.description ?? '');
    setError('');
    setMakeActive(true);
  }

  const submit = async () => {
    const clean = name.trim();
    if (!clean) { setError('Book name is required.'); return; }
    setSaving(true);
    try {
      if (book) {
        await updateBook(book.id, { name: clean, description: description.trim() });
        toast('Book updated.', 'success');
      } else {
        const created = await createBook(clean, description.trim());
        if (makeActive) await updateSettings({ activeBookId: created.id });
        toast('Book created.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the book.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={book ? 'Edit book' : 'Add book'}
      description="A book is a separate ledger. Choose a clear name like “Family” or “Shop”."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{book ? 'Save book' : 'Add book'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Book name" htmlFor="book-name" error={error}>
          <Input id="book-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Family Account" aria-invalid={Boolean(error)} data-autofocus maxLength={80} />
        </Field>
        <Field label="Description" htmlFor="book-desc" optional>
          <Textarea id="book-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this book for?" rows={2} maxLength={160} />
        </Field>
        {!book && (
          <div className="switch-row">
            <div className="switch-text">
              <strong>Switch to this book now</strong>
              <span>You can switch back at any time from the book menu.</span>
            </div>
            <button type="button" role="switch" aria-checked={makeActive} aria-label="Switch to this book now" className="switch" onClick={() => setMakeActive((v) => !v)} />
          </div>
        )}
      </div>
    </Modal>
  );
}
