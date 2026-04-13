# Homechecker v1 Implementation Plan

## Summary

- Start from the empty `D:\Development\homechecker` folder and scaffold a fresh `src/` Next.js application.
- Target `Next.js 16` on `Vercel`; as of April 13, 2026, `16.x` is Active LTS and `15.x` has been in Maintenance LTS since October 21, 2025.
- Use current App Router conventions: `eslint.config.mjs`, `next.config.mjs`, `src/app/manifest.ts`, and `@ducanh2912/next-pwa`.
- Build v1 as a local-first PWA: IndexedDB is the source of truth, there is no auth and no cloud item sync in v1.
- Standardize on `Barcode Lookup` via a server Route Handler proxy using `BARCODE_LOOKUP_API_KEY`; validate every upstream response with Zod before use.
- Treat offline retry as deferred barcode enrichment only. Items always save locally first; reconnect only retries metadata lookup for items saved while the lookup was unavailable.
- Follow the NASA/JPL Power of Ten rules in their TypeScript and React adapted form; read the dedicated compliance section before Sprint 0 work begins.
- `codex.md` is the Codex-facing canonical implementation plan. `CLAUDE.md` remains unchanged as historical context.

## NASA/JPL Power of Ten Compliance

This project follows the adapted NASA/JPL Power of Ten rules as non-negotiable engineering constraints. Every sprint, pull request, code review, and QA check should treat these rules as build requirements, not style suggestions.

| Rule | Requirement | Enforcement In This Project |
|------|-------------|-----------------------------|
| 1 | Simple control flow | No direct or indirect recursion. Prefer guard clauses. Keep maximum nesting depth at `3`. Use explicit state machines for scanner and gesture flows. Enforce with ESLint `max-depth` and review. |
| 2 | Fixed loop bounds | No unbounded `while` loops. Every retry, queue, scan suppression window, and collection traversal must use named limits such as `OFFLINE_SYNC_RETRY_MAX`, `MAX_BARCODE_SCAN_QUEUE`, and `MAX_ITEMS`. |
| 3 | No unbounded allocations | All user-controlled collections and string lengths are capped in `src/lib/constants.ts`. Reject oversize payloads with Zod before they enter stores, hooks, or persistence. |
| 4 | Function length | No function body exceeds `60` logical lines. If a component grows too large, split behavior into hooks and split JSX into smaller components such as `ItemEditor`, `ScannerOverlay`, and primitives. |
| 5 | Minimum two assertions per function | Use TypeScript strict types as the first assertion layer and runtime assertions or Zod validation as the second. Validate route inputs, form payloads, store writes, and every external API response. |
| 6 | Smallest possible scope | Default to `const`. Keep variables close to use. Allow module-level mutable state only inside intentional Zustand stores. Keep component state local unless there is a proven sharing need. |
| 7 | Check every return value | No ignored Promises. Enforce `@typescript-eslint/no-floating-promises`. Every `fetch` handles network errors, non-2xx responses, and invalid JSON separately. Any fire-and-forget async call must include a reason comment. |
| 8 | Minimal metaprogramming | Use straightforward React, TypeScript, Tailwind, and small helper generics only when they remove real duplication. Do not introduce code generation, macro-style abstractions, or clever indirection. |
| 9 | Restrict reference complexity | Avoid deep mutation and deep optional chaining. Prefer immutable updates, extracted intermediate variables, and flattened normalized data structures. Do not exceed two levels of nested object mutation. |
| 10 | Compile with all warnings enabled | Keep `strict: true`, ESLint, Vitest, Playwright, and `next build` green at all times. CI blocks merge on type, lint, unit, integration, E2E, or build failures. |

### Rule Application Checklist

- Read this section before Sprint 0 and review it again before each new subsystem.
- When a task feels harder than expected, simplify the design instead of bending the rules.
- If a proposed solution violates a rule, redesign it before implementation.
- If a bug fix introduces complexity, add tests first and then refactor toward the simpler bounded version.

## Public Interfaces and Types

- `InventoryItem`
  - Shape: `{ id, barcode, name, brand, appCategory, sourceCategoryRaw, room, quantity, notes, imageUrl, source, barcodeLookupStatus, createdAt, updatedAt }`
  - `source` is `'scan' | 'manual'`
  - `barcodeLookupStatus` is `'resolved' | 'pending' | 'not-found' | 'manual'`
  - `id` uses `crypto.randomUUID()`
  - `createdAt` and `updatedAt` are ISO strings
- `ProductMetadata`
  - Shape: `{ barcode, title, brand, categoryRaw, imageUrl, manufacturer, source: 'barcodelookup' }`
- `GET /api/barcode?code=`
  - Returns `{ ok: true, product }` on success
  - Returns `{ ok: false, error: { code, message } }` on failure
  - Allowed error codes: `'NOT_FOUND' | 'RATE_LIMIT' | 'TIMEOUT' | 'NETWORK' | 'INVALID_RESPONSE' | 'CONFIGURATION'`
- `fetchProductByBarcode(code: string)`
  - Returns `Promise<ProductMetadata | null>`
  - Returns `null` only for `NOT_FOUND`
  - Throws typed errors for all other failures
