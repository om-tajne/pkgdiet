# Claude Code Integration

PkgDiet integrates with [Claude Code](https://github.com/anthropics/claude-code) via an MCP server, native `PreToolUse` install hooks, advisory rules, or the bundled Claude Code plugin.

## 1. Scope and Supported Client Version
* **Scope:** User (Global), Project (Shared), or Managed Organization.
* **Tested Version:** Claude Code >= 0.2.29 (verify organization-managed capabilities for your specific enterprise tier).

## 2. Recommended Configuration

### Automatic Setup (Recommended)
Run `agent-setup` to configure the `PreToolUse` install guard (`.claude/settings.json` + `.claude/hooks/pkgdiet-install-guard.sh`), `CLAUDE.md`, and register the MCP server:

```bash
npx pkgdiet@2.0.2 agent-setup --agent claude-code
```

### Or Install as a Claude Code Plugin
Install directly from GitHub to load bundled MCP tools, slash commands (`/pkgdiet:check`, `/pkgdiet:audit`), skill definitions, and `PreToolUse` hooks:

```bash
/plugin install github:om-tajne/pkgdiet
```

### Manual MCP Registration
**For Project-scoped rollout (recommended for repositories):**
```bash
claude mcp add --scope project pkgdiet -- npx -y pkgdiet@2.0.2 mcp
```

**For User-scoped rollout (developer machine):**
```bash
claude mcp add --scope user pkgdiet -- npx -y pkgdiet@2.0.2 mcp
```

*Organization administrators should deploy the server using Anthropic's supported managed-MCP mechanism for their tier.*

## 3. Verification Command
Verify the tool is available to Claude:
```bash
claude mcp list
```

## 4. What PkgDiet Can and Cannot Enforce
* **Can:** Supply Claude Code with real-time dependency verdicts (`ALLOW`/`WARN`/`BLOCK`) and curated alternatives via MCP, and intercept `npm`/`pnpm`/`yarn`/`bun` install commands via the `PreToolUse` bash hook (exit code 2).
* **Cannot:** Prevent a developer from disabling hooks or running `npm install` manually outside Claude Code. True merge enforcement requires the PkgDiet GitHub Action in your CI pipeline (see [CI.md](../CI.md)).

## 5. Removal / Rollback Instructions
To remove PkgDiet from Claude Code:
1. Run `npx pkgdiet@2.0.2 agent-setup --agent claude-code --remove` (or `claude mcp remove pkgdiet --scope project`).
2. Alternatively, remove the `pkgdiet` entry from the relevant `claude.json` / `.claude/settings.json` file.
3. Restart the Claude Code session.
