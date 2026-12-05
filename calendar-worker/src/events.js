import ICAL from 'ical.js';

const MAX_STEPS = 5000; // per recurring series; a daily event from 13 years ago still fits

// Turn one ICS feed into the occurrences that overlap [fromMs, toMs).
// Timed events: s/e are epoch ms. All-day events: s/e are "YYYY-MM-DD" (e exclusive).
export function eventsFromIcs(text, fromMs, toMs, cal) {
  const root = new ICAL.Component(ICAL.parse(text));
  for (const tz of root.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(tz);

  const masters = new Map();
  const exceptions = [];
  for (const v of root.getAllSubcomponents('vevent')) {
    const ev = new ICAL.Event(v);
    if (ev.isRecurrenceException()) exceptions.push(ev);
    else masters.set(ev.uid, ev);
  }
  for (const ex of exceptions) {
    const m = masters.get(ex.uid);
    if (m) m.relateException(ex);
    else masters.set(ex.uid + ex.recurrenceId, ex); // orphan override: treat as a one-off
  }

  const from = ICAL.Time.fromJSDate(new Date(fromMs), true);
  const to = ICAL.Time.fromJSDate(new Date(toMs), true);
  const out = [];
  const add = (start, end, ev) => {
    if (!end) end = start;
    if (end.compare(from) <= 0 && start.compare(from) < 0) return;
    if (start.compare(to) >= 0) return;
    if ((ev.component.getFirstPropertyValue('status') || '').toUpperCase() === 'CANCELLED') return;
    const allDay = start.isDate;
    // shortcut: floating (no time zone) times are read as UTC; iCloud and Google always send a zone.
    out.push({
      t: ev.summary || '(busy)',
      c: cal,
      s: allDay ? start.toString() : start.toJSDate().getTime(),
      e: allDay ? end.toString() : end.toJSDate().getTime(),
    });
  };

  for (const ev of masters.values()) {
    if (!ev.isRecurring()) { add(ev.startDate, ev.endDate, ev); continue; }
    const it = ev.iterator();
    for (let i = 0, next; i < MAX_STEPS && (next = it.next()); i++) {
      if (next.compare(to) >= 0) break;
      const d = ev.getOccurrenceDetails(next);
      add(d.startDate, d.endDate, d.item);
    }
  }
  return out;
}
