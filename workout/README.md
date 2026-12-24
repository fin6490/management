# Before the kids

A personal workout app for the hour between the alarm and the kids waking up. It picks the day's
session, fits it to the time available, walks through it one step at a time, and changes the next
one based on how it felt.

| File | What it is |
| --- | --- |
| `index.html` | The page: screens, timers, storage |
| `engine.js` | The training logic: exercises, sessions, progression, rescheduling, calendar files |
| `widget/` | The Android home screen widget, a separate private artifact |
| `test.js` | Checks for the logic. Run `node workout/test.js` |

It is published as a private Claude artifact. There, the log is saved to the owner's account (`db`, `user`),
free-text changes go to Claude (`sample`), and calendar files can be saved (`downloads`). Opened as a plain file it still
works, with the log kept in that browser and without the Claude box.

Progress is never stored. It is replayed from the log each time, so fixing or deleting an old
session corrects everything after it. Claude can only propose changes: `clean()` in `engine.js`
throws away anything that isn't a real session, date or allowed exercise, and nothing changes until
it is accepted.

The widget can't read the app's log, so it keeps its own ticks and moves. Its start date, times and week are constants at
the top of `widget/widget.js`: change them there when they change in the app's settings.
