# Home Inventory PWA - Implementation Plan

## Context

**Problem:** Users need a mobile-first way to track household inventory items with barcode scanning, offline support, and intuitive gesture-based interactions.

**Solution:** A Progressive Web App built with Next.js 15, featuring:
- Camera-based barcode scanning with product lookup
- Swipe gestures for quick quantity adjustments and deletion
- Full offline support with IndexedDB persistence and background sync
- "Kinetic Minimalism" design system with dark mode support

**Engineering Standard:** NASA/JPL Power of Ten rules adapted for TypeScript/React - prioritizing reliability, bounded complexity, and strict type safety.

---

## Technical Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + CSS custom properties |
| Animation | Framer Motion |
| State | Zustand |
| Validation | Zod |
| Offline DB | idb (IndexedDB) |
| Barcode | @ericblade/quagga2 |
| Icons | Lucide React |
| PWA | next-pwa + Workbox |
| Testing | Vitest + React Testing Library |

---

## Directory Structure

```text
src/
|- app/
|  |- (app)/
|  |  |- layout.tsx           - Shell: BottomNav + offline banner
|  |  |- page.tsx             - Scanner screen
|  |  |- inventory/page.tsx   - Grid screen
|  |  |- item/[id]/page.tsx   - Detail screen
|  |  \- settings/page.tsx    - Settings screen
|  |- api/
|  |  \- barcode/route.ts     - Server-side metadata proxy
|  |- layout.tsx               - Root: theme provider, fonts
|  \- globals.css
|- components/
|  |- ui/                      - Design system primitives
|  |- scanner/                 - Scanner components
|  |- inventory/               - Inventory components
|  \- navigation/              - Navigation components
|- hooks/                      - Custom React hooks
|- stores/                     - Zustand stores
|- lib/                        - Utilities, DB, API client
|- schemas/                    - Zod schemas
\- types/                      - TypeScript types
```

---

## NASA Power of Ten Rules (Adapted for TypeScript/React)

| Rule | Requirement | Implementation |
|------|-------------|----------------|
| 1 | Simple Control Flow | Max nesting depth: 3 levels. Use guard clauses. No unbounded recursion. |
| 2 | Fixed Loop Bounds | Every loop has explicit termination. Array methods preferred. |
| 3 | No Unbounded Allocations | All collections capped by MAX_* constants. |
| 4 | Function Length | Max 60 lines per function body. Decompose large components. |
| 5 | Minimum Two Assertions | Validate inputs with Zod. Runtime precondition checks. |
| 6 | Smallest Possible Scope | const > let. No module-level mutables except stores. |
| 7 | Check Every Return Value | No ignored Promises. Typed error handling for all async. |
| 8 | Minimal Metaprogramming | Only cn/clsx utilities. No code that writes code. |
| 9 | Restrict Reference Complexity | Max 2 levels nested mutation. Immutable update patterns. |
| 10 | All Warnings Enabled | strict: true, ESLint recommended, CI blocks on errors. |

---

## Sprint 0 - Environment Setup (Day 1)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 0.1 | Initialize Next.js project | `npx create-next-app@latest . --typescript --tailwind --app --src-dir` completes, `npm run dev` starts |
| 0.2 | Install dependencies | `npm install framer-motion zustand zod idb @ericblade/quagga2 lucide-react next-pwa` |
| 0.3 | Install dev dependencies | `npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react` |
| 0.4 | Configure tsconfig.json | Enable `strict: true`, add path alias `@/*` -> `./src/*` |
| 0.5 | Configure ESLint | Add `@typescript-eslint/recommended` rules |
| 0.6 | Create design tokens in globals.css | All CSS custom properties defined (colors, typography, spacing, shadows) |
| 0.7 | Create `.env.example` and `.env.local` | Environment variables documented |
| 0.8 | Create `src/lib/constants.ts` | All MAX_* bounds defined |
| 0.9 | Initialize Git repository | Clean initial commit |

### Key Files to Create

**src/lib/constants.ts**
```typescript
export const MAX_ITEMS = 10_000;
export const MAX_ITEM_NAME_LENGTH = 120;
export const MAX_NOTES_LENGTH = 500;
export const MAX_QUANTITY = 9_999;
export const MAX_BARCODE_SCAN_QUEUE = 5;
export const SCAN_DEBOUNCE_MS = 150;
export const SWIPE_INCREMENT_THRESHOLD_PX = 60;
export const SWIPE_DECREMENT_THRESHOLD_PX = 120;
export const SWIPE_DELETE_THRESHOLD_PX = -80;
export const OFFLINE_SYNC_RETRY_MAX = 3;
export const API_TIMEOUT_MS = 8_000;
```

**src/lib/env.ts** (server-side only)
```typescript
import { z } from 'zod';

const schema = z.object({
  BARCODE_API_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

export const env = schema.parse({
  BARCODE_API_KEY: process.env.BARCODE_API_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
});
```

