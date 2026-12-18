# OpenAI Codex CLI Integration

PkgDiet integrates with [OpenAI Codex](https://github.com/openai/codex) via a native `PreToolUse` Node.js install guard, MCP server configuration, and `AGENTS.md` / `.codex/skills` instructions.

## 1. Scope and Supported Client Version
* **Scope:** Project (hooks & `AGENTS.md`) or Global (User-level MCP).
* **Tested Version:** Requires Codex client supporting `PreToolUse` hooks and/or MCP `mcp_servers` TOML configuration. *Configuration paths and commands can vary by release.*

## 2. Recommended Configuration

### Automatic Setup (PreToolUse Hook — Recommended)
Configure Codex's `PreToolUse` install guard (`.codex/hooks.json` + `.codex/hooks/pkgdiet-install-guard.mjs`):

```bash
npx pkgdiet@2.0.2 agent-setup --agent codex
```

### Manual MCP Registration
Run the following command to add PkgDiet to your Codex configuration:

```bash
codex mcp add pkgdiet -- npx -y pkgdiet@2.0.2 mcp
```

Alternatively, manually edit your `~/.codex/config.toml` (or equivalent location):
```toml
[mcp_servers.pkgdiet]
command = "npx"
args = ["-y", "pkgdiet@2.0.2", "mcp"]
```
*Enterprise Note: Ensure `npx` is in the system PATH. Pin to `@2.0.2` for predictable rollouts.*

### Optional Project Skill
To add a dedicated Codex skill file at `.codex/skills/pkgdiet/SKILL.md`:

```markdown
---
name: pkgdiet-dependency-guardrail
description: Prevents Codex from installing deprecated or unhealthy npm packages by enforcing pre-install checks.
---

# Dependency Management Policy

You have access to the `pkgdiet` MCP server. Whenever you are about to suggest or run an `npm install`, `yarn add`, or `pnpm add` command, you MUST follow these rules:

1. **Pre-Check:** Call the `check_dependency` tool on every package you intend to install.
2. **Handle ALLOW:** If the verdict is ALLOW, you may proceed with the installation.
3. **Handle BLOCK:** If the verdict is BLOCK, you MUST NOT install the package. Call the `suggest_alternative` tool to find a modern replacement, and ask the user for permission to install the replacement instead.
4. **Handle WARN:** If the verdict is WARN, inform the user of the health score/size impact and ask if they still want to proceed.
```

## 3. Verification Command
Verify the MCP server is registered:
```bash
codex mcp list
codex mcp get pkgdiet
```

## 4. What PkgDiet Can and Cannot Enforce
* **Can:** Intercept unpinned, bare, or policy-failing package install commands via the `.codex/hooks/pkgdiet-install-guard.mjs` `PreToolUse` hook, and provide health scores and alternatives via MCP tools.
* **Cannot:** Guarantee enforcement if hooks are disabled or bypassed outside Codex. CI is required for tamper-resistant merge enforcement (see [CI.md](../CI.md)).

## 5. Removal / Rollback Instructions
To remove PkgDiet from Codex:
1. Run `npx pkgdiet@2.0.2 agent-setup --agent codex --remove` (removes `.codex/hooks/` guard).
2. Run `codex mcp remove pkgdiet` OR remove the `[mcp_servers.pkgdiet]` block from your `config.toml`.
3. Reload your Codex client.
