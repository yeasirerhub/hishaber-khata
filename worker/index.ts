import { Hono } from 'hono';
import { neon } from '@neondatabase/serverless';
import { verifyToken } from '@clerk/backend';

type Bindings = {
  DATABASE_URL?: string;
  CLERK_SECRET_KEY?: string;
  APP_ORIGINS?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
};

type Variables = {
  userId: string;
};

type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<any[]>;

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const RECORD_KINDS = new Set([
  'wallet',
  'category',
  'transaction',
  'transfer',
  'budget',
  'goal',
  'saving',
  'recurring',
  'quick',
  'task',
  'note',
  'label',
  'person',
  'due',
  'notification',
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let schemaPromise: Promise<void> | null = null;

async function ensureSchema(sql: Sql): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS ay_users (
          id text PRIMARY KEY,
          email text,
          data jsonb NOT NULL DEFAULT '{}'::jsonb,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS ay_books (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id text NOT NULL,
          name text NOT NULL,
          description text NOT NULL DEFAULT '',
          position integer NOT NULL DEFAULT 0,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS ay_records (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id text NOT NULL,
          book_id uuid,
          kind text NOT NULL,
          data jsonb NOT NULL DEFAULT '{}'::jsonb,
          deleted_at timestamptz,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS ay_books_user_idx ON ay_books (user_id)`;
      await sql`CREATE INDEX IF NOT EXISTS ay_records_user_kind_idx ON ay_records (user_id, kind)`;
      await sql`CREATE INDEX IF NOT EXISTS ay_records_book_idx ON ay_records (book_id)`;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
}

function getSql(env: Bindings): Sql {
  return neon(env.DATABASE_URL as string) as unknown as Sql;
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function recordOut(row: any) {
  return {
    id: row.id,
    kind: row.kind,
    bookId: row.book_id ?? null,
    data: parseJson<Record<string, any>>(row.data, {}),
    deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function bookOut(row: any) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    position: Number(row.position) || 0,
  };
}

async function requireBook(sql: Sql, userId: string, bookId: string): Promise<boolean> {
  if (!UUID_RE.test(bookId)) return false;
  const rows = await sql`SELECT id FROM ay_books WHERE id = ${bookId} AND user_id = ${userId} LIMIT 1`;
  return rows.length > 0;
}

app.get('/api/health', async (c) => {
  let database = 'not_configured';
  if (c.env.DATABASE_URL) {
    try {
      const sql = getSql(c.env);
      await sql`SELECT 1 AS ok`;
      database = 'ok';
    } catch {
      database = 'unreachable';
    }
  }
  return c.json({
    ok: true,
    database,
    auth: c.env.CLERK_SECRET_KEY ? 'configured' : 'not_configured',
    version: '0.1.0',
  });
});

app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/health') return next();

  if (!c.env.DATABASE_URL) {
    return c.json({ error: 'Database is not connected. Add DATABASE_URL to the Worker secrets.' }, 503);
  }
  if (!c.env.CLERK_SECRET_KEY) {
    return c.json({ error: 'Sign-in is not connected. Add CLERK_SECRET_KEY to the Worker secrets.' }, 503);
  }

  const authHeader = c.req.header('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return c.json({ error: 'Sign in to continue.' }, 401);

  try {
    const parties = (c.env.APP_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = await verifyToken(token, {
      secretKey: c.env.CLERK_SECRET_KEY,
      ...(parties.length ? { authorizedParties: parties } : {}),
    });
    const userId = payload?.sub;
    if (!userId) return c.json({ error: 'Your session is not valid. Sign in again.' }, 401);
    c.set('userId', userId);
  } catch {
    return c.json({ error: 'Your session expired. Sign in again.' }, 401);
  }

  try {
    await ensureSchema(getSql(c.env));
  } catch (err) {
    console.error('Schema check failed', err);
    return c.json({ error: 'Could not reach the database. Check DATABASE_URL and try again.' }, 503);
  }
  return next();
});

app.get('/api/me', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  await sql`
    INSERT INTO ay_users (id) VALUES (${userId})
    ON CONFLICT (id) DO NOTHING
  `;
  const userRows = await sql`SELECT data FROM ay_users WHERE id = ${userId} LIMIT 1`;
  const userData = parseJson<{ profile?: Record<string, any>; settings?: Record<string, any> }>(userRows[0]?.data, {});

  let books = await sql`
    SELECT id, name, description, position FROM ay_books
    WHERE user_id = ${userId} ORDER BY position ASC, created_at ASC
  `;
  if (books.length === 0) {
    books = await sql`
      INSERT INTO ay_books (user_id, name, description, position)
      VALUES (${userId}, 'Personal Account', 'My everyday khata.', 0)
      RETURNING id, name, description, position
    `;
  }

  return c.json({
    profile: userData.profile ?? {},
    settings: userData.settings ?? {},
    books: books.map(bookOut),
  });
});

app.patch('/api/me', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const body = (await c.req.json().catch(() => null)) as { data?: unknown } | null;
  if (!body || typeof body.data !== 'object' || body.data === null || Array.isArray(body.data)) {
    return c.json({ error: 'Send a data object to update your profile.' }, 400);
  }
  const raw = JSON.stringify(body.data);
  if (raw.length > 200_000) return c.json({ error: 'The profile data is too large.' }, 413);

  await sql`
    INSERT INTO ay_users (id, data) VALUES (${userId}, ${raw}::jsonb)
    ON CONFLICT (id) DO UPDATE SET data = ay_users.data || ${raw}::jsonb, updated_at = now()
  `;
  return c.json({ ok: true });
});

app.get('/api/records', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const rows = await sql`
    SELECT id, book_id, kind, data, deleted_at, created_at, updated_at
    FROM ay_records WHERE user_id = ${userId}
    ORDER BY created_at ASC
  `;
  return c.json({ records: rows.map(recordOut) });
});

app.post('/api/records', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const body = (await c.req.json().catch(() => null)) as
    | { id?: string; kind?: string; bookId?: string | null; data?: Record<string, unknown> }
    | null;
  if (!body) return c.json({ error: 'Invalid request body.' }, 400);
  if (!body.kind || !RECORD_KINDS.has(body.kind)) return c.json({ error: 'Unknown record type.' }, 400);
  if (typeof body.data !== 'object' || body.data === null || Array.isArray(body.data)) {
    return c.json({ error: 'Record data must be an object.' }, 400);
  }
  const raw = JSON.stringify(body.data);
  if (raw.length > 500_000) return c.json({ error: 'This record is too large. Use a smaller image.' }, 413);

  const id = body.id && UUID_RE.test(body.id) ? body.id : crypto.randomUUID();
  let bookId: string | null = null;
  if (body.bookId) {
    if (!(await requireBook(sql, userId, body.bookId))) return c.json({ error: 'Book not found.' }, 404);
    bookId = body.bookId;
  }

  const rows = await sql`
    INSERT INTO ay_records (id, user_id, book_id, kind, data)
    VALUES (${id}, ${userId}, ${bookId}, ${body.kind}, ${raw}::jsonb)
    RETURNING id, book_id, kind, data, deleted_at, created_at, updated_at
  `;
  return c.json(recordOut(rows[0]), 201);
});

app.patch('/api/records/:id', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!UUID_RE.test(id)) return c.json({ error: 'Record not found.' }, 404);

  const body = (await c.req.json().catch(() => null)) as
    | { data?: Record<string, unknown>; deletedAt?: string | null }
    | null;
  if (!body) return c.json({ error: 'Invalid request body.' }, 400);

  const hasData = body.data !== undefined;
  const hasDeleted = body.deletedAt !== undefined;
  if (!hasData && !hasDeleted) return c.json({ error: 'Nothing to update.' }, 400);
  if (hasData && (typeof body.data !== 'object' || body.data === null || Array.isArray(body.data))) {
    return c.json({ error: 'Record data must be an object.' }, 400);
  }
  let deletedAt: string | null = null;
  if (hasDeleted && body.deletedAt !== null) {
    if (typeof body.deletedAt !== 'string' || Number.isNaN(new Date(body.deletedAt).getTime())) {
      return c.json({ error: 'Invalid delete time.' }, 400);
    }
    deletedAt = new Date(body.deletedAt).toISOString();
  }
  const raw = hasData ? JSON.stringify(body.data) : null;

  let rows: any[];
  if (hasData && hasDeleted) {
    rows = await sql`
      UPDATE ay_records SET data = ${raw}::jsonb, deleted_at = ${deletedAt}, updated_at = now()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, book_id, kind, data, deleted_at, created_at, updated_at
    `;
  } else if (hasData) {
    rows = await sql`
      UPDATE ay_records SET data = ${raw}::jsonb, updated_at = now()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, book_id, kind, data, deleted_at, created_at, updated_at
    `;
  } else {
    rows = await sql`
      UPDATE ay_records SET deleted_at = ${deletedAt}, updated_at = now()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, book_id, kind, data, deleted_at, created_at, updated_at
    `;
  }
  if (!rows.length) return c.json({ error: 'Record not found.' }, 404);
  return c.json(recordOut(rows[0]));
});

app.delete('/api/records/:id', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!UUID_RE.test(id)) return c.json({ error: 'Record not found.' }, 404);
  const permanent = c.req.query('permanent') === 'true';

  if (permanent) {
    const rows = await sql`DELETE FROM ay_records WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    if (!rows.length) return c.json({ error: 'Record not found.' }, 404);
  } else {
    const rows = await sql`
      UPDATE ay_records SET deleted_at = now(), updated_at = now()
      WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `;
    if (!rows.length) return c.json({ error: 'Record not found.' }, 404);
  }
  return c.json({ ok: true });
});

app.post('/api/books', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const body = (await c.req.json().catch(() => null)) as { name?: string; description?: string } | null;
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 160) : '';
  if (!name) return c.json({ error: 'Book name is required.' }, 400);

  const countRows = await sql`SELECT COUNT(*)::int AS count FROM ay_books WHERE user_id = ${userId}`;
  const count = Number(countRows[0]?.count) || 0;
  if (count >= 20) return c.json({ error: 'You can keep up to 20 books.' }, 400);

  const rows = await sql`
    INSERT INTO ay_books (user_id, name, description, position)
    VALUES (${userId}, ${name}, ${description}, ${count})
    RETURNING id, name, description, position
  `;
  return c.json(bookOut(rows[0]), 201);
});

