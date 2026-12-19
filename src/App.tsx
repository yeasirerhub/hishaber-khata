import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { useStore } from './lib/store';
import { hasPinHash, isPinUnlocked } from './lib/pin';
import { AppShell } from './components/AppShell';
import { Logo } from './components/ui';
import {
  AuthBootScreen, BlockedPage, DeletionPendingPage, ForceUpdatePage, ForgotPasswordPage,
  LockPage, MaintenancePage, PinSetupPage, RegisterPage, SSOCallbackPage, SignInPage,
  SplashPage, WelcomePage,
} from './pages/auth/AuthPages';
import { HomePage } from './pages/HomePage';
import { TransactionDetailPage, TransactionFormPage, TransactionTrashPage } from './pages/TransactionsPages';
import { WalletHistoryPage, WalletsPage } from './pages/WalletsPages';
import { CategoriesPage } from './pages/CategoriesPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { SavingsDetailPage, SavingsPage } from './pages/SavingsPages';
import { RecurringPage } from './pages/RecurringPage';
import { QuickEntriesPage } from './pages/QuickEntriesPage';
import { VoiceEntryPage } from './pages/VoiceEntryPage';
import { TasksPage } from './pages/TasksPage';
import { NoteEditorPage, NoteLabelsPage, NotesPage, NotesTrashPage } from './pages/NotesPages';
import {
  DuesHomePage, DuesTrashPage, DueEntryFormPage, PersonFormPage, PersonLedgerPage,
} from './pages/DuesPages';
import { DuesSharingPage } from './pages/DuesExtrasPages';
import { ActivityPage, GraphPage, ReportsPage, YearGlancePage } from './pages/ReportsPages';
import { AccountsPage } from './pages/AccountsPage';
import {
  NotificationDetailPage, NotificationsPage, ProfilePage,
} from './pages/AccountPages';
import {
  AccountSettingsPage, AppBarThemePage, AppearancePage, CarryForwardPage, CurrencyPage,
  DeleteAccountPage, DevicesPage, DuesIncomeLinkPage, LanguagePage, LoginSecurityPage, SettingsPage,
} from './pages/SettingsPages';
import { InvoiceSettingsPage, PersonInvoicePage, TransactionInvoicePage } from './pages/InvoicesPages';
import { CommunityPage, FaqPage, SupportPage } from './pages/SupportPages';

function Protected({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { settings, loaded, loading } = useStore();
  const location = useLocation();

  useEffect(() => {
    if (hasPinHash() && settings.pinEnabled) {
      const lock = () => {
        if (location.pathname !== '/lock') window.location.assign('/lock');
      };
      window.addEventListener('pagehide', lock);
      return () => window.removeEventListener('pagehide', lock);
    }
  }, [settings.pinEnabled, location.pathname]);

  if (!auth.isLoaded) return <AuthBootScreen />;
  if (!auth.isSignedIn) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  if (loading && !loaded) return <AuthBootScreen />;
  if (settings.pinEnabled && hasPinHash() && !isPinUnlocked()) {
    return <Navigate to="/lock" replace />;
  }
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="gate-screen">
      <div className="gate-card card">
        <Logo />
        <h1>Page not found</h1>
        <p>The page you asked for does not exist, or it moved.</p>
        <Link to="/" className="btn btn-primary btn-lg btn-block">Go to Home</Link>
      </div>
    </div>
  );
}

function AuthOnly({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <AuthBootScreen />;
  if (isSignedIn) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      {/* Public screens */}
      <Route path="/splash" element={<SplashPage />} />
      <Route path="/welcome" element={<WelcomePage />} />
      <Route path="/login/*" element={<SignInPage />} />
      <Route path="/register/*" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ForgotPasswordPage />} />
      <Route path="/sso-callback/*" element={<SSOCallbackPage />} />
      <Route path="/maintenance" element={<MaintenancePage />} />
      <Route path="/force-update" element={<ForceUpdatePage />} />
      <Route path="/blocked" element={<BlockedPage />} />
      <Route path="/deletion-pending" element={<DeletionPendingPage />} />
      <Route path="/lock" element={<LockPage />} />
      <Route path="/pin-setup" element={<Protected><PinSetupPage /></Protected>} />

      {/* App shell */}
      <Route
        element={
          <Protected>
            <AppShell />
          </Protected>
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route path="/accounts" element={<AccountsPage />} />

        <Route path="/transactions/new" element={<TransactionFormPage />} />
        <Route path="/transactions/trash" element={<TransactionTrashPage />} />
        <Route path="/transactions/:id/edit" element={<TransactionFormPage />} />
        <Route path="/transactions/:id" element={<TransactionDetailPage />} />

        <Route path="/wallets" element={<WalletsPage />} />
        <Route path="/wallets/:id/history" element={<WalletHistoryPage />} />

        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/budgets" element={<BudgetsPage />} />
        <Route path="/savings" element={<SavingsPage />} />
        <Route path="/savings/:id" element={<SavingsDetailPage />} />
        <Route path="/recurring" element={<RecurringPage />} />
        <Route path="/quick-entries" element={<QuickEntriesPage />} />
        <Route path="/voice-entry" element={<VoiceEntryPage />} />
        <Route path="/tasks" element={<TasksPage />} />

        <Route path="/notes" element={<NotesPage />} />
        <Route path="/notes/new" element={<NoteEditorPage />} />
        <Route path="/notes/labels" element={<NoteLabelsPage />} />
        <Route path="/notes/trash" element={<NotesTrashPage />} />
        <Route path="/notes/:id" element={<NoteEditorPage />} />

        <Route path="/dues" element={<DuesHomePage />} />
        <Route path="/dues/person/new" element={<PersonFormPage />} />
        <Route path="/dues/person/:id" element={<PersonLedgerPage />} />
        <Route path="/dues/person/:id/entry/new" element={<DueEntryFormPage />} />
        <Route path="/dues/person/:id/entry/:entryId/edit" element={<DueEntryFormPage />} />
        <Route path="/dues/trash" element={<DuesTrashPage />} />
        <Route path="/dues/sharing" element={<DuesSharingPage />} />

        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/graph" element={<GraphPage />} />
        <Route path="/year-glance" element={<YearGlancePage />} />
        <Route path="/activity" element={<ActivityPage />} />

        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/notifications/:id" element={<NotificationDetailPage />} />

        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/account" element={<AccountSettingsPage />} />
        <Route path="/settings/delete" element={<DeleteAccountPage />} />
        <Route path="/settings/devices" element={<DevicesPage />} />
        <Route path="/settings/language" element={<LanguagePage />} />
        <Route path="/settings/currency" element={<CurrencyPage />} />
        <Route path="/settings/appearance" element={<AppearancePage />} />
        <Route path="/settings/appbar-theme" element={<AppBarThemePage />} />
        <Route path="/settings/carry-forward" element={<CarryForwardPage />} />
        <Route path="/settings/dues-income-link" element={<DuesIncomeLinkPage />} />
        <Route path="/login-security" element={<LoginSecurityPage />} />

        <Route path="/invoices/settings" element={<InvoiceSettingsPage />} />
        <Route path="/invoices/transaction/:id" element={<TransactionInvoicePage />} />
        <Route path="/invoices/person/:id" element={<PersonInvoicePage />} />


        <Route path="/support" element={<SupportPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/community" element={<CommunityPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
