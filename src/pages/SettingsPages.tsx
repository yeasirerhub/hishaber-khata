import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BookOpen, Check, ChevronRight, CircleDollarSign, CreditCard, Globe,
  HandCoins, KeyRound, Languages, LockKeyhole, LogOut, Monitor, Moon, Palette, Smartphone,
  Sun, Trash2, UserRound,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useStore } from '../lib/store';
import { activeRows, totalsFor } from '../lib/calc';
import { addMonthsKey, formatMoneyValue, monthKey, monthLabel, formatDate } from '../lib/format';
import { clearPin } from '../lib/pin';
import { APP_BAR_THEMES, CURRENCIES } from '../lib/types';
import {
  Avatar, Badge, Banner, Button, ConfirmDialog, Field, Input, PageHeader, SearchInput,
} from '../components/ui';

/* ---------------------------------------------------------------- Hub */

export function SettingsPage() {
  const { settings, updateSettings, profile, mode, toast } = useStore();
  const auth = useAuth();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [tabTarget, setTabTarget] = useState<'tabBudget' | 'tabSavings' | 'tabTasks' | null>(null);

  const toggle = async (key: 'privacy' | 'tabBudget' | 'tabSavings' | 'tabTasks' | 'pinEnabled' | 'carryForward' | 'duesIncomeLink', value: boolean, label: string) => {
    try {
      await updateSettings({ [key]: value });
      toast(`${label} ${value ? 'turned on' : 'turned off'}.`, 'info');
    } catch {
      toast(`Could not save ${label.toLowerCase()}. Try again.`, 'error');
    }
  };

  const pinSwitch = async () => {
    if (settings.pinEnabled) {
      try {
        await updateSettings({ pinEnabled: false });
        clearPin();
        toast('PIN protection is off.', 'info');
      } catch { toast('Could not change PIN protection.', 'error'); }
    } else {
      navigate('/pin-setup');
    }
  };

  const confirmTab = async () => {
    if (!tabTarget) return;
    await toggle(tabTarget, false, tabTarget === 'tabBudget' ? 'Budget tab' : tabTarget === 'tabSavings' ? 'Savings tab' : 'Tasks tab');
    setTabTarget(null);
  };

  const signOut = async () => {
    await auth.signOut();
    navigate('/welcome', { replace: true });
  };

  const link = (to: string, icon: typeof UserRound, title: string, sub: string) => {
    const Icon = icon;
    return (
      <Link to={to} className="settings-link">
        <span className="tile tile-sm swatch-slate" aria-hidden="true"><Icon size={16} /></span>
        <span className="row-main"><span className="row-title">{title}</span><span className="row-sub">{sub}</span></span>
        <ChevronRight size={18} className="row-chevron" aria-hidden="true" />
      </Link>
    );
  };

  const sw = (checked: boolean, onChange: () => void, label: string) => (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={onChange} />
  );

  return (
    <>
      <PageHeader title="Settings" description="Account, security, preferences and money rules." />

      <div className="settings-grid">
        <section className="card card-lg">
          <h2 className="section-title">Account</h2>
          <div className="settings-card-row">
            <Avatar name={profile.name || 'Hishaber Khata'} image={profile.avatar} />
            <div className="row-main">
              <span className="row-title">{profile.name || 'Your profile'}</span>
              <span className="row-sub">{profile.email || 'Hishaber Khata member'} · {mode === 'demo' ? 'Preview mode' : 'Cloud account'}</span>
            </div>
            <Link to="/profile" className="btn btn-secondary btn-sm">Edit profile</Link>
          </div>
          {link('/settings/account', UserRound, 'Account Settings', 'Identity, sign-in methods and password')}
          {link('/login-security', KeyRound, 'Login & security', 'Password, PIN and two-factor sign-in')}
          {link('/settings/devices', Smartphone, 'Devices', 'Phones and computers that are signed in')}
        </section>

        <section className="card card-lg">
          <h2 className="section-title">Security</h2>
          <div className="switch-row">
            <div className="switch-text"><strong>PIN Protection</strong><span>Ask for a 4-digit PIN when this screen opens.</span></div>
            {sw(settings.pinEnabled, () => void pinSwitch(), 'PIN Protection')}
          </div>
          <div className="switch-row">
            <div className="switch-text"><strong>Privacy Mode</strong><span>Hide every money amount as *** until you turn it off.</span></div>
            {sw(settings.privacy, () => void toggle('privacy', !settings.privacy, 'Privacy mode'), 'Privacy Mode')}
          </div>
          {link('/pin-setup', LockKeyhole, 'Change PIN', 'Set a new 4-digit PIN')}
        </section>

        <section className="card card-lg">
          <h2 className="section-title">Preferences</h2>
          {link('/settings/language', Languages, 'Language', settings.language === 'bn' ? 'বাংলা' : settings.language === 'zh' ? '中文' : 'English')}
          {link('/settings/currency', CircleDollarSign, 'Currency', `${settings.currencyCode} (${settings.currencySymbol})`)}
          {link('/settings/appearance', Sun, 'Theme', settings.theme === 'system' ? 'Follow device' : settings.theme === 'dark' ? 'Dark' : 'Light')}
          {link('/settings/appbar-theme', Palette, 'App bar theme', APP_BAR_THEMES.find((t) => t.id === settings.appBarTheme)?.name ?? 'Khata Teal')}
        </section>

        <section className="card card-lg">
          <h2 className="section-title">Money rules</h2>
          <div className="switch-row">
            <div className="switch-text"><strong>Carry-forward</strong><span>Move last month&apos;s remaining balance into this month.</span></div>
            {sw(settings.carryForward, () => void toggle('carryForward', !settings.carryForward, 'Carry-forward'), 'Carry-forward')}
          </div>
          {link('/settings/carry-forward', BookOpen, 'Carry-forward settings', 'Category and carry-forward log')}
          <div className="switch-row">
            <div className="switch-text"><strong>Dues in income and expense</strong><span>Count Pabodibo entries in your totals.</span></div>
            {sw(settings.duesIncomeLink, () => void toggle('duesIncomeLink', !settings.duesIncomeLink, 'Dues in income and expense'), 'Dues in income and expense')}
          </div>
          {link('/settings/dues-income-link', HandCoins, 'Dues income link', 'Linked wallet and log')}
          {link('/invoices/settings', CreditCard, 'Invoice settings', 'Company name, logo and signature')}
        </section>

        <section className="card card-lg">
          <h2 className="section-title">Home tabs</h2>
          <p className="row-sub">Choose which optional screens appear in the bottom bar on mobile.</p>
          {(['tabBudget', 'tabSavings', 'tabTasks'] as const).map((key, i) => {
            const label = ['Budget', 'Savings', 'Tasks'][i];
            return (
              <div className="switch-row" key={key}>
                <div className="switch-text"><strong>{label}</strong><span>Show in tab {i + 3}</span></div>
                {sw(settings[key], () => {
                  if (settings[key]) setTabTarget(key);
                  else void toggle(key, true, `${label} tab`);
                }, `${label} tab`)}
              </div>
            );
          })}
        </section>

        <section className="card card-lg">
          <h2 className="section-title">Support</h2>
          {link('/support', Globe, 'Live Support', 'Get help from our team')}
          {link('/faq', BookOpen, 'FAQ', 'Common questions and answers')}
          {link('/community', HandCoins, 'Community', 'Tips and ideas from other users')}
          <div className="switch-row">
            <div className="switch-text"><strong>Sign out</strong><span>Leave this device. Your saved data stays safe.</span></div>
            <Button variant="secondary" size="sm" icon={LogOut} onClick={() => setLogoutOpen(true)}>Sign out</Button>
          </div>
        </section>

        <section className="card card-lg danger-zone">
          <h2 className="section-title">Danger zone</h2>
          {link('/settings/delete', Trash2, 'Delete account', 'Schedule account deletion with a 30-day grace period')}
        </section>
      </div>

      <ConfirmDialog open={Boolean(tabTarget)} title="Hide this tab?" body="The screen stays in the side menu. You can show the tab again at any time." confirmLabel="Hide tab" tone="primary" onCancel={() => setTabTarget(null)} onConfirm={() => void confirmTab()} />
      <ConfirmDialog open={logoutOpen} title="Sign out of Hishaber Khata?" body="Your entries stay safe. You will need to sign in again to open your khata." confirmLabel="Sign out" onCancel={() => setLogoutOpen(false)} onConfirm={() => void signOut()} />
    </>
  );
}

