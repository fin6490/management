import { test } from 'node:test';
import assert from 'node:assert/strict';
import ICAL from 'ical.js';
import { parseIcs } from '../supabase/functions/fam-calendar/ics.js';

const wrap = body => `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VTIMEZONE
TZID:Europe/London
BEGIN:DAYLIGHT
TZOFFSETFROM:+0000
TZOFFSETTO:+0100
DTSTART:19700329T010000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0100
TZOFFSETTO:+0000
DTSTART:19701025T020000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE
${body}
END:VCALENDAR`;
const vevent = lines => `BEGIN:VEVENT\n${lines}\nEND:VEVENT`;
const run = (body, titles = true) => parseIcs(ICAL, wrap(body), new Date('2026-12-01Z'), new Date('2027-05-01Z'), titles);

test('weekly events keep local time across the clock change, with moves and cancellations', () => {
  const blocks = run([
    vevent('UID:w\nSUMMARY:Work\nDTSTART;TZID=Europe/London:20270322T083000\nDTEND;TZID=Europe/London:20270322T160000\nRRULE:FREQ=WEEKLY;COUNT=4\nEXDATE;TZID=Europe/London:20270405T083000'),
    vevent('UID:w\nSUMMARY:Parents evening\nRECURRENCE-ID;TZID=Europe/London:20270412T083000\nDTSTART;TZID=Europe/London:20270412T170000\nDTEND;TZID=Europe/London:20270412T200000'),
  ].join('\n'));
  assert.deepEqual(blocks.map(b => [b.title, b.start]), [
    ['Work', '2027-03-22T08:30:00.000Z'],
    ['Work', '2027-03-29T07:30:00.000Z'],
    ['Parents evening', '2027-04-12T16:00:00.000Z'],
  ]);
});

test('titles can be hidden; free and cancelled events do not block', () => {
  const blocks = run([
    vevent('UID:1\nSUMMARY:Secret\nDTSTART:20270110T100000Z\nDTEND:20270110T110000Z'),
    vevent('UID:2\nSUMMARY:Free\nTRANSP:TRANSPARENT\nDTSTART:20270110T100000Z\nDTEND:20270110T110000Z'),
    vevent('UID:3\nSUMMARY:Off\nSTATUS:CANCELLED\nDTSTART:20270110T100000Z\nDTEND:20270110T110000Z'),
    vevent('UID:4\nSUMMARY:Half term\nTRANSP:TRANSPARENT\nDTSTART;VALUE=DATE:20270215\nDTEND;VALUE=DATE:20270220'),
  ].join('\n'), false);
  assert.deepEqual(blocks.map(b => [b.title, b.allDay, b.start]), [
    ['Busy', false, '2027-01-10T10:00:00.000Z'],
    ['Busy', true, '2027-02-15'],
  ]);
});
