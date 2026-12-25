# Aurocode SDK Examples

Learn how to build with the Aurocode SDK through working examples, ordered from simple to complex.

## SDK Skill
If you use a coding agent (Claude Code, Codex, Aurocode, etc.), install the [Aurocode SDK skill](https://github.com/aurocode/sdk-skill) to give your agent context on the SDK's APIs and best practices to help you build with the Aurocode SDK.

```bash
npx skills add aurocode/sdk-skill
```

Prompt it to scaffold agents, create custom tools, wire up plugins, configure providers, and more.

## Getting started

All examples live in this directory. Each is a standalone project with its own `package.json` and README. To run any example:

```bash
cd apps/examples/<example-name>
bun install
bun run build:sdk
export AUROCODE_API_KEY="aurocode_..."
bun dev
```

Requires Node.js 22+.

## Examples

### Beginner

| Example | Description | Concepts |
|---------|-------------|----------|
| [quickstart](./quickstart) | Send one prompt, stream the response. ~15 lines of code. | `Agent`, `subscribe`, `run()` |
| [cli-agent](./cli-agent) | Interactive terminal chat with a shell tool. | `createTool`, multi-turn `run()`/`continue()`, streaming |
| [aurocode-core-cli-agent](./aurocode-core-cli-agent) | Interactive terminal chat powered by AurocodeCore. | `AurocodeCore.create()`, `aurocode.start()`, `aurocode.send()`, built-in tools, streaming |

### Intermediate

| Example | Description | Concepts |
|---------|-------------|----------|
| [code-review-bot](./code-review-bot) | AI code reviewer that reads git diffs and produces structured comments. | Multiple tools, `completesRun` lifecycle, `systemPrompt`, zod schemas |
| [multi-agent](./multi-agent) | Web app that fans out to three specialist agents in parallel, streams results via SSE, then synthesizes a unified answer. | Concurrent agents, `Promise.all`, per-agent `subscribe()`, SSE streaming, agent composition |

### Advanced

| Example | Description | Concepts |
|---------|-------------|----------|
| [desktop-app](./desktop-app) | Full Tauri + Next.js desktop app for running and inspecting chat sessions. | Sidecar runtime, websocket transport, session persistence |
| [menubar](./menubar) | macOS menu bar app with Tauri. | Native app integration, compact UI |
| [vscode](./vscode) | VS Code extension with chat panel. | Extension API, webview, workspace context |

## SDK packages

When building your own app, install the public SDK package:

```bash
npm add @aurocode/sdk
```

`@aurocode/sdk` re-exports everything from `@aurocode/core`. You only need `@aurocode/agents` or `@aurocode/llms` if you want lower-level control over the agent runtime or model gateway directly.

## Learn more

- [SDK package docs](../../sdk/packages/README.md)
- [Architecture guide](../../sdk/ARCHITECTURE.md)
- [Plugin examples](../../sdk/examples/plugins) - extend the Aurocode SDK and CLI with custom tools and event hooks
- [Hook examples](../../sdk/examples/hooks) - lifecycle hooks for logging, blocking, and injection for Aurocode SDK and CLI
