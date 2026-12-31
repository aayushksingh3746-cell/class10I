# Last Bell 7 · Class 10 I · APS Lucknow

## Before going live

This upgrade uses the existing Worker, D1 tables, admin credentials and cards. The first authenticated Admin or editor visit automatically clears personal passwords, failed password counters and sessions for the 44 students and nine teachers. It records the date in bell_migrations so later visits preserve newly chosen passwords. Leave this table in place. Admin credentials, card records, photos, stories, letters and homepage settings stay in place.

A valid QR now grants account access by itself, even after a password change. Verify who holds the cards before rollout. Replace missing, copied or shared cards via Admin → People & QR. Keep pass files, Activate.json and backups out of GitHub and public storage. Keep the same domain printed on the cards.

1. Back up the existing private repository and D1 database before deploying. Check the Worker still uses DB bound to class10i-db.
2. Extract the ZIP. Replace worker.js and merge the complete public/ folder at the repository root in one commit. Preserve the current wrangler.jsonc if customized, including routes and database binding. Do not upload a nested ZIP.
3. Wait for the connected Cloudflare Worker deployment to succeed (npx wrangler deploy). No new database, SQL script or bulk card activation is required.
4. Check /api/health and open /admin with your existing administrator account. Look for “Member passwords reset once” in Overview and verify the roster. A rollback of the code alone will not restore old passwords.
5. Verify one consenting member’s QR, sign out, then test their printed credentials in a private window. Check microphone and camera permissions on a phone.

## Using a card

Scan and tap Continue on every visit. On a laptop, use /login with the full name or ID and individual printed password, or upload the QR image. A new personal password is optional in My Desk. It replaces the typed starter password. A valid QR still works during a typed-password lockout. Sign out on shared devices.

## Who sees each post

- My Desk lets students change their own nickname and profile photo directly. Classmates’ nickname and story suggestions still go to the featured student for a decision.
- Record and preview a voice note or write a story. Class posts go straight to signed-in members. Public submissions still go through review. Check the audience before sharing.
- A Class thank-you goes into the teacher’s class memory book. A Private message goes to the teacher’s inbox and supports replies. Neither waits for admin approval. Old pending items retain their previous status.
- Private chats are restricted to the two participants in the app. They are not end-to-end encrypted. Database operators can access stored records. Avoid sharing sensitive details. Keep the two public group photos only with permission.

## Home and music

- A homepage in another tab of the same browser refreshes when notified. Other visible devices check the revision every 30 seconds or on return to the page. Open dialogs postpone refresh. A fresh page load fetches the latest state. QR tools load on demand.
- Homepage state uses config IDs 2, 10–12 and 601. One previous version per slide is kept in 611–613. Retain these rows when migrating. Use Admin → Homepage → Undo last photo change to roll back one step.
- The AWES song button plays public/awes.mp3 only on click. This is a browser-compatible conversion of videoplayback.m4a from the provided files. The source was undecodable from about 02:39 to 02:50. The usable portions were joined with a short crossfade. Replace public/awes.mp3 with a complete authorised recording if available.

## Publish a slide
Open /admin?tab=home. Select a thumbnail and choose a photo. Select Everyone on the homepage for public sharing or Signed-in members only for a restricted upload. Confirm permission. Click Publish photo & changes or Save for members. Wait for Saved and verified. The last changed slide opens first. To publish a previously saved restricted photo, select its thumbnail, change visibility, confirm permission and publish. To revert to an original, select Restore original. On the live homepage check the result in a signed-out private window.

## Explore the edition
- Use the expand icon beside the cover controls or open a photo in Memories. Swipe, use the arrow keys or tap the buttons. Escape closes the viewer.
- Students can open My Desk → My yearbook page → Preview & print → Save as PDF. The keepsake includes their portrait, saved profile and approved stories. Private teacher letters and pending contributions stay out. Check the preview before saving and keep the PDF private.
- Teachers get a warning before closing a changed letter. Choose Save letter to keep a draft or publish it. No drafts are stored in local browser storage.
- The photographic chapter covers, banners and scene fallbacks use the existing local images credited in public/photos.txt. Illustrative photographs do not depict the actual events. The previously supplied school and group photos remain in place. Custom D1 images take priority.

## Activate cards only if not already activated
Use the same domain as on the private cards. Open Admin → People & QR → Activate printed cards and choose Activate.json locally. Check every name and ID. Deselect anyone whose pass should remain unchanged. Previously personalised accounts and mismatched names are skipped. Activation cancels selected old QR passes and sessions. One pack can activate each card only once. Take note of the activated IDs before closing. Distribute only the matching individual card to its owner.
If a name differs, issue a new pass from People & QR for that person. For a lost card, verify the person first. Revoke or replace their card. Reset forgotten password also clears the personal password. Print a new pass immediately. Anyone with a fresh card can open that person's account until they set a password. Never share the entire pack, PDF or repository with classmates.


## Testing

Tested locally in Chromium against a SQLite-backed Worker adapter with simulated accounts and microphone input. Covered repeat QR access, a one-time password reset, the member posting flows, private message permissions and layouts at 360, 768 and 1366 pixels. Live Cloudflare data and physical phones were not used.
