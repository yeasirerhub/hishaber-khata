import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthenticateWithRedirectCallback, SignIn, SignUp } from '@clerk/react';
import {
  ArrowLeft,
  ArrowRight,
  Construction,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LockKeyhole,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserX,
} from 'lucide-react';
import { CLERK_KEY, hasClerk, useAuth } from '../../auth/AuthContext';
import { useStore } from '../../lib/store';
import { Button, Banner, Field, Input, Logo, Modal, Textarea } from '../../components/ui';
import { checkPin, hasPinHash, markPinUnlocked, savePin } from '../../lib/pin';

/* ---------------------------------------------------------------- Layout */

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <section className="auth-brand" aria-label="About Hishaber Khata">
        <Link to="/welcome" className="auth-brand-top">
          <Logo light />
        </Link>
        <div className="auth-brand-copy">
          <p className="auth-eyebrow">Your daily khata</p>
          <h2>Money, kept neat.<br />Peace, kept close.</h2>
          <p>Income, expense, Pabodibo and savings in one calm ledger for you and your family.</p>
        </div>
        <div className="auth-ledger" aria-hidden="true">
          <div className="auth-ledger-head">
            <span>Today&apos;s khata</span>
            <span className="auth-ledger-tab" />
          </div>
          <div className="auth-ledger-row"><span className="auth-dot income" /><span>Salary</span><strong>+ ৳45,000</strong></div>
          <div className="auth-ledger-row"><span className="auth-dot expense" /><span>Groceries</span><strong>− ৳3,240</strong></div>
          <div className="auth-ledger-row"><span className="auth-dot neutral" /><span>Rahim Uddin</span><strong>৳1,500 due</strong></div>
          <div className="auth-ledger-row"><span className="auth-dot save" /><span>Emergency Fund</span><strong>৳20,000</strong></div>
        </div>
        <p className="auth-brand-foot">Private by design · Works on phone and desktop</p>
      </section>
      <main className="auth-panel">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}

function AuthLangSelect() {
  const [lang, setLang] = useState(() => localStorage.getItem('aybay-auth-lang') || 'en');
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('aybay-auth-lang', lang);
  }, [lang]);
  return (
    <label className="auth-lang">
      <Globe size={16} aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
        <option value="en">English</option>
        <option value="bn">বাংলা</option>
        <option value="zh">中文</option>
      </select>
    </label>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}

/* ---------------------------------------------------------------- Splash */

export function SplashPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!isLoaded) return;
    const timer = window.setTimeout(() => navigate(isSignedIn ? '/' : '/welcome', { replace: true }), 700);
    return () => window.clearTimeout(timer);
  }, [isLoaded, isSignedIn, navigate]);
  return (
    <div className="splash-screen">
      <Logo />
      <p>Your khata is opening…</p>
      <span className="spinner-lg" aria-hidden="true" />
    </div>
  );
}

/* ---------------------------------------------------------------- Welcome */

