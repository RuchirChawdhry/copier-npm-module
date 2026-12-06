# Repository-local dev-mcp

Standalone private development package; no central service, database or global installation required. The initial server exposes project_context, task_list and public_api over stdio. It has no arbitrary shell or code-writing tool. The full persistent index and compatibility contract are later milestones.

Run npm install in this directory, then npm test or node server.mjs. Use the root .mcp.json in compatible clients (launch relative to the repository root); for other clients configure the absolute path to server.mjs. Stdout is reserved for MCP messages.

## Removal and central migration

Set local_dev_mcp to false in the Copier answers before updating from a version of the template that supports that option. Remove this entire directory, remove the mcp include and mcp:init call from the root Taskfile, and remove or replace the dev-mcp entry in .mcp.json. No library source, package.json or release configuration needs to change. The central server may require different tool schemas; verify compatibility before switching clients.
