# The Unwritten Chapter • Class 10 I • 2026–27

Army Public School, L.B.S. Marg, Lucknow

## Update the existing Class 10 I site

1. Use the existing GitHub repository connected to your class10i Worker. Put public/, worker.js and wrangler.jsonc directly at the repository root. Upload the extracted files, without an extra enclosing folder. Keep existing custom routes or bindings if you have added any since the previous version.
2. Commit the frontend and Worker together to main. The deploy command is `npx wrangler deploy` with the repository root as the build directory. This is a Workers project. The backend is self-contained in worker.js.
3. The existing D1 binding DB is already specified in wrangler.jsonc. This upgrade uses your existing people, notes, feedback and config tables and preserves passphrases. If your D1 already has the class roster and active admin, no SQL or reseeding is needed. An authenticated admin visit adds the ninth teacher to an eight-teacher roster. Do not upload the private setup ZIP, seed.sql, any admin credentials, QR files or the offline preview.
4. Check that the latest deployment is successful. Open /api/health on the live origin. A Ready response means the admin record is active and required tables exist. Test sign-in on your normal live domain. Avoid generating QR codes on a temporary preview URL.

## Admin sign-in

Go to /admin, choose Admin in the top navigation or the three-line mobile menu, use Admin sign-in in the footer, or append /#admin to your live site address. If signed in as someone else, use My desk → Sign out first.
Choose Open QR image and select your original admin.png. Alternatively paste the code from the third line of admin.txt. No username or role selection is needed. Use the passphrase you previously set. Only on first enrolment, choose and confirm a phrase with at least 12 characters. Do not send codes or passphrases in chat.
The Admin link does not grant access. Only the active admin pass can use it. Ordinary Sign in also routes a valid admin to the dashboard. A printed QR can be scanned with your phone camera. Login state is in memory. Reloading or 15 minutes of inactivity requires a new sign-in.

## Dashboard tour

- Overview shows valid passes, enrolled accounts, passes expiring in seven days and inactive accounts. Select a number to filter the roster.
- QR passes lets you find a person, choose a validity period, issue or revoke a code and remove a profile and doodle. Save the PNG or code before closing. Replacement invalidates the former code and keeps the passphrase. Verify the recipient before first sign-in. Anyone holding an unclaimed pass could register first.
- Cover photos controls three homepage pictures. Select a slot, choose a JPEG, PNG or WebP up to 15 MB, move the focus sliders and compare desktop and phone crops. Set the caption, choose an audience, confirm permission and publish. The browser resizes and converts the image to a compressed JPEG before sending it to the Worker. Keep your original. The three images use reserved D1 config rows 10–12. They do not replace the separate gallery or story pictures.
- Signed-in members only is the default for each new upload. Visitors see a fallback. Public means anyone can see and save the photo. Changing the crop does not hide people outside the crop. Get permission before posting and avoid sensitive details. Use View cover to compare the visitor and member versions. Restore default removes the upload from the current site. It cannot recall downloaded copies. Other viewers should reload to see changes.
- Yearbook text edits the public cover, story and closing text, member notice and letter, teacher memories and gallery captions. Preview the cover text before publishing. Batch letters are separate from private teacher notes.
- Contact links sets a committee email, group link, submission folder and high-resolution album. Keep sharing restricted in Drive. Inbox shows the latest 100 feedback messages and lets you delete messages.
- Sign out before leaving a shared device. The app does not give the committee an inbox for private letters. D1 owners can read database data. This is not end-to-end encryption.

## Photos and the offline tour

The first image and crest are supplied by the organiser. The other five gallery images are illustrative Unsplash placeholders. Their source URLs are in public/photos.txt. For permanent public replacements via GitHub, keep the exact filenames public/0.jpg, public/1.jpg and public/4.jpg for the three cover slots. These files are also used elsewhere on the site and are public. Admin uploads take precedence. Never commit private class photos to GitHub.
The separate offline tour uses only sample accounts, simulates dashboard changes in the browser and cannot issue real passes. Use the live deployment for all actual data.


## Edition 4 • 11 URLs

Open /, /story and /contact as a visitor. /teachers, /batch, /thoughts, /photos, /fun, /farewell and /desk need a member pass. /admin uses the existing committee account. These HTML entry points share book.js and book.css. Navigation within the signed-in book keeps the session in memory. A hard refresh or a new tab needs authentication again. The bookmark stores just the chapter name on the device.

- Use Teacher photos to select one of the nine teachers, crop the image, confirm permission and save. Use My desk → My photo for a student's own portrait. Published portraits are batch-visible. Keep originals offline. Config rows 21–29 and 101–144 store the compressed JPEGs.
- In QR passes select a student and set their elective. No student has been assigned an elective by guesswork. A student's profile and thoughts are visible to members immediately. To moderate, use the clear control after checking the selected account. Clearing removes their portrait, profile, elective and shirt.
- Use Admin → Yearbook text to edit each teacher's memory, classroom line and longer story. The supplied dialogues are classroom recollections. Check them with the teachers. The Bholi question is paraphrased. The Marketing prompt is a suggested activity.
- Use a private GitHub repository. The Worker source includes the default class recollections. Only public/ is served as static files. Replace any older public files or published snapshots containing private information. Do not activate GitHub Pages on this repository.
- If the database really is empty, open the separate Private-D1-Setup.html locally in a browser. Follow its instructions to add the missing tables and roster. It skips existing records, including any existing administrator. Never upload that file, the offline preview, or raw QR codes. Do not run first-time setup to recover a lost pass.
- End-to-end testing was local using Wrangler, Chromium and a temporary D1. Check your live /api/health and confirm member access on your own domain before distributing passes. Ship the whole public folder with worker.js and wrangler.jsonc. No functions/api/book.js file is referenced.