export function WelcomePage() {
  const { isLoaded, isSignedIn, signInWithGoogle, user } = useAuth();
  const { settings, updateSettings, toast } = useStore();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [info, setInfo] = useState<'terms' | 'privacy' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoaded && isSignedIn) return <Navigate to="/" replace />;

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      if (hasClerk) {
        navigate('/login?oauth=google');
        return;
      }
      await signInWithGoogle();
      navigate('/', { replace: true });
    } catch {
      setError('Could not start Google sign-in. Check your connection and try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleLanguage = async (value: string) => {
    if (user) {
      try { await updateSettings({ language: value as 'en' | 'bn' | 'zh' }); } catch { toast('Could not change language.', 'error'); }
    } else {
      localStorage.setItem('aybay-auth-lang', value);
      document.documentElement.lang = value;
    }
  };

  return (
    <AuthLayout>
      <div className="auth-topbar">
        <label className="auth-lang">
          <Globe size={16} aria-hidden="true" />
          <span className="sr-only">Language</span>
          <select
            value={user ? settings.language : (typeof localStorage !== 'undefined' && localStorage.getItem('aybay-auth-lang')) || 'en'}
            onChange={(e) => void handleLanguage(e.target.value)}
            aria-label="Language"
          >
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
            <option value="zh">中文</option>
          </select>
        </label>
        <Link to="/login" className="auth-top-link">Sign in</Link>
      </div>

      <div className="auth-welcome-head">
        <p className="auth-kicker">Welcome to Hishaber Khata</p>
        <h1>Start your khata in a minute.</h1>
        <p className="auth-lead">Track income and expense, remember who owes whom, and grow your savings — all in one place.</p>
      </div>

      {!hasClerk && (
        <p className="demo-note">
          <strong>Preview mode.</strong> Sign-in and data stay in this browser. Add Clerk keys to use real accounts.
        </p>
      )}
      {error && <Banner tone="danger">{error}</Banner>}

      <div className="auth-actions">
        <Link to="/login" className="btn btn-primary btn-lg btn-block">
          <Mail size={18} aria-hidden="true" />
          <span>Continue with Email</span>
        </Link>
        <button type="button" className="btn btn-secondary btn-lg btn-block" onClick={() => void handleGoogle()} disabled={busy === 'google'}>
          <GoogleMark />
          <span>{busy === 'google' ? 'Opening Google…' : 'Continue with Google'}</span>
        </button>
        <Link to="/login?tab=phone" className="btn btn-secondary btn-lg btn-block">
          <Phone size={18} aria-hidden="true" />
          <span>Continue with Phone</span>
        </Link>
      </div>

      <p className="auth-switch">
        New to Hishaber Khata? <Link to="/register">Create an account</Link>
      </p>

      <div className="auth-benefits" aria-label="What you can do">
        <span><ShieldCheck size={15} aria-hidden="true" /> Private ledger</span>
        <span><Smartphone size={15} aria-hidden="true" /> Phone and desktop</span>
        <span><KeyRound size={15} aria-hidden="true" /> PIN lock</span>
      </div>

      <p className="auth-legal">
        By continuing, you agree to our{' '}
        <button type="button" className="text-link" onClick={() => setInfo('terms')}>Terms of Use</button>{' '}
        and{' '}
        <button type="button" className="text-link" onClick={() => setInfo('privacy')}>Privacy Policy</button>.
      </p>

      <Modal open={info !== null} onClose={() => setInfo(null)} title={info === 'privacy' ? 'Privacy Policy' : 'Terms of Use'} size="md">
        {info === 'privacy' ? (
          <div className="prose">
            <p>Your ledger belongs to you. Hishaber Khata stores the entries you add so you can see them on your devices.</p>
            <p>We do not sell your personal data. Sign-in details are handled by our authentication provider, and data is stored in our database provider.</p>
            <p>You can export or delete your data from Settings. Deleting your account removes your books and records after the grace period shown in the app.</p>
          </div>
        ) : (
          <div className="prose">
            <p>Use Hishaber Khata for lawful personal and business bookkeeping. You are responsible for the accuracy of the entries you add.</p>
            <p>Do not try to access another person&apos;s ledger or misuse the service. We may suspend accounts that break these rules.</p>
            <p>Hishaber Khata is a record-keeping tool. It does not give financial, tax, or legal advice.</p>
          </div>
        )}
      </Modal>
    </AuthLayout>
  );
}

/* ---------------------------------------------------------------- Demo sign in form */

