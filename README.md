# Last Bell · Class 10 I Yearbook (V8.2)

**Army Public School, L.B.S. Marg, Lucknow · Batch of 2026–27**

Cloudflare Worker + Cloudflare D1 (`class10i-db`) + static `public/` frontend. 100% backward-compatible with your existing D1 database, Admin password, and printed member QR passes.

## What's New in V8.2

### Name Fix
- **Automatic name update**: One-time idempotent D1 migration (`v8_2_rename_ayushman_tripathi`) updates `Ayushman Trivedi` or `Ayushman Triphati` → **`Ayushman Tripathi`** in `people.name` and `voices.byline` on first Admin visit.

### Performance, Batching & Resilience
- **Batched photo API (`images`)**: Teachers loads all 9 portraits in **1** API request (down from 9) and Memories loads all 6 scene photos in **1** API request (down from 6), with client-side caching.
- **Individual teacher photo fallback**: A failed teacher portrait falls back to initials with an independent **Retry photo** button instead of breaking the page.
- **Faster homepage sync**: Active-tab homepage version checks run every 12s and refresh immediately when closing the photo viewer.
- **API timeouts & auto-retry**: 15-second `AbortController` timeout on all `/api/vault` calls plus automatic retry on transient read/network errors.
- **Asset optimization**: `art.png` (2.9 MB) → `art.webp` (324 KB), `awes.jpg` resized to 10 KB, `.ttf` → `.woff2` with `font-display: swap`, per-page trimmed JS, and static-only service worker caching (`last-bell-v8.2`).

### Reliability & Bug Fixes
- **Paginated School Diary**: Loads 20 entries at a time with a **Load older memories** button and total counter (fixes the V7 `LIMIT 200` cutoff where older entries disappeared).
- **Post-publish diary editing**: Members (and Admin) can edit their own diary entries after publishing.
- **Auto-saved drafts & `beforeunload` guards**: Unsaved work in School Diary, Profile Editor, and Private Messages is preserved in `localStorage` and restored on reload.
- **Complete Admin JSON backup**: Clearly separates **Complete yearbook backup (JSON)** (includes diary, voices, class stories, nickname votes, recess picks, feedback, and audit log), **Light yearbook export (JSON)**, and **Raw Cloudflare D1 SQL backup** (`npx wrangler d1 export`).

### Login, Devices & Privacy
- **Optional QR invalidation on password change**: Members can check *"Also invalidate my old QR card (if lost or shared)"* when changing their password—immediately revoking any copied QR pass while keeping their new password active.
- **Signed-in devices manager**: View all active devices in **My Desk → Signed-in devices** with last-active time, per-device sign-out, and **Sign out everywhere**.
- **Visible lockout countdown**: Live ticking retry timer when password sign-in is paused (QR pass still works immediately).
- **Destination & `?to=` preservation**: Signing in from a deep link (such as `/inbox?to=t_1`) returns you to that exact conversation or page.
- **Privacy Shield**: Header shield toggle / `Alt+L` blurs private content on shared devices; EXIF metadata is stripped on upload; PBKDF2 uses 100k iterations on new `'v8:'` salts while keeping existing Admin logins working.

### Messaging, Admin & Mobile UX
- **WhatsApp-style private chat**: Incremental polling every 4s (`afterSeq`), **15-second voice notes**, unread badges and message previews, sent (`✓`) / read (`✓✓`) indicators, reply-to-message quotes, in-conversation search, decoupled send queue, and retryable failed messages.
- **Committee activity log**: Admin Overview displays the latest 20 committee actions.
- **Mobile bottom navigation bar**: Fixed 5-tab quick dock on phone screens (`<= 760px`).

## Deploy

```bash
npx wrangler deploy
```

No manual SQL migrations are needed; new lightweight tables (`bell_session_meta`, `bell_chat_reads`, `bell_chat_media`, `bell_audit`) are created automatically on first use.
