# Release QA Snapshot

Generated on `2026-04-14`.

## Verify

`npm run verify` passed successfully:

- TypeScript typecheck
- ESLint
- Vitest coverage
- Playwright end-to-end tests
- Production build

Coverage at the time of this snapshot:

- Statements: `90.81%`
- Branches: `85.62%`
- Functions: `88.32%`
- Lines: `91.42%`

## Playwright and axe

The end-to-end suite now covers:

- scanner shell smoke
- manual entry save -> inventory persistence
- settings offline banner behavior
- offline document fallback route
- serious/critical axe checks for scanner, settings, and offline fallback pages

## Lighthouse

Desktop Lighthouse artifacts live in [docs/lighthouse/homechecker-desktop.report.html](/d:/Development/homechecker/docs/lighthouse/homechecker-desktop.report.html) and [docs/lighthouse/homechecker-desktop.report.json](/d:/Development/homechecker/docs/lighthouse/homechecker-desktop.report.json).

Scores from the generated report:

- Performance: `100`
- Accessibility: `95`
- Best Practices: `100`
- SEO: `100`

## PWA Note

Current Lighthouse versions no longer expose a standalone `PWA` category. For this project, installability and offline behavior are validated through:

- successful `next-pwa` production build output with `public/sw.js`
- generated manifest and maskable icons
- the offline fallback route at `/~offline`
- Playwright coverage for offline UI behavior
