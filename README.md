# Universal AI Assistant

A local-only chat app that talks to many AI models from one interface — with
tools: file uploads, web search/browse, a local RAG knowledge base, and MCP
connectors.

Everything runs on your machine. API keys and data never leave your computer
except the calls you make directly to your chosen AI provider.

## Features

- **One chat UI, many providers** — OpenAI, Anthropic, Google,
  [NVIDIA NIM](https://build.nvidia.com/),
  [OpenRouter](https://openrouter.ai/), or any
  OpenAI-compatible endpoint (Together, Groq, …). Keys are configured
  in-app and stored locally.
- **Streaming chat** with conversation history, markdown + code highlighting,
  and per-conversation model selection.
- **File attachments** — upload PDF, DOCX, text/markdown/code files; text is
  extracted locally and readable by the assistant.
- **Web tools** — `web_search` (DuckDuckGo, no API key) and `fetch_page`
  (fetches and reads a URL, with SSRF protection).
- **Local knowledge base** — uploaded files are chunked and embedded locally
  with [fastembed](https://github.com/qdrant-labs/fastembed-js)
  (`bge-small-en-v1.5`, no GPU required) and searched semantically via the
  `search_knowledge` tool.
- **MCP connectors** — add Model Context Protocol servers (stdio or HTTP);
  their tools are exposed to the model automatically as `mcp__<server>__<tool>`.
- **Animations** — the assistant creates 2D Canvas animations with Web Audio
  sound via the `create_animation` tool (freeform) or `create_animation_from_idea`
  (12 built-in scenes, no API key needed — also available from the **Animations**
  gallery via "generate from idea"). Animations are sandboxed (CSP iframe) and
  played inline in chat.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000, then:

1. **Settings → Provider API keys** — add a key for at least one provider
   (NVIDIA NIM, OpenRouter, … or a custom OpenAI-compatible endpoint).
2. Pick a model in the top bar and chat.
3. Attach files with the paperclip, or open **Knowledge** in the sidebar to
   manage the local knowledge base.
4. Add MCP servers under **Settings → MCP connectors**, e.g. the filesystem
   server: command `npx`, args (one per line):

   ```
   -y
   @modelcontextprotocol/server-filesystem
   C:/Users/you/Documents
   ```

### Production

```bash
npm run build
npm start
```

## Scripts

| Command             | Purpose                       |
| ------------------- | ----------------------------- |
| `npm run dev`       | Development server            |
| `npm run build`     | Production build              |
| `npm start`         | Serve the production build    |
| `npm run lint`      | ESLint                        |
| `npm run typecheck` | TypeScript, no emit           |
| `npm test`          | Unit tests (vitest)           |
| `npm run db:push`   | Push schema with drizzle-kit  |

Runtime migrations are applied automatically on server start.

## Data & privacy

All state lives in a local `data/` directory:

- `data/app.db` — SQLite (conversations, settings, MCP config, documents,
  embeddings)
- `data/uploads/` — uploaded files

Provider keys are stored in SQLite and only sent to their provider. Web search
uses DuckDuckGo's keyless HTML endpoint. Embeddings and RAG run fully locally.
Nothing is sent anywhere else.

## Architecture

- **Next.js 16** (App Router) + **React 19**, **Tailwind v4**, shadcn/ui
- **AI SDK v7** — `useChat` + streaming route handlers, tools, UIMessage
  persistence
- **Drizzle ORM** + `@libsql/client` (SQLite file)
- **fastembed** (ONNX Runtime) for local embeddings
- **@modelcontextprotocol/sdk** for MCP client transports

Key modules:

```
src/
  app/api/           chat, conversations, settings, models, files, knowledge, mcp
  lib/providers/     provider registry + live model discovery
  lib/tools/         built-in tools (web search, fetch, file reader)
  lib/rag/           chunking, embeddings, ingest, semantic search
  lib/mcp/           MCP client pool + tool bridging
  lib/files.ts       upload / text extraction
  components/chat/   sidebar, composer, message list, settings, knowledge UI
```

Tool loop: the chat route merges built-in tools with any enabled MCP tools and
runs `streamText` with `stopWhen: stepCountIs(10)`, so the model can chain
search → read → answer across providers.
