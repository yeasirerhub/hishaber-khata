import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight, Bell, BellRing, Check, Trash2,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId } from '../lib/calc';
import { formatDate, formatDateTime } from '../lib/format';
import {
  Avatar, Badge, Button, ConfirmDialog, EmptyState, Field, InfoRow, Input, Modal,
  PageHeader, Progress, Tabs,
} from '../components/ui';

/* ---------------------------------------------------------------- Profile */

const DISTRICTS = ['Dhaka', 'Chattogram', 'Khulna', 'Rajshahi', 'Sylhet', 'Barishal', 'Rangpur', 'Mymensingh', 'Other'];

export function ProfilePage() {
  const { profile, updateProfile, settings, toast } = useStore();
  const [form, setForm] = useState({
    name: profile.name, phone: profile.phone, profession: profile.profession,
    district: profile.district, birthday: profile.birthday,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fields = [form.name, profile.email, form.phone, form.profession, form.district, form.birthday];
  const filled = fields.filter((v) => String(v || '').trim()).length;
  const completion = Math.round((filled / fields.length) * 100);
  const dirty = form.name !== profile.name || form.phone !== profile.phone
    || form.profession !== profile.profession || form.district !== profile.district || form.birthday !== profile.birthday;

  const patch = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) { toast('Name cannot be empty.', 'error'); return; }
    setSaving(true);
    try {
      await updateProfile({ ...form, name: form.name.trim(), phone: form.phone.trim() });
      toast('Profile updated.', 'success');
    } catch {
      toast('Could not save your profile. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Choose an image file.', 'error'); return; }
    if (file.size > 2 * 1024 * 1024) { toast('Choose an image smaller than 2 MB.', 'error'); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      void updateProfile({ avatar: String(reader.result || '') })
        .then(() => toast('Profile photo updated.', 'success'))
        .catch(() => toast('Could not save the photo.', 'error'))
        .finally(() => setUploading(false));
    };
    reader.onerror = () => { setUploading(false); toast('Could not read that image.', 'error'); };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <PageHeader title="Profile" description="Your personal details and profile photo." backTo="/settings" backLabel="Settings" />
      <div className="profile-grid">
        <section className="card profile-card">
          <Avatar name={form.name || 'Hishaber Khata'} image={profile.avatar} size="lg" />
          <div className="row-main">
            <h2>{form.name || 'Your name'}</h2>
            <p>{profile.email || 'No email'}</p>
            <p className="row-meta">Public ID: {profile.publicId}{settings.language ? '' : ''}</p>
          </div>
          <div className="profile-complete">
            <Progress value={completion} max={100} label="Profile completion" />
            <span className="row-meta">{completion}% complete</span>
          </div>
          <div className="form-actions">
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={uploading}>Change photo</Button>
            {profile.avatar && (
              <Button variant="ghost" size="sm" icon={Trash2} onClick={() => void updateProfile({ avatar: '' }).then(() => toast('Profile photo removed.', 'info'))}>Remove</Button>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </section>

        <section className="card card-lg">
          <div className="form-grid form-grid-2">
            <Field label="Full name" htmlFor="pf-name">
              <Input id="pf-name" value={form.name} onChange={(e) => patch('name', e.target.value)} maxLength={80} />
            </Field>
            <Field label="Phone number" htmlFor="pf-phone" optional>
              <Input id="pf-phone" type="tel" value={form.phone} onChange={(e) => patch('phone', e.target.value)} placeholder="01712345678" />
            </Field>
            <Field label="Email" htmlFor="pf-email" hint="Email is managed by your sign-in method.">
              <Input id="pf-email" value={profile.email} readOnly disabled />
            </Field>
            <Field label="Profession" htmlFor="pf-prof" optional>
              <Input id="pf-prof" value={form.profession} onChange={(e) => patch('profession', e.target.value)} maxLength={60} />
            </Field>
            <Field label="District" htmlFor="pf-district" optional>
              <select id="pf-district" className="input select" value={form.district} onChange={(e) => patch('district', e.target.value)}>
                <option value="">Select district</option>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Birthday" htmlFor="pf-birthday" optional>
              <Input id="pf-birthday" type="date" value={form.birthday} onChange={(e) => patch('birthday', e.target.value)} />
            </Field>
          </div>
          <div className="form-actions">
            <Button loading={saving} disabled={!dirty} onClick={() => void save()}>Save profile</Button>
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Notifications */

export function NotificationsPage() {
  const { records, activeBookId, update, remove, toast } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [clearOpen, setClearOpen] = useState(false);

  const all = useMemo(
    () => activeRows(records, 'notification', activeBookId)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [records, activeBookId],
  );
  const unread = all.filter((n) => !n.data.read);
  const list = tab === 'unread' ? unread : all;

  const open = async (id: string, route?: string) => {
    const item = byId(records, id);
    if (item && !item.data.read) {
      try { await update(id, { data: { ...item.data, read: true } }); } catch { /* keep going */ }
    }
    navigate(`/notifications/${id}`);
    void route;
  };

  const markAll = async () => {
    try {
      for (const n of unread) await update(n.id, { data: { ...n.data, read: true } });
      toast('All notifications marked as viewed.', 'success');
    } catch {
      toast('Could not mark notifications. Try again.', 'error');
    }
  };

  const clearAll = async () => {
    setClearOpen(false);
    try {
      for (const n of all) await remove(n.id, true);
      toast('Notifications cleared.', 'success');
    } catch {
      toast('Could not clear notifications. Try again.', 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Reminders, budget alerts and account notices."
        actions={
          <>
            {unread.length > 0 && <Button variant="secondary" icon={Check} onClick={() => void markAll()}>Mark all viewed</Button>}
            {all.length > 0 && <Button variant="ghost" icon={Trash2} onClick={() => setClearOpen(true)}>Clear all</Button>}
          </>
        }
      />
      <Tabs
        ariaLabel="Filter notifications"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'all', label: 'All', count: all.length },
          { value: 'unread', label: 'Unread', count: unread.length },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={Bell} title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'} body="Alerts about budgets, dues and reminders will appear here." />
      ) : (
        <div className="list">
          {list.map((n) => (
            <button key={n.id} type="button" className={`list-row list-row-px notif-row ${!n.data.read ? 'is-unread' : ''}`} onClick={() => void open(n.id)}>
              <span className={`tile tile-sm swatch-${n.data.tone === 'warning' ? 'amber' : n.data.tone === 'danger' ? 'red' : 'teal'}`} aria-hidden="true">
                <BellRing size={16} />
              </span>
              <span className="row-main">
                <span className="row-title">{n.data.title || 'Notification'}</span>
                <span className="row-sub">{n.data.body || 'No details.'}</span>
                <span className="row-meta">{formatDateTime(n.createdAt)}</span>
              </span>
              {!n.data.read && <span className="label-dot" aria-label="Unread" />}
              <ArrowRight size={16} className="row-chevron" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <ConfirmDialog open={clearOpen} title="Clear all notifications?" body="All notifications will be removed. This cannot be undone." confirmLabel="Clear all" onCancel={() => setClearOpen(false)} onConfirm={() => void clearAll()} />
    </>
  );
}

export function NotificationDetailPage() {
  const { id } = useParams();
  const { records, activeBookId, update, toast } = useStore();
  const navigate = useNavigate();
  const item = byId(records, id);

  if (!item || item.kind !== 'notification' || item.deletedAt) {
    return (
      <EmptyState icon={Bell} title="Notification not found" body="It may have been cleared." action={<Link to="/notifications" className="btn btn-primary">Back to notifications</Link>} />
    );
  }

  const markUnread = async () => {
    try {
      await update(item.id, { data: { ...item.data, read: false } });
      toast('Marked as unread.', 'info');
    } catch {
      toast('Could not update the notification.', 'error');
    }
  };

  return (
    <>
      <PageHeader title={item.data.title || 'Notification'} backTo="/notifications" backLabel="Notifications" description={formatDateTime(item.createdAt)} />
      <section className="card card-lg">
        <p className="prose">{item.data.body || 'No details for this message.'}</p>
        <div className="form-actions">
          {item.data.route && (
            <Button icon={ArrowRight} onClick={() => navigate(String(item.data.route))}>Open</Button>
          )}
          {item.data.read ? (
            <Button variant="secondary" onClick={() => void markUnread()}>Mark as unread</Button>
          ) : null}
        </div>
      </section>
      {void activeBookId}
    </>
  );
}
