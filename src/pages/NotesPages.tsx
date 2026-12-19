import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Check, Copy, LayoutGrid, List, Plus, RotateCcw, Save, StickyNote, Tag, Trash2, X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, trashRows } from '../lib/calc';
import { daysBetween, formatDate, todayISO, uid } from '../lib/format';
import {
  Badge, Banner, Button, ColorPicker, ConfirmDialog, EmptyState, Field, IconButton, Input, Modal,
  PageHeader, Progress, SearchInput, Segmented, Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow, Swatch } from '../lib/types';

/* ---------------------------------------------------------------- Notes list */

export function NotesPage() {
  const { records, activeBookId, settings } = useStore();
  const [search, setSearch] = useState('');
  const [labelFilter, setLabelFilter] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const lang = settings.language;

  const notes = useMemo(
    () =>
      activeRows(records, 'note', activeBookId)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))),
    [records, activeBookId],
  );
  const labels = useMemo(() => activeRows(records, 'label', activeBookId), [records, activeBookId]);
  const q = search.trim().toLowerCase();

  const filtered = notes.filter((n) => {
    if (labelFilter !== 'all' && String(n.data.labelId ?? '') !== labelFilter) return false;
    if (!q) return true;
    const checklist = Array.isArray(n.data.checklist) ? n.data.checklist.map((c: any) => c.text).join(' ') : '';
    return `${n.data.title ?? ''} ${n.data.body ?? ''} ${checklist}`.toLowerCase().includes(q);
  });

  const labelName = (id?: string) => labels.find((l) => l.id === id)?.data.name as string | undefined;

  return (
    <>
      <PageHeader
        title="Notes"
        description="Ideas, lists and reminders that do not belong in your money books."
        actions={
          <>
            <Link to="/notes/labels" className="btn btn-secondary"><Tag size={16} aria-hidden="true" /> Labels</Link>
            <Link to="/notes/trash" className="btn btn-secondary"><Trash2 size={16} aria-hidden="true" /> Recycle bin</Link>
            <Link to="/notes/new" className="btn btn-primary"><Plus size={16} aria-hidden="true" /> New note</Link>
          </>
        }
      />

      <div className="toolbar-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search notes…" label="Search notes" />
        <Segmented
          ariaLabel="Note view"
          value={view}
          onChange={setView}
          options={[
            { value: 'grid', label: 'Grid' },
            { value: 'list', label: 'List' },
          ]}
        />
      </div>

      {labels.length > 0 && (
        <div className="chip-row" role="group" aria-label="Filter by label">
          <button type="button" className={`chip ${labelFilter === 'all' ? 'is-active' : ''}`} onClick={() => setLabelFilter('all')}>All notes</button>
          {labels.map((l) => (
            <button key={l.id} type="button" className={`chip ${labelFilter === l.id ? 'is-active' : ''}`} onClick={() => setLabelFilter(l.id)}>
              <span className={`label-dot swatch-${l.data.color || 'teal'}`} aria-hidden="true" /> {l.data.name}
            </button>
          ))}
        </div>
      )}

      {notes.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={StickyNote}
            title="No notes yet"
            body="Write a note, make a checklist, or save an idea for later."
            action={<Link to="/notes/new" className="btn btn-primary"><Plus size={16} aria-hidden="true" /> New note</Link>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={StickyNote}
            title={q ? `No notes match “${search}”` : 'No notes with this label'}
            body="Try another search or clear the filters."
            action={<Button variant="secondary" onClick={() => { setSearch(''); setLabelFilter('all'); }}>Clear filters</Button>}
          />
        </div>
      ) : (
        <div className={`notes-grid notes-${view}`}>
          {filtered.map((n) => {
            const checklist = Array.isArray(n.data.checklist) ? (n.data.checklist as { text: string; done: boolean }[]) : [];
            const done = checklist.filter((c) => c.done).length;
            const color = (n.data.color as string) || 'teal';
            const lname = labelName(n.data.labelId);
            return (
              <Link key={n.id} to={`/notes/${n.id}`} className={`note-card swatch-${color} note-${view}`}>
                <h2>{n.data.title || 'Untitled note'}</h2>
                {n.data.body && <p className="note-snippet">{n.data.body}</p>}
                {checklist.length > 0 && (
                  <div className="note-checklist-line">
                    <Check size={14} aria-hidden="true" />
                    <span>{done}/{checklist.length} checklist done</span>
                    <Progress value={done} max={checklist.length} tone={done === checklist.length ? 'income' : 'primary'} label="Checklist progress" />
                  </div>
                )}
                <div className="note-card-foot">
                  {lname ? <Badge tone="neutral"><Tag size={12} aria-hidden="true" /> {lname}</Badge> : <span />}
                  <span className="row-sub">{formatDate(String(n.updatedAt).slice(0, 10), lang)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <p className="page-note">Deleted notes go to the recycle bin for 30 days. Open <Link to="/notes/trash">Recycle bin</Link> to restore them.</p>
    </>
  );
}

/* ---------------------------------------------------------------- Editor */

export function NoteEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { records, activeBookId, create, update, remove, restore, toast } = useStore();
  const existing = isNew ? undefined : byId(records, id);
  const labels = useMemo(() => activeRows(records, 'label', activeBookId), [records, activeBookId]);

  const [title, setTitle] = useState(existing?.data.title ?? '');
  const [body, setBody] = useState(existing?.data.body ?? '');
  const [color, setColor] = useState<Swatch>((existing?.data.color as Swatch) || 'teal');
  const [labelId, setLabelId] = useState(String(existing?.data.labelId ?? ''));
  const [checklist, setChecklist] = useState<{ id: string; text: string; done: boolean }[]>(
    Array.isArray(existing?.data.checklist) ? existing!.data.checklist : [],
  );
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!isNew && (!existing || (existing.kind !== 'note' && existing.kind !== undefined))) {
    return (
      <EmptyState
        icon={StickyNote}
        title="Note not found"
        body="This note may have been deleted permanently."
        action={<Link to="/notes" className="btn btn-primary">Back to notes</Link>}
      />
    );
  }
  if (!isNew && existing && existing.deletedAt) {
    return (
      <>
        <PageHeader title="Note in recycle bin" backTo="/notes" backLabel="Back to notes" />
        <Banner tone="warning" icon={Trash2} title="This note is in the recycle bin">
          Deleted notes are kept for 30 days. Restore it to edit it again.
        </Banner>
        <div className="form-actions">
          <Button icon={RotateCcw} loading={busy} onClick={async () => { setBusy(true); try { await restore(existing.id); toast('Note restored.', 'success'); } catch { toast('Could not restore the note.', 'error'); } finally { setBusy(false); } }}>Restore note</Button>
          <Link to="/notes/trash" className="btn btn-secondary">Open recycle bin</Link>
        </div>
      </>
    );
  }

  const touch = () => { setDirty(true); setError(''); };

  const save = async () => {
    if (!title.trim() && !body.trim() && checklist.every((c) => !c.text.trim())) {
      setError('Add a title, some text, or a checklist item before saving.');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...(existing?.data ?? {}),
        title: title.trim(),
        body,
        color,
        labelId,
        checklist: checklist.filter((c) => c.text.trim() || c.done),
      };
      if (existing) {
        await update(existing.id, { data });
        setDirty(false);
        toast('Note saved.', 'success');
      } else {
        const row = await create('note', data);
        setDirty(false);
        toast('Note created.', 'success');
        navigate(`/notes/${row.id}`, { replace: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the note.');
    } finally {
      setSaving(false);
    }
  };

  const copyNote = async () => {
    if (!existing) return;
    setBusy(true);
    try {
      const row = await create('note', {
        ...existing.data,
        title: `${existing.data.title || 'Untitled note'} (copy)`,
        checklist: (existing.data.checklist ?? []).map((c: any) => ({ ...c, id: uid() })),
      });
      toast('Note copied.', 'success');
      navigate(`/notes/${row.id}`);
    } catch {
      toast('Could not copy the note.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!existing) return;
    setBusy(true);
    try {
      await remove(existing.id);
      toast('Note moved to the recycle bin. You can restore it for 30 days.', 'success');
      navigate('/notes');
    } catch {
      toast('Could not delete the note.', 'error');
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  const addItem = () => {
    setChecklist((prev) => [...prev, { id: uid(), text: '', done: false }]);
    touch();
  };

  return (
    <>
      <PageHeader
        title={isNew ? 'New note' : 'Edit note'}
        backTo="/notes"
        backLabel="Back to notes"
        actions={
          <>
            {dirty ? <Badge tone="warning">Unsaved changes</Badge> : !isNew ? <Badge tone="success">Saved</Badge> : null}
            {!isNew && existing && (
              <>
                <Button variant="secondary" icon={Copy} loading={busy} onClick={() => void copyNote()}>Copy</Button>
                <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>
              </>
            )}
            <Button icon={Save} loading={saving} onClick={() => void save()}>Save note</Button>
          </>
        }
      />

      {error && <Banner tone="danger">{error}</Banner>}

      <section className={`card note-editor swatch-surface-${color}`}>
        <div className="note-editor-top">
          <label className="field">
            <span className="field-label">Title</span>
            <input
              className="note-title-input"
              value={title}
              onChange={(e) => { setTitle(e.target.value); touch(); }}
              placeholder="Note title"
              aria-label="Note title"
              maxLength={120}
            />
          </label>
          <div className="note-editor-meta">
            <Field label="Label" htmlFor="note-label">
              <Select id="note-label" value={labelId} onChange={(e) => { setLabelId(e.target.value); touch(); }}>
                <option value="">No label</option>
                {labels.map((l) => <option key={l.id} value={l.id}>{l.data.name}</option>)}
              </Select>
            </Field>
            <div className="field">
              <span className="field-label">Colour</span>
              <ColorPicker value={color} onChange={(c) => { setColor(c); touch(); }} label="Note colour" />
            </div>
          </div>
        </div>

        <Field label="Note" htmlFor="note-body" optional>
          <Textarea id="note-body" value={body} onChange={(e) => { setBody(e.target.value); touch(); }} placeholder="Write your note here…" rows={7} />
        </Field>

        <div className="note-checklist-editor">
          <div className="section-head" style={{ marginBottom: 6 }}>
            <h2 className="section-title">Checklist</h2>
            <span className="row-sub">{checklist.filter((c) => c.done).length}/{checklist.length} done</span>
          </div>
          {checklist.length === 0 ? (
            <p className="row-meta">No checklist items. Add one for a to-do list inside this note.</p>
          ) : (
            <div className="checklist-edit-list">
              {checklist.map((item, index) => (
                <div key={item.id} className="checklist-edit-row">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    aria-label={`Mark checklist item ${index + 1} as ${item.done ? 'not done' : 'done'}`}
                    className={`task-check ${item.done ? 'is-checked' : ''}`}
                    onClick={() => { setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))); touch(); }}
                  >
                    {item.done && <Check size={14} aria-hidden="true" />}
                  </button>
                  <Input
                    value={item.text}
                    onChange={(e) => { setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, text: e.target.value } : c))); touch(); }}
                    placeholder="Write checklist item…"
                    aria-label={`Checklist item ${index + 1}`}
                    className={item.done ? 'is-done-text' : ''}
                  />
                  <IconButton
                    label={`Delete checklist item ${index + 1}`}
                    icon={X}
                    onClick={() => { setChecklist((prev) => prev.filter((c) => c.id !== item.id)); touch(); }}
                  />
                </div>
              ))}
            </div>
          )}
          <Button variant="secondary" size="sm" icon={Plus} onClick={addItem}>Add checklist item</Button>
        </div>
      </section>

      <div className="mobile-only sticky-form-footer">
        <Link to="/notes" className="btn btn-secondary">Cancel</Link>
        <Button icon={Save} loading={saving} onClick={() => void save()}>Save note</Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Move this note to the recycle bin?"
        body={<div>You can restore it for 30 days from the recycle bin.</div>}
        confirmLabel="Move to recycle bin"
        loading={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void doDelete()}
      />
    </>
  );
}

/* ---------------------------------------------------------------- Labels */

export function NoteLabelsPage() {
  const { records, activeBookId, create, update, remove, toast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const labels = useMemo(() => activeRows(records, 'label', activeBookId), [records, activeBookId]);
  const notes = activeRows(records, 'note', activeBookId);
  const countFor = (labelId: string) => notes.filter((n) => n.data.labelId === labelId).length;

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      for (const n of notes.filter((x) => x.data.labelId === deleting.id)) {
        await update(n.id, { data: { ...n.data, labelId: '' } });
      }
      await remove(deleting.id, true);
      toast('Label deleted. Its notes are still in your list.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the label.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Note labels"
        description="Group notes with small labels like Personal, Work or Ideas."
        backTo="/notes"
        backLabel="Back to notes"
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setModalOpen(true); }}>New label</Button>}
      />

      {labels.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Tag}
            title="No labels yet"
            body="Create a label, then add it to any note from the note editor."
            action={<Button icon={Plus} onClick={() => { setEditing(null); setModalOpen(true); }}>New label</Button>}
          />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="list">
            {labels.map((l) => (
              <div key={l.id} className="list-row list-row-px">
                <SwatchTile color={l.data.color || 'teal'} icon={Tag} size="sm" />
                <div className="row-main">
                  <div className="row-title">{l.data.name}</div>
                  <div className="row-meta">{countFor(l.id)} {countFor(l.id) === 1 ? 'note' : 'notes'}</div>
                </div>
                <div className="row-actions">
                  <Button variant="ghost" size="sm" icon={Plus} onClick={() => { setEditing(l); setModalOpen(true); }} aria-label={`Edit ${l.data.name}`}>Edit</Button>
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(l)} aria-label={`Delete ${l.data.name}`}><span className="sr-only">Delete</span></Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <LabelFormModal open={modalOpen} onClose={() => setModalOpen(false)} label={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this label?"
        body={<div><strong>{deleting?.data.name}</strong> will be removed. {countFor(deleting?.id ?? '') > 0 ? 'Notes with this label stay in your list, but the label is removed from them.' : 'No notes use this label.'}</div>}
        confirmLabel="Delete label"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function LabelFormModal({ open, onClose, label }: { open: boolean; onClose: () => void; label: RecordRow | null }) {
  const { records, activeBookId, create, update, toast } = useStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState<Swatch>('teal');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${label?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(label?.data.name ?? '');
    setColor((label?.data.color as Swatch) ?? 'teal');
    setError('');
  }

  const labels = activeRows(records, 'label', activeBookId);

  const submit = async () => {
    const clean = name.trim();
    if (!clean) { setError('Label name is required.'); return; }
    if (labels.some((l) => l.id !== label?.id && String(l.data.name).toLowerCase() === clean.toLowerCase())) {
      setError('A label with this name already exists.');
      return;
    }
    setSaving(true);
    try {
      if (label) {
        await update(label.id, { data: { ...label.data, name: clean, color } });
        toast('Label updated.', 'success');
      } else {
        await create('label', { name: clean, color });
        toast('Label created.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the label.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={label ? 'Edit label' : 'New label'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{label ? 'Save label' : 'Create label'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Label name" htmlFor="label-name" error={error}>
          <Input id="label-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Personal" maxLength={30} aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} label="Label colour" />
        </div>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- Recycle bin */

export function NotesTrashPage() {
  const { records, activeBookId, settings, remove, restore, toast } = useStore();
  const [confirm, setConfirm] = useState<'all' | RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const items = useMemo(
    () => trashRows(records, 'note', activeBookId).sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt))),
    [records, activeBookId],
  );
  void settings;

  const restoreOne = async (id: string) => {
    setBusy(true);
    try { await restore(id); toast('Note restored.', 'success'); } catch { toast('Could not restore the note.', 'error'); } finally { setBusy(false); }
  };
  const restoreAll = async () => {
    setBusy(true);
    try {
      for (const n of items) await restore(n.id);
      toast('All notes restored.', 'success');
    } catch { toast('Could not restore every note.', 'error'); } finally { setBusy(false); }
  };
  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm === 'all') {
        for (const n of items) await remove(n.id, true);
        toast('Recycle bin emptied.', 'success');
      } else {
        await remove(confirm.id, true);
        toast('Note deleted forever.', 'success');
      }
      setConfirm(null);
    } catch { toast('Could not delete the note.', 'error'); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader
        title="Notes recycle bin"
        description="Deleted notes stay here for 30 days. Restore them or delete them forever."
        backTo="/notes"
        backLabel="Back to notes"
        actions={items.length > 0 ? (
          <>
            <Button variant="secondary" icon={RotateCcw} loading={busy} onClick={() => void restoreAll()}>Restore all</Button>
            <Button variant="danger" icon={Trash2} onClick={() => setConfirm('all')}>Delete all</Button>
          </>
        ) : undefined}
      />

      <Banner tone="info" icon={StickyNote}>Recycle bin keeps deleted notes for 30 days, then removes them.</Banner>

      {items.length === 0 ? (
        <div className="card">
          <EmptyState icon={StickyNote} title="Recycle bin is empty" body="Deleted notes will appear here for 30 days." action={<Link to="/notes" className="btn btn-primary">Back to notes</Link>} />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="list">
            {items.map((n) => {
              const daysLeft = Math.min(30, Math.max(0, 30 - daysBetween(String(n.deletedAt).slice(0, 10))));
              return (
                <div key={n.id} className="list-row list-row-px">
                  <SwatchTile color={n.data.color || 'slate'} icon={StickyNote} size="sm" />
                  <div className="row-main">
                    <div className="row-title">{n.data.title || 'Untitled note'}</div>
                    <div className="row-meta">
                      <Badge tone={daysLeft <= 1 ? 'danger' : 'neutral'}>{daysLeft <= 0 ? 'Last day' : `${daysLeft} days left`}</Badge>
                      <span>Deleted {formatDate(String(n.deletedAt).slice(0, 10))}</span>
                    </div>
                  </div>
                  <div className="row-actions">
                    <Button variant="secondary" size="sm" icon={RotateCcw} disabled={busy} onClick={() => void restoreOne(n.id)}>Restore</Button>
                    <Button variant="ghost" size="sm" icon={Trash2} disabled={busy} onClick={() => setConfirm(n)} aria-label={`Delete ${n.data.title || 'note'} forever`}><span className="sr-only">Delete forever</span></Button>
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
        body={<div><strong>{confirm === 'all' ? `All ${items.length} notes` : `“${(confirm as RecordRow | null)?.data.title || 'Untitled note'}”`}</strong> will be removed permanently. This cannot be undone.</div>}
        confirmLabel="Delete forever"
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void doDelete()}
      />
    </>
  );
}

export { todayISO };