function DemoSignInForm({ mode }: { mode: 'login' | 'register' }) {
  const { signInDemo, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<'email' | 'phone'>(params.get('tab') === 'phone' ? 'phone' : 'email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useStore();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const nextErrors: Record<string, string> = {};
    if (tab === 'phone') {
      if (!/^01[3-9]\d{8}$/.test(phone.replace(/\s+/g, ''))) nextErrors.phone = 'Enter an 11-digit Bangladesh mobile number, for example 01712345678.';
    } else {
      if (mode === 'register' && name.trim().length < 2) nextErrors.name = 'Tell us your name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
      if (password.length < 4) nextErrors.password = 'Use at least 4 characters for preview sign-in.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      await new Promise((r) => window.setTimeout(r, 450));
      if (tab === 'phone') {
        const clean = phone.replace(/\s+/g, '');
        signInDemo(`${clean}@phone.aybay.app`, 'Phone User');
        toast('Signed in with phone number (preview).', 'success');
      } else {
        signInDemo(email.trim().toLowerCase(), mode === 'register' ? name.trim() : undefined);
        toast(mode === 'register' ? 'Your preview account is ready.' : 'Welcome back.', 'success');
      }
      navigate('/', { replace: true });
    } catch {
      setFormError('Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate('/', { replace: true });
    } catch {
      setFormError('Could not start Google sign-in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={(e) => void submit(e)} noValidate>
      {formError && <Banner tone="danger">{formError}</Banner>}
      <div className="auth-method-tabs" role="tablist" aria-label="Sign-in method">
        <button type="button" role="tab" aria-selected={tab === 'email'} className={tab === 'email' ? 'is-active' : ''} onClick={() => { setTab('email'); setErrors({}); }}>
          <Mail size={16} aria-hidden="true" /> Email
        </button>
        <button type="button" role="tab" aria-selected={tab === 'phone'} className={tab === 'phone' ? 'is-active' : ''} onClick={() => { setTab('phone'); setErrors({}); }}>
          <Phone size={16} aria-hidden="true" /> Phone
        </button>
      </div>

      {tab === 'email' ? (
        <>
          {mode === 'register' && (
            <Field label="Your name" htmlFor="demo-name" error={errors.name}>
              <Input id="demo-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ayesha Rahman" autoComplete="name" aria-invalid={Boolean(errors.name)} />
            </Field>
          )}
          <Field label="Email" htmlFor="demo-email" error={errors.email}>
            <Input id="demo-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(errors.email)} />
          </Field>
          <Field label="Password" htmlFor="demo-password" error={errors.password} hint="Preview mode accepts any password with 4 or more characters.">
            <div className="password-wrap">
              <Input id="demo-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} aria-invalid={Boolean(errors.password)} />
              <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>
          {mode === 'login' && (
            <div className="auth-row-between">
              <label className="check-row" style={{ minHeight: 32, padding: '4px 0' }}>
                <input type="checkbox" defaultChecked />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password" className="card-link">Forgot password?</Link>
            </div>
          )}
        </>
      ) : (
        <>
          <Field label="Phone number" htmlFor="demo-phone" error={errors.phone} hint="Bangladesh numbers only. Preview mode signs you in without an SMS code.">
            <div className="input-group">
              <span className="input-addon">+880</span>
              <Input id="demo-phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ''))} placeholder="01712345678" autoComplete="tel" aria-invalid={Boolean(errors.phone)} />
            </div>
          </Field>
          <Field label="Password" htmlFor="demo-phone-pass" hint="Any password with 4 or more characters works in preview mode.">
            <Input id="demo-phone-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
          </Field>
        </>
      )}

      <Button type="submit" size="lg" loading={busy} className="btn-block">
        {mode === 'register' ? 'Create account' : 'Sign in'}
        <ArrowRight size={16} aria-hidden="true" />
      </Button>

      <div className="auth-divider"><span>or</span></div>
      <button type="button" className="btn btn-secondary btn-lg btn-block" onClick={() => void handleGoogle()} disabled={busy}>
        <GoogleMark />
        <span>Continue with Google</span>
      </button>
    </form>
  );
}

const clerkAppearance = {
  variables: {
    colorPrimary: '#0B585C',
    colorBackground: '#FFFDF8',
    colorText: '#211C17',
    colorInputBackground: '#FFFDF8',
    colorInputText: '#211C17',
    colorTextSecondary: '#6B5F4E',
    borderRadius: '12px',
    fontFamily: '"Instrument Sans", "Hind Siliguri", system-ui, sans-serif',
  },
  elements: {
    rootBox: { width: '100%' },
    cardBox: { width: '100%', boxShadow: 'none' },
    card: { boxShadow: 'none', border: '1px solid #EAE1D1', background: '#FFFDF8', padding: '20px 16px', borderRadius: '16px' },
    headerTitle: { fontFamily: '"Instrument Sans", "Hind Siliguri", system-ui, sans-serif' },
    formButtonPrimary: { textTransform: 'none', fontWeight: 600, minHeight: '44px' },
    socialButtonsBlockButton: { minHeight: '44px' },
  },
};

/* ---------------------------------------------------------------- Sign in / Register */

export function SignInPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <AuthLoading />;
  if (isSignedIn) return <Navigate to="/" replace />;
  return (
    <AuthLayout>
      <div className="auth-topbar">
        <Link to="/welcome" className="back-link" style={{ margin: 0 }}><ArrowLeft size={16} aria-hidden="true" /> Back to welcome</Link>
        <AuthLangSelect />
      </div>
      <div className="auth-welcome-head">
        <p className="auth-kicker">Welcome back</p>
        <h1>Sign in to your khata.</h1>
        <p className="auth-lead">Your books, budgets and dues are right where you left them.</p>
      </div>
      {!hasClerk && (
        <p className="demo-note">
          <strong>Preview mode.</strong> Use any email and a password of 4+ characters. Data stays in this browser.
        </p>
      )}
      {hasClerk ? (
        <>
          <div className="clerk-wrap">
            <SignIn
              routing="path"
              path="/login"
              signUpUrl="/register"
              fallbackRedirectUrl="/"
              appearance={clerkAppearance}
            />
          </div>
          <p className="auth-switch">New to Hishaber Khata? <Link to="/register">Create an account</Link></p>
        </>
      ) : (
        <>
          <DemoSignInForm mode="login" />
          <p className="auth-switch">New to Hishaber Khata? <Link to="/register">Create an account</Link></p>
        </>
      )}
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <AuthLoading />;
  if (isSignedIn) return <Navigate to="/" replace />;
  return (
    <AuthLayout>
      <div className="auth-topbar">
        <Link to="/welcome" className="back-link" style={{ margin: 0 }}><ArrowLeft size={16} aria-hidden="true" /> Back to welcome</Link>
        <AuthLangSelect />
      </div>
      <div className="auth-welcome-head">
        <p className="auth-kicker">Create your account</p>
        <h1>Start a fresh khata.</h1>
        <p className="auth-lead">Set up your personal ledger in under a minute.</p>
      </div>
      {!hasClerk && (
        <p className="demo-note">
          <strong>Preview mode.</strong> No email will be sent. Your account and data stay in this browser.
        </p>
      )}
      {hasClerk ? (
        <>
          <div className="clerk-wrap">
            <SignUp
              routing="path"
              path="/register"
              signInUrl="/login"
              fallbackRedirectUrl="/"
              appearance={clerkAppearance}
            />
          </div>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </>
      ) : (
        <>
          <DemoSignInForm mode="register" />
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </>
      )}
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (isLoaded && isSignedIn) return <Navigate to="/" replace />;
  if (hasClerk) return <Navigate to="/login" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setBusy(true);
    await new Promise((r) => window.setTimeout(r, 500));
    setBusy(false);
    setSent(true);
  };

  return (
    <AuthLayout>
      <div className="auth-topbar">
        <Link to="/login" className="back-link" style={{ margin: 0 }}><ArrowLeft size={16} aria-hidden="true" /> Back to sign in</Link>
      </div>
      <div className="auth-welcome-head">
        <p className="auth-kicker">Reset password</p>
        <h1>Forgot your password?</h1>
        <p className="auth-lead">Enter your email and we will send you a reset link.</p>
      </div>
      {sent ? (
        <>
          <Banner tone="success" title="Check your inbox">
            Password reset link has been sent to your email. In preview mode no email is sent.
          </Banner>
          <Link to="/login" className="btn btn-primary btn-lg btn-block">Back to sign in</Link>
        </>
      ) : (
        <form className="auth-form" onSubmit={(e) => void submit(e)} noValidate>
          <Field label="Email" htmlFor="forgot-email" error={error}>
            <Input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(error)} />
          </Field>
          <Button type="submit" size="lg" loading={busy} className="btn-block">Send reset link</Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function SSOCallbackPage() {
  if (!hasClerk) return <Navigate to="/" replace />;
  return (
    <div className="splash-screen">
      <Logo />
      <AuthenticateWithRedirectCallback signInFallbackRedirectUrl="/" signUpFallbackRedirectUrl="/" />
      <p>Finishing sign-in…</p>
      <span className="spinner-lg" aria-hidden="true" />
    </div>
  );
}

function AuthLoading() {
  return (
    <div className="splash-screen">
      <Logo />
      <span className="spinner-lg" aria-hidden="true" />
    </div>
  );
}

export function AuthBootScreen() {
  return (
    <div className="splash-screen">
      <Logo />
      <p>Checking your session…</p>
      <span className="spinner-lg" aria-hidden="true" />
    </div>
  );
}

/* ---------------------------------------------------------------- Gate screens */

function GateScreen({ icon: Icon, title, body, primary, secondary }: {
  icon: typeof Construction;
  title: string;
  body: string;
  primary?: { label: string; onClick: () => void; icon?: typeof RefreshCw };
  secondary?: React.ReactNode;
}) {
  return (
    <div className="gate-screen">
      <div className="gate-card card">
        <Logo />
        <span className="gate-icon" aria-hidden="true"><Icon size={24} /></span>
        <h1>{title}</h1>
        <p>{body}</p>
        {primary && (
          <Button size="lg" icon={primary.icon} onClick={primary.onClick} className="btn-block">{primary.label}</Button>
        )}
        {secondary && <div className="gate-secondary">{secondary}</div>}
      </div>
    </div>
  );
}

export function MaintenancePage() {
  return (
    <GateScreen
      icon={Construction}
      title="Hishaber Khata is under maintenance"
      body="We are making the ledger better. Your data is safe. Please come back in a little while."
      primary={{ label: 'Refresh', icon: RefreshCw, onClick: () => window.location.reload() }}
      secondary={<Link to="/welcome">Back to welcome</Link>}
    />
  );
}

export function ForceUpdatePage() {
  return (
    <GateScreen
      icon={RefreshCw}
      title="A new version is ready"
      body="Reload Hishaber Khata to get the latest fixes and features."
      primary={{ label: 'Reload now', icon: RefreshCw, onClick: () => window.location.reload() }}
    />
  );
}

export function BlockedPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <GateScreen
      icon={UserX}
      title="Account blocked"
      body="This account cannot be used right now. Contact support if you think this is a mistake."
      primary={{ label: 'Contact support', onClick: () => navigate('/support') }}
      secondary={<button type="button" className="text-link" onClick={() => void signOut()}>Sign out</button>}
    />
  );
}

export function DeletionPendingPage() {
  const navigate = useNavigate();
  return (
    <GateScreen
      icon={ShieldAlert}
      title="Account deletion is pending"
      body="Your account is scheduled for deletion. Sign in again during the grace period to restore it."
      primary={{ label: 'Restore account', onClick: () => navigate('/') }}
      secondary={<Link to="/welcome">Back to welcome</Link>}
    />
  );
}

/* ---------------------------------------------------------------- PIN pages */

function PinBoxes({ value, label }: { value: string; label: string }) {
  return (
    <div className="pin-boxes" role="img" aria-label={`${label}: ${value.length} of 4 digits entered`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`pin-box ${value.length > i ? 'is-filled' : ''}`}>{value.length > i ? '•' : ''}</span>
      ))}
    </div>
  );
}

export function LockPage() {
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const { settings, profile, toast } = useStore();
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/welcome', { replace: true });
  }, [isLoaded, isSignedIn, navigate]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (value.length !== 4 || busy) return;
    let cancelled = false;
    setBusy(true);
    void checkPin(value).then((ok) => {
      if (cancelled) return;
      if (ok) {
        markPinUnlocked();
        navigate('/', { replace: true });
      } else {
        setError('That PIN is not correct. Try again.');
        setValue('');
        inputRef.current?.focus();
      }
      setBusy(false);
    });
    return () => { cancelled = true; };
  }, [value, busy, navigate]);

  if (!settings.pinEnabled || !hasPinHash()) {
    return <Navigate to={isSignedIn ? '/' : '/welcome'} replace />;
  }

  const handleForgot = async () => {
    await signOut();
    toast('Signed out. Sign in again to reset your PIN.', 'info');
    navigate('/welcome', { replace: true });
  };

  return (
    <div className="pin-screen">
      <div className="pin-card card">
        <Logo />
        <span className="gate-icon" aria-hidden="true"><LockKeyhole size={24} /></span>
        <h1>Welcome back, {profile.name?.split(' ')[0] || 'friend'}</h1>
        <p>Enter your 4-digit PIN to open your khata.</p>
        <button type="button" className="pin-boxes-btn" onClick={() => inputRef.current?.focus()} aria-label="Enter your 4-digit PIN">
          <PinBoxes value={value} label="PIN" />
        </button>
        <input
          ref={inputRef}
          className="pin-hidden-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="off"
          value={value}
          onChange={(e) => { setValue(e.target.value.replace(/\D/g, '').slice(0, 4)); setError(''); }}
          aria-label="4-digit PIN"
          aria-invalid={Boolean(error)}
          disabled={busy}
        />
        {error && <p className="field-error pin-error" role="alert">{error}</p>}
        {busy && <p className="row-meta">Checking PIN…</p>}
        <button type="button" className="text-link" onClick={() => void handleForgot()}>Forgot PIN? Sign out</button>
      </div>
    </div>
  );
}

