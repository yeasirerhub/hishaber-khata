# Skill system workspace

- `AGENTS.md` — routing rules: which skill triggers for which work, 12 agent
  profiles, model assignment, token and security rules. Read this first.
- `agent.md` — shortcut that points to `AGENTS.md`.
- `agents/` — 12 agent profile files.
- `all-skills/` — 109 skills in one folder + spec-kit templates + `SOURCES.md`.
- `docs/SECURITY-AUDIT.md` — audit of skills, MCP configs, and the Legal Arena projects.
- `docs/MCP-RECOMMENDATIONS.md` — MCP servers and extra skills worth adding.
- `docs/RESEARCH-NOTES.md` — official docs and model notes (18 Dec 2026).
- `docs/SETUP-GUIDE.md` — step-by-step guide to connect Clerk, Neon and Cloudflare (written for non-coders).

Quick start: open a project, point your agent at this `AGENTS.md`, and state the
task. The agent announces `Route: <profile> | skills: <...> | model: <...>`,
loads only those `SKILL.md` files from `all-skills/`, and follows the phase gates.
