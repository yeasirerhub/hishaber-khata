# Hishaber Khata — Step-by-Step Setup Guide (for non-coders)

This guide connects three free services to the app:

- **Clerk** — user sign-in (email, Google).
- **Neon** — the database that stores your books and entries.
- **Cloudflare** — hosts the website and the small server (Worker).

You do **not** need to code. You only copy values from each website into files and commands shown below.

The app already works in **Preview mode** without any keys. In preview mode, data stays in your browser only. Connect the services when you want real accounts and cloud saving.

---

## Part 0 — Open the project folder and install files (do once)

1. Open the project folder in a terminal (Git Bash on Windows).
2. Run:

```bash
npm install
```

You need this only the first time, or after `package.json` changes.

3. Check the app runs in preview mode:

```bash
npm run dev
```

Open the address it prints, usually `http://127.0.0.1:5173`. Create a preview account with any email and a password of 4+ characters. Everything works and saves in this browser only.

Stop the server with `Ctrl+C` when you are done looking.

---

## Part 1 — Database with Neon (free)

1. Go to <https://neon.com> and sign up (Google sign-in is fine).
2. Click **New Project**.
   - Name: `ay-bay`
   - Region: pick the one near you (for Bangladesh, Singapore or Frankfurt is fine).
   - Postgres version: keep the default.
3. After the project opens, find the **Connection string** box on the dashboard.
4. Make sure the selector shows **Connection pooling** (or "Pooled connection") and **PostgreSQL** driver.
5. Copy the full string. It looks like:

   ```
   postgresql://neondb_owner:abc123...@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```

6. Keep this string secret. This is your `DATABASE_URL`.

You do **not** need to create tables. The app creates them by itself the first time it connects.

---

## Part 2 — Sign-in with Clerk (free)

1. Go to <https://clerk.com> and sign up.
2. Click **Create application**.
   - Name: `Hishaber Khata`
   - Choose sign-in options: turn on **Email** and, if you like, **Google**.
3. After creation, Clerk shows **API keys** (or go to **Configure → API keys**).
4. Copy these two values:

   - **Publishable key** — starts with `pk_test_` (or `pk_live_`). This one is safe for the browser. It becomes `VITE_CLERK_PUBLISHABLE_KEY`.
   - **Secret key** — starts with `sk_test_` (or `sk_live_`). Keep it secret. It becomes `CLERK_SECRET_KEY`.

5. In Clerk, open **Configure → Paths** (or Domains). Set:
   - Sign-in URL: `/login`
   - Sign-up URL: `/register`
   - After sign-in URL: `/`
   - After sign-up URL: `/`

6. When you later deploy, add your Cloudflare address to Clerk's allowed domains.

---

## Part 3 — Put the keys in local files

### 3.1 Frontend key (Clerk publishable key)

1. In the project folder, copy `.env.example` to a new file named `.env.local`.
2. Open `.env.local` in Notepad or any editor.
3. Paste the publishable key on its line:

   ```
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
   ```

### 3.2 Server secrets (local testing)

1. In the project folder, create a new file named `.dev.vars`.
2. Put these three lines inside:

   ```
   CLERK_SECRET_KEY=sk_test_your_secret_here
   DATABASE_URL=postgresql://your_neon_string_here
   APP_ORIGINS=http://127.0.0.1:5173
   ```

   `APP_ORIGINS` is a comma-separated list of addresses allowed to use the server. For local testing it is `http://127.0.0.1:5173`.

Never share these files. Do not commit them. `.gitignore` already keeps them out of Git.

---

## Part 4 — Run the full app locally

You need **two terminals** open in the project folder.

**Terminal 1 — the server (Worker):**

```bash
npm run worker:dev
```

It starts on `http://127.0.0.1:8787`. Leave it running.

**Terminal 2 — the website:**

```bash
npm run dev
```

Open `http://127.0.0.1:5173`. The website sends `/api` calls to the server.

**Test it:**