---

## Sprint 1 - Design System Primitives (Days 2-3)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 1.1 | Build `Button.tsx` | Variants: primary/secondary/ghost, sizes: sm/md/lg, loading/disabled states |
| 1.2 | Build `Input.tsx` | Label, placeholder, error with shake animation, helper text, disabled |
| 1.3 | Build `Card.tsx` | Surface with shadow, radius, padding variants |
| 1.4 | Build `Badge.tsx` | Pill shape, sm/md sizes, color variants |
| 1.5 | Build `BottomSheet.tsx` | Spring animation, backdrop, drag-to-dismiss |
| 1.6 | Build `BottomNav.tsx` | 3 items, active state, aria-current, safe area inset |
| 1.7 | Implement theme detection | prefers-color-scheme, localStorage persistence, data-theme attribute |
| 1.8 | Write component tests | Button and Input tests with Vitest |

### Design Tokens (globals.css)

```css
:root {
  /* Backgrounds */
  --bg-base: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-recessed: #F1F5F9;

  /* Borders */
  --border-subtle: #E2E8F0;

  /* Text */
  --text-primary: #0F172A;
  --text-secondary: #64748B;
  --text-disabled: #CBD5E1;

  /* Accent */
  --accent: #3B82F6;
  --accent-hover: #2563EB;

  /* Semantic */
  --success: #10B981;
  --error: #EF4444;
  --warning: #F59E0B;

  /* Shadows */
  --shadow-card: 0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04);
  --shadow-sheet: 0 -4px 32px rgba(0,0,0,0.08);

  /* Radii */
  --radius-card: 12px;
  --radius-input: 8px;
  --radius-pill: 24px;

  /* Transitions */
  --transition-snap: 150ms cubic-bezier(0.4, 0, 0.2, 1);
}

[data-theme="dark"] {
  --bg-base: #0F172A;
  --bg-surface: #1E293B;
  --bg-recessed: #0F172A;
  --border-subtle: #334155;
  --text-primary: #F8FAFC;
  --text-secondary: #94A3B8;
  --text-disabled: #475569;
}
```

### Typography Scale (Inter font)

| Name | Size | Weight | Tracking | Usage |
|------|------|--------|----------|-------|
| Display | 32px | 700 | -0.02em | Screen titles |
| Title | 24px | 600 | -0.01em | Section headers |
| Subtitle | 18px | 600 | normal | Card titles |
| Body | 15px | 400 | normal | Content |
| Caption | 13px | 400 | +0.01em | Metadata |
| Label | 11px | 500 | +0.04em | Badges, chips |

---

## Sprint 2 - Data Layer (Days 4-5)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 2.1 | Create Zod schemas for InventoryItem | `schemas/item.schema.ts` with validation |
| 2.2 | Create Zod schemas for API responses | `schemas/product.schema.ts` |
| 2.3 | Implement IndexedDB layer | `lib/db.ts` with dbGetAll, dbGet, dbPut, dbDelete |
| 2.4 | Implement inventoryStore | Zustand store with all CRUD actions |
| 2.5 | Implement uiStore | Scanner/sheet/filter state management |
| 2.6 | Implement barcode API route | `app/api/barcode/route.ts` with server-side key |
| 2.7 | Implement API client | `lib/api.ts` with typed fetchProductByBarcode |
| 2.8 | Implement useOffline hook | Online/offline detection, sync trigger |

### Key Types

```typescript
// types/index.ts
export interface InventoryItem {
  id: string;
  barcode?: string;
  name: string;
  brand?: string;
  category: string;
  room: string;
  quantity: number;
  imageUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductMetadata {
  barcode: string;
  name: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
}
```

### IndexedDB Schema

- **Database:** `home-inventory`
- **Version:** 1
- **Object store:** `items` (keyPath: `id`)
- **Indexes:** `category`, `room`, `updatedAt`

---

## Sprint 3 - Scanner Feature (Days 6-7)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 3.1 | Build `ScannerOverlay.tsx` | Corner brackets, scanning line animation, detected state |
| 3.2 | Implement `useBarcode.ts` | Quagga2 integration, debounce, duplicate prevention |
| 3.3 | Build `ScannerView.tsx` | Full-viewport camera, overlay composition, permission handling |
| 3.4 | Build `ScanResultSheet.tsx` | Product display, quantity stepper, room chips, manual entry fallback |
| 3.5 | Wire scanner page | End-to-end scan -> add flow |
| 3.6 | Handle all error states | Permission denied, camera unavailable, API failure |

### Scanner State Machine

```text
idle -> scanning -> detected -> adding -> idle
```

### Error Handling

| Error | UI Response |
|-------|-------------|
| Permission denied | Inline icon + text, link to manual entry |
| Camera unavailable | Graceful degradation to manual entry |
| API lookup failure | Sheet opens in manual mode |
| Timeout | Same as API failure |

