import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { useAuth } from '../auth/AuthContext';
import { api } from '../lib/api';
import { activeRows, byId } from '../lib/calc';
import { todayISO } from '../lib/format';
import { categoryIcon } from '../lib/icons';
import {
  Badge, Button, EmptyState, Field, Input, Money, PageHeader, Select, SwatchTile, Textarea,
} from '../components/ui';
import type { RecordRow } from '../lib/types';

interface ParsedEntry {
  key: string;
  type: 'income' | 'expense';
  amount: number;
  walletId: string;
  categoryId: string;
  note: string;
}

interface AiEntry {
  type?: unknown;
  amount?: unknown;
  categoryId?: unknown;
  note?: unknown;
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

function normalizeDigits(value: string): string {
  return value
    .split('')
    .map((ch) => {
      const idx = BN_DIGITS.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    })
    .join('');
}

const INCOME_KEYS = [
  'আয়', 'আয়', 'income', 'earn', 'বেতন', 'salary', 'বোনাস', 'bonus', 'জমা', 'received',
  'পাওয়া', 'পেলাম', 'peyechi', 'pelam', 'palam', 'got', 'profit', 'লাভ', 'interest', 'সুদ',
];
const EXPENSE_KEYS = [
  'খরচ', 'expense', 'spent', 'কেনা', 'কিনেছি', 'দিয়েছি', 'দিয়েছি', 'পরিশোধ', 'ব্যয়', 'বায়',
  'khawa', 'khelam', 'bazar', 'bill', 'rent', 'bus', 'fare', 'ভাড়া', 'বাজার', 'কিনলাম', 'দিলাম',
  'paid', 'pay', 'cost', 'লস', 'loss',
];

function detectType(text: string): 'income' | 'expense' | null {
  const lower = text.toLowerCase();
  const incomeAt = INCOME_KEYS.map((k) => lower.indexOf(k.toLowerCase())).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const expenseAt = EXPENSE_KEYS.map((k) => lower.indexOf(k.toLowerCase())).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (incomeAt === undefined && expenseAt === undefined) return null;
  if (incomeAt !== undefined && expenseAt === undefined) return 'income';
  if (expenseAt !== undefined && incomeAt === undefined) return 'expense';
  // Both present: the first keyword wins.
  return (incomeAt as number) < (expenseAt as number) ? 'income' : 'expense';
}

function extractAmounts(text: string): number[] {
  const normalized = normalizeDigits(text);
  const matches = normalized.match(/\d[\d,]*(?:\.\d+)?/g) || [];
  const out: number[] = [];
  for (const m of matches) {
    const n = Number(m.replace(/,/g, ''));
    if (Number.isFinite(n) && n > 0) out.push(Math.round(n * 100) / 100);
  }
  return out.slice(0, 3);
}

function splitClauses(text: string): string[] {
  const safe = normalizeDigits(text).replace(/(\d),(?=\d{3}\b)/g, '$1');
  return safe
    .replace(/[।;|\n]+/g, ',')
    .split(/[,،]+|\s+(?:and|then|ebong|ar|tarpor|তারপর|এবং|আর)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function pickCategory(records: RecordRow[], bookId: string, type: string, chunk: string, full: string): RecordRow | undefined {
  const cats = activeRows(records, 'category', bookId).filter(
    (c) => c.data.type === type || c.data.type === 'both',
  );
  const chunkLower = chunk.toLowerCase();
  const fullLower = full.toLowerCase();
  return (
    cats.find((c) => chunkLower.includes(String(c.data.name || '').toLowerCase())) ??
    cats.find((c) => fullLower.includes(String(c.data.name || '').toLowerCase())) ??
    cats[0]
  );
}

function parseVoiceEntries(text: string, records: RecordRow[], activeBookId: string): ParsedEntry[] {
  const full = text.trim();
  if (!full) return [];
  const wallets = activeRows(records, 'wallet', activeBookId);
  const wallet = wallets.find((w) => w.data.isDefault) ?? wallets[0];
  const clauses = splitClauses(full);
  const out: ParsedEntry[] = [];
  let lastType: 'income' | 'expense' = 'expense';
  let seq = 0;

  for (const chunk of clauses) {
    const amounts = extractAmounts(chunk);
    if (!amounts.length) continue;
    const explicit = detectType(chunk);
    const type: 'income' | 'expense' = explicit ?? lastType;
    lastType = type;
    const cat = pickCategory(records, activeBookId, type, chunk, full);
    for (const amount of amounts) {
      out.push({
        key: `${Date.now()}-${seq++}`,
        type,
        amount,
        walletId: wallet?.id ?? '',
        categoryId: cat?.id ?? '',
        note: chunk,
      });
    }
    if (out.length >= 25) break;
  }
  return out;
}

function mapAiEntries(raw: AiEntry[], allCats: RecordRow[], walletId: string, fallbackNote: string): ParsedEntry[] {
  const out: ParsedEntry[] = [];
  for (const item of raw) {
    const amount = Math.round(Number(item?.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const type: 'income' | 'expense' = item?.type === 'income' ? 'income' : 'expense';
    const fit = allCats.filter((c) => c.data.type === type || c.data.type === 'both');
    const cat = fit.find((c) => c.id === String(item?.categoryId ?? '')) ?? fit[0];
    const note = String(item?.note ?? '').trim().slice(0, 200) || fallbackNote;
    out.push({
      key: `${Date.now()}-ai-${out.length}`,
      type,
      amount,
      walletId,
      categoryId: cat?.id ?? '',
      note,
    });
    if (out.length >= 30) break;
  }
  return out;
}

export function VoiceEntryPage() {
  const { records, activeBookId, create, toast } = useStore();
  const { getToken, mode } = useAuth();
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manual, setManual] = useState('');
  const [entries, setEntries] = useState<ParsedEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const ok = typeof window.MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
    if (!ok) setSupported(false);
    return () => {
      try {
        recorderRef.current?.stop?.();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const wallets = useMemo(() => activeRows(records, 'wallet', activeBookId), [records, activeBookId]);
  const allCats = useMemo(() => activeRows(records, 'category', activeBookId), [records, activeBookId]);

  const createEntries = async (list: ParsedEntry[]): Promise<number> => {
    setSaving(true);
    let done = 0;
    try {
      for (const e of list) {
        if (!(e.amount > 0) || !e.walletId || !e.categoryId) continue;
        await create('transaction', {
          type: e.type,
          amount: e.amount,
          walletId: e.walletId,
          categoryId: e.categoryId,
          date: todayISO(),
          note: e.note,
        });
        done += 1;
      }
      return done;
    } finally {
      setSaving(false);
    }
  };

  const analyze = async (text: string) => {
    const clean = text.trim();
    if (!clean || parsing) return;
    setParsing(true);
    try {
      const wallet = wallets.find((w) => w.data.isDefault) ?? wallets[0];
      let parsed: ParsedEntry[] = [];

      if (mode === 'clerk' && allCats.length > 0) {
        try {
          const token = await getToken();
          if (token) {
            const res = await api.post<{ entries?: AiEntry[]; transcript?: string }>(token, '/voice/parse', {
              text: clean,
              categories: allCats.map((c) => ({
                id: c.id,
                name: String(c.data.name ?? ''),
                type: String(c.data.type ?? 'expense'),
              })),
            });
            parsed = mapAiEntries(res.entries ?? [], allCats, wallet?.id ?? '', clean);
            if (res.transcript) setTranscript(res.transcript);
          }
        } catch {
          // Fall back to the simple local parser below.
        }
      }

      if (parsed.length === 0) parsed = parseVoiceEntries(clean, records, activeBookId);
      if (parsed.length === 0) {
        setEntries([]);
        toast('No amount found. Say something like "500 taka khawa, 1000 taka salary".', 'info');
        return;
      }
      setEntries(parsed);
      toast(`Found ${parsed.length} ${parsed.length === 1 ? 'entry' : 'entries'}. Check and add.`, 'success');
    } finally {
      setParsing(false);
    }
  };

  const analyzeAudio = async (audio: string, mimeType: string) => {
    if (parsing) return;
    if (mode !== 'clerk') {
      toast('Voice needs sign in. Type the sentence below instead.', 'info');
      return;
    }
    setParsing(true);
    try {
      const wallet = wallets.find((w) => w.data.isDefault) ?? wallets[0];
      const token = await getToken();
      if (!token) {
        toast('Session expired. Sign in again.', 'error');
        return;
      }
      const res = await api.post<{ entries?: AiEntry[]; transcript?: string }>(token, '/voice/parse', {
        audio,
        mimeType,
        categories: allCats.map((c) => ({
          id: c.id,
          name: String(c.data.name ?? ''),
          type: String(c.data.type ?? 'expense'),
        })),
      });
      if (res.transcript) setTranscript(res.transcript);
      const parsed = mapAiEntries(res.entries ?? [], allCats, wallet?.id ?? '', res.transcript || 'Voice entry');
      if (parsed.length === 0) {
        setEntries([]);
        toast('No amount found in the recording. Try again.', 'info');
        return;
      }
      setEntries(parsed);
      toast(`Found ${parsed.length} ${parsed.length === 1 ? 'entry' : 'entries'}. Check and add.`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not read the recording. Try again.', 'error');
    } finally {
      setParsing(false);
    }
  };

  const startListening = async () => {
    if (!supported || listening) return;
    setEntries([]);
    setTranscript('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        setListening(false);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (blob.size === 0) {
          toast('No audio recorded. Try again.', 'info');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result ?? '');
          const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
          void analyzeAudio(base64, blob.type);
        };
        reader.onerror = () => toast('Could not read the recording. Try again.', 'error');
        reader.readAsDataURL(blob);
      };
      recorder.start();
      setListening(true);
    } catch (err) {
      setListening(false);
      const name = (err as { name?: string })?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        toast('Microphone permission is blocked. Allow it in the browser and try again.', 'error');
      } else if (name === 'NotFoundError') {
        toast('No microphone found. Type the sentence below instead.', 'error');
      } else {
        toast('Could not start the microphone.', 'error');
      }
    }
  };

  const stopListening = () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      setListening(false);
    }
  };

  const addAll = async () => {
    if (entries.length === 0) return;
    try {
      const done = await createEntries(entries);
      toast(`${done} ${done === 1 ? 'entry' : 'entries'} added.`, 'success');
      setEntries([]);
    } catch {
      toast('Could not add every entry. Try again.', 'error');
    }
  };

  const updateEntry = (key: string, patch: Partial<ParsedEntry>) => {
    setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  };

  const removeEntry = (key: string) => {
    setEntries((prev) => prev.filter((e) => e.key !== key));
  };

  const groups = [
    { label: 'Income', rows: entries.filter((e) => e.type === 'income') },
    { label: 'Expense', rows: entries.filter((e) => e.type === 'expense') },
  ];

  return (
    <>
      <PageHeader
        title="Voice Entry"
        description="Speak many income and expenses in Bangla. AI writes what you said, separates income and expense, and picks a category. Check the list, then add."
        backTo="/"
      />

      <section className="card" aria-labelledby="voice-card-title">
        <div className="card-head">
          <div>
            <h2 id="voice-card-title">Listen</h2>
            <p>Tap the mic, speak, then tap stop. Example: "500 taka khawa, 200 taka bus, 1000 taka salary, 300 taka bonus".</p>
          </div>
          <Badge tone={listening ? 'warning' : parsing ? 'primary' : 'neutral'}>
            {listening ? 'Recording' : parsing ? 'Reading' : supported ? 'Ready' : 'Not supported'}
          </Badge>
        </div>

        {!supported && (
          <p className="field-error" role="alert">
            This browser cannot record voice. Type the sentence below instead.
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {listening ? (
            <Button icon={MicOff} variant="danger" onClick={stopListening}>Stop</Button>
          ) : (
            <Button icon={Mic} onClick={startListening} disabled={!supported || parsing} loading={parsing}>
              {parsing ? 'Reading' : 'Start listening'}
            </Button>
          )}
        </div>

        {(transcript) && (
          <div className="field" style={{ marginTop: 16 }}>
            <span className="field-label">Heard</span>
            <div className="card" style={{ padding: 12 }}>
              <p style={{ margin: 0 }}>{transcript}</p>
            </div>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="manual-title" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2 id="manual-title">Or type it</h2>
            <p>Type many entries in one sentence. AI separates income and expense and picks categories.</p>
          </div>
        </div>
        <Field label="Sentence" htmlFor="voice-manual">
          <Textarea
            id="voice-manual"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="e.g. 500 taka khawa, 200 taka bus, 1000 taka salary, 300 taka bonus"
            rows={3}
          />
        </Field>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <Button icon={Sparkles} loading={parsing} onClick={() => void analyze(manual)} disabled={!manual.trim() || parsing}>
            {parsing ? 'Reading' : 'Read and review'}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setTranscript('');
              setManual('');
              setEntries([]);
            }}
          >
            Clear
          </Button>
        </div>
      </section>

      {entries.length > 0 && (
        <section className="card" aria-labelledby="preview-title" style={{ marginTop: 16 }}>
          <div className="card-head">
            <div>
              <h2 id="preview-title">Review entries</h2>
              <p>Income and expense are listed separately. Check each entry, then add them all.</p>
            </div>
            <Button icon={Plus} loading={saving} onClick={() => void addAll()}>Add all</Button>
          </div>
          {groups.map((group) => group.rows.length === 0 ? null : (
            <div key={group.label} style={{ marginTop: 12 }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>{group.label} ({group.rows.length})</h3>
              <div className="list">
                {group.rows.map((e) => {
                  const rowCats = allCats.filter((c) => c.data.type === e.type || c.data.type === 'both');
                  return (
                    <div key={e.key} className="list-row" style={{ alignItems: 'flex-start', gap: 12 }}>
                      <SwatchTile color={byId(records, e.walletId)?.data.color || 'teal'} icon={categoryIcon(byId(records, e.categoryId)?.data.name)} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="form-grid form-grid-2">
                          <Field label="Type">
                            <Select
                              value={e.type}
                              onChange={(ev) => {
                                const nextType = ev.target.value as 'income' | 'expense';
                                const fitCat =
                                  rowCats.find((c) => c.id === e.categoryId && (c.data.type === nextType || c.data.type === 'both')) ??
                                  allCats.find((c) => c.data.type === nextType || c.data.type === 'both');
                                updateEntry(e.key, { type: nextType, ...(fitCat ? { categoryId: fitCat.id } : {}) });
                              }}
                            >
                              <option value="expense">Expense</option>
                              <option value="income">Income</option>
                            </Select>
                          </Field>
                          <Field label="Amount">
                            <Input
                              type="number"
                              inputMode="decimal"
                              value={String(e.amount)}
                              onChange={(ev) => updateEntry(e.key, { amount: Number(ev.target.value) || 0 })}
                            />
                          </Field>
                          <Field label="Wallet">
                            <Select value={e.walletId} onChange={(ev) => updateEntry(e.key, { walletId: ev.target.value })}>
                              <option value="">Choose a wallet</option>
                              {wallets.map((w) => <option key={w.id} value={w.id}>{w.data.name}</option>)}
                            </Select>
                          </Field>
                          <Field label="Category">
                            <Select value={e.categoryId} onChange={(ev) => updateEntry(e.key, { categoryId: ev.target.value })}>
                              <option value="">Choose a category</option>
                              {rowCats.map((c) => <option key={c.id} value={c.id}>{c.data.name}</option>)}
                            </Select>
                          </Field>
                        </div>
                        <p style={{ margin: '8px 0 0', fontSize: 13, opacity: 0.7 }}>{e.note}</p>
                        <div style={{ marginTop: 6 }}>
                          <Money amount={e.amount} tone={e.type === 'income' ? 'income' : 'expense'} signed />
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" icon={Trash2} onClick={() => removeEntry(e.key)} aria-label="Remove entry">
                        <span className="sr-only">Remove</span>
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {entries.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <EmptyState
            icon={Mic}
            title="No entries prepared yet"
            body="Speak or type many entries at once. Income and expense are separated and given a category. Check the review list, then tap Add all."
          />
        </div>
      )}
    </>
  );
}
