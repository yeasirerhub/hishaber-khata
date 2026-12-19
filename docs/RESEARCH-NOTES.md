# Research notes (checked 2026-12-18)

## Workflow and docs

- AGENTS.md is an open Markdown format with no mandatory schema. Put always-on
  rules in the root file, keep it short, use nested files only for real
  differences, and state routing guidance so agents read fewer docs
  (https://agents.md/ , https://developers.openai.com/codex/guides/agents-md).
- Codex reads global `~/.codex/AGENTS.md`, then root-to-cwd `AGENTS.md`; the
  closest file wins. Claude Code reads `CLAUDE.md` first and `AGENTS.md` only
  when no `CLAUDE.md` exists; a small `CLAUDE.md` can simply import `AGENTS.md`
  (https://code.claude.com/docs/en/memory).
- Agent Skills format: one folder per skill with `SKILL.md`; required frontmatter
  `name` and `description` (max 64 / 1024 chars). Optional `license`,
  `compatibility`, `metadata`, `allowed-tools`. Descriptions drive auto-invocation
  (https://agentskills.io/specification , https://code.claude.com/docs/en/skills).
- Skills can load references/scripts on demand, so keep `SKILL.md` short and open
  `references/` only when a step needs it.
- Subagents and profiles: Claude Code `model` aliases are `sonnet`, `opus`,
  `haiku`, `fable`, or full IDs; precedence is per-invocation → agent definition
  → `CLAUDE_CODE_SUBAGENT_MODEL` → main model
  (https://code.claude.com/docs/en/sub-agents).
- Model selection guidance from Anthropic: most work starts with Opus 5.5;
  Sonnet 5.5 for well-scoped tasks; Haiku 5.5 for low latency/price; Fable 5.2
  for the hardest long sessions
  (https://platform.claude.com/docs/en/about-claude/models/choosing-a-model).
- Security: treat a skill like installing software, review bundled scripts for
  network calls and hidden instructions, pin content, keep execution least
  privilege (OWASP AI Agent Security Cheat Sheet, MCP security best practices at
  https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices).

## Models (December 2026 snapshots)

From independent leaderboards and vendor pages read on 18 Dec 2026:

| Model | Vendor | Price in/out per 1M | Best for |
|---|---|---|---|
| GPT-6.3 Astra | OpenAI | $8 / $40 | Top coding score (88.7 BenchLeader), migrations, long agent runs, frontend |
| Claude Fable 5.2 | Anthropic | $8 / $40 | Hardest open-ended work, long-horizon migrations |
| Claude Opus 5.5 | Anthropic | $4 / $20 | Daily driver: strong agentic coding, architecture, review, security |
| Claude Sonnet 5.5 | Anthropic | ~$4 blended | Well-scoped coding, writing, QA, routine review |
| Claude Haiku 5.5 | Anthropic | cheap | Mechanical edits, summaries, fast checks |
| Gemini 4 Neon | Google | $3 / $15 | Large context, high-volume coding, audits, design references |
| Gemini 4 Carbon | Google | $4 / $20 | Alternative mid tier |
| GPT-6.2 Sol | OpenAI | $2 / $10 | Cheap code and text work |
| DeepSeek V4.1 Flash | DeepSeek | $0.15 / $0.60 off-peak | Very cheap mechanical work; MIT weights |
| Kimi K3.1 Pro | Moonshot | open weights | Strong open model alternative |

Sources:
- https://benchleader.com/best/llm-for-coding (18 Dec 2026 snapshot)
- https://metarix.io/best-ai-for-coding (coding agent index, 17 Dec 2026)
- https://www.anthropic.com/claude-fable-and-mythos-5-2 (model guidance)
- https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- https://bugger.in/blog/best-llm-for-coding-2026 (pricing table, 17 Dec 2026)

Prices and rankings change often. Re-check before changing model routing.
