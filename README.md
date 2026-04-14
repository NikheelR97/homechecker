# Homechecker

Homechecker is a local-first home inventory Progressive Web App built with `Next.js 16`, TypeScript, Tailwind CSS v4, Framer Motion, Zustand, Zod, IndexedDB, and `@ducanh2912/next-pwa`.

The product goal is simple: scan or manually add household items, keep working offline, and recover gracefully when barcode enrichment has to wait for connectivity.

## Stack

- `Next.js 16` App Router on `Vercel`
- `React 19` with strict TypeScript
- Tailwind CSS v4 with CSS design tokens in [src/app/globals.css](/d:/Development/homechecker/src/app/globals.css)
- `Framer Motion` for interaction and motion
- `Zustand` for shared client state
- `Zod` for all runtime validation
- `idb` for IndexedDB persistence
- `@ericblade/quagga2` for barcode scanning
- `@ducanh2912/next-pwa` for service worker generation and offline fallbacks
- `Vitest`, React Testing Library, Playwright, and axe-core for QA

## Local Setup

1. Install dependencies.
2. Copy `.env.example` to `.env.local`.
3. Fill in the required environment variables.
4. Start the development server.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

The server validates environment variables in [src/lib/env.ts](/d:/Development/homechecker/src/lib/env.ts).

| Variable | Required | Purpose |
| --- | --- | --- |
| `BARCODE_LOOKUP_API_KEY` | Yes | Server-side API key for the Barcode Lookup proxy route. |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app URL used by Next.js metadata and deployment configuration. |

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server with webpack. |
| `npm run build` | Create a production build and generate the PWA worker assets. |
| `npm run start` | Run the production server locally. |
| `npm run lint` | Run ESLint with the project guardrails. |
| `npm run typecheck` | Run `tsc --noEmit`. |
| `npm run test` | Run the Vitest suite once. |
| `npm run test:coverage` | Run Vitest with coverage reporting. |
| `npm run test:e2e` | Run Playwright end-to-end coverage. |
| `npm run verify` | Run typecheck, lint, coverage, Playwright, and production build. |
| `npm run lighthouse:desktop` | Run a desktop Lighthouse audit against a running local production server. |

## Architecture

```text
src/
|- app/
|  |- (app)/              # Scanner, inventory, settings shell
|  |- api/barcode/        # Server-side Barcode Lookup proxy
|  |- ~offline/           # Offline document fallback
|- components/
|  |- app/                # Offline/sync status UI
|  |- inventory/          # Grid, swipe, detail editing
|  |- navigation/         # Bottom navigation shell
|  |- scanner/            # Camera, overlay, result sheet
|  |- settings/           # Theme and PWA guidance panels
|  |- ui/                 # Reusable design-system primitives
|- hooks/                 # Scanner, theme, offline, sync hooks
|- lib/                   # Constants, env, db, API, enrichment helpers
|- schemas/               # Zod contracts
|- stores/                # Zustand state
|- types/                 # Shared public types
```

## Offline Model

- IndexedDB is the source of truth for inventory items and barcode cache entries.
- Inventory create, update, increment, decrement, and delete flows work without network access.
- Offline retry does not mean cloud item sync in v1.
- Deferred retry only applies to barcode metadata enrichment for items saved while lookup was unavailable.
- Reconnect processing is bounded and sequential so it stays predictable and testable.

## QA Workflow

Before merging any change:

1. Run `npm run verify`.
2. Run a local production server with `npm run build` and `npm run start -- --hostname 127.0.0.1`.
3. Run `npm run lighthouse:desktop`.
4. Review Playwright and axe coverage for the scanner, settings, inventory, and offline fallback flows.

The latest tracked QA snapshot lives in [docs/qa-report.md](/d:/Development/homechecker/docs/qa-report.md).

## Adding a New Room Category

When you add a room category, update all three layers together:

1. Add the new value to `ROOM_VALUES` in [src/types/index.ts](/d:/Development/homechecker/src/types/index.ts).
2. Update the item schema in [src/schemas/item.schema.ts](/d:/Development/homechecker/src/schemas/item.schema.ts) if the enum is duplicated there.
3. Update the room selectors or copy in scanner and inventory UI components that surface the new choice.
4. Add or update tests that cover selection and persistence of the new room.

## Deployment Notes

- Production hosting target is `Vercel`.
- The PWA worker is generated during `npm run build`.
- The barcode API key stays server-side behind `/api/barcode`.
- Remote product images are currently allowlisted for `images.barcodelookup.com`.

## Canonical Planning Docs

- [codex.md](/d:/Development/homechecker/codex.md) is the canonical Codex-facing implementation plan.
- [CLAUDE.md](/d:/Development/homechecker/CLAUDE.md) is preserved as supporting project context.
