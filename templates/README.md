# PkgDiet Templates

Reusable starter files for repository policies, CI workflows, and AI agent configuration.

| Directory | Contents | Purpose |
|---|---|---|
| [`policies/`](policies/) | `pkgdietrc-default.json`, `enterprise-pkgdiet-policy.json` | Starter `.pkgdietrc.json` configurations for standard and strict enterprise rollouts |
| [`github-actions/`](github-actions/) | `pkgdiet.yml`, `quickstart.yml`, `org-pkgdiet-workflow.yml` | Pull request dependency-policy workflows for GitHub Actions |
| [`agents/`](agents/) | `mcp-stdio.json`, `pkgdiet.agent-rules.md` | Canonical stdio MCP config block and reusable AI agent rules |

For automated setup, run `npx pkgdiet@2.0.2 init` or `npx pkgdiet@2.0.2 agent-setup --detect`.
