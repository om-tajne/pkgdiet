# Cursor Integration

## 1. Scope and Supported Client Version
* **Scope:** Project/Workspace.
* **Tested Version:** Cursor matching current standard `.cursor/mcp.json` specification.

## 2. Recommended Configuration

### Automatic Setup (Recommended)
```bash
npx pkgdiet@2.0.2 agent-setup --agent cursor
```
This configures `.cursor/mcp.json`, writes `.cursor/rules/pkgdiet.mdc` (`alwaysApply: true`), and updates `.cursorrules`.

### Manual Setup
Cursor reads `.cursor/mcp.json`. Create or update this file in the repository root:

```json
{
  "mcpServers": {
    "pkgdiet": {
      "command": "npx",
      "args": ["-y", "pkgdiet@2.0.2", "mcp"]
    }
  }
}
```

*(Optional) `.cursor/rules/pkgdiet.mdc` or `.cursorrules`: You can also add instructions telling Cursor to always use the PkgDiet MCP tools before adding a package.*

**Difference:** The MCP config exposes the tools; the rule files provide behavioral project guidance.

## 3. Verification Command
1. Open Cursor Settings > Features > MCP.
2. Verify `pkgdiet` appears in the server list with a green indicator.

## 4. What PkgDiet Can and Cannot Enforce
* **Can:** Expose policy checks to Cursor's Composer and Chat.
* **Cannot:** Guarantee Cursor will actually call the tool or obey the output. Neither `.cursor/mcp.json` nor rule files provide hard security enforcement. Use [CI.md](../CI.md) for hard merge enforcement.

## 5. Removal / Rollback Instructions
To remove PkgDiet from Cursor:
1. Run `npx pkgdiet@2.0.2 agent-setup --agent cursor --remove` (or delete the `pkgdiet` entry from `.cursor/mcp.json` and remove `.cursor/rules/pkgdiet.mdc`).
2. Remove any PkgDiet-specific instructions from `.cursorrules` (only if added manually).
3. Reload the Cursor window.
