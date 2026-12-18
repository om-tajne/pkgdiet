# PkgDiet Documentation

Central index for PkgDiet architecture, policy configuration, MCP server setup, CI enforcement, and AI agent integrations.

## Core Reference
- [Architecture Overview](OVERVIEW.md) — High-level v2.0.2 system design and data flow
- [Technical Architecture](architecture.md) — Monorepo layout, scoring model, and module map
- [Policy Reference](POLICY.md) — `.pkgdietrc.json` schema, thresholds, and environment overlays
- [MCP Guide](MCP.md) — MCP tools, schemas, rate limits, and privacy behavior
- [CI Guide](CI.md) — Reusable GitHub Action (`action.yml`), CLI CI gate, and exit codes
- [Threat Model](THREAT-MODEL.md) — Security invariants, threat vectors, and data flow matrix

## Rollout & Governance
- [Onboarding Guide](ONBOARDING.md) — Step-by-step rollout from local policy to branch protection
- [Enterprise Adoption](ENTERPRISE-ADOPTION.md) — Organization deployment checklist and pilot criteria
- [Agent Compatibility Matrix](agent-support.md) — Enforcement levels across supported AI clients
- [Integrations Overview](INTEGRATIONS.md) — MCP, CI, lockfile, and Docker execution reference
- [Release Notes (v2.0.2)](RELEASE_NOTES_v2.md) — v2 highlights and upgrade guidance

## Tool & Agent Integrations
- [Antigravity](integrations/antigravity.md)
- [Claude Code](integrations/claude-code.md)
- [Cline](integrations/cline.md)
- [Codex CLI](integrations/codex-cli.md)
- [Crush](integrations/crush.md)
- [Cursor](integrations/cursor.md)
- [DeepSeek Harness](integrations/deepseek-harness.md)
- [Gemini CLI](integrations/gemini-cli.md)
- [GitHub Copilot](integrations/github-copilot.md)
- [OpenCode](integrations/opencode.md)
- [OpenHands](integrations/openhands.md)
- [Pi Agent Harness](integrations/pi.md)
- [Qwen Code](integrations/qwen-code.md)
- [Vibe Kanban](integrations/vibe-kanban.md)
- [Azure DevOps](integrations/azure-devops.md)
- [AWS CodeBuild MCP (Design)](integrations/aws-codebuild-mcp.md)

## Legal & Contributor Docs
- [Legal & Privacy Notice](legal/LEGAL.md)
- [Third-Party Notices](legal/THIRD_PARTY_NOTICES.md)
- [Changelog](CHANGELOG.md)
- [Security Policy](../.github/SECURITY.md)
- [Contributing Guide](../.github/CONTRIBUTING.md)
- [Code of Conduct](../.github/CODE_OF_CONDUCT.md)
- [Interface Style Guide](STYLE_GUIDE.md)
- [AI Platform Integration Proposal](VENDOR-PACKET.md)