/* ---------------------------------------------------------------- Account settings */

export function AccountSettingsPage() {
  const { profile, mode, settings } = useStore();
  return (
    <>
      <PageHeader title="Account settings" description="Your identity and sign-in methods." backTo="/settings" backLabel="Settings" />
      <div className="settings-grid">
        <section className="card card-lg">
          <h2 className="section-title">Identity</h2>
          <div className="settings-card-row">
            <Avatar name={profile.name || 'Hishaber Khata'} image={profile.avatar} />
            <div className="row-main">
              <span className="row-title">{profile.name || 'Your name'}</span>
              <span className="row-sub">{profile.email || 'No email linked'}</span>
              <span className="row-meta">Public ID: {profile.publicId}</span>
            </div>
            <Link to="/profile" className="btn btn-secondary btn-sm">Edit</Link>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Sign-in methods</h2>
          <div className="list">
            <div className="list-row">
              <span className="row-main"><span className="row-title">Email and password</span><span className="row-sub">{mode === 'demo' ? 'Preview accounts use local sign-in.' : 'Managed by Clerk. Use your email to sign in.'}</span></span>
              <Badge tone={profile.email ? 'success' : 'neutral'} icon={profile.email ? Check : undefined}>{profile.email ? 'Linked' : 'Not linked'}</Badge>
            </div>
            <div className="list-row">
              <span className="row-main"><span className="row-title">Phone number</span><span className="row-sub">{profile.phone || 'No phone number added.'}</span></span>
              <Badge tone={profile.phone ? 'success' : 'neutral'}>{profile.phone ? 'Linked' : 'Not linked'}</Badge>
            </div>
          </div>
          <div className="form-actions">
            <Link to="/login-security" className="btn btn-secondary">Login &amp; security</Link>
            <Link to="/settings/devices" className="btn btn-secondary">Devices</Link>
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Login & security */

export function LoginSecurityPage() {
  const { profile, settings, updateProfile, toast } = useStore();
  const navigate = useNavigate();
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);

  const savePhone = async () => {
    setSaving(true);
    try {
      await updateProfile({ phone: phone.trim() });
      toast('Phone number updated.', 'success');
    } catch { toast('Could not save your phone number.', 'error'); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Login & security" description="Sign-in methods and account protection." backTo="/settings" backLabel="Settings" />
      <div className="settings-grid">
        <section className="card card-lg">
          <h2 className="section-title">Linked sign-in methods</h2>
          <div className="list">
            <div className="list-row"><span className="row-main"><span className="row-title">Email</span><span className="row-sub">{profile.email || 'No email linked'}</span></span><Badge tone={profile.email ? 'success' : 'neutral'}>{profile.email ? 'Linked' : 'Missing'}</Badge></div>
            <div className="list-row"><span className="row-main"><span className="row-title">Phone number</span><span className="row-sub">{profile.phone || 'Not added yet'}</span></span><Badge tone={profile.phone ? 'success' : 'neutral'}>{profile.phone ? 'Linked' : 'Missing'}</Badge></div>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Add or update phone number</h2>
          <div className="form-grid">
            <Field label="Phone number" htmlFor="ls-phone" hint="Bangladesh numbers, for example 01712345678.">
              <Input id="ls-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01712345678" />
            </Field>
            <div className="form-actions">
              <Button loading={saving} disabled={phone.trim() === profile.phone} onClick={() => void savePhone()}>Save phone number</Button>
            </div>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Password and two-factor sign-in</h2>
          <p className="row-sub">Password changes and two-factor codes are handled by your sign-in provider. <Link to="/forgot-password">Reset password</Link></p>
          <div className="form-actions">
            <Link to="/settings/account" className="btn btn-secondary">Back to account</Link>
            <Link to="/settings/devices" className="btn btn-secondary">Manage devices</Link>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">PIN protection</h2>
          <p className="row-sub">A 4-digit PIN locks this screen on this device. It is not a replacement for your account password.</p>
          <div className="form-actions">
            <Button variant="secondary" icon={LockKeyhole} onClick={() => navigate(settings.pinEnabled ? '/pin-setup' : '/pin-setup')}>{settings.pinEnabled ? 'Change PIN' : 'Set up PIN'}</Button>
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Delete account */

export function DeleteAccountPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [checks, setChecks] = useState([false, false, false]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const allChecked = checks.every(Boolean);

  const submit = async () => {
    if (!allChecked) { setError('Tick all three checks first.'); return; }
    if (text.trim().toUpperCase() !== 'DELETE') { setError('Type DELETE in capital letters to confirm.'); return; }
    setBusy(true);
    try {
      try { localStorage.setItem('aybay-deletion-pending', new Date().toISOString()); } catch { /* optional */ }
      await signOut();
      navigate('/deletion-pending', { replace: true });
    } catch {
      setError('Could not schedule deletion. Try again.');
    } finally { setBusy(false); }
  };

  const labels = [
    'I understand that my books, entries and settings will be scheduled for deletion.',
    'I understand that I have 30 days to restore my account by signing in again.',
    'I understand that after 30 days my data cannot be recovered.',
  ];

  return (
    <>
      <PageHeader title="Delete account" description="Schedule your account and data for deletion." backTo="/settings" backLabel="Settings" />
      <Banner tone="danger" icon={AlertTriangle} title="This is a serious action">
        Your account will be marked for deletion. Sign in again during the 30-day grace period to restore it.
      </Banner>
      <section className="card card-lg">
        <h2 className="section-title">Confirm three checks</h2>
        {labels.map((label, i) => (
          <label className="check-row" key={i}>
            <input type="checkbox" checked={checks[i]} onChange={(e) => { const next = [...checks]; next[i] = e.target.checked; setChecks(next); setError(''); }} />
            <span>{label}</span>
          </label>
        ))}
        <div className="form-grid">
          <Field label="Type DELETE to confirm" htmlFor="del-confirm" error={error}>
            <Input id="del-confirm" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder="DELETE" autoComplete="off" />
          </Field>
        </div>
        <div className="form-actions">
          <Link to="/settings" className="btn btn-secondary">Cancel</Link>
          <Button variant="danger" icon={Trash2} loading={busy} disabled={!allChecked || !text.trim()} onClick={() => void submit()}>Delete my account</Button>
        </div>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- Devices */

const DEVICE_KEY = 'aybay-devices-v1';

interface DeviceRow { id: string; name: string; model: string; current: boolean; lastActive: string; }

function currentDevice(): DeviceRow {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const platform = /iPhone|iPad/.test(ua) ? 'iOS device' : /Android/.test(ua) ? 'Android device' : /Mac/.test(ua) ? 'Mac computer' : /Windows/.test(ua) ? 'Windows computer' : 'Web browser';
  return { id: 'current', name: 'This device', model: platform, current: true, lastActive: new Date().toISOString() };
}

export function DevicesPage() {
  const { toast } = useStore();
  const [devices, setDevices] = useState<DeviceRow[]>(() => {
    try {
      const raw = localStorage.getItem(DEVICE_KEY);
      const saved = raw ? (JSON.parse(raw) as DeviceRow[]) : [];
      const cur = currentDevice();
      return [cur, ...saved.filter((d) => !d.current)];
    } catch { return [currentDevice()]; }
  });
  const [removing, setRemoving] = useState<DeviceRow | null>(null);

  const persist = (next: DeviceRow[]) => {
    setDevices(next);
    try { localStorage.setItem(DEVICE_KEY, JSON.stringify(next)); } catch { /* optional */ }
  };
  const others = devices.filter((d) => !d.current);

  return (
    <>
      <PageHeader title="Devices" description="Phones and computers signed in to your account." backTo="/settings" backLabel="Settings"
        actions={others.length > 0 ? <Button variant="secondary" icon={Trash2} onClick={() => { persist(devices.filter((d) => d.current)); toast('Other devices removed.', 'info'); }}>Delete all other devices</Button> : undefined} />
      <div className="list">
        {devices.map((d) => (
          <div key={d.id} className="list-row">
            <span className="tile tile-sm swatch-slate" aria-hidden="true"><Smartphone size={16} /></span>
            <div className="row-main">
              <span className="row-title">{d.name}</span>
              <span className="row-sub">{d.model}</span>
              <span className="row-meta">Last active: {formatDate(d.lastActive)}</span>
            </div>
            {d.current ? <Badge tone="success" icon={Check}>Current device</Badge> : (
              <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setRemoving(d)}><span className="sr-only">Remove device</span></Button>
            )}
          </div>
        ))}
      </div>
      <ConfirmDialog open={Boolean(removing)} title="Remove this device?" body={<div><strong>{removing?.name}</strong> will be signed out. They can sign in again later.</div>} confirmLabel="Remove device" onCancel={() => setRemoving(null)} onConfirm={() => { if (removing) { persist(devices.filter((d) => d.id !== removing.id)); toast('Device removed.', 'info'); } setRemoving(null); }} />
    </>
  );
}

/* ---------------------------------------------------------------- Language */

export function LanguagePage() {
  const { settings, updateSettings, toast } = useStore();
  const options: { value: 'en' | 'bn' | 'zh'; label: string; sub: string }[] = [
    { value: 'en', label: 'English', sub: 'Default language' },
    { value: 'bn', label: 'বাংলা', sub: 'Bangla' },
    { value: 'zh', label: '中文', sub: 'Chinese' },
  ];
  const pick = async (value: 'en' | 'bn' | 'zh') => {
    try { await updateSettings({ language: value }); toast('Language changed.', 'success'); }
    catch { toast('Could not change language. Try again.', 'error'); }
  };
  return (
    <>
      <PageHeader title="Language" description="Choose the language for the app." backTo="/settings" backLabel="Settings" />
      <div className="list">
        {options.map((o) => (
          <button key={o.value} type="button" className={`list-row list-row-px ${settings.language === o.value ? 'is-unread' : ''}`} onClick={() => void pick(o.value)}>
            <span className="tile tile-sm swatch-teal" aria-hidden="true"><Languages size={16} /></span>
            <span className="row-main"><span className="row-title">{o.label}</span><span className="row-sub">{o.sub}</span></span>
            {settings.language === o.value && <Check size={18} aria-label="Selected" />}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Currency */

export function CurrencyPage() {
  const { settings, updateSettings, toast } = useStore();
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState(settings.customSymbol);
  const [saving, setSaving] = useState(false);

  const list = CURRENCIES.filter((c) => `${c.code} ${c.name}`.toLowerCase().includes(query.trim().toLowerCase()));

  const pick = async (code: string, symbol: string) => {
    try {
      await updateSettings({ currencyCode: code, currencySymbol: symbol, useCustomSymbol: false });
      toast(`Currency set to ${code}.`, 'success');
    } catch { toast('Could not change currency. Try again.', 'error'); }
  };

  const useCustom = async () => {
    const s = custom.trim();
    if (!s || s.length > 4) { toast('Enter a custom symbol of 1 to 4 characters.', 'error'); return; }
    setSaving(true);
    try {
      await updateSettings({ useCustomSymbol: true, customSymbol: s });
      toast('Custom currency symbol saved.', 'success');
    } catch { toast('Could not save the symbol. Try again.', 'error'); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Currency" description="Pick the currency shown for money amounts." backTo="/settings" backLabel="Settings" />
      <div className="card card-lg">
        <h2 className="section-title">Custom currency symbol</h2>
        <div className="form-grid form-grid-2">
          <Field label="Custom symbol" htmlFor="cur-custom" hint="Up to 4 characters, for example ৳ or Tk.">
            <Input id="cur-custom" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={4} placeholder="৳" />
          </Field>
          <div className="form-actions" style={{ alignItems: 'flex-end' }}>
            <Button loading={saving} onClick={() => void useCustom()}>Use custom symbol</Button>
          </div>
        </div>
        {settings.useCustomSymbol && <p className="row-meta">Custom symbol is on: <strong>{settings.customSymbol}</strong></p>}
      </div>
      <SearchInput value={query} onChange={setQuery} placeholder="Search country or currency…" label="Search currency" />
      {list.length === 0 ? (
        <p className="page-note">No currency found for “{query}”.</p>
      ) : (
        <div className="list">
          {list.map((c) => {
            const active = !settings.useCustomSymbol && settings.currencyCode === c.code;
            return (
              <button key={c.code} type="button" className={`list-row list-row-px ${active ? 'is-unread' : ''}`} onClick={() => void pick(c.code, c.symbol)}>
                <span className="tile tile-sm swatch-slate" aria-hidden="true"><CircleDollarSign size={16} /></span>
                <span className="row-main"><span className="row-title">{c.name}</span><span className="row-sub">{c.code}</span></span>
                <span className="money">{c.symbol}</span>
                {active && <Check size={18} aria-label="Selected" />}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Appearance */

export function AppearancePage() {
  const { settings, updateSettings, toast } = useStore();
  const options: { value: 'light' | 'dark' | 'system'; label: string; sub: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', sub: 'Khata paper, warm and bright', icon: Sun },
    { value: 'dark', label: 'Dark', sub: 'Night ledger, easy on the eyes', icon: Moon },
    { value: 'system', label: 'System', sub: 'Follow your device setting', icon: Monitor },
  ];
  const pick = async (value: 'light' | 'dark' | 'system') => {
    try { await updateSettings({ theme: value }); toast('Theme changed.', 'success'); }
    catch { toast('Could not change theme. Try again.', 'error'); }
  };
  return (
    <>
      <PageHeader title="Theme" description="Choose how Hishaber Khata looks." backTo="/settings" backLabel="Settings" />
      <div className="list">
        {options.map((o) => {
          const Icon = o.icon;
          return (
            <button key={o.value} type="button" className={`list-row list-row-px ${settings.theme === o.value ? 'is-unread' : ''}`} onClick={() => void pick(o.value)}>
              <span className="tile tile-sm swatch-teal" aria-hidden="true"><Icon size={16} /></span>
              <span className="row-main"><span className="row-title">{o.label}</span><span className="row-sub">{o.sub}</span></span>
              {settings.theme === o.value && <Check size={18} aria-label="Selected" />}
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- App bar theme */

export function AppBarThemePage() {
  const { settings, updateSettings, toast } = useStore();
  const pick = async (id: string, name: string) => {
    try { await updateSettings({ appBarTheme: id }); toast(`${name} applied.`, 'success'); }
    catch { toast('Could not save the app bar theme.', 'error'); }
  };
  return (
    <>
      <PageHeader title="App bar theme" description="Choose the colour of the sidebar and main buttons." backTo="/settings" backLabel="Settings" />
      <div className="theme-grid">
        {APP_BAR_THEMES.map((t) => {
          const active = settings.appBarTheme === t.id;
          return (
            <button key={t.id} type="button" className={`card theme-card ${active ? 'is-current' : ''}`} onClick={() => void pick(t.id, t.name)} aria-pressed={active}>
              <span className="theme-swatch" style={{ background: `linear-gradient(135deg, ${t.sidebar} 0 45%, ${t.primary} 45% 100%)` }} aria-hidden="true" />
              <span className="row-main">
                <span className="row-title">{t.name}</span>
                <span className="row-sub">{t.description}</span>
              </span>
              {active && <Badge tone="success" icon={Check}>Active</Badge>}
            </button>
          );
        })}
      </div>
      <p className="page-note">App bar themes apply to light mode. Dark mode keeps its own calm night palette.</p>
    </>
  );
}

/* ---------------------------------------------------------------- Carry-forward */

export function CarryForwardPage() {
  const { records, activeBookId, settings, updateSettings, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const month = monthKey();
  const prev = addMonthsKey(month, -1);
  const prevTotals = totalsFor(activeRows(records, 'transaction', activeBookId).filter((t) => String(t.data.date).startsWith(prev)));
  const remaining = prevTotals.income - prevTotals.expense;
  const cats = activeRows(records, 'category', activeBookId).filter((c) => c.data.type === 'expense' || c.data.type === 'both');
  const sym = settings.useCustomSymbol && settings.customSymbol ? settings.customSymbol : settings.currencySymbol;

  const save = async (patch: { carryForward?: boolean; carryForwardCategoryId?: string }, msg: string) => {
    setBusy(true);
    try { await updateSettings(patch); toast(msg, 'success'); }
    catch { toast('Could not save carry-forward settings.', 'error'); } finally { setBusy(false); }
  };

  const log = activeRows(records, 'transaction', activeBookId)
    .filter((t) => t.data.carryForward)
    .sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)));

  return (
    <>
      <PageHeader title="Carry-forward" description="Move last month's remaining balance into this month as income." backTo="/settings" backLabel="Settings" />
      <div className="settings-grid">
        <section className="card card-lg">
          <div className="switch-row">
            <div className="switch-text"><strong>Carry-forward</strong><span>Add last month&apos;s remaining balance as a new income entry on the first day of this month.</span></div>
            <button type="button" role="switch" aria-checked={settings.carryForward} aria-label="Carry-forward" className="switch" disabled={busy} onClick={() => void save({ carryForward: !settings.carryForward }, settings.carryForward ? 'Carry-forward turned off.' : 'Carry-forward turned on.')} />
          </div>
          <div className="form-grid">
            <Field label="Carry-forward category" htmlFor="cf-cat" hint="The income category used for the carried amount.">
              <select id="cf-cat" className="input select" value={settings.carryForwardCategoryId} onChange={(e) => void save({ carryForwardCategoryId: e.target.value }, 'Carry-forward category saved.')}>
                <option value="">Use “Other Income”</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
              </select>
            </Field>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Last month&apos;s remaining balance</h2>
          {remaining > 0 ? (
            <p className="prose"><strong>{formatMoneyValue(remaining, sym, settings.language)}</strong> remains from {monthLabel(prev, settings.language)}. {settings.carryForward ? 'It will be carried into this month.' : 'Turn on carry-forward to use it.'}</p>
          ) : (
            <p className="row-sub">No carry-forward balance from {monthLabel(prev, settings.language)}. You spent as much as you earned, or more.</p>
          )}
          <p className="row-meta">Carry-forward only applies to monthly totals, not to individual wallets.</p>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Carry-forward log</h2>
          {log.length === 0 ? <p className="row-sub">No carry-forward entries yet.</p> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Note</th><th className="num">Amount</th></tr></thead>
                <tbody>
                  {log.map((t) => (
                    <tr key={t.id}><td>{formatDate(t.data.date, settings.language)}</td><td>{t.data.note}</td><td className="num money tone-income">{formatMoneyValue(Number(t.data.amount) || 0, sym, settings.language)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Dues income link */

export function DuesIncomeLinkPage() {
  const { settings, updateSettings, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await updateSettings({ duesIncomeLink: !settings.duesIncomeLink });
      toast(settings.duesIncomeLink ? 'Dues are no longer counted in totals.' : 'Dues are now counted in totals.', 'success');
    } catch { toast('Could not save this setting.', 'error'); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Dues in income and expense" description="Control how Pabodibo entries affect your monthly totals." backTo="/settings" backLabel="Settings" />
      <div className="settings-grid">
        <section className="card card-lg">
          <div className="switch-row">
            <div className="switch-text"><strong>Dues in income and expense</strong><span>When on, money you give counts as expense and money you receive counts as income in reports.</span></div>
            <button type="button" role="switch" aria-checked={settings.duesIncomeLink} aria-label="Dues in income and expense" className="switch" disabled={busy} onClick={() => void save()} />
          </div>
          <Banner tone="info">
            {settings.duesIncomeLink
              ? 'Dues are included in income and expense totals. Linked wallet balances already move when you add a dues entry.'
              : 'Dues stay outside income and expense totals. Wallet balances still move when an entry links a wallet.'}
          </Banner>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Income link log</h2>
          <p className="row-sub">Dues entries are recorded in Pabodibo, and they update the linked wallet balance directly. Turn the setting on or off at any time. Past entries recalculate right away.</p>
          <div className="form-actions"><Link to="/dues" className="btn btn-secondary">Open Pabodibo</Link></div>
        </section>
      </div>
    </>
  );
}

void useRef;
void ArrowRight;
