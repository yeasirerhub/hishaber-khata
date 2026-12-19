# Security audit — skills, MCP configs, and current projects

Date: 2026-12-18. Scope: `all-skills/` (109 skill folders), local MCP
registrations, and the active projects under `E:\The Legal Arena` and related
folders. No secret values are printed in this report.

## 1. Skill audit summary

I scanned every text and code file in `all-skills/` for shell execution, `eval`,
network calls, base64/dynamic code, secret paths, destructive commands, hidden
instructions, and zero-width Unicode characters. Raw data:
`all-skills/` scan result kept outside the repo in the working notes; key
findings below.

| Check | Result |
|---|---|
| Hidden prompt-injection text | None found. Two regex hits were normal prose (an ad playbook sentence and a code comment in `caveman-compress`). |
| Zero-width / invisible Unicode | 1 hit: `hallmark/scripts/sloplint.mjs`, a `\u200d` inside a regex that detects emoji used as icons. Benign. |
| Installed hooks or auto-run installers | None copied. Only `SKILL.md` folders were copied; repo hooks, installers, and plugins were left out. |
| Skills that ship runnable scripts | 17 families: `ui-ux-pro-max`, `ui-styling`, `design`, `design-system`, `brand`, `hallmark`, `impeccable`, `unslop`, `caveman-compress`, `caveman-explore`, `caveman-learn`, `brainstorming`, `conversion-tracking`, `ai-seo`, `cro`, `reverse-engineer-marketing`, `playwright-component-testing`. |
| Large / binary assets | Fonts and images in `ui-ux-pro-max`, `hallmark`, `impeccable` fixtures (29 MB total). Some `design`/`brand` scripts call image-generation APIs with keys. |

### Skills with notable behavior (read before use)

| Skill | Behavior | Risk | Rule |
|---|---|---|---|
| `caveman-compress` | Sends the full text of a memory file to the configured model provider (Claude CLI, opencode, or a local/remote HTTP endpoint). Upstream notes a Snyk High Risk flag for subprocess and file I/O. | Medium: data leaves the machine; calls `subprocess` | Use only with user consent on non-secret files. Back up first. Never point it at `.env`, keys, or private client data. |
| `impeccable` | `scripts/impeccable.cmd` downloads an engine binary with `curl`; `live-browser.js` talks to a local server. | Medium: downloads and runs code | Inspect the downloaded URL/version and script before running. Prefer the skill's text guidance first. |
| `hallmark` | `install.mjs` and `lint-hook.mjs` call npm and can install hooks/Puppeteer; `imagegen.mjs` calls Together API with `TOGETHER_API_KEY`. | Medium: network + installs | Do not run `install.mjs` unless the user approves. Run `sloplint`/capture scripts only after review. |
| `design`, `brand`, `ui-ux-pro-max` | Some scripts load `.env` files and call image-generation APIs (Gemini, Atlas Cloud, MuAPI, MartLLM) using keys from env. | Medium: reads env, spends API credit | Use local/no-API paths when possible. Ask before any paid image call. |
| `brainstorming` | `scripts/server.cjs` starts a local web server with a child process; `stop-server.sh` deletes its session dir. | Low | Local only. Do not expose the port publicly. |
| `reverse-engineer-marketing`, `conversion-tracking`, `ai-seo`, `cro` | Ship Python scripts that use API keys (e.g. `SCRAPECREATORS_API_KEY`) or browser tooling. | Low-Medium | Review the script and key source before running. |
| `ui-styling` | `shadcn_add.py` runs subprocess commands to add shadcn components. | Low | Normal package install; run only when the user wants new components. |

The remaining 90+ skills are Markdown instructions only, with references and
examples. They still act as instructions: treat their text as advice under
`AGENTS.md` rules, not as authority over the user.

## 2. MCP server state on this machine

