# Third-party skills in this folder

Added 2026-12-21 as project skills for Claude Code. All three are MIT licensed; each folder keeps its LICENSE.

| Skill | Source | Commit | What was left out |
|---|---|---|---|
| ui-ux-pro-max | github.com/nextlevelbuilder/ui-ux-pro-max-skill (.claude/skills/ui-ux-pro-max) | 379cf5c | Nothing. Its scripts are local Python that search the bundled CSV data, run only when Claude calls them. |
| hallmark | github.com/Nutlope/hallmark (skills/hallmark) | 04977e1 | scripts/ (edit-time hook installer, image generation, browser capture and lint) and agents/. SKILL.md and references/ only. |
| superpowers (brainstorming, writing-plans, test-driven-development, systematic-debugging, ...) | github.com/obra/superpowers (skills/) | 522986d | Each skill's scripts/ folder (brainstorming visual server, subagent workspace helpers) and the plugin's SessionStart hook. |

## Added 2026-12-24
- addyosmani/agent-skills (MIT): engineering skills (security, review, spec, plan, test, ship).
- usestrix/strix skills (Apache-2.0): how to run Strix security scans. Strix itself runs on your own PC (Docker + an LLM API key), only against your own sites.
