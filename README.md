# Last Bell 8 · Class 10 I · APS Lucknow

## What’s new in V8 (100% compatible with V7 D1 & QR cards)

- **Critical fixes**:
  - Fixed Cloudflare Workers `PBKDF2` crash on password change (`100,000` iterations for new/updated passwords while keeping `600,000`-iteration backward compatibility for existing Admin credentials).
  - Fixed strict `Content-Type` rejection (`application/json; charset=utf-8`), omitted `Content-Length` size-limit bypass, teacher ID-to-rubric mapping, Teachers page crash on partial portrait errors, `voiceEditor` retry button overwrite, word-boundary wrapping on quote PNG exports, mobile audio MIME detection, and teacher letter modal unsaved-publish guard.
- **Performance & lag fixes**:
  - Converted `art.png` (2.91 MB → 324 KB `art.webp`), resized `awes.jpg` (107 KB → 10 KB), converted `.ttf` fonts to `.woff2` with `font-display: swap`, and added progressive JPEG optimization.
  - Replaced global `Cache-Control: no-cache` with proper static asset caching in `public/_headers` (HTML and `sw.js` remain `no-cache`), added `?v=8` cache-busting, trimmed redundant per-page scripts, and re-enabled browser Back-Forward Cache (bfcache).
  - Added client-side in-memory image/frame caching, debounced search inputs, fixed `IntersectionObserver` and `ImageBitmap` memory leaks, cached `CREATE TABLE IF NOT EXISTS` DDL checks per Worker isolate, parallelized backup downloads, and upgraded QR scanning to use hardware `BarcodeDetector` when available.
- **Privacy & security enhancements**:
  - Eliminated unauthenticated account/roll-number enumeration on `op: 'challenge'` (returns deterministic dummy salts and avoids DB writes for unknown IDs) and added per-IP sign-in throttling.
  - Fixed starter-password brute-force lockout so failed starter-password attempts increment `diary_locks.tries` and trigger the 10-minute cooldown.
  - Added `Strict-Transport-Security`, `Permissions-Policy`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Referrer-Policy`, and `X-Robots-Tag` across both static assets and `/api/*`.
  - Added **Privacy Shield** (header shield button or `Alt+L`) to blur private letters and chats on shared devices, plus a **Privacy & Account** summary in My Desk.
  - Upgraded `sw.js` (caches only public static fonts/icons, never `/api/*` or member data) and added 192×192 and 512×512 PNG PWA icons.

## Deploying V8 over V7

1. Back up your existing repository and D1 database (`npx wrangler d1 export class10i-db --remote --output=../class10i-backup.sql`).
2. Replace `worker.js` and the entire `public/` folder in one commit (remove old `public/art.png`, `public/0.ttf`, `public/1.ttf`, `public/2.ttf` if merging manually). Preserve your `wrangler.jsonc` bindings.
3. Deploy with `npx wrangler deploy`. No SQL migration or card re-issuance is required.
4. Check `/api/health` (should return `{"ready":true,"version":8}`) and verify `/admin` with your existing Admin account.