---

## Sprint 4 - Inventory Grid + Gestures (Days 8-10)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 4.1 | Build `FilterBar.tsx` | Search input, category chips, sort dropdown |
| 4.2 | Build `ItemCard.tsx` | Image/icon, name, badges, metadata |
| 4.3 | Build `SwipeableItem.tsx` | Framer Motion drag, reveal surfaces, threshold actions |
| 4.4 | Add haptic feedback | navigator.vibrate at threshold crossings |
| 4.5 | Build `InventoryGrid.tsx` | 2-column grid, AnimatePresence, empty state |
| 4.6 | Implement item detail sheet | Inline editing, quantity stepper, notes |
| 4.7 | Add keyboard accessibility | ArrowRight/Left, Delete key support |
| 4.8 | Write SwipeableItem tests | Action trigger verification |

### Swipe Actions

| Gesture | Threshold | Action | Reveal Color |
|---------|-----------|--------|--------------|
| Swipe right (short) | 60px | Increment quantity | Green |
| Swipe right (long) | 120px | Decrement quantity | Blue |
| Swipe left | -80px | Delete (confirm) | Red |

### Grid Animation

- **Entry:** opacity 0->1, scale 0.96->1, y 8->0 @ 200ms
- **Exit:** opacity 1->0, scale 1->0.96 @ 150ms
- **Layout:** spring animation with layout prop

---

## Sprint 5 - PWA + Polish (Days 11-12)

### Tasks

| # | Task | Definition of Done |
|---|------|-------------------|
| 5.1 | Configure next-pwa | Service worker with caching strategies |
| 5.2 | Create manifest.json | Name, icons, display: standalone, colors |
| 5.3 | Generate PWA icons | 192x192, 512x512 maskable |
| 5.4 | Implement offline banner | Animated strip when offline |
| 5.5 | Implement background sync | Queue processing on reconnect |
| 5.6 | Run Lighthouse audit | Target: 90+ all categories |
| 5.7 | Accessibility audit | 44px touch targets, WCAG AA contrast, aria labels |
| 5.8 | Write README.md | Setup, env vars, architecture, contribution guide |

### Caching Strategies

| Route | Strategy |
|-------|----------|
| `/api/*` | NetworkFirst |
| Static assets | CacheFirst |
| Images | StaleWhileRevalidate |

### Lighthouse Targets

- Performance: >=90
- Accessibility: >=95
- Best Practices: >=95
- PWA: >=90

---

## Pre-Completion Checklist (Every Sprint)

- [ ] `npx tsc --noEmit` passes
- [ ] `npm run lint` passes
- [ ] `npm run test` passes
- [ ] No console.log in production code
- [ ] No hardcoded magic numbers (use constants)
- [ ] No TODO without issue number
- [ ] All async functions have error handling
- [ ] All API responses validated with Zod
- [ ] Dark mode renders correctly
- [ ] Mobile layout correct at 375px width
- [ ] All interactive elements keyboard accessible

---

## Verification Plan

### After Each Sprint

1. **Type check:** `npx tsc --noEmit`
2. **Lint:** `npm run lint`
3. **Test:** `npm run test`
4. **Visual:** Test in Chrome DevTools mobile view (375px)
5. **Theme:** Toggle between light/dark mode
6. **Accessibility:** Run axe DevTools extension

### Final Verification (Sprint 5)

1. Build production: `npm run build`
2. Serve locally: `npm run start`
3. Test offline: DevTools -> Network -> Offline
4. Run Lighthouse audit
5. Install PWA on mobile device
6. Test full user flow: scan -> add -> edit -> delete
7. Test sync: add item offline -> reconnect -> verify persistence

---

## Key Files Summary

| File | Purpose |
|------|---------|
| `src/lib/constants.ts` | All MAX_* bounds (Rule 3) |
| `src/lib/env.ts` | Server-side env validation |
| `src/lib/db.ts` | IndexedDB CRUD operations |
| `src/lib/api.ts` | Typed API client |
| `src/stores/inventoryStore.ts` | Inventory state + IndexedDB sync |
| `src/stores/uiStore.ts` | UI state management |
| `src/hooks/useBarcode.ts` | Quagga2 integration |
| `src/hooks/useOffline.ts` | Online/offline detection |
| `src/components/ui/*` | Design system primitives |
| `src/app/api/barcode/route.ts` | Server-side barcode lookup |

---

## Notes for Junior Developer

1. **Read the NASA Power of Ten rules** once before starting Sprint 0
2. **When in doubt about where code belongs:**
   - Network/database -> `lib/` or `hooks/`
   - Renders UI -> `components/`
   - Manages shared state -> `stores/`
   - Event handlers -> component that owns the UI element
3. **If any task takes more than one full day:** ask for help or break it into smaller pieces
4. **Test early and often:** run the checklist after completing each task, not just at sprint end
