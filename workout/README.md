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

It runs as a private Claude artifact. There, the log is saved to the owner's account (`db`, `user`), the coach asks
Claude (`sample`), the widget is linked through Google Drive (`mcp`), and calendar files can be saved (`downloads`).
Opened as a plain file it still works, with the log kept in that browser and without the coach or the link.

**Progress** is never stored. It is replayed from the log each time, so fixing or deleting an old session corrects
everything after it.

**The coach** can change sets, rep ranges, weights, which exercises make up a strength day, running and riding minutes,
the week, and add new exercises. It only proposes: `clean()` in `engine.js` throws away anything that isn't a real
session, date or exercise and caps jumps in weight or distance, and nothing changes until it is accepted. Accepted
training changes are a dated list in the settings (`coach`) that `replay()` lays over the log, so taking one out puts
everything back. `brief()` is exactly what Claude is sent. Body weight and waist are never in it.

**The app and widget** share one small private file in the owner's Google Drive. The data is JSON in the file's
description: the app writes the plan, done days and times (`linkOut()`), the widget appends taps, and the app takes each
tap in once (`linkIn()`). Weights, waist, lifts and notes are never in it. The file's id is not in this repository:
replace `DRIVE_FILE_ID` in `index.html` and `widget/widget.js` in the copies that go into the artifacts.
