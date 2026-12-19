import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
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

export function VoiceEntryPage() {
  const { records, activeBookId, create, toast } = useStore();
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [manual, setManual] = useState('');
  const [entries, setEntries] = useState<ParsedEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [autoAdd, setAutoAdd] = useState(true);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const autoAddRef = useRef(true);

  useEffect(() => {
    autoAddRef.current = autoAdd;
  }, [autoAdd]);

  useEffect(() => {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) setSupported(false);
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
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

  const finalize = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const parsed = parseVoiceEntries(clean, records, activeBookId);
    if (parsed.length === 0) {
      toast('No amount found. Say something like "500 taka khawa, 1000 taka salary".', 'info');
      return;
    }
    if (autoAddRef.current) {
      try {
        const done = await createEntries(parsed);
        const income = parsed.filter((e) => e.type === 'income').length;
        const expense = parsed.length - income;
        toast(`${done} entries added: ${expense} expense, ${income} income.`, 'success');
        setEntries([]);
      } catch {
        toast('Could not add every entry. Review them below.', 'error');
        setEntries(parsed);
      }
    } else {
      setEntries(parsed);
      toast(`Found ${parsed.length} ${parsed.length === 1 ? 'entry' : 'entries'}. Review and add.`, 'success');
    }
  };

  const startListening = () => {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = 'bn-BD';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      transcriptRef.current = '';
      rec.onstart = () => setListening(true);
      rec.onend = () => {
        setListening(false);
        setInterim('');
        void finalize(transcriptRef.current || transcriptRef.current);
      };
      rec.onerror = (e: any) => {
        setListening(false);
        if (e?.error !== 'no-speech' && e?.error !== 'aborted') {
          toast(e?.error ? `Mic error: ${e.error}` : 'Could not listen. Try again.', 'error');
        }
      };
      rec.onresult = (e: any) => {
        let finalText = '';
        let interimText = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          const t = r[0]?.transcript ?? '';
          if (r.isFinal) finalText += t + ' ';
          else interimText += t;
        }
        if (finalText.trim()) {
          transcriptRef.current = (transcriptRef.current ? transcriptRef.current + ' ' : '') + finalText.trim();
          setTranscript(transcriptRef.current);
          setInterim('');
        } else {
          setInterim(interimText);
        }
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      toast('Could not start the microphone.', 'error');
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const runParse = (text: string, addNow: boolean) => {
    const parsed = parseVoiceEntries(text, records, activeBookId);
    if (parsed.length === 0) {
      toast('No amount found. Say something like "500 taka khawa, 1000 taka salary".', 'info');
      return;
    }
    if (addNow) {
      void createEntries(parsed)
        .then((done) => {
          toast(`${done} entries added.`, 'success');
          setEntries([]);
        })
        .catch(() => {
          toast('Could not add every entry. Review them below.', 'error');
          setEntries(parsed);
        });
    } else {
      setEntries(parsed);
      toast(`Found ${parsed.length} ${parsed.length === 1 ? 'entry' : 'entries'}.`, 'success');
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

  return (
    <>
      <PageHeader
        title="Voice Entry"
        description="Speak in Bangla. Say many expenses and incomes in one go; the app separates them and adds each entry."
        backTo="/"
      />

      <section className="card" aria-labelledby="voice-card-title">
        <div className="card-head">
          <div>
            <h2 id="voice-card-title">Listen</h2>
            <p>Tap the mic, speak, then tap stop. Example: "500 taka khawa, 200 taka bus, 1000 taka salary, 300 taka bonus".</p>
          </div>
          <Badge tone={listening ? 'warning' : 'neutral'}>{listening ? 'Listening' : supported ? 'Ready' : 'Not supported'}</Badge>
        </div>

        {!supported && (
          <p className="field-error" role="alert">
            This browser does not support voice input. Type the sentence below instead.
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {listening ? (
            <Button icon={MicOff} variant="danger" onClick={stopListening}>Stop and add</Button>
          ) : (
            <Button icon={Mic} onClick={startListening} disabled={!supported}>Start listening</Button>
          )}
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" checked={autoAdd} onChange={(e) => setAutoAdd(e.target.checked)} />
            <span>Add automatically</span>
          </label>
        </div>

        {(transcript || interim) && (
          <div className="field" style={{ marginTop: 16 }}>
            <span className="field-label">Heard</span>
            <div className="card" style={{ padding: 12 }}>
              <p style={{ margin: 0 }}>{transcript}</p>
              {interim && <p style={{ margin: '6px 0 0', opacity: 0.6 }}>{interim}</p>}
            </div>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="manual-title" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2 id="manual-title">Or type it</h2>
            <p>Type many entries separated by commas, "and", or "then".</p>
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
          <Button icon={Sparkles} onClick={() => runParse(manual, autoAdd)} disabled={!manual.trim()}>
            {autoAdd ? 'Parse and add' : 'Parse text'}
          </Button>
          <Button variant="secondary" onClick={() => runParse(manual, false)} disabled={!manual.trim()}>
            Review first
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setTranscript('');
              setInterim('');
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
              <p>Check each entry, then add them all.</p>
            </div>
            <Button icon={Plus} loading={saving} onClick={() => void addAll()}>Add all</Button>
          </div>
          <div className="list">
            {entries.map((e) => {
              const rowCats = allCats.filter((c) => c.data.type === e.type || c.data.type === 'both');
              return (
                <div key={e.key} className="list-row" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <SwatchTile color={byId(records, e.walletId)?.data.color || 'teal'} icon={categoryIcon(byId(records, e.categoryId)?.data.name)} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="form-grid form-grid-2">
                      <Field label="Type">
                        <Select value={e.type} onChange={(ev) => updateEntry(e.key, { type: ev.target.value as 'income' | 'expense' })}>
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
        </section>
      )}

      {entries.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <EmptyState
            icon={Mic}
            title="No entries prepared yet"
            body="Speak or type many entries at once. Income and expense are detected per sentence part and added separately."
          />
        </div>
      )}
    </>
  );
}
