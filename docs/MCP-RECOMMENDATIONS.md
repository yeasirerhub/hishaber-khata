# MCP server and skill recommendations for current projects

Based on the project audit (The Legal Arena Website and legal-arena-v2) and the
tool state on this machine. No server here is installed yet; install one only
after user approval, and prefer local stdio servers.

## Current stack that matters

React 19, Vite, TypeScript, Tailwind, shadcn/Radix, Hono on Cloudflare Workers,
Drizzle + Neon Postgres, Clerk, Cloudflare R2, Resend, Google Sheets API,
Turnstile, Vitest, Playwright. No remote MCP servers are configured now.

## Recommended MCP servers (ranked)

| Priority | Server | Why it fits | Risk / rule |
|---|---|---|---|
| 1 | **Playwright MCP** (official, local stdio) | The site has Playwright in its stack. Lets the agent open real pages, fill registration forms, and check desktop/mobile visually. Pairs with `playwright-cli` skill. | Runs a browser on local pages; allowlist localhost only. Ask before installing. |
| 2 | **Neon MCP / Postgres read-only DB** | Inspect schema, tables, publication flags, and form submissions without shelling into SQL. Helps verify "unpublished results never leak". | Use a read-only role/connection string. Never use a prod write connection. Do not put the DB URL in a prompt. |
| 3 | **Cloudflare MCP** (official) | Inspect Workers, R2 buckets, and deployment logs when the project reaches deploy time. | Keep write actions (deploy, delete) behind explicit approval. Local-first policy still applies. |
| 4 | **GitHub MCP** | Issues, PR review, repo checks for `OpenCode-Unlimited` and future remotes. | Scope token to the needed repo only. No push without approval. |
| 5 | **Filesystem MCP** (official) | Only if a client cannot read project files directly; otherwise redundant and adds risk. | Restrict to project roots. REA already covers reverse-engineering reads. |

Servers to skip now: remote hosted marketing/CRM servers (no need), browser
"computer-use" servers other than Playwright for this project, and anything that
requires a paid API key before the site is live.

## Recommended skills to add later (not in the roadmap list)

| Need | Skill / source | Why |
|---|---|---|
| Playwright test creation/debugging depth | `playwright-trace`, `playwright-component-testing` (already installed) | Already in `all-skills/`; add only when component testing starts. |
| Cloudflare Workers patterns | Add only if the user wants a Workers-specific skill after deploy planning | The project stack already uses Hono + Wrangler; current skills do not cover Wrangler config. |
| Database/Drizzle migrations | `migration` + `safe-refactor` (already installed) | Use for schema changes before adding a DB MCP server. |
| Accessibility checks | `web-design-guidelines` (already installed) | Covers WCAG checks the project requires. |
| Stripe/payments | Not recommended now | Payments are explicitly out of scope in the project AGENTS.md. |
| Security code review | `ponytail-audit` + `spec-kit/skills/code-review` (already installed) | Enough for pre-commit security review. |

## Productivity ideas for this setup

1. Keep REA for native/APK/archive work. Do not use it for Markdown skill files;
   it does not analyze docs.
2. Add Playwright MCP first if the user wants live browser automation beyond the
   `playwright-cli` skill.
3. Add Neon read-only MCP before testing results-publishing rules.
4. Keep the 12 agent profiles and route skills by task; this alone cuts context
   size vs loading all 109 skills.
5. Revisit MCP servers after the first deployment; Cloudflare MCP becomes useful
   only then.
