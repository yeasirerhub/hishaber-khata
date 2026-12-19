import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowDown, CornerUpLeft, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows } from '../lib/calc';
import {
  Badge, Button, ColorPicker, ConfirmDialog, EmptyState, Field, IconButton, Input, Modal,
  PageHeader, SearchInput, Segmented, Select, SwatchTile, Tabs,
} from '../components/ui';
import { categoryIcon } from '../lib/icons';
import type { RecordRow, Swatch } from '../lib/types';

export function CategoriesPage() {
  const { records, activeBookId, create, update, remove, toast } = useStore();
  const [tab, setTab] = useState<'expense' | 'income'>('expense');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [presetParent, setPresetParent] = useState<string>('');
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const allCats = useMemo(() => activeRows(records, 'category', activeBookId), [records, activeBookId]);

  const inTab = (c: RecordRow) => c.data.type === tab || c.data.type === 'both';
  const orderedMains = useMemo(() => {
    return allCats
      .filter((c) => !c.data.parentName && inTab(c))
      .sort((a, b) => {
        const ao = typeof a.data.order === 'number' ? a.data.order : 1e9;
        const bo = typeof b.data.order === 'number' ? b.data.order : 1e9;
        return ao - bo || a.createdAt.localeCompare(b.createdAt);
      });
  }, [allCats, tab]);

  const q = search.trim().toLowerCase();
  const visibleMains = orderedMains.filter((m) => {
    if (!q) return true;
    const kids = allCats.filter((c) => c.data.parentName === m.data.name);
    return String(m.data.name).toLowerCase().includes(q) || kids.some((k) => String(k.data.name).toLowerCase().includes(q));
  });

  const childrenOf = (name: string) => allCats.filter((c) => c.data.parentName === name);

  const openNew = (parentName = '') => {
    setEditing(null);
    setPresetParent(parentName);
    setFormOpen(true);
  };
  const openEdit = (cat: RecordRow) => {
    setEditing(cat);
    setPresetParent('');
    setFormOpen(true);
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= visibleMains.length) return;
    const a = visibleMains[index];
    const b = visibleMains[target];
    const aOrder = typeof a.data.order === 'number' ? a.data.order : index;
    const bOrder = typeof b.data.order === 'number' ? b.data.order : target;
    try {
      await update(a.id, { data: { ...a.data, order: bOrder } });
      await update(b.id, { data: { ...b.data, order: aOrder } });
    } catch {
      toast('Could not change the order. Try again.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      const kids = childrenOf(String(deleting.data.name));
      for (const kid of kids) {
        await update(kid.id, { data: { ...kid.data, parentName: '' } });
      }
      await remove(deleting.id, true);
      toast('Category deleted. Its sub-categories are now main categories.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the category. Try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const makeMain = async (cat: RecordRow) => {
    try {
      await update(cat.id, { data: { ...cat.data, parentName: '' } });
      toast(`${cat.data.name} is now a main category.`, 'success');
    } catch {
      toast('Could not move the sub-category. Try again.', 'error');
    }
  };

  const countInTab = orderedMains.length + orderedMains.reduce((sum, m) => sum + childrenOf(String(m.data.name)).length, 0);

  return (
    <>
      <PageHeader
        title="Categories"
        description="Groups for your income and expenses. Sub-categories sit under a main category."
        actions={<Button icon={Plus} onClick={() => openNew()}>Add category</Button>}
      />

      <div className="toolbar-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search category…" label="Search categories" />
        <Tabs
          ariaLabel="Category type"
          value={tab}
          onChange={(v) => { setTab(v); setSearch(''); }}
          tabs={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
      </div>

      <p className="page-note">{countInTab} {countInTab === 1 ? 'category' : 'categories'} in {tab}. {q ? `${visibleMains.length} shown for “${search}”.` : 'Use the arrows to change the order.'}</p>

      {visibleMains.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Tags}
            title={q ? `No results for “${search}”` : 'No categories yet'}
            body={q ? 'Try a different word or clear the search.' : 'Add a category to group your entries.'}
            action={q ? <Button variant="secondary" onClick={() => setSearch('')}>Clear search</Button> : <Button icon={Plus} onClick={() => openNew()}>Add category</Button>}
          />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="list">
            {visibleMains.map((main, index) => {
              const kids = childrenOf(String(main.data.name));
              const shownKids = q && !String(main.data.name).toLowerCase().includes(q)
                ? kids.filter((k) => String(k.data.name).toLowerCase().includes(q))
                : kids;
              return (
                <div key={main.id} className="cat-block">
                  <div className="list-row list-row-px cat-row">
                    <SwatchTile color={main.data.color} icon={categoryIcon(main.data.name)} />
                    <div className="row-main">
                      <div className="row-title">{main.data.name}</div>
                      <div className="row-meta">
                        <Badge tone={main.data.type === 'income' ? 'success' : main.data.type === 'both' ? 'primary' : 'expense'}>
                          {main.data.type === 'income' ? 'Income' : main.data.type === 'both' ? 'Both' : 'Expense'}
                        </Badge>
                        <span>{kids.length} {kids.length === 1 ? 'sub-category' : 'sub-categories'}</span>
                      </div>
                    </div>
                    <div className="row-actions cat-actions">
                      <IconButton label={`Move ${main.data.name} up`} icon={ArrowUp} onClick={() => void move(index, -1)} disabled={index === 0} />
                      <IconButton label={`Move ${main.data.name} down`} icon={ArrowDown} onClick={() => void move(index, 1)} disabled={index === visibleMains.length - 1} />
                      <button type="button" className="btn btn-ghost btn-sm hide-mobile" onClick={() => openNew(String(main.data.name))}><Plus size={14} aria-hidden="true" /> Sub-category</button>
                      <IconButton label={`Edit ${main.data.name}`} icon={Pencil} onClick={() => openEdit(main)} />
                      <IconButton label={`Delete ${main.data.name}`} icon={Trash2} onClick={() => setDeleting(main)} />
                    </div>
                  </div>
                  {shownKids.length > 0 && (
                    <div className="cat-children">
                      {shownKids.map((kid) => (
                        <div key={kid.id} className="cat-row cat-child">
                          <span className="cat-branch" aria-hidden="true" />
                          <SwatchTile color={kid.data.color} icon={categoryIcon(kid.data.name)} size="sm" />
                          <div className="row-main">
                            <div className="row-title">{kid.data.name}</div>
                            <div className="row-meta">Sub-category of {main.data.name}</div>
                          </div>
                          <div className="row-actions cat-actions">
                            <button type="button" className="btn btn-ghost btn-sm hide-mobile" onClick={() => void makeMain(kid)} title="Make sub-category main"><CornerUpLeft size={14} aria-hidden="true" /> Make main</button>
                            <IconButton label={`Edit ${kid.data.name}`} icon={Pencil} onClick={() => openEdit(kid)} />
                            <IconButton label={`Delete ${kid.data.name}`} icon={Trash2} onClick={() => setDeleting(kid)} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {kids.length > 0 && (
                    <div className="cat-mobile-add mobile-only">
                      <Button variant="ghost" size="sm" icon={Plus} onClick={() => openNew(String(main.data.name))}>Add sub-category</Button>
                      {shownKids.length > 0 && shownKids.some((k) => k === kids[0]) && (
                        <span className="row-sub">Use Edit to move a sub-category under another main category.</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="page-note">Tip: open any category to see its entries or create a category report from <Link to="/reports">Reports</Link>.</p>

      <CategoryFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        category={editing}
        presetParent={presetParent}
        allCats={allCats}
        tab={tab}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this category?"
        body={
          <div>
            <strong>{deleting?.data.name}</strong> will be removed. Its sub-categories become main categories. Existing entries stay unchanged.
          </div>
        }
        confirmLabel="Delete category"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function CategoryFormModal({
  open,
  onClose,
  category,
  presetParent,
  allCats,
  tab,
}: {
  open: boolean;
  onClose: () => void;
  category: RecordRow | null;
  presetParent: string;
  allCats: RecordRow[];
  tab: 'expense' | 'income';
}) {
  const { activeBookId, create, update, toast } = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income' | 'both'>('expense');
  const [color, setColor] = useState<Swatch>('teal');
  const [parentName, setParentName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${category?.id ?? 'new'}-${presetParent}`;
  if (key !== lastKey) {
    setLastKey(key);
    setName(category?.data.name ?? '');
    setType((category?.data.type as 'expense' | 'income' | 'both') ?? (presetParent ? tab : tab));
    setColor((category?.data.color as Swatch) ?? 'teal');
    setParentName(category ? String(category.data.parentName ?? '') : presetParent);
    setError('');
  }

  const editing = Boolean(category);
  const mains = allCats.filter((c) => !c.data.parentName && c.id !== category?.id);

  const submit = async () => {
    const clean = name.trim();
    if (!clean) { setError('Category name is required.'); return; }
    if (allCats.some((c) => c.id !== category?.id && String(c.data.name).toLowerCase() === clean.toLowerCase())) {
      setError('A category with this name already exists.');
      return;
    }
    if (parentName) {
      const kids = allCats.filter((c) => c.data.parentName === parentName && c.id !== category?.id);
      if (kids.length >= 30) { setError('This category already has 30 sub-categories.'); return; }
      if (parentName === clean) { setError('A category cannot sit inside itself.'); return; }
    }
    setSaving(true);
    try {
      const data: Record<string, any> = { ...(category?.data ?? {}), name: clean, type, color, parentName: parentName || '' };
      if (!editing && !parentName) {
        const orderCount = allCats.filter((c) => !c.data.parentName).length;
        data.order = orderCount;
      }
      if (editing && category) {
        await update(category.id, { data });
        toast('Category updated.', 'success');
      } else {
        await create('category', data);
        toast(parentName ? 'Sub-category added.' : 'Category added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  };

  void activeBookId;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit category' : parentName ? 'Add sub-category' : 'Add category'}
      description={editing ? 'Change the name, type, colour, or parent category.' : 'Create a group for your entries.'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{editing ? 'Save category' : 'Add category'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Category name" htmlFor="cat-name" error={error}>
          <Input id="cat-name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Groceries" aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <div className="field">
          <span className="field-label">Type</span>
          <Segmented
            className="segmented-block"
            ariaLabel="Category type"
            value={type}
            onChange={setType}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
              { value: 'both', label: 'Both' },
            ]}
          />
        </div>
        <Field label="Parent category" htmlFor="cat-parent" optional hint={parentName ? 'This category sits under the selected main category.' : 'Leave empty to make it a main category.'}>
          <Select id="cat-parent" value={parentName} onChange={(e) => setParentName(e.target.value)}>
            <option value="">None — main category</option>
            {mains.map((m) => <option key={m.id} value={m.data.name}>{m.data.name}</option>)}
          </Select>
        </Field>
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} label="Category colour" />
        </div>
      </div>
    </Modal>
  );
}