export function PinSetupPage() {
  const { settings, updateSettings, toast, resetDemo, mode, profile } = useStore();
  const [step, setStep] = useState<'current' | 'new' | 'confirm'>('new');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings.pinEnabled && hasPinHash()) setStep('current');
    inputRef.current?.focus();
  }, [settings.pinEnabled]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  const activeValue = step === 'confirm' ? second : step === 'current' ? currentPin : first;
  const setActive = (v: string) => {
    setError('');
    if (step === 'confirm') setSecond(v);
    else if (step === 'current') setCurrentPin(v);
    else setFirst(v);
  };

  useEffect(() => {
    if (activeValue.length !== 4) return;
    if (step === 'current') {
      setBusy(true);
      void checkPin(activeValue).then((ok) => {
        setBusy(false);
        if (ok) { setStep('new'); setCurrentPin(''); }
        else { setError('Current PIN is incorrect.'); setCurrentPin(''); }
      });
    } else if (step === 'new') {
      const t = window.setTimeout(() => setStep('confirm'), 120);
      return () => window.clearTimeout(t);
    } else if (step === 'confirm') {
      if (activeValue !== first) {
        setError('PINs do not match. Create it again.');
        setFirst('');
        setSecond('');
        setStep('new');
        return;
      }
      setBusy(true);
      void savePin(first).then(async () => {
        try {
          await updateSettings({ pinEnabled: true });
          toast('PIN protection is on.', 'success');
        } catch {
          toast('Could not save the PIN setting. Try again.', 'error');
        } finally {
          setBusy(false);
        }
      });
    }
  }, [activeValue, step, first, updateSettings, toast]);

  const stepTitle = step === 'current' ? 'Enter your current PIN' : step === 'new' ? 'Create a 4-digit PIN' : 'Confirm your new PIN';
  const stepHint = step === 'current'
    ? 'Verify it is you before you change the PIN.'
    : step === 'new'
      ? 'Choose four digits you can remember. Do not share them.'
      : 'Enter the same four digits again.';

  return (
    <div className="pin-screen">
      <div className="pin-card card">
        <Logo />
        <span className="gate-icon" aria-hidden="true"><KeyRound size={24} /></span>
        <h1>{stepTitle}</h1>
        <p>{stepHint}</p>
        <button type="button" className="pin-boxes-btn" onClick={() => inputRef.current?.focus()} aria-label="Enter a 4-digit PIN">
          <PinBoxes value={activeValue} label="PIN" />
        </button>
        <input
          ref={inputRef}
          className="pin-hidden-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="off"
          value={activeValue}
          onChange={(e) => setActive(e.target.value.replace(/\D/g, '').slice(0, 4))}
          aria-label="4-digit PIN"
          disabled={busy}
        />
        {error && <p className="field-error pin-error" role="alert">{error}</p>}
        {busy && <p className="row-meta">Saving…</p>}
        <p className="pin-note">A PIN locks this screen on this device. It is not a replacement for your account password.</p>
        {settings.pinEnabled && mode === 'demo' && (
          <p className="pin-note">
            Preview helper: <button type="button" className="text-link" onClick={async () => { await updateSettings({ pinEnabled: false }); resetDemo(); }}>reset preview data</button>
            {' '}if you forget the PIN. Signed in as {profile.email}.
          </p>
        )}
        {!settings.pinEnabled && (
          <Link to="/settings" className="back-link" style={{ marginTop: 4 }}><ArrowLeft size={16} /> Back to settings</Link>
        )}
      </div>
    </div>
  );
}

export { CLERK_KEY };
