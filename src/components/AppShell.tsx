import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudOff,
  Eye,
  EyeOff,
  FileText,
  HandCoins,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessagesSquare,
  Mic,
  PanelLeftClose,
  PiggyBank,
  Pencil,
  Plus,
  Repeat2,
  Settings,
  Share2,
  StickyNote,
  Tags,
  Target,
  TrendingUp,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useStore } from '../lib/store';
import { activeRows, symbolFor } from '../lib/calc';
import { Avatar, ConfirmDialog, IconButton, Logo, Modal } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  exclude?: string[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/graph', label: 'Graph', icon: TrendingUp },
      { to: '/year-glance', label: 'Year at a Glance', icon: CalendarRange },
      { to: '/activity', label: 'My Activity', icon: Activity },
    ],
  },
  {
    label: 'Money',
    items: [
      { to: '/wallets', label: 'Wallets', icon: Wallet },
      { to: '/categories', label: 'Categories', icon: Tags },
      { to: '/budgets', label: 'Budgets', icon: Target },
      { to: '/savings', label: 'Savings', icon: PiggyBank },
      { to: '/recurring', label: 'Recurring', icon: Repeat2 },
      { to: '/quick-entries', label: 'Quick Entries', icon: Zap },
      { to: '/voice-entry', label: 'Voice Entry', icon: Mic },
    ],
  },
  {
    label: 'Dues',
    items: [
      { to: '/dues', label: 'Pabodibo', icon: HandCoins, exclude: ['/dues/sharing', '/dues/trash'] },
      { to: '/dues/sharing', label: 'Dues Sharing', icon: Share2 },
    ],
  },
  {
    label: 'Organize',
    items: [
      { to: '/tasks', label: 'Tasks', icon: ListChecks },
      { to: '/notes', label: 'Notes', icon: StickyNote },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/invoices/settings', label: 'Invoices', icon: FileText },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    label: 'Support',
    items: [
      { to: '/support', label: 'Live Support', icon: Headphones },
      { to: '/faq', label: 'FAQ', icon: HelpCircle },
      { to: '/community', label: 'Community', icon: MessagesSquare },
    ],
  },
];

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (item.exclude?.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div className="nav-group" key={group.label}>
          <p className="nav-group-label">{group.label}</p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item, location.pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                onClick={onNavigate}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="nav-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </>
  );
}

function BookSwitcher({ onChanged }: { onChanged?: () => void }) {
  const { books, activeBook, activeBookId, updateSettings, toast } = useStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const switchBook = async (id: string, name: string) => {
    setOpen(false);
    if (id === activeBookId) return;
    try {
      await updateSettings({ activeBookId: id });
      toast(`Switched to ${name}.`, 'info');
      onChanged?.();
    } catch {
      toast('Could not switch book. Try again.', 'error');
    }
  };

  return (
    <div className="menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className="book-switcher"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Current book: ${activeBook?.name ?? 'Personal Account'}. Switch book.`}
        onClick={() => setOpen((v) => !v)}
      >
        <BookOpen size={18} aria-hidden="true" />
        <span className="book-switcher-name">{activeBook?.name ?? 'Personal Account'}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="menu-popover" role="menu" aria-label="Switch book">
          <p className="menu-label">Your books</p>
          {books.map((b) => (
            <button
              key={b.id}
              type="button"
              role="menuitemradio"
              aria-checked={b.id === activeBookId}
              className={`menu-item ${b.id === activeBookId ? 'is-active' : ''}`}
              onClick={() => void switchBook(b.id, b.name)}
            >
              <span className="menu-check">{b.id === activeBookId && <Check size={16} aria-hidden="true" />}</span>
              <span className="menu-text">{b.name}</span>
            </button>
          ))}
          <div className="menu-divider" />
          <Link
            to="/accounts"
            role="menuitem"
            className="menu-item"
            onClick={() => { setOpen(false); onChanged?.(); }}
          >
            <Pencil size={16} aria-hidden="true" />
            <span>Manage books</span>
          </Link>
        </div>
      )}
    </div>
  );
}

function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

function BottomIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span className="bottom-icon" aria-hidden="true">
      <Icon size={22} fill={active ? 'currentColor' : 'none'} strokeWidth={active ? 1.9 : 1.75} />
    </span>
  );
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const store = useStore();
  const {
    settings, updateSettings, profile, books, records, activeBookId, mode, loaded,
    error, refresh, toast,
  } = store;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const online = useOnline();

  const isFullScreen = /^\/transactions\/(new|[^/]+\/edit)$/.test(location.pathname)
    || /^\/dues\/person\/[^/]+\/entry\//.test(location.pathname)
    || location.pathname === '/support';

  // Scroll to top and close drawer on route change.
  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Keep the active sidebar item visible when the list is taller than the screen.
    const activeNav = document.querySelector<HTMLElement>('.sidebar .nav-item.is-active');
    if (activeNav) {
      const nav = activeNav.closest<HTMLElement>('.sidebar-nav');
      if (nav) {
        const top = activeNav.offsetTop - nav.offsetTop;
        const bottom = top + activeNav.offsetHeight;
        if (top < nav.scrollTop) nav.scrollTop = Math.max(0, top - 8);
        else if (bottom > nav.scrollTop + nav.clientHeight) nav.scrollTop = bottom - nav.clientHeight + 8;
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('button, a')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const handlePrivacyClick = () => {
    if (settings.privacy) {
      void updateSettings({ privacy: false }).catch(() => toast('Could not change privacy mode.', 'error'));
    } else {
      setPrivacyOpen(true);
    }
  };

  const confirmPrivacy = async () => {
    setPrivacyOpen(false);
    try {
      await updateSettings({ privacy: true });
      toast('Privacy mode is on. Amounts now show as ***.', 'info');
    } catch {
      toast('Could not change privacy mode.', 'error');
    }
  };

  const handleLogout = async () => {
    setLogoutBusy(true);
    try {
      await auth.signOut();
      setLogoutOpen(false);
      setDrawerOpen(false);
      navigate('/welcome', { replace: true });
    } catch {
      toast('Could not sign out. Try again.', 'error');
    } finally {
      setLogoutBusy(false);
    }
  };

  const unreadCount = activeRows(records, 'notification').filter(
    (n) => !n.data.read && (!n.bookId || n.bookId === activeBookId),
  ).length;
  const symbol = symbolFor(settings);
  void symbol;

  const bottomItems: NavItem[] = [
    { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/dues', label: 'Pabodibo', icon: HandCoins },
    ...(settings.tabBudget ? [{ to: '/budgets', label: 'Budget', icon: Target }] : []),
    ...(settings.tabSavings ? [{ to: '/savings', label: 'Savings', icon: PiggyBank }] : []),
    ...(settings.tabTasks ? [{ to: '/tasks', label: 'Tasks', icon: ListChecks }] : []),
  ];

  const privacyButton = (
    <IconButton
      label={settings.privacy ? 'Turn off privacy mode' : 'Turn on privacy mode'}
      icon={settings.privacy ? EyeOff : Eye}
      active={settings.privacy}
      onClick={handlePrivacyClick}
    />
  );

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <div className={`app-shell ${settings.sidebarCollapsed ? 'is-collapsed' : ''} ${isFullScreen ? 'is-fullscreen-mobile' : ''}`}>
        <aside className="sidebar" aria-label="Sidebar">
          <div className="sidebar-brand">
            <Link to="/" className="logo logo-light" aria-label="Hishaber Khata home">
              <Logo light />
            </Link>
            <IconButton
              label={settings.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              icon={settings.sidebarCollapsed ? PanelLeftClose : PanelLeftClose}
              className="sidebar-collapse"
              onClick={() => void updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed }).catch(() => toast('Could not save sidebar state.', 'error'))}
            />
          </div>
          <nav className="sidebar-nav" aria-label="Primary">
            <NavContent />
          </nav>
          <div className="sidebar-footer">
            <Link to="/profile" className="sidebar-user" title={`${profile.name || 'Profile'} — open profile`}>
              <Avatar name={profile.name || auth.user?.name || 'Hishaber Khata'} size="sm" />
              <span className="sidebar-user-text">
                <strong>{profile.name || auth.user?.name || 'Your profile'}</strong>
                <span>{auth.user?.email || profile.email || 'Hishaber Khata member'}</span>
              </span>
            </Link>
          </div>
        </aside>

        <div className="app-main">
          <header className="topbar">
            <IconButton label="Open navigation menu" icon={Menu} className="topbar-menu" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen} aria-controls="mobile-drawer" />
            <BookSwitcher />
            <div className="topbar-spacer" />
            <Link to="/transactions/new" className="btn btn-primary btn-md topbar-add">
              <Plus size={18} aria-hidden="true" />
              <span>Add transaction</span>
            </Link>
            {!online ? (
              <span className="sync-badge hide-mobile is-offline" title="You are offline">
                <CloudOff size={15} aria-hidden="true" /> Offline
              </span>
            ) : mode === 'demo' ? (
              <span className="sync-badge is-demo hide-mobile" title="Preview mode: data stays in this browser">
                <CheckCircle2 size={15} aria-hidden="true" /> Preview
              </span>
            ) : (
              <span className="sync-badge hide-mobile" title="Your data is saved in the cloud">
                <CheckCircle2 size={15} aria-hidden="true" /> Synced
              </span>
            )}
            <span className="hide-mobile">{privacyButton}</span>
            <Link to="/notifications" className="icon-btn bell-btn" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}>
              <Bell size={20} aria-hidden="true" />
              {unreadCount > 0 && <span className="bell-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </Link>
            <button type="button" className="icon-btn" aria-label="Sign out" onClick={() => setLogoutOpen(true)}>
              <LogOut size={20} aria-hidden="true" />
            </button>
            <Link to="/profile" className="topbar-avatar" aria-label="Open profile">
              <Avatar name={profile.name || auth.user?.name || 'Hishaber Khata'} image={auth.user?.imageUrl || profile.avatar} />
            </Link>
          </header>

          {!online && (
            <div className="offline-strip" role="status">
              <CloudOff size={16} aria-hidden="true" /> You are offline. Reading still works. Changes need a connection.
            </div>
          )}

          {isFullScreen && (
            <div className="mobile-form-bar">
              <button type="button" className="icon-btn" aria-label="Go back" onClick={() => navigate(-1)}>
                <ChevronDown size={20} style={{ transform: 'rotate(90deg)' }} />
              </button>
              <strong>{location.pathname.includes('/entry/') ? 'Dues entry' : location.pathname.includes('/transactions/') ? 'Transaction' : 'Live Support'}</strong>
              <button type="button" className="icon-btn" aria-label="Close and go home" onClick={() => navigate(location.pathname === '/support' ? '/support' : '/')}>
                <X size={20} />
              </button>
            </div>
          )}

          <main id="main" className="page" tabIndex={-1}>
            {error && !loaded ? (
              <div className="page-error-card card">
                <h2>We could not load your khata</h2>
                <p>{error}</p>
                <button type="button" className="btn btn-primary" onClick={() => void refresh()}>Try again</button>
              </div>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="bottombar" aria-label="Primary mobile" style={{ '--tab-count': bottomItems.length } as CSSProperties}>
        {bottomItems.map((item) => {
          const active = isItemActive(item, location.pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`bottom-item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => window.scrollTo({ top: 0 })}
            >
              <BottomIcon icon={Icon} active={active} />
              <span className="bottom-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile FAB */}
      <Link to="/transactions/new" className="fab" aria-label="Add transaction">
        <Plus size={24} aria-hidden="true" />
      </Link>

      {/* Mobile drawer */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <div id="mobile-drawer" className="drawer" role="dialog" aria-modal="true" aria-label="Navigation menu" ref={drawerRef}>
            <div className="drawer-header">
              <div className="drawer-user">
                <Avatar name={profile.name || auth.user?.name || 'Hishaber Khata'} image={auth.user?.imageUrl || profile.avatar} />
                <div style={{ minWidth: 0 }}>
                  <strong>{profile.name || auth.user?.name || 'Hishaber Khata user'}</strong>
                  <span>{auth.user?.email || profile.email}</span>
                </div>
                <IconButton label="Close navigation menu" icon={X} onClick={() => setDrawerOpen(false)} style={{ marginLeft: 'auto' }} />
              </div>
              <div className="drawer-tools">
                <BookSwitcher />
                {privacyButton}
              </div>
            </div>
            <nav className="drawer-body" aria-label="All destinations">
              <NavContent onNavigate={() => setDrawerOpen(false)} />
            </nav>
            <div className="drawer-footer">
              <Link to="/support" className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
                <Headphones size={16} aria-hidden="true" /> Support
              </Link>
              <button type="button" className="btn btn-secondary" onClick={() => { setDrawerOpen(false); setLogoutOpen(true); }}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={privacyOpen}
        title="Turn on privacy mode?"
        body={<div>Every money amount will show as <strong>***</strong> across the app. Labels, dates and notes stay visible. You can turn privacy mode off at any time.</div>}
        confirmLabel="Turn on privacy"
        tone="primary"
        onCancel={() => setPrivacyOpen(false)}
        onConfirm={() => void confirmPrivacy()}
      />

      <Modal open={logoutOpen} onClose={() => setLogoutOpen(false)} title="Sign out of Hishaber Khata?" size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setLogoutOpen(false)} data-autofocus>Stay signed in</button>
            <button type="button" className="btn btn-danger" disabled={logoutBusy} onClick={() => void handleLogout()}>{logoutBusy ? 'Signing out…' : 'Sign out'}</button>
          </>
        }
      >
        <p className="confirm-text">Your entries stay safe. You will need to sign in again to open your khata.</p>
      </Modal>
    </>
  );
}

export type { ReactNode };
