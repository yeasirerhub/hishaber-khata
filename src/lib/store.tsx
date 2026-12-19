import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from './api';
import { createDemoData, createMinimalSeed, defaultProfile, makeSettings, type AppData } from './seed';
import { APP_BAR_THEMES, DEFAULT_SETTINGS, type Book, type Kind, type Profile, type RecordRow, type Settings } from './types';
import { uid } from './format';

const DEMO_DATA_KEY = 'aybay-demo-data-v1';
const LIVE_CACHE_KEY = 'aybay-live-cache-v1';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface StoreValue {
  mode: 'demo' | 'clerk';
  loaded: boolean;
  loading: boolean;
  error: string | null;
  profile: Profile;
  settings: Settings;
  books: Book[];
  records: RecordRow[];
  activeBookId: string;
  activeBook: Book | undefined;
  refresh: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  create: (kind: Kind, data: Record<string, any>, bookId?: string | null) => Promise<RecordRow>;
  update: (id: string, patch: { data?: Record<string, any>; deletedAt?: string | null }) => Promise<void>;
  remove: (id: string, permanent?: boolean) => Promise<void>;
  restore: (id: string) => Promise<void>;
  createBook: (name: string, description?: string) => Promise<Book>;
  updateBook: (id: string, patch: Partial<Pick<Book, 'name' | 'description' | 'position'>>) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  toast: (message: string, tone?: ToastTone) => void;
  resetDemo: () => void;
  getSnapshot: () => AppData | null;
}

const StoreContext = createContext<StoreValue | null>(null);

interface MeResponse {
  profile: Profile;
  settings: Settings;
  books: Book[];
}

function withDefaults(profile: Partial<Profile> | undefined, settings: Partial<Settings> | undefined, activeBookId: string): AppData {
  const baseProfile = defaultProfile();
  const baseSettings = makeSettings(activeBookId);
  const mergedSettings: Settings = {
    ...baseSettings,
    ...(settings ?? {}),
    invoice: { ...baseSettings.invoice, ...(settings?.invoice ?? {}) },
  };
  if (!mergedSettings.activeBookId) mergedSettings.activeBookId = activeBookId;
  return {
    profile: { ...baseProfile, ...(profile ?? {}) },
    settings: mergedSettings,
    books: [],
    records: [],
  };
}

