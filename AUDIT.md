# V8.2 audit and V8.3 changes

The audit used the supplied ZIP, synthetic accounts, a local SQLite adapter and Chromium. Production Cloudflare logs and physical phones were outside the test. No credentials or live data were changed.

## What caused the frustration

- V8.2 already saves a student's own portrait directly. The old review queue and lack of refresh on a second browser made the change look pending. V8.3 hides empty legacy queues. The open class register checks for changes every seven seconds, on return and on closing a profile. It skips background tabs and open dialogs. A missed check can take longer. New portraits, removal and nicknames were tested across browsers. Guests were denied portrait access.
- In V8.2, opening Admin could clear member passwords and sessions if the old migration flag was missing. V8.3 removes that action. It cannot restore passwords previously erased.
- An edited public diary entry used to keep its published state. An edit now gets a new reference and returns to review. A stale approval cannot publish the new text. The twelve-entry limit was removed and same-request diary retries are deduplicated. Tested 206 entries.
- V8.2 kept private text drafts in persistent browser storage. New drafts are tab-scoped and cleared on sign-out or account switch. Existing drafts migrate as the corresponding editor is opened. Close or sign out on shared devices. Unopened older drafts can remain in browser storage. Save wanted drafts before clearing site data.
- The Admin export previously included private voice drafts, unapproved classmate stories, individual nickname votes and student-only lunch choices. Those are excluded in 8.3. Export failures fetching album frames no longer silently skip network errors. The JSON still contains confidential member data, feedback and diary metadata. It excludes diary media, private letters, chats and credentials.
- Chat refresh now reconciles removed messages among the latest 500 loaded rows. Voice and text retries reuse a delivery identifier. Voice metadata and audio commit together. Idle polls no longer write the same read position. Quoted text, screenshots and prior downloads can survive an unsend.
- A V8.2 login counted the challenge and login against a shared 40-request budget. A class on the same Wi-Fi could hit it after around 20 successful sign-ins. V8.3 counts only login requests against a 120-request, five-minute shared ceiling and keeps per-account password pauses. This in-memory ceiling is local to a running Worker instance.
- Bundled thumbnail files replace full images in the home strip and chapter tiles. The main campus cover is compressed. Most member pages combine startup and class data. The register groups visible portraits in sets of up to eight. Other devices check homepage revisions every seven seconds while active.

## Local measurements

Same 360 px Chromium harness, bundled content, one test portrait, service worker blocked. Decoded resource sizes are approximate. This is not a live latency benchmark.

| Page | V8.2 API calls | V8.3 API calls | V8.2 → V8.3 KiB |
| --- | ---: | ---: | ---: |
| Home | 1 | 1 | 1186 → 530 |
| My Desk | 6 | 5 | 376 → 378 |
| Our Class | 4 | 2 | 535 → 537 |
| Teachers | 4 | 3 | 674 → 677 |
| Memories | 4 | 3 | 929 → 931 |
| Conversation | 3 | 2 | 219 → 222 |

The main measured size reduction is on Home. Inner pages mostly save network round trips. All 15 tested page views fit the 360 px viewport. Tests did not cover every button or browser.

## Next priorities

1. Add “Who can see this?” beside every composer and a report or hide option for members. Keep personal edits immediate, public review explicit and friend suggestions subject to the featured student's decision.
2. Use private image storage with small responsive thumbnails and authenticated retrieval if the full class uploads media. Teacher and scene batches still carry full-size uploaded images. Large inline media, exports and slow uploads remain the main scaling risks.
3. Make a personal activity screen combining posts, letters and unread conversations, with direct links back to edit or withdraw. Currently, separate pages can need reopening to see updates. Chat and the register poll rather than using a live push connection.
4. Add cursor pagination for diary entries during concurrent uploads. Offset pagination may shift as new entries arrive. Make device activity timestamps more precise. Search in chat currently covers loaded history. Each student still has one editable class tribute per teacher.
5. Test the deployed site on school Wi-Fi and mobile data with consent. Check slow uploads, browser permission prompts, old cached versions and visibility between two accounts. Keep the sliding group photos public only while permission is current. Public files in public/ stay directly accessible even if removed from a slideshow. Remove withdrawn images at the file and cache level.
