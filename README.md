# Aurocode

Aurocode is an open-source AI coding agent: it plans, writes, edits, and runs code in your editor, checks its work, and asks before anything risky.

## Features

- **Editor native**: full coding agent inside VS Code (and a CLI + SDK for everything else)
- **Real work, not snippets**: reads the codebase, edits files, runs tests, fixes what breaks
- **Human checkpoints**: diffs before every change, approval before commands
- **Model agnostic**: OpenAI, Anthropic, Gemini, Ollama, and any OpenAI-compatible endpoint
- **MCP extensible**: connect your own tools, databases, and services

## Install

```bash
git clone https://github.com/aurotrone/aurocode.git
cd aurocode
bun install
bun run compile   # builds the VS Code extension and CLI
```

CLI and SDK usage lives in `sdk/`.

## Docs

Docs sources live in `docs/`.

## License

Apache-2.0. See [LICENSE](./LICENSE).
