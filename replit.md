# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2)

## Artifacts

### Fantasy Chat (`artifacts/fantasy-chat`)
- Expo React Native mobile app for iPhone
- Fantasy AI roleplay chat with 5 unique characters:
  - Elara Nightwhisper (elven sorceress)
  - Kael Stormborn (battle warrior)
  - Seraphina Dawn (fallen angel)
  - Riven the Shadow (rogue thief)
  - Lyra Moonweaver (oracle)
- Streaming AI responses via SSE (Server-Sent Events)
- Conversation persistence via PostgreSQL + AsyncStorage
- Dark fantasy theme (deep purple palette)

### API Server (`artifacts/api-server`)
- Express 5 backend
- Routes: `/api/characters`, `/api/openai/conversations`, `/api/openai/conversations/:id/messages`
- OpenAI integration with streaming chat completions

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## DB Schema

- `conversations`: id, title, character_id, created_at
- `messages`: id, conversation_id, role, content, created_at

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