1. Open `http://127.0.0.1:8787/api/health` in a browser. You should see `"database":"ok"` and `"auth":"configured"`. If it says `not_configured`, a value in `.dev.vars` is missing or spelled wrong.
2. Open `http://127.0.0.1:5173`. Click **Continue with Email** and create an account with a real email. Clerk sends a code to your email.
3. After sign-in you should see the Home dashboard. Add a transaction and refresh the page. The entry stays, because it is saved in Neon now.

If sign-in shows an error about the domain, check Part 2 step 5 and that `APP_ORIGINS` matches the address in the browser exactly.

---

## Part 5 — Put it online with Cloudflare (free)

You need a Cloudflare account: <https://dash.cloudflare.com/sign-up>.

### 5.1 Log the computer in to Cloudflare

In a terminal in the project folder, run:

```bash
npx wrangler login
```

A browser window opens. Click **Allow**. Return to the terminal when it says you are logged in.

### 5.2 Add the server secrets to Cloudflare

Run these one at a time. Each command asks you to paste the value, then press Enter.

```bash
npx wrangler secret put CLERK_SECRET_KEY
npx wrangler secret put DATABASE_URL
npx wrangler secret put APP_ORIGINS
```

- For `CLERK_SECRET_KEY`: paste the Clerk **secret** key (`sk_test_...`).
- For `DATABASE_URL`: paste the Neon connection string.
- For `APP_ORIGINS`: you can wait until after the first deploy (step 5.3). Then run the command again and enter your new address, for example `https://ay-bay.your-name.workers.dev`.

### 5.3 Deploy

Run:

```bash
npm run deploy
```

This builds the website and uploads it to Cloudflare. At the end, Cloudflare prints a link like:

```
https://ay-bay.your-name.workers.dev
```

Open the link. It should show the Welcome screen.

### 5.4 Tell Clerk about the live address

1. In Clerk, open **Configure → Paths** (or Domains) and add the live address to allowed origins / domains.
2. In a terminal, run `npx wrangler secret put APP_ORIGINS` again and paste the live address, for example:

   ```
   https://ay-bay.your-name.workers.dev
   ```

3. Wait about one minute. Sign in on the live site and add a transaction.

If you use more than one address (preview and live), separate them with a comma and no spaces:

```
https://ay-bay.your-name.workers.dev,http://127.0.0.1:5173
```

### 5.5 Check the live server

Open `https://ay-bay.your-name.workers.dev/api/health`. It should show `"database":"ok"` and `"auth":"configured"`.

---

## Part 6 — Update the live site later

After any change in the code:

```bash
npm run deploy
```

That is all. Your data in Neon stays.

---

## Common problems

| Problem | What to check |
|---|---|
| Preview badge shows instead of Synced | `VITE_CLERK_PUBLISHABLE_KEY` is missing or wrong in `.env.local`. Restart `npm run dev` after changing it. |
| Sign-in page is blank or shows an error | Publishable and secret keys are from different Clerk applications, or the address is not allowed in Clerk. |
| "Database is not connected" | `DATABASE_URL` is missing in `.dev.vars` (local) or in Worker secrets (live). Run the `wrangler secret put` command again. |
| "Could not reach the database" | The Neon string is wrong or cut short. Copy it again with pooling turned on. |
| "Your session expired" | Refresh the page. If it continues, check that `CLERK_SECRET_KEY` is the secret key for the same Clerk app as the publishable key. |
| Live site loads, but sign-in fails | Add the live address in Clerk, and set `APP_ORIGINS` to the same live address. |
| Ports already in use | Close other terminals, or change the port. The website expects the server on `8787`. |

---

## What stays local (not in the cloud yet)

Some screens keep small preferences in the browser on purpose: family plan invites, the device list, and the local PIN lock. The PIN is a screen lock for one device. It is not a password. Account deletion works with a 30-day restore notice, but it does not yet erase cloud rows automatically.

Payments are not connected. Premium and ad credit change only the preview account or saved settings. No money is charged.
