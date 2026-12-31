# Last Bell · Class 10 I · Final edition V5

## Installing over V4
Back up your private GitHub repository and D1. Extract Last-Bell-v5-Patch.zip and merge the files into the repository at the same paths in one commit. Keep all other files in public/. The patch updates the front end only. Keep the V4 Worker, wrangler configuration, DB and private cards. No SQL, account reset or card activation is needed for existing accounts.

For a project older than V4, use Last-Bell-v5.zip with the existing D1 roster. Preserve your customised assets and bindings. Never upload the private passes or activation file. Choose one ZIP.

## Explore the edition
- Use the expand icon beside the cover controls or open a photo in Memories. Swipe, use the arrow keys or tap the buttons. Escape closes the viewer.
- Students can open My Desk → My yearbook page → Preview & print → Save as PDF. The keepsake includes their approved portrait, saved profile and approved stories. Private teacher letters and pending contributions stay out. Check the preview before saving and keep the PDF private.
- Teachers get a warning before closing a changed letter. Choose Save letter to keep a draft or publish it. No drafts are stored in local browser storage.
- The photographic chapter covers, banners and scene fallbacks use the existing local images credited in public/photos.txt. Illustrative photographs do not depict the actual events. The previously supplied school and group photos remain in place. Custom D1 images take priority.

## Existing features

- Students can open My Desk → Lunch break. The Worker sends the four memories and signed replies only to students. Select a response again to withdraw it. Teachers, admin accounts and guests cannot read this section through the website. A database or hosting operator has infrastructure access. Students can still share screenshots.
- UNO and Swasvit’s SST performance also appear in Memories. The TPTL bill and after-lunch jokes are limited to Lunch break. Old custom content in D1 is preserved. Check Admin → Memories and Teacher reports for old overrides.
- Open a classmate in Our Class. Their approved nickname suggestions can receive one vote per student for that profile. Change the vote or undo it. The student featured can choose any approved nickname from My Desk or type a different nickname in Edit my class page. Votes never change a profile automatically.
- New Voices contributions require first-name or full-name credit. Previous anonymous submissions stay anonymous unless their writer resubmits. Public publishing still requires permission and committee review.
- My Desk → My profile photo accepts a student’s own photo for committee review. Open Admin → Student photos to approve or decline. Approved portraits are for signed-in members.
- Students write signed tributes on each teacher’s page. The teacher or committee reviews them. Teacher My Desk → My memory book includes published tributes addressed to that teacher, a class remark and a quote. Print or save as PDF.


## Full ZIP deployment only
1. Back up your repository and D1 database. Keep your private card pack outside the repo. Only upload the contents of Last-Bell-v5.zip to your private GitHub project. Keep public/ intact. Preserve existing custom routes, D1 binding DB, and custom assets.
2. Deploy with npx wrangler deploy using the existing Worker integration. No new setup SQL. This upgrade needs the existing people, notes, feedback and config tables and admin credentials. The Worker creates its extra tables automatically.
3. Check /api/health for ready, then open /admin with your existing administrator password. Confirm 44 students and nine teachers. The new class login replaces the shared starter. Current personal passwords are preserved.

## Activate cards
Use the same domain as on the private cards. Open Admin → People & QR → Activate printed cards and choose Activate.json locally. Check every name and ID. Deselect anyone whose pass should remain unchanged. Previously personalised accounts and mismatched names are skipped. Activation cancels selected old QR passes and sessions. One pack can activate each card only once. Take note of the activated IDs before closing. Distribute only the matching individual card to its owner.
If a name differs, issue a new pass from People & QR for that person. For a lost card, verify the person first. Revoke or replace their card. Reset forgotten password also clears the personal password. Print a new pass immediately. Anyone with a fresh card can open that person's account until they set a password. Never share the entire pack, PDF or repository with classmates.

## Sign in
Open /login. Enter the full name on the card or its ID with the printed password. Starter codes ignore case, spaces and hyphens. You can also upload, drop or paste a card image or scan the QR on your own device. Tap Continue. Personal devices can stay signed in for 30 days. Leave this off on shared devices and always sign out. Sessions otherwise last one hour. Passes expire in a year.
My desk → Change password takes the current printed password and a new password of 8 or more characters. After changing it, use your new password, including when scanning the QR.

## Publishing
- Our Class → select a classmate → Add a story or nickname. Each writer has one editable suggestion per classmate. The person featured can approve it for the class or remove it from My Desk. Editing requires new approval. This never overwrites their own profile.
- My desk → Voices of 10 I is separate from the existing class profile. Students can limit their thought to themselves or classmates, or request public publication with a chosen credit. Review in Admin → Student voices. Removing or editing a thought unpublishes it. Downloads and shared copies cannot be recalled.
- School diary accepts dated text, one photograph or a short recording. Approve only with consent for the specified audience. Media is reviewed in Admin → School diary. The school diary and public voices do not expose class-only submissions to guests.
- Teacher report defaults include class recollections. Existing admin edits take priority. Confirm spellings and sensitive personal details with staff before publication. Keep the two bundled public group photos only with permission.
- Admin and database owners are trusted operators. D1 is not end-to-end encrypted. Keep D1 exports private. Home-screen installation depends on browser support. Offline mode shows a static reconnect page only.

## Check the deployment
Use a spare test account and a private browser. Verify sign-in, a card upload, password change, class-only visibility, withdrawal and sign-out. Confirm camera and microphone permissions on actual phones. The build was tested with local SQLite and simulated Worker requests, not your production D1.