app.patch('/api/books/:id', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!UUID_RE.test(id)) return c.json({ error: 'Book not found.' }, 404);
  const body = (await c.req.json().catch(() => null)) as
    | { name?: string; description?: string; position?: number }
    | null;
  if (!body) return c.json({ error: 'Invalid request body.' }, 400);
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : null;
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 160) : null;
  if (name !== null && !name) return c.json({ error: 'Book name is required.' }, 400);
  const position = Number.isInteger(body.position) ? Number(body.position) : null;

  const rows = await sql`
    UPDATE ay_books SET
      name = COALESCE(${name}, name),
      description = COALESCE(${description}, description),
      position = COALESCE(${position}, position),
      updated_at = now()
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id, name, description, position
  `;
  if (!rows.length) return c.json({ error: 'Book not found.' }, 404);
  return c.json(bookOut(rows[0]));
});

app.delete('/api/books/:id', async (c) => {
  const sql = getSql(c.env);
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!UUID_RE.test(id)) return c.json({ error: 'Book not found.' }, 404);
  const countRows = await sql`SELECT COUNT(*)::int AS count FROM ay_books WHERE user_id = ${userId}`;
  if ((Number(countRows[0]?.count) || 0) <= 1) return c.json({ error: 'Keep at least one book.' }, 400);
  const found = await sql`SELECT id FROM ay_books WHERE id = ${id} AND user_id = ${userId} LIMIT 1`;
  if (!found.length) return c.json({ error: 'Book not found.' }, 404);
  await sql`DELETE FROM ay_records WHERE book_id = ${id} AND user_id = ${userId}`;
  await sql`DELETE FROM ay_books WHERE id = ${id} AND user_id = ${userId}`;
  return c.json({ ok: true });
});

