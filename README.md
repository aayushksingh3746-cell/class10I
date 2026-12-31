# Last Bell • APS Lucknow • Class 10 I • 2026–27

## Upgrade from the working Class 10 I Worker

1. Back up the old project and D1 first. Keep photos you previously replaced inside public/. Leave the existing database in place. Do not run setup again.
2. Extract the ZIP. Replace the old public folder as a whole. Put public/, worker.js and wrangler.jsonc at the root of the private GitHub repository connected to class10i. Keep any custom routes or bindings. Commit together to main. No functions/ folder is needed. Keep your setup file and offline preview out of GitHub.
3. This project uses the class10i Worker and the DB binding for class10i-db. Keep the build command empty and deploy command set to npx wrangler deploy. Use the Worker domain. GitHub Pages alone cannot run the server.
4. Open /api/health on your domain. A true result means the database has a current admin pass. If false, check the binding and admin expiry. For an empty database only, follow the private setup instructions. Do not reset an existing roster.
5. Open /admin with your existing username admin and password. For a first sign-in enter admin and the private 43-character setup code, then set a personal password. Old sessions end during the upgrade. Sign-in lasts one hour. Use Sign out on shared devices.
6. Confirm the overview shows 44 students and 9 teachers. The Worker adds Alka Srivastava on the first admin visit if the original eight teachers are present and her t_9 record is missing.

## How to use it

- Admin has its own navigation. On a phone use the dropdown. Homepage edits public titles and the three slides. Teacher reports edits each portrait, catchphrase, grades, class remarks and signature. Memories edits six pictures, their captions, awards and farewell. Each photo has a separate Save photo button. View page opens the updated page. Other devices see edits on reload.
- Give each person their own QR from People & QR. First-time users can scan with their phone camera or enter the printed username and temporary password. Download the QR and separately record the temporary password before closing the dialog. Share privately. A QR opens a confirmation screen. After first use the personal password is required. Replacement QR codes cancel old sessions but keep personal passwords. There is no public password recovery.
- Teachers write from My desk. A letter remains a draft until Publish is checked. Saving an empty message with confirmation deletes it. Students edit only their own profile. The class can see published profiles, signed shirts, teacher portraits, memories and batch letters. Members can message the committee through Contact. Configure group and photo links before sharing.
- One-to-one messages are filtered server-side. Database owners and operators with D1 access can read storage. This is not end-to-end encryption. Only upload photos you have permission to share. Strip sensitive information from text. Do not commit names, private pictures, setup SQL, credentials or QR passes.
- The site keeps D1 profiles, notes, photos, access credentials and shared links compatible with the previous people/notes/config/feedback schema. The public heading and layout are new. Review all content before giving out passes. Fallback imagery is illustrative. See public/photos.txt for credits.
- Local development uses npx wrangler dev and a separate local D1 database. For a simple offline tour, open Last-Bell-Legacy-Preview.html instead. Its sample data is temporary. No real credentials are needed in the tour.

## Annual edition

The two original group photos are bundled in worker.js and are public homepage defaults. Publish only with permission from those pictured. Keep your source repository private. Existing D1 overrides take priority. To use the supplied photo on a previously edited slide, back up the custom picture first, then choose Restore default in Homepage. Restoring the default re-enables its public photo. The class-only album has separate overrides for each of six scenes.

Teachers → choose a teacher → Print report saves the current tribute using the browser print dialog. Student suggestions arrive in Admin → Inbox, identified by sender. They do not publish automatically. Edit each card under Teacher reports, check the preview, then Save changes. The original grades and comments are playful writing prompts, not survey results or official assessments. Keep names and photos in D1. The two teacher and memory section illustrations are generated artwork. Homepage pictures are supplied photos.

The offline tour contains both group photographs and sample member accounts. Keep the preview file off the production website. No new SQL or setup step is needed for the existing Last Bell installation.

## Legacy edition

Use the existing Annual Edition D1 binding. No new secrets, setup SQL or replacement passes are needed. On first use the Worker adds legacy_posts for appreciation and legacy_frames for photo albums. Use the existing login for /admin. Keep the supplied school and group photos public only while everyone pictured has given permission.

- Home → Ring the school bell plays a short chime on request. Skip dismisses it. The music control is independent.
- Teachers → choose a teacher → Save PDF downloads a one-page tribute. Print report uses your browser. Edited grades, signatures and remarks come from Teacher reports. Besties switches between the first two teachers.
- Teacher appreciation and private report suggestions have different destinations. Appreciation is visible to the sender, recipient and committee until published by the teacher or an admin. A published tribute is readable by the batch. A new note from the same student replaces the old one and needs fresh approval. Suggestions go to the committee inbox.
- Open Class exercises or The final bell from Home or Memories. Both require membership. The last screen shows the actual D1 roster. Pause, skip and replay are available.
- Admin → Homepage includes a live preview. Teacher reports includes a draft preview. Student photos controls portraits. Photo albums publishes a photo into an existing or new named album under Memories. Moderation publishes or removes appreciation.
- People & QR → Print QR passes in bulk. Check the selected people before generating. Old QR codes and sessions for those people stop working. Print or save the private slips immediately. Distribute one per recipient and protect the file.
- Only use Reset forgotten password after in-person identity verification. Reset cancels the prior QR, password and sessions. Keep the new slip private. The new holder can set a password and access that account's letters. A normal QR replacement preserves the password.
- Backups exports content as JSON for reference. It excludes private letters, credentials, the committee inbox and pending posts. The JSON is not a complete database restore. For full D1 backup use an authorised Cloudflare owner account from the project folder with Wrangler signed in. Store the SQL outside GitHub. Use a new filename each time.

    npx wrangler d1 export class10i-db --remote --output=../class10i-backup.sql

See https://developers.cloudflare.com/d1/best-practices/import-export-data/

Test after deploying with two different browsers. Verify 44 students, nine teachers, a sample PDF, the quiz and one approved tribute before issuing bulk passes. Offline preview accounts and edits only last for the open page. Live credentials, QR generation and recovery require the Worker.
