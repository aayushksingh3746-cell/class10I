# The Unwritten Chapter • Edition 6

Army Public School, L.B.S. Marg, Lucknow • Class 10 I • 2026–27

## Updating an existing site

1. Keep your D1 database, admin login and QR codes. Skip first-time setup. Keep a copy of custom photos and any custom Worker settings.
2. From the extracted ZIP, update public/ and worker.js together at the repository root. Include wrangler.jsonc for the supplied class10i project if you have not customised it. Commit to main once. Keep any existing custom bindings in your configuration.
3. Open the live site at /admin. Enter admin and your current password or use the original QR. The Worker creates a small book_sessions table automatically. No manual SQL is required for an existing working account.
4. On phones, use Manage to choose a section. On desktop, use the sidebar. View website opens the yearbook, where the admin toolbar has edit shortcuts and a Dashboard button. Only admins see this toolbar.
5. To change a tribute, open Teacher photos → Edit teacher stories → Publish changes → View teachers. Gallery photos → Edit photo captions works the same way. The public homepage, members-only gallery, and teacher portraits are separate image collections.
6. Enter /api/health on your site to check the database if sign-in fails. A real admin dashboard lists the counts returned by D1. Check for 44 students and nine teachers before issuing passes. If the banner says Offline tour, you opened a local file. Use your deployed address for real edits.
7. Changes are visible when a member opens a fresh page or refreshes their tab. Test from an independent browser before sharing passes. On a shared device, choose Sign out.

## Publish with GitHub and Cloudflare Workers

1. Extract this ZIP. Use the private GitHub repository connected to your class10i Worker. Keep the public folder intact. Put public/, worker.js, wrangler.jsonc and README.md directly in the project root. Replace the previous deployment files together. Back up any custom photos first.
2. Keep the separate setup file and preview on your device. Never upload them, student lists, passwords or QR codes. Do not enable GitHub Pages for this repository.
3. Commit to main. In the existing Worker, use the repository root, an empty build command and deploy command npx wrangler deploy. The Worker contains the entire API. No Pages Functions directory is required.
4. The supplied wrangler.jsonc uses your class10i-db database as DB. Keep your custom bindings and routes if you added any. If you use a different account, change the database ID before deploying.
5. Open /api/health on your production domain. Ready means the tables and active admin record are present. Check the roster in Admin. Use the final domain to issue QR codes.

## Sign in at /admin

- Already set a password or passphrase? Use username admin and that existing password. Your original admin QR also works with your password. Open QR image accepts PNG, JPEG and WebP. For the old 43-character backup pass, use the password box on /admin. The code is on line 3 of your original admin.txt.
- Only created empty tables? Download Private-D1-Setup-v5.html separately, open it locally in Chrome, and generate the admin temporary password. Save it privately. In Cloudflare → D1 → class10i-db → Console, execute its SQL blocks one at a time. Check for 44 students, 9 teachers and 1 admin. Sign in as admin with that temporary password and choose your own password.
- Existing records are skipped. Setup cannot recover a lost password or replace an expired admin pass. Do not reinitialise a working database. If an older roster has eight teachers, an authenticated administrator visit adds the Marketing teacher.
- No shared default password exists. Keep your administrator credentials in a password manager.

## Give each person access

1. Select QR passes, search a name, check the person and choose 7, 30, 90 or 365 days. Issue their pass and download the QR and login text before closing.
2. Share privately. An unclaimed QR can enrol its first holder. Verify recipients and have them set their password immediately. A member may scan with the phone camera, scan in the site on HTTPS, open a saved QR, or enter their username and temporary password. Only newly issued unclaimed passes show a temporary password. Existing legacy unclaimed users can scan their QR or enter their username with their original long code.
3. On first login the member chooses a password with at least 12 characters. Returning members use their username and password, or their QR and password. IDs are stu_01 through stu_44 and t_1 through t_9. Never infer usernames from roll numbers. Role checks run in the Worker.
4. Replacing a QR disables its previous code and preserves an enrolled password. Revoke disables both login routes. Neither action resets a forgotten password. The site has no automated password recovery. Five consecutive rejected personal passwords pause access for ten minutes. Reloading the same tab keeps an active sign-in. A 15-minute inactivity timeout or an eight-hour cookie expiry requires a fresh login. Sign out on shared devices.

## Personalise the book

- Teacher photos supports nine portraits, zoom, positioning, replacing and removal. Students can upload their own photo in My desk. Only publish with permission.
- Gallery has six private slots. Current artwork uses the school and five illustrative photographs. Replace them from Admin. Set captions in Text & stories. Configure high-resolution Drive links separately.
- Homepage photos has three slots. Select Public only for approved public images. A restricted upload leaves the default visible to guests. Pictures are resized in the browser. Keep originals.
- QR passes also lets you assign AI or Marketing. Electives are blank until assigned. Clear removes a student's profile, elective, thought, photo and doodle.
- Text & stories edits the home subtitle, story introduction, closing copy, notices, tribute stories, classroom lines and gallery captions. Classroom lines are recollections. The Bholi question is paraphrased and the Marketing exercise is a prompt.
- Contact links configures committee email, group, Drive submissions and album. Keep Drive access restricted. Member feedback appears in Messages. The public Contact page gives directions without exposing private links.
- Teachers can draft and publish batch or individual notes. The app exposes private messages to their author and intended recipient. Database owners can read D1. This is not end-to-end encryption. Members see one another’s profiles, portraits, thoughts and shirt doodles as soon as saved. No pre-publication moderation queue is included.
- Profile media uses config rows 21–29 and 101–144. Album slots use 30–35, cover photos use 10–12. A bookmark stores just the chapter identifier on the device.

## Complete file guide

- worker.js runs sign-in, role checks, QR issuance, notes, content, gallery and profile APIs.
- wrangler.jsonc connects Workers, assets and D1.
- public/index.html, story.html and contact.html are public entry points.
- public/teachers.html, batch.html, thoughts.html, photos.html, fun.html, farewell.html and desk.html require membership for private content.
- public/admin.html opens the committee login.
- public/book.css and book.js hold the shared responsive styles and page logic. The tab holds a session reference. A matching HttpOnly cookie is required. Passwords and QR codes are not saved to browser storage.
- public/pass.js and read.js generate and decode QR codes locally.
- public/awes.jpg, 0.jpg, 1.jpg, 2.jpg, 3.jpg, 4.jpg, 5.jpg and bell.mp3 are the crest, photography and opt-in music.
- public/1.ttf, 2.ttf, normal.woff2 and italic.woff2 are the local fonts.
- public/_headers, photos.txt, Cormorant-license.txt, dmsans.txt, QR-license.txt and jsqr-license.txt contain response headers, attribution and licences.

The separate offline preview uses sample identities and simulated edits. The ZIP is the deployment version. Open it through Cloudflare Workers for real authentication. The accompanying preview and private setup HTML must never be deployed.
