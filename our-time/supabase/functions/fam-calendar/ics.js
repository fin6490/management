// Turns an iCalendar (.ics) file into the busy blocks the app shows. ICAL is passed in so
// the same code runs in the edge function and in node tests.
export function parseIcs(ICAL, text, from, to, showTitles) {
  const root = new ICAL.Component(ICAL.parse(text));
  for (const tz of root.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(tz);

  const masters = new Map(), exceptions = [];
  for (const comp of root.getAllSubcomponents('vevent')) {
    const event = new ICAL.Event(comp);
    if (comp.hasProperty('recurrence-id')) exceptions.push(event);
    else masters.set(event.uid, event);
  }
  const orphans = [];
  for (const ex of exceptions) {
    const master = masters.get(ex.uid);
    if (master) master.relateException(ex);
    else orphans.push(ex);
  }

  const blocks = [];
  const add = (item, start, end) => {
    const comp = item.component;
    if (String(comp.getFirstPropertyValue('status')).toUpperCase() === 'CANCELLED') return;
    const allDay = start.isDate;
    // Timed events marked "free" don't block time. All-day ones are only ever shown as a label.
    if (!allDay && String(comp.getFirstPropertyValue('transp')).toUpperCase() === 'TRANSPARENT') return;
    const s = start.toJSDate(), e = end.toJSDate();
    if (e <= from || s >= to) return;
    blocks.push({
      title: showTitles ? (item.summary || 'Busy') : 'Busy',
      start: allDay ? start.toString() : s.toISOString(),
      end: allDay ? end.toString() : e.toISOString(),
      allDay,
    });
  };

  for (const event of [...masters.values(), ...orphans]) {
    if (!event.isRecurring()) { add(event, event.startDate, event.endDate); continue; }
    const it = event.iterator();
    for (let i = 0, next; i < 5000 && (next = it.next()); i++) {
      const occ = event.getOccurrenceDetails(next);
      if (occ.recurrenceId.toJSDate() >= to && occ.startDate.toJSDate() >= to) break;
      add(occ.item, occ.startDate, occ.endDate);
    }
  }
  return blocks.sort((a, b) => a.start.localeCompare(b.start));
}
