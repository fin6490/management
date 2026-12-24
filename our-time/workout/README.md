# Before the kids

A personal workout app for the hour between the alarm and the kids waking up. It picks the day's
session, fits it to the time available, walks through it one step at a time, and changes the next
one based on how it felt.

| File | What it is |
| --- | --- |
| `index.html` | The page: screens, timers, storage |
| `engine.js` | The training logic: exercises, sessions, progression, rescheduling, calendar files |
| `widget/` | The Android home screen widget. It pairs with the older version of this app that ran inside Claude, not with this one |
| `test.js` | Checks for the logic. Run `node test.js` |

It is the Workout tab of Our Time. The log is saved to the owner's private space online (`openPrivate()` in
`../js/store.js`), the coach asks Claude through the `fam-coach` function, and `share()` puts each session's name, day,
time and done mark on the family calendar. With no family set up it still works, with the log kept in that browser
and without the coach.

**Progress** is never stored. It is replayed from the log each time, so fixing or deleting an old session corrects
everything after it.

**The coach** can change sets, rep ranges, weights, which exercises make up a strength day, running and riding minutes,
the week, and add new exercises. It only proposes: `clean()` in `engine.js` throws away anything that isn't a real
session, date or exercise and caps jumps in weight or distance, and nothing changes until it is accepted. Accepted
training changes are a dated list in the settings (`coach`) that `replay()` lays over the log, so taking one out puts
everything back. `brief()` is exactly what Claude is sent. Body weight and waist are never in it.
