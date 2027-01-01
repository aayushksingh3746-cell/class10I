# Last Bell 8.3 · Class 10 I

This is an upgrade of your supplied 8.2 project for the existing Cloudflare Worker and class10i-db. Keep the original ZIP for reference. Your existing admin, student and teacher accounts remain in D1. This package contains no private admission cards or production database export.

## Deploy from GitHub

1. Save the current repository commit and take a private D1 backup. The Admin JSON content export cannot restore the database. If using Wrangler with the correct Cloudflare account, run this from the project directory and keep the SQL outside the repo.

   ```sh
   npx wrangler d1 export class10i-db --remote --output=../class10i-before-83.sql
   ```

   Check the backup before deployment. Treat it as confidential. See [Cloudflare's D1 export and restore guide](https://developers.cloudflare.com/d1/best-practices/import-export-data/).
2. Extract this ZIP. Commit worker.js and the entire public folder together at the same level as wrangler.jsonc. Preserve any custom routes, Worker name and the existing DB binding. Skip the documentation files if preferred. Never commit activation files, cards, SQL or passwords.
3. Wait for the connected Worker deployment. The existing deploy command is npx wrangler deploy. Use the domain printed on the cards. This package requires the Worker and existing tables. GitHub Pages alone cannot run the backend.
4. Visit /api/health and check version 8.3 and ready true. Close old tabs and reopen the homepage. Open /admin with your existing login. Verify the V8.3 label and roster. Opening Admin does not reset passwords. The name correction from 8.2 is retained.
5. Use two consenting accounts and a signed-out browser to check a profile photo change. Leave Our Class visible on the second account. Also test a remove, a public submission, a private message and microphone permissions on a real phone.

## Everyday use

My Desk → tap your portrait → choose a photo → crop → Use this photo. Signed-in students, teachers and the committee can see it. Remove it from the same panel. The public homepage is a separate destination. Only publish group photographs that everyone pictured has agreed to share.

My Desk → Edit profile saves your own nickname and text directly. Your classmates' suggestions about you stay under your control. Classroom posts go to members. For public diary entries, both the first publication and edited versions require review. The previous public version disappears while the edit awaits review.

Use Admin → People & QR to replace lost passes. A working QR is a login credential. To retire an old QR when setting a password, use the QR invalidation option. Reissue it if a new scan is needed. Never share access cards with AI services.

## Recovery

Version 8.3 creates class_revision and chat_delivery automatically on first use. No manual schema wipe is needed. If deployment fails, preserve the database and investigate build logs. Do not reopen an earlier Admin build with the automatic v7_member_passwords migration unless its status has been checked. For data recovery, import the SQL backup into a separate empty test database, verify the roster and records privately, then plan the binding switch. A code rollback cannot restore data edits.
