import { Fragment, useMemo, useState } from 'react';
import { Bell, Check, Copy, ListChecks, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows } from '../lib/calc';
import { formatDate, todayISO } from '../lib/format';
import {
  Badge, Button, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Select, Textarea,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

const REPEAT_LABEL: Record<string, string> = {
  once: 'Once',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export function TasksPage() {
  const { records, activeBookId, settings, create, update, remove, toast } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [deleting, setDeleting] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);

  const tasks = useMemo(() => activeRows(records, 'task', activeBookId), [records, activeBookId]);
  const ongoing = tasks.filter((t) => !t.data.done);
  const completed = tasks.filter((t) => t.data.done);
  const lang = settings.language;

  const toggle = async (task: RecordRow) => {
    try {
      await update(task.id, { data: { ...task.data, done: !task.data.done, completedAt: !task.data.done ? new Date().toISOString() : null } });
    } catch {
      toast('Could not update the task. Try again.', 'error');
    }
  };

  const copyTask = async (task: RecordRow) => {
    try {
      await create('task', { ...task.data, title: `${task.data.title} (copy)`, done: false, completedAt: null });
      toast('Task copied.', 'success');
    } catch {
      toast('Could not copy the task.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await remove(deleting.id, true);
      toast('Task deleted.', 'success');
      setDeleting(null);
    } catch {
      toast('Could not delete the task.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const TaskRow = ({ task }: { task: RecordRow }) => {
    const done = Boolean(task.data.done);
    const r = task.data.reminder as { repeat?: string; time?: string; date?: string } | null | undefined;
    return (
      <div className={`task-row ${done ? 'is-done' : ''}`}>
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? `Mark ${task.data.title} as ongoing` : `Mark ${task.data.title} as complete`}
          className="task-check"
          onClick={() => void toggle(task)}
        >
          {done && <Check size={15} aria-hidden="true" />}
        </button>
        <div className="row-main">
          <div className="row-title">{task.data.title}</div>
          {task.data.description && <p className="task-desc">{task.data.description}</p>}
          {r && (
            <div className="task-meta">
              <Badge tone="primary" icon={Bell}>{REPEAT_LABEL[r.repeat || 'once'] || 'Once'}{r.date && r.repeat === 'once' ? ` · ${formatDate(r.date, lang)}` : ''}{r.time ? ` · ${r.time}` : ''}</Badge>
            </div>
          )}
        </div>
        <div className="row-actions">
          <Button variant="ghost" size="sm" icon={Copy} onClick={() => void copyTask(task)} aria-label={`Copy ${task.data.title}`}><span className="sr-only">Copy</span></Button>
          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => { setEditing(task); setFormOpen(true); }} aria-label={`Edit ${task.data.title}`}><span className="sr-only">Edit</span></Button>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(task)} aria-label={`Delete ${task.data.title}`}><span className="sr-only">Delete</span></Button>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Small things to remember, with an optional reminder time."
        actions={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>New task</Button>}
      />

      <section aria-labelledby="ongoing-tasks">
        <div className="section-head">
          <h2 id="ongoing-tasks" className="section-title">Ongoing</h2>
          <span className="row-sub">{ongoing.length} {ongoing.length === 1 ? 'task' : 'tasks'}</span>
        </div>
        <div className="card card-flush">
          {ongoing.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No ongoing tasks"
              body="Add a task for something you need to do. You can mark it complete when it is done."
              action={<Button icon={Plus} onClick={() => { setEditing(null); setFormOpen(true); }}>New task</Button>}
            />
          ) : (
            <div className="task-list">{ongoing.map((t) => <TaskRow key={t.id} task={t} />)}</div>
          )}
        </div>
      </section>

      <section aria-labelledby="completed-tasks">
        <div className="section-head">
          <h2 id="completed-tasks" className="section-title">Completed</h2>
          <span className="row-sub">{completed.length} done</span>
        </div>
        <div className="card card-flush">
          {completed.length === 0 ? (
            <EmptyState compact icon={Check} title="No completed tasks" body="Completed tasks will collect here." />
          ) : (
            <div className="task-list">{completed.map((t) => <TaskRow key={t.id} task={t} />)}</div>
          )}
        </div>
      </section>

      <p className="page-note">Reminders are saved with each task and shown as a chip. Automatic browser alerts are not switched on yet.</p>

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} task={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this task?"
        body={<div><strong>{deleting?.data.title}</strong> will be removed permanently.</div>}
        confirmLabel="Delete task"
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function TaskFormModal({ open, onClose, task }: { open: boolean; onClose: () => void; task: RecordRow | null }) {
  const { create, update, toast } = useStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderOn, setReminderOn] = useState(false);
  const [repeat, setRepeat] = useState('once');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('09:00');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastKey, setLastKey] = useState('');

  const key = `${open}-${task?.id ?? 'new'}`;
  if (key !== lastKey) {
    setLastKey(key);
    setTitle(task?.data.title ?? '');
    setDescription(task?.data.description ?? '');
    const r = task?.data.reminder as { repeat?: string; date?: string; time?: string } | null | undefined;
    setReminderOn(Boolean(r));
    setRepeat(r?.repeat ?? 'once');
    setDate(r?.date ?? todayISO());
    setTime(r?.time ?? '09:00');
    setError('');
  }

  const submit = async () => {
    const clean = title.trim();
    if (!clean) { setError('Task name is required.'); return; }
    setSaving(true);
    try {
      const data = {
        ...(task?.data ?? {}),
        title: clean,
        description: description.trim(),
        done: Boolean(task?.data.done),
        reminder: reminderOn ? { repeat, time, date: repeat === 'once' ? date : (date || todayISO()) } : null,
      };
      if (task) {
        await update(task.id, { data });
        toast('Task updated.', 'success');
      } else {
        await create('task', data);
        toast('Task added.', 'success');
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={() => void submit()}>{task ? 'Save task' : 'Add task'}</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Task name" htmlFor="task-title" error={error}>
          <Input id="task-title" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} placeholder="e.g. Pay electricity bill" aria-invalid={Boolean(error)} data-autofocus />
        </Field>
        <Field label="Description" htmlFor="task-desc" optional>
          <Textarea id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Write task…" rows={2} />
        </Field>
        <div className="switch-row">
          <div className="switch-text">
            <strong>Add reminder</strong>
            <span>Show a repeat and time on this task.</span>
          </div>
          <button type="button" role="switch" aria-checked={reminderOn} aria-label="Add reminder" className="switch" onClick={() => setReminderOn((v) => !v)} />
        </div>
        {reminderOn && (
          <Fragment>
            <div className="form-grid form-grid-2">
              <Field label="Repeat" htmlFor="task-repeat">
                <Select id="task-repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
                  <option value="once">Once</option>
                  <option value="daily">Every day</option>
                  <option value="weekly">Every week</option>
                  <option value="monthly">Every month</option>
                  <option value="yearly">Every year</option>
                </Select>
              </Field>
              <Field label={repeat === 'once' ? 'Reminder date' : 'Start date'} htmlFor="task-date">
                <Input id="task-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
            </div>
            <Field label="Reminder time" htmlFor="task-time">
              <Input id="task-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </Fragment>
        )}
      </div>
    </Modal>
  );
}