const VOICE_SYSTEM_PROMPT = `You are a bookkeeping parser for a Bangladeshi personal finance app.
The user speaks in Bangla, Bangla written with English letters (romanized), English, or a mix.
The input is typed text or a voice recording. If it is audio, transcribe what was said first, then extract every separate income and expense transaction.
Put the Bangla transcript of the audio in the transcript field. Keep it as one string. For typed text, use the text itself as transcript.

Rules:
1. Split the text into individual transactions even when there is no punctuation. Words like "ar", "ebong", "tarpor", "and", "then", "আর", "এবং", "তারপর" often separate items.
2. Decide the type of each item from its meaning, not only from keywords.
   - income: salary, বেতন, বোনাস, আয়, জমা, পেলাম, পেয়েছি, পাওনা, লাভ, সুদ, ফেরত পেলাম, income, earned, received, got, profit.
   - expense: খরচ, বাজার, খাওয়া, বাস ভাড়া, রিকশা, বিল, কেনা, কিনেছি, দিয়েছি, পরিশোধ, ভাড়া, expense, spent, paid, bought, bill, rent, fare, cost.
   If someone paid the speaker, it is income. If the speaker paid, it is expense.
3. Amounts may use Bangla digits (৫০০), English digits, commas, or words like "paanch shoto", "hazar", "lakh". Convert each amount to a number. If one item mentions more than one amount, create one entry per amount. Never invent an amount. Skip parts with no amount.
4. Choose one categoryId from the provided category list. The category type must fit the entry type (income category for income; expense or both for expense). Pick the closest meaning. If nothing fits, use the first category of that type.
5. The note is a short description of the item in the same language as the speech, without the amount. Keep it under 80 characters.
6. Output only JSON that matches the schema. Use at most 30 entries.`;