- Fixed `room` values
  - `kitchen`, `bedroom`, `bathroom`, `living-room`, `office`, `other`
- Fixed app category values
  - `electronics`, `appliances`, `furniture`, `kitchen`, `bathroom`, `office`, `decor`, `tools`, `storage`, `other`
- IndexedDB stores
  - `items`
  - `barcodeCache`
- Queue model
  - Keep `pendingEnrichmentIds: string[]` in Zustand
  - Rebuild the queue on hydrate from items where `barcodeLookupStatus === 'pending'`

## QA Principles and Safety Gates

- No direct or indirect recursion in app code, hooks, stores, utilities, render helpers, or tests.
- If recursion appears necessary, stop and redesign with an iterative, bounded approach using a named limit constant.
- No task is done until it has automated coverage for a happy path, one failure path, and one boundary case.
- Every bug fix starts by reproducing the bug with a failing automated test before the fix is written.
- Every async flow must test loading, success, timeout or error, and cleanup behavior.
- Every new data-transforming function must assert inputs and include tests for invalid input.
- Every `MAX_*` constant must have at least one explicit boundary test.
- Before coding, write acceptance criteria and failure modes for the task.
- During coding, run targeted tests for every touched module before moving on.
- Before merge, run `npm run verify`, Playwright E2E, and `next build`.
- After any regression, add a permanent regression test in the narrowest useful layer.

### Static Guardrails

- Enforce `strict: true` TypeScript from Sprint 0.
- Configure ESLint with:
  - `max-depth: 3`
  - a complexity cap
  - `@typescript-eslint/no-floating-promises`
  - rules discouraging unbounded loop patterns
- Add CI gates for:
  - `typecheck`
  - `lint`
  - `vitest`
  - `playwright`
  - `next build`
- Add coverage thresholds:
  - Global minimum `85%` for lines, functions, branches, and statements
  - `90%+` target for `lib/`, `stores/`, `schemas/`, and scanner/offline hooks

### Junior PR Checklist

- No recursion introduced
- No ignored Promise or unchecked async path
- No uncapped collection growth
- Tests added for success, failure, and boundary behavior
- Manual accessibility and mobile check completed

## Sprint Plan

### Sprint 0 - Scaffold and Guardrails

- Scaffold the app with `create-next-app`, Tailwind v4, App Router, `src/`, `@/*`, `npm`, `git init`, `main`, and a first clean commit.
- Add `globals.css` tokens, Inter font, root/server layout, client app shell layout, theme bootstrapping, and a placeholder `BottomNav`.
- Create `src/lib/constants.ts`, `src/lib/assert.ts`, `src/lib/env.ts`, `vitest.config.mts`, `playwright.config.ts`, `eslint.config.mjs`, and `npm run verify`.
- Install and configure `Vitest`, React Testing Library, and `Playwright`.
- Add coverage reporting and thresholds.
- Add CI to run `typecheck`, `lint`, `test -- --run`, `playwright test`, and `next build` on every PR.
- Add lint and complexity rules that enforce Power of Ten constraints from day one.
- Definition of done:
  - the blank shell runs locally
  - preview deploys on Vercel
  - `npm run verify` passes

### Sprint 1 - Kinetic Minimalist Design System

- Build `Button`, `Input`, `Card`, `Badge`, `BottomSheet`, and `BottomNav` with the supplied tokens, 4px spacing, Framer Motion transitions, keyboard states, and dark-mode parity.
- Keep components thin: view logic stays in components, behavior lives in hooks, and no JSX block exceeds 60 lines without extraction.
- Add a client-side `ThemeProvider` and `useTheme` that respect OS preference, persist override, and update `data-theme` on `<html>`.
- Require component tests for every primitive.
- Require accessibility assertions for focus, labels, disabled state, keyboard behavior, and sheet dismissal behavior.
- Definition of done:
  - feature screens can be composed only from the primitives
  - all primitive component tests pass

### Sprint 2 - Data Layer and Provider Proxy

- Define Zod schemas for `InventoryItem`, create and update inputs, Barcode Lookup raw responses, and normalized `ProductMetadata`.
- Implement `src/lib/db.ts` with `items` and `barcodeCache` stores, indexes on `appCategory`, `room`, `updatedAt`, and `barcodeLookupStatus`, plus a 30-day TTL on cached barcode metadata.
- Build `inventoryStore` and `uiStore`; add `hydrate`, `addItem`, `updateItem`, `deleteItem`, `incrementQuantity`, `decrementQuantity`, `queueEnrichment`, and filtered selector helpers.
- Implement `/api/barcode` with timeout handling, status mapping, Zod validation, and normalization.
- Implement `fetchProductByBarcode(code)` to check `barcodeCache` first, then network, then cache normalized results.
- Require schema validation tests, IndexedDB CRUD tests, store action tests, and API normalization tests.
- Add explicit boundary tests for `MAX_ITEMS`, `MAX_ITEM_NAME_LENGTH`, `MAX_QUANTITY`, and timeout caps.
- Definition of done:
  - local CRUD survives refresh
  - a real barcode request returns the typed normalized contract
  - all boundary and data-layer tests pass