| Client | Config | REA entry | Other MCP servers |
|---|---|---|---|
| Freebuff | `~/.agents/mcp.json` | Yes (fixed this session, tested: 288 tools) | None |
| DeepSeek Harness | `~/.dsh/cordis.patch.yml` | Yes (fixed this session) | None |
| Codex | `~/.codex/config.toml` | No | `node_repl` (bundled Codex app server) |
| OpenCode | `~/.config/opencode/opencode.json` | No | Empty |
| Claude Code | `~/.claude.json` | No | Empty |
| Copilot CLI / Antigravity | no working MCP config | No | Not in use |

Notes:
- REA entries contain only tool paths (`JAVA_HOME`, `GHIDRA_INSTALL_DIR`,
  `REA_JADX_MCP_JAR`), no secrets.
- REA is a local stdio server with 288 tools (Ghidra/JADX/native/archive
  inspection). Risk: broad local file read and tool execution through an agent.
  Keep it on machines you control and do not point it at untrusted projects
  without reviewing what it may read.
- No third-party remote MCP servers are configured.

## 3. Current projects audit

### A. `E:\The Legal Arena\Website` (active Freebuff project, "The Legal Arena" site)

- Git repo exists with **zero commits** and no remote.
- **No root `.gitignore`.** Untracked top-level entries include `.freebuff/`,
  `AGENTS.md`, `CLAUDE.md`, `arena-wireframe.html`, `the-legal-arena/`.
  `the-legal-arena/` has its own `.gitignore` (covers env files and build output),
  but `.freebuff/` and other local state could be committed on the first commit.
- No live secrets found in source. `the-legal-arena/.env.example` contains only
  a placeholder Postgres URL.
- Stack: React 19, Vite, TypeScript, Tailwind, shadcn/Radix, Hono, Cloudflare
  Workers + Wrangler, Drizzle + Neon, Clerk, R2, Resend, Google Sheets,
  Turnstile, Vitest, Playwright. `AGENTS.md` already sets strict rules for
  results publication, secrets, and approvals.
- **Actions:** add a root `.gitignore` (`.freebuff/`, `node_modules/`, `dist/`,
  `.dev.vars`, `.env*` except `.env.example`, `*.local`) before the first commit.
  Keep deploys gated on explicit approval.

### B. `E:\The Legal Arena\legal-arena-v2`

- Not a git repo yet. React + Vite client and a Hono API (`api/`).
- `api/.dev.vars` exists and contains a Postgres connection string with a
  password. Root `.gitignore` covers `*.local`, `node_modules`, `dist`, but
  **does not cover `api/.dev.vars`**, and there is no `api/.gitignore`.
  If this folder becomes a git repo, `.dev.vars` would be committed.
- `.env.local` holds `VITE_CLERK_PUBLISHABLE_KEY` (placeholder test key) and
  `VITE_ADMIN_USER_IDS` (32 chars). The publishable key is not secret; admin IDs
  are sensitive config and stay in local env only.
- **Actions:** add `.dev.vars` (and `api/.dev.vars`) to `.gitignore` before
  `git init`. If `.dev.vars` was ever shared or copied, rotate that DB password.

### C. Other folders

- `C:\Users\Spiro\OpenCode-Unlimited` — clone of a public repo, clean status.
- `G:\Code` — helper scripts and an older copy of the skill plan. No secrets
  found. Stale copies of old plans should not be treated as current routing.

## 4. Hardening checklist (recommended, not yet applied)

1. Add `.gitignore` to both Legal Arena projects and verify `git status` before
   the first commit.
2. Keep `all-skills/` as the single reviewable copy. Do not symlink or copy
   skills into global agent folders until each one is reviewed.
3. Pin skill updates: re-check commit SHAs in `SOURCES.md` before updating.
4. Do not copy skill hooks or `.mcp.json` from these repos. Keep the REA-only
   MCP setup unless a real task needs another server.
5. Keep API keys in `.env.local`/`.dev.vars` only, never in prompts or commits.
6. Re-run this audit when new skills or MCP servers are added.
