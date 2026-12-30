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
- Local development uses npx wrangler dev and a separate local D1 database. For a simple offline tour, open Last-Bell-Preview.html instead. Its sample data is temporary. No real credentials are needed in the tour.

## Annual edition

The two original group photos are bundled in worker.js and are public homepage defaults. Publish only with permission from those pictured. Keep your source repository private. Existing D1 overrides take priority. To use the supplied photo on a previously edited slide, back up the custom picture first, then choose Restore default in Homepage. Restoring the default re-enables its public photo. The class-only album has separate overrides for each of six scenes.

Teachers → choose a teacher → Print report saves the current tribute using the browser print dialog. Student suggestions arrive in Admin → Inbox, identified by sender. They do not publish automatically. Edit each card under Teacher reports, check the preview, then Save changes. The original grades and comments are playful writing prompts, not survey results or official assessments. Keep names and photos in D1. The two teacher and memory section illustrations are generated artwork. Homepage pictures are supplied photos.

The offline tour contains both group photographs and sample member accounts. Keep the preview file off the production website. No new SQL or setup step is needed for the existing Last Bell installation.