### Sprint 3 - Scanner Flow

- Build `ScannerOverlay`, `useBarcode`, and `ScannerView` as client-only pieces with a simple scanner state enum.
- Debounce detections, suppress duplicates in a short bounded window, and pause detection while the result sheet is open.
- Handle permission denied, unavailable camera, timeout, rate limit, and 404 without alerts.
- Build `ScanResultSheet` with resolved-product mode and manual-entry mode.
- Saving a network-failed scan creates a valid local item immediately and marks it `barcodeLookupStatus: 'pending'`.
- Saving a 404 or manual item marks it `'not-found'` or `'manual'`.
- Require tests for duplicate scan suppression, camera permission denial, API 404, timeout, and manual fallback.
- Require scanner state-machine tests that prove there is no looping behavior and no repeated detection leak.
- Definition of done:
  - scan -> lookup -> review -> add works end to end
  - manual entry works with no camera access

### Sprint 4 - Inventory Management and Detail Reuse

- Build `FilterBar`, `InventoryGrid`, `ItemCard`, and `SwipeableItem` with the specified motion language, keyboard equivalents, optional haptics, and accessible live announcements.
- Reuse one `ItemEditor` component in both the inventory bottom sheet and the `/item/[id]` page so edit UX is identical in-sheet and on deep link refresh.
- Make `/item/[id]` a thin route that hydrates from IndexedDB on the client, shows a loading shell during hydrate, and shows an explicit not-found state if the item is still missing after hydration.
- Keep swipe behavior bounded and deterministic: one action per release, no repeated threshold firing while held, and snap-back below threshold.
- Require tests for swipe threshold behavior, one-action-per-release, keyboard alternatives, edit persistence, and accidental double increment/decrement/delete regressions.
- Definition of done:
  - filters, swipe actions, keyboard alternatives, and item editing all persist correctly through refresh

### Sprint 5 - PWA, Deferred Enrichment, and Launch

- Configure `@ducanh2912/next-pwa` in `next.config.mjs`.
- Use `src/app/manifest.ts` and `src/app/~offline/page.tsx`.
- Apply caching strategies:
  - `CacheFirst` for `_next/static` and app icons
  - `NetworkFirst` for `/api/barcode` with a short timeout
  - `StaleWhileRevalidate` for remote thumbnails
- Add offline banner and reconnect processing.
- Retry `pendingEnrichmentIds` sequentially with `OFFLINE_SYNC_RETRY_MAX`.
- Fill only missing metadata fields on enrichment retry and never overwrite user-edited `name`, `notes`, `room`, or `quantity`.
- Generate install icons, finish the Settings screen, and add a manual `Retry enrichment` action for pending items.
- Require Playwright end-to-end coverage for:
  - manual add flow
  - known barcode lookup flow
  - edit item flow
  - swipe action flow
  - offline add then reconnect enrichment flow
- Require Lighthouse, axe, and production build verification before sign-off.
- Definition of done:
  - the app installs
  - local inventory use works offline
  - reconnect enrichment works
  - production deploy succeeds on Vercel

## Test Plan

### Unit Tests

- Schema parsing
- Constants boundary checks
- Normalizers
- Store actions
- Helper functions

### Component Tests

- UI primitives
- Scanner states
- Result sheet modes
- Inventory interactions
- Offline banner

### Integration Tests

- Scan -> sheet -> add item
- Edit -> persist -> reload
- Offline save -> reconnect enrichment

### End-to-End Tests with Playwright

- First-run bootstrap
- Manual entry without camera
- Barcode success path with mocked API
- Barcode not found path
- Inventory update and delete path

### Regression Policy

- Every production or QA-found bug gets a reproducing automated test before the fix is merged.

## Assumptions and Defaults

- `codex.md` is the Codex-facing canonical implementation plan; `CLAUDE.md` stays unchanged as historical context.
- Strong QA means adding `Playwright` in addition to `Vitest` and React Testing Library.
- Anti-recursion protection is enforced through explicit plan rules, lint complexity limits, CI gates, and PR checklist review rather than a custom recursion-detection linter.
- There is no auth, no cloud item sync, no multi-user collaboration, no receipt OCR, and no photo upload in v1.
- `Barcode Lookup` is the only provider in v1 and uses `BARCODE_LOOKUP_API_KEY`.
- `NEXT_PUBLIC_APP_URL` remains available for metadata and deployment configuration.
- Node `20.x` is the baseline, so prefer `next.config.mjs` over `next.config.ts`.
- Tailwind v4 remains CSS-first: tokens live in `globals.css`, and extra Tailwind config is added only if a real gap appears.
- No other documentation files need updating in this step.

## References

- Next.js support policy: https://nextjs.org/support-policy
- Next.js manifest guide: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest
- Next.js Vitest guide: https://nextjs.org/docs/app/guides/testing/vitest
- `@ducanh2912/next-pwa` docs: https://ducanh-next-pwa.vercel.app/docs
- Barcode Lookup API docs: https://www.barcodelookup.com/api-documentation