const GEMINI_SCHEMA = {
  type: 'OBJECT',
  properties: {
    transcript: { type: 'STRING' },
    entries: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: { type: 'STRING', enum: ['income', 'expense'] },
          amount: { type: 'NUMBER' },
          categoryId: { type: 'STRING' },
          note: { type: 'STRING' },
        },
        required: ['type', 'amount', 'categoryId', 'note'],
      },
    },
  },
  required: ['entries'],
};

app.post('/api/voice/parse', async (c) => {
  const apiKey = c.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return c.json({ error: 'AI parsing is not connected. Add GEMINI_API_KEY to the Worker secrets.' }, 503);
  }

  const body = (await c.req.json().catch(() => null)) as
    | {
        text?: unknown;
        audio?: unknown;
        mimeType?: unknown;
        categories?: { id?: unknown; name?: unknown; type?: unknown }[];
      }
    | null;
  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 4000) : '';
  const audio = typeof body?.audio === 'string' ? body.audio.trim() : '';
  if (audio.length > 14_000_000) return c.json({ error: 'The recording is too long. Keep it under 2 minutes.' }, 413);
  const AUDIO_MIMES = new Set([
    'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/wav', 'audio/mpeg',
    'audio/mp3', 'audio/aac', 'audio/x-aac', 'audio/flac', 'audio/pcm',
  ]);
  const audioMime = String(body?.mimeType ?? '').split(';')[0].trim().toLowerCase();
  if (audio && !AUDIO_MIMES.has(audioMime)) return c.json({ error: 'Unsupported audio format.' }, 400);
  if (!text && !audio) return c.json({ error: 'Speak or type something first.' }, 400);

  const categories = (Array.isArray(body?.categories) ? body.categories : [])
    .slice(0, 100)
    .map((cat) => ({
      id: String(cat?.id ?? '').slice(0, 80),
      name: String(cat?.name ?? '').trim().slice(0, 80),
      type: String(cat?.type ?? 'expense').slice(0, 20),
    }))
    .filter((cat) => cat.id && cat.name);
  if (!categories.length) return c.json({ error: 'No categories found.' }, 400);

  const model = encodeURIComponent((c.env.GEMINI_MODEL || 'gemini-3.5-flash').trim());
  const categoryLines = categories.map((cat) => `- id: ${cat.id} | name: ${cat.name} | type: ${cat.type}`).join('\n');

  const userText = `Categories:\n${categoryLines}\n\n${audio ? 'Spoken audio is attached. Transcribe it, then extract the entries.' : `Spoken text:\n${text}`}`;
  const parts = audio
    ? [{ inlineData: { mimeType: audioMime, data: audio } }, { text: userText }]
    : [{ text: userText }];

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: VOICE_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(audio ? 55_000 : 20_000),
    });
  } catch (err) {
    console.error('Gemini request failed', err);
    return c.json({ error: 'AI could not be reached. Try again.' }, 502);
  }

  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    console.error('Gemini error', res.status, data?.error?.message ?? '');
    return c.json({ error: 'AI could not read the sentence. Try again.' }, 502);
  }

  const rawText = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();
  let parsed: any = null;
  try {
    parsed = JSON.parse(rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    return c.json({ error: 'AI sent an answer in the wrong format. Try again.' }, 502);
  }

  const allowed = new Set(categories.map((cat) => cat.id));
  const entries = (Array.isArray(parsed?.entries) ? parsed.entries : [])
    .slice(0, 30)
    .map((entry: any) => {
      const type = entry?.type === 'income' ? 'income' : 'expense';
      const amount = Math.round(Number(entry?.amount) * 100) / 100;
      const fit = categories.filter((cat) => cat.type === type || cat.type === 'both');
      const categoryId = allowed.has(String(entry?.categoryId)) && fit.some((cat) => cat.id === String(entry?.categoryId))
        ? String(entry.categoryId)
        : fit[0]?.id ?? categories[0].id;
      return {
        type,
        amount,
        categoryId,
        note: String(entry?.note ?? '').trim().slice(0, 200),
      };
    })
    .filter((entry: { amount: number }) => Number.isFinite(entry.amount) && entry.amount > 0);

  const transcript = typeof parsed?.transcript === 'string' ? parsed.transcript.trim().slice(0, 4000) : '';
  if (!entries.length) return c.json({ error: 'No amount found in the sentence.', transcript }, 422);
  return c.json({ entries, transcript });
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));

app.onError((err, c) => {
  console.error('API error', err);
  return c.json({ error: 'Something went wrong on the server. Please try again.' }, 500);
});

export default app;
