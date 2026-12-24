# Our Time

A shared family calendar, time finder and jobs list for two people. A web app you add to your
phone's home screen. No build step.

- **Today / Week**: who is doing what, and when you are both free.
- **Find time**: set how often you want exercise, me time, family time and time as a couple;
  it suggests slots around work and existing bookings.
- **Jobs**: every job has an owner who notices, plans and does it. Shows who is carrying what.
- **Linked calendars**: reads Google, Outlook or iCloud private `.ics` addresses. Read only.

## Setting it up

1. Database: run `supabase/schema.sql` on a Supabase project. All tables are prefixed `fam_`.
2. Calendar sync: deploy `supabase/functions/fam-calendar` with JWT verification **off**
   (it checks the family code itself).
3. Put the project URL and publishable key in `js/config.js`.
4. Publish with GitHub Pages and open `/our-time/` on your phone.
   - iPhone: Safari → Share → Add to Home Screen.
   - Android: Chrome → menu → Install app.
5. **Us** → *Start our family space* → *Send invite link*.

Until step 3 is done the app works on one phone only, with nothing shared.

## Privacy

Data is protected by a long random family code (only its hash is stored). Anyone with the invite
link can read and change everything, so only send it to each other. Private calendar addresses
are stored in the database and never sent back to the app.

## Tests

    npm install && npm test
