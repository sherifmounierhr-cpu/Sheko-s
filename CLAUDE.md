# Everest Eco System

Read README.md first.

## Claude Code add-ons (2026-12-24)

- **Agent Skills** (`.claude/skills/`, from addyosmani/agent-skills): use `security-and-hardening` and `code-review-and-quality` before every merge, `spec-driven-development` / `planning-and-task-breakdown` before a new feature, `test-driven-development` for logic with branches.
- **Context7** (`.mcp.json`): before writing code against a library (Next.js, Neon, GSAP, Drizzle, etc.), look up the current docs through Context7 instead of relying on memory. Signs in once with OAuth the first time.
- **Strix skills** (`.claude/skills/*strix*`, `owasp-top-10-testing`, `*-security-testing`): the scanner itself runs only on the owner's PC (Docker running + an LLM API key in the environment, never in this repo), and only against this project's own sites or a local copy.
- **21st Magic MCP** (`.mcp.json` server `magic`): for internal dashboard UI only. Needs `TWENTY_FIRST_API_KEY` in the environment (key from 21st.dev, never committed).