function demoFromStorage(): AppData | null {
  try {
    const raw = localStorage.getItem(DEMO_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed?.books?.length || !Array.isArray(parsed.records)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { mode, isLoaded, isSignedIn, user, getToken } = auth;
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const loadSeq = useRef(0);

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    setToastState({ id: Date.now(), message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () => setToastState(null),
      tone === 'error' ? 6500 : 4200,
    );
  }, []);

  const load = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    const seq = ++loadSeq.current;
    setLoading(true);
    setError(null);

    if (mode === 'demo') {
      let next = demoFromStorage();
      if (!next) next = createDemoData();
      // Use the signed-in identity in the demo profile.
      if (user?.email && user.email !== next.profile.email) {
        next = {
          ...next,
          profile: { ...next.profile, name: user.name || next.profile.name, email: user.email },
        };
      }
      if (seq !== loadSeq.current) return;
      setData(next);
      setLoading(false);
      return;
    }

    try {
      const token = await getToken();
      if (!token) throw new ApiError('Your session is not ready. Refresh the page and try again.', 401);
      const [me, list] = await Promise.all([
        api.get<MeResponse>(token, '/me'),
        api.get<{ records: RecordRow[] }>(token, '/records'),
      ]);
      let books = me.books ?? [];
      let records = list.records ?? [];
      let base = withDefaults(me.profile, me.settings, books[0]?.id ?? '');

      if (!books.length) {
        const book = await api.post<Book>(token, '/books', { name: 'Personal Account', description: 'My everyday khata.' });
        books = [book];
      }
      const activeId = books.some((b) => b.id === base.settings.activeBookId) ? base.settings.activeBookId : books[0].id;
      base = {
        ...base,
        books,
        settings: { ...base.settings, activeBookId: activeId },
        profile: {
          ...base.profile,
          name: base.profile.name || user?.name || '',
          email: base.profile.email || user?.email || '',
        },
      };

      if (!records.some((r) => !r.deletedAt)) {
        // A new account starts with the standard categories and a Cash wallet.
        const seeds = createMinimalSeed(activeId).map((s) => ({ ...s, id: uid() }));
        for (const seedRow of seeds) {
          const created = await api.post<RecordRow>(token, '/records', {
            id: seedRow.id,
            kind: seedRow.kind,
            bookId: seedRow.bookId,
            data: seedRow.data,
          });
          records.push(created);
        }
        const welcome = await api.post<RecordRow>(token, '/records', {
          id: uid(),
          kind: 'notification',
          bookId: activeId,
          data: {
            title: 'Welcome to Hishaber Khata',
            body: 'Your khata is ready. Add your first entry, create a wallet, or set a monthly budget.',
            tone: 'info',
            read: false,
            route: '/transactions/new',
          },
        });
        records.push(welcome);
      }

      if (seq !== loadSeq.current) return;
      setData({ ...base, records });
      try {
        localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify({ profile: base.profile, settings: base.settings }));
      } catch {
        // Cache is optional.
      }
      setLoading(false);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      const message = e instanceof Error ? e.message : 'Could not load your data.';
      setError(message);
      setData((prev) => prev);
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, mode, user?.email, user?.name, getToken]);

  useEffect(() => {
    void load();
  }, [load]);

  // Save demo data in this browser.
  useEffect(() => {
    if (mode === 'demo' && data) {
      try {
        localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data));
      } catch {
        // Storage may be full or blocked; the app still works in memory.
      }
    }
  }, [data, mode]);

  // Apply language and theme to the document.
  useEffect(() => {
    const root = document.documentElement;
    const lang = data?.settings.language ?? 'en';
    root.lang = lang;
    const themeSetting = data?.settings.theme ?? 'light';
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = themeSetting === 'system' ? (media.matches ? 'dark' : 'light') : themeSetting;
      root.setAttribute('data-theme', resolved);
      root.style.removeProperty('--color-primary');
      root.style.removeProperty('--color-primary-hover');
      root.style.removeProperty('--color-sidebar-bg');
      const appBar = APP_BAR_THEMES.find((t) => t.id === data?.settings.appBarTheme) ?? APP_BAR_THEMES[0];
      if (resolved === 'light' && appBar.id !== 'teal') {
        root.style.setProperty('--color-primary', appBar.primary);
        root.style.setProperty('--color-primary-hover', appBar.sidebar);
        root.style.setProperty('--color-sidebar-bg', appBar.sidebar);
      }
    };
    apply();
    if (themeSetting !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [data?.settings.language, data?.settings.theme, data?.settings.appBarTheme]);

  const activeBookId = useMemo(() => {
    if (!data) return '';
    if (data.books.some((b) => b.id === data.settings.activeBookId)) return data.settings.activeBookId;
    return data.books[0]?.id ?? '';
  }, [data]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!data) return;
      const nextProfile = { ...data.profile, ...patch };
      const nextData = { ...data, profile: nextProfile };
      if (mode === 'demo') {
        setData(nextData);
        return;
      }
      const token = await getToken();
      await api.patch(token, '/me', { data: { profile: nextProfile, settings: data.settings } });
      setData(nextData);
    },
    [data, mode, getToken],
  );

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      if (!data) return;
      const nextSettings = { ...data.settings, ...patch };
      const nextData = { ...data, settings: nextSettings };
      if (mode === 'demo') {
        setData(nextData);
        return;
      }
      const token = await getToken();
      await api.patch(token, '/me', { data: { profile: data.profile, settings: nextSettings } });
      setData(nextData);
    },
    [data, mode, getToken],
  );

  const create = useCallback(
    async (kind: Kind, rowData: Record<string, any>, bookId?: string | null): Promise<RecordRow> => {
      if (!data) throw new Error('Data is not loaded yet.');
      const rowBookId = bookId === undefined ? activeBookId : bookId;
      // When no label/note is given, use the selected category name as the label.
      const catName = (id: any) => (data?.records ?? []).find((r: any) => r.id === id && r.kind === 'category')?.data?.name;
      const nextData = { ...rowData };
      if (kind === 'quick' && !String(nextData.label ?? '').trim() && nextData.categoryId) {
        const name = catName(nextData.categoryId);
        if (name) nextData.label = String(name).trim();
      }
      if ((kind === 'transaction' || kind === 'recurring') && !String(nextData.note ?? '').trim() && nextData.categoryId) {
        const name = catName(nextData.categoryId);
        if (name) nextData.note = String(name).trim();
      }
      const temp: RecordRow = {
        id: uid(),
        kind,
        bookId: rowBookId || null,
        data: nextData,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (mode === 'demo') {
        setData((prev) => (prev ? { ...prev, records: [...prev.records, temp] } : prev));
        return temp;
      }
      const token = await getToken();
      const created = await api.post<RecordRow>(token, '/records', {
        id: temp.id,
        kind,
        bookId: temp.bookId,
        data: nextData,
      });
      setData((prev) => (prev ? { ...prev, records: [...prev.records, created] } : prev));
      return created;
    },
    [data, activeBookId, mode, getToken],
  );

  const update = useCallback(
    async (id: string, patch: { data?: Record<string, any>; deletedAt?: string | null }) => {
      if (!data) return;
      const existing = data.records.find((r) => r.id === id);
      if (!existing) throw new Error('This item no longer exists.');
      const local: RecordRow = {
        ...existing,
        data: patch.data ?? existing.data,
        deletedAt: patch.deletedAt !== undefined ? patch.deletedAt : existing.deletedAt,
        updatedAt: new Date().toISOString(),
      };
      if (mode === 'demo') {
        setData((prev) => (prev ? { ...prev, records: prev.records.map((r) => (r.id === id ? local : r)) } : prev));
        return;
      }
      const token = await getToken();
      const updated = await api.patch<RecordRow>(token, `/records/${id}`, {
        data: patch.data,
        deletedAt: patch.deletedAt,
      });
      setData((prev) => (prev ? { ...prev, records: prev.records.map((r) => (r.id === id ? updated : r)) } : prev));
    },
    [data, mode, getToken],
  );

  const remove = useCallback(
    async (id: string, permanent = false) => {
      if (!data) return;
      const now = new Date().toISOString();
      if (mode === 'demo') {
        setData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            records: permanent
              ? prev.records.filter((r) => r.id !== id)
              : prev.records.map((r) => (r.id === id ? { ...r, deletedAt: now, updatedAt: now } : r)),
          };
        });
        return;
      }
      const token = await getToken();
      await api.delete(token, `/records/${id}${permanent ? '?permanent=true' : ''}`);
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          records: permanent
            ? prev.records.filter((r) => r.id !== id)
            : prev.records.map((r) => (r.id === id ? { ...r, deletedAt: now, updatedAt: now } : r)),
        };
      });
    },
    [data, mode, getToken],
  );

  const restore = useCallback(
    async (id: string) => {
      await update(id, { deletedAt: null });
    },
    [update],
  );

  const createBook = useCallback(
    async (name: string, description = ''): Promise<Book> => {
      if (!data) throw new Error('Data is not loaded yet.');
      if (mode === 'demo') {
        const book: Book = { id: uid(), name, description, position: data.books.length };
        setData((prev) => (prev ? { ...prev, books: [...prev.books, book] } : prev));
        return book;
      }
      const token = await getToken();
      const book = await api.post<Book>(token, '/books', { name, description });
      setData((prev) => (prev ? { ...prev, books: [...prev.books, book] } : prev));
      return book;
    },
    [data, mode, getToken],
  );

  const updateBook = useCallback(
    async (id: string, patch: Partial<Pick<Book, 'name' | 'description' | 'position'>>) => {
      if (!data) return;
      if (mode === 'demo') {
        setData((prev) =>
          prev ? { ...prev, books: prev.books.map((b) => (b.id === id ? { ...b, ...patch } : b)) } : prev,
        );
        return;
      }
      const token = await getToken();
      const book = await api.patch<Book>(token, `/books/${id}`, patch);
      setData((prev) => (prev ? { ...prev, books: prev.books.map((b) => (b.id === id ? book : b)) } : prev));
    },
    [data, mode, getToken],
  );

  const deleteBook = useCallback(
    async (id: string) => {
      if (!data) return;
      if (data.books.length <= 1) throw new Error('Keep at least one book.');
      const remaining = data.books.filter((b) => b.id !== id);
      const nextActive = data.settings.activeBookId === id ? remaining[0].id : data.settings.activeBookId;
      const nextSettings = { ...data.settings, activeBookId: nextActive };
      if (mode === 'demo') {
        setData((prev) =>
          prev
            ? {
                ...prev,
                books: remaining,
                records: prev.records.filter((r) => r.bookId !== id),
                settings: nextSettings,
              }
            : prev,
        );
        return;
      }
      const token = await getToken();
      await api.delete(token, `/books/${id}`);
      await api.patch(token, '/me', { data: { profile: data.profile, settings: nextSettings } });
      setData((prev) =>
        prev
          ? {
              ...prev,
              books: remaining,
              records: prev.records.filter((r) => r.bookId !== id),
              settings: nextSettings,
            }
          : prev,
      );
    },
    [data, mode, getToken],
  );

  const resetDemo = useCallback(() => {
    if (mode !== 'demo') return;
    localStorage.removeItem(DEMO_DATA_KEY);
    const fresh = createDemoData();
    setData(fresh);
    toast('Preview data was reset.', 'success');
  }, [mode, toast]);

  const getSnapshot = useCallback(() => data, [data]);

  const value = useMemo<StoreValue>(
    () => ({
      mode,
      loaded: Boolean(data),
      loading,
      error,
      profile: data?.profile ?? defaultProfile(),
      settings: data?.settings ?? { ...DEFAULT_SETTINGS },
      books: data?.books ?? [],
      records: data?.records ?? [],
      activeBookId,
      activeBook: data?.books.find((b) => b.id === activeBookId),
      refresh: load,
      updateProfile,
      updateSettings,
      create,
      update,
      remove,
      restore,
      createBook,
      updateBook,
      deleteBook,
      toast,
      resetDemo,
      getSnapshot,
    }),
    [
      mode, data, loading, error, activeBookId, load, updateProfile, updateSettings, create, update,
      remove, restore, createBook, updateBook, deleteBook, toast, resetDemo, getSnapshot,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="true">
        {toastState && (
          <div key={toastState.id} className={`toast toast-${toastState.tone}`} role={toastState.tone === 'error' ? 'alert' : 'status'}>
            {toastState.tone === 'success' ? <CheckCircle2 size={18} /> : toastState.tone === 'error' ? <AlertTriangle size={18} /> : <Info size={18} />}
            <span>{toastState.message}</span>
            <button type="button" className="toast-close" aria-label="Dismiss message" onClick={() => setToastState(null)}>
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
