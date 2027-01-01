# Last Bell 9 · Engineering review

## What changed after checking 8.3

- Private letters were included in the member response for unrelated screens. Normal navigation now requests private letters only for My Desk. Roster detail is reduced on pages that do not use profiles. Recipients still receive published personal letters, and teachers can see their own drafts.
- A second teacher tab could overwrite a newer letter. The database now compares the version the teacher opened before it accepts a save or deletion. A conflict leaves the text in the editor for copying. The desk separates published letters from drafts and points to the next unwritten student.
- Message fetches used to count as reading. A read acknowledgement now depends on a focused, visible conversation near the latest message, with no active search or shield. This means the message was displayed, not proof it was understood. Loading history and searching do not acknowledge it. Search returns up to 100 recent matches from the selected conversation. New replies reference the original instead of storing a copied quotation.
- Chat voice notes now require preview and an explicit Send voice tap. Hiding the tab or covering the screen stops capture. A failed send can retry using the same request ID. Inbox lists omit message bodies. The screen cover includes open dialogs and pauses audio. It is a visual cover anyone can dismiss. Sign out on shared devices.
- Diary scrolling now uses a date and row cursor so a new post does not shift the next page. My contributions lists the author's own entries. Report or hide can hide an entry in the current tab. A report sends the title, reference and reporter identity to the committee inbox. It does not unpublish the post. The committee can review and remove content.
- Indexed chat and diary queries, smaller targets for new uploads, and less startup data on unrelated pages reduce unnecessary work. Existing media is retained at its original size. The screen still checks the class register and homepage about every seven seconds and a visible conversation about every four seconds.
- Admin Overview filters the latest 100 recorded committee events. On a new audit write, the log is trimmed to the newest 500 event IDs. This is operational history, not a permanent compliance archive. New album log entries omit titles. Older records may already contain details. The request timer shows the browser's log round trip. A slow Worker request over two seconds or a server error emits a random request reference, duration and status. The new diagnostic code excludes chat text, pass values and names. Log availability depends on deployment settings.

## Verification

Local Chromium sessions at 360, 768 and 1366 pixel widths used synthetic roles. Tests included profile sync, guest denial, teacher publication, screen cover, chat search, voice confirmation using simulated microphone input, diary filtering, reporting and Admin log refresh. Fifteen phone page views opened without horizontal overflow.

Run node tests/check.mjs from the extracted folder using Node 24 to repeat the backend checks. No production account or network connection is needed. The test uses an in-memory SQLite adapter and synthetic fixtures. It checks 53 overlapping desk requests, letter visibility for every role, conflicting saves, read acknowledgements, retries, recall, public review, backups and 206 diary entries. It does not reproduce Cloudflare routing, transaction rollback, live throughput, school Wi-Fi or hardware permissions.

## Remaining risks and recommendations

1. Keep QR cards private. A valid card is a sign-in credential until revoked or expired. The app restricts chats and letters by account. It does not provide end-to-end encryption. The database owner can access stored records.
2. Test classroom sign-in with real devices before farewell day. The shared in-memory login throttle does not coordinate across Worker instances. Keep an alternate access plan for lost cards.
3. The two bundled group photos remain public static files. Remove the files, references and cached copies if permissions change. Class-only portraits do not appear on the public homepage.
4. Large galleries and exports can still be expensive. Measure actual transfer sizes before moving media into a private object store. No external storage service or paid plan was added.
5. Old phone tabs may retain previously viewed data until refreshed. Reopen after deploying. The JSON content export is partial. Keep full database backups private and outside the repository.
