# Our Time

One shared app for two people with a family: calendar, time finder, jobs, food and workouts. A web app
you add to your phone's home screen, on iPhone or Android. No build step and no accounts.

- **Today**: who is doing what, tonight's dinner, and one box for anything you just remembered (shopping or a job).
- **Week / Find time**: when you are both free, and slots for exercise, me time, family time and time as a couple
  that fit around work and bookings.
- **Food**: a shared shopping list sorted by aisle, usuals, the week's dinners, and dinner ideas from Claude.
- **Jobs**: every job has an owner who notices, plans and does it. Shows who is carrying what.
- **Workout** (each phone chooses): the training app in `workout/`, with a Claude coach. Sessions block out time on
  the shared calendar.
- **Linked calendars**: reads Google, Outlook or iCloud private `.ics` addresses. Read only.

## Setting it up

1. Database: run `supabase/schema.sql` on a Supabase project. Everything is prefixed `fam_`.
2. Deploy `supabase/functions/fam-calendar` and `supabase/functions/fam-coach` with JWT verification **off**
   (they check the family code themselves). `fam-coach` needs an `ANTHROPIC_API_KEY` secret.
3. Put the project URL and publishable key in `js/config.js`.
4. Make a one-time start code, 32 random hex characters, and store only its hash:
   `insert into fam_setup values (fam_hash('CODE'))`.
5. Open `/our-time/#start=CODE` on the first phone, then **Us** → *Send invite link*.

Without step 3 the app works on one phone only, with nothing shared and no Claude.

## Privacy

This repository is public; the family's data is not in it. A family is protected by a long random code, stored
only as a hash. Anyone with the invite link can read and change everything shared, so only send it to each other.

Each person's workout log lives in a private space with its own code. The family space only gets the session's
name, day, time and whether it is done: never weights, waist, lifts or notes. Private calendar addresses are never
sent back to the app.

Claude gets only what the page says before you ask: the workout coach never gets body weight, waist or the names of
calendar bookings. Questions are capped at 40 a day per family.

## Tests

    npm install && npm test
