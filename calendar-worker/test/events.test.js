import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventsFromIcs } from '../src/events.js';

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Apple Inc.//iCloud
BEGIN:VTIMEZONE
TZID:America/Toronto
BEGIN:DAYLIGHT
TZOFFSETFROM:-0500
TZOFFSETTO:-0400
DTSTART:20070311T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
TZNAME:EDT
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:-0400
TZOFFSETTO:-0500
DTSTART:20071104T020000
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
TZNAME:EST
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
UID:gym
SUMMARY:Gym
DTSTART;TZID=America/Toronto:20260105T070000
DTEND;TZID=America/Toronto:20260105T080000
RRULE:FREQ=WEEKLY;BYDAY=MO,WE
EXDATE;TZID=America/Toronto:20261202T070000
END:VEVENT
BEGIN:VEVENT
UID:gym
RECURRENCE-ID;TZID=America/Toronto:20261207T070000
SUMMARY:Gym (late)
DTSTART;TZID=America/Toronto:20261207T180000
DTEND;TZID=America/Toronto:20261207T190000
END:VEVENT
BEGIN:VEVENT
UID:trip
SUMMARY:Ski trip
DTSTART;VALUE=DATE:20261205
DTEND;VALUE=DATE:20261207
END:VEVENT
BEGIN:VEVENT
UID:dinner
SUMMARY:Dinner at Nana's
DTSTART:20261205T000000Z
DTEND:20261205T020000Z
END:VEVENT
BEGIN:VEVENT
UID:cancelled
SUMMARY:Called off
STATUS:CANCELLED
DTSTART;TZID=America/Toronto:20261204T120000
DTEND;TZID=America/Toronto:20261204T130000
END:VEVENT
BEGIN:VEVENT
UID:old
SUMMARY:Last month
DTSTART;TZID=America/Toronto:20261101T120000
DTEND;TZID=America/Toronto:20261101T130000
END:VEVENT
END:VCALENDAR`.replace(/\n/g, '\r\n');

test('expands repeats, honours skipped and moved dates, drops cancelled and out-of-range', () => {
  const from = Date.parse('2026-11-30T05:00:00Z'); // Mon Nov 30, midnight Toronto
  const to = Date.parse('2026-12-08T05:00:00Z');
  const got = eventsFromIcs(ICS, from, to, 2).sort((a, b) => String(a.s).localeCompare(String(b.s)));

  assert.deepEqual(got.map((e) => [e.t, e.s, e.e, e.c]), [
    ['Ski trip', '2026-12-05', '2026-12-07', 2],
    ['Gym', Date.parse('2026-11-30T12:00:00Z'), Date.parse('2026-11-30T13:00:00Z'), 2], // 7am EST
    ["Dinner at Nana's", Date.parse('2026-12-05T00:00:00Z'), Date.parse('2026-12-05T02:00:00Z'), 2],
    ['Gym (late)', Date.parse('2026-12-07T23:00:00Z'), Date.parse('2026-12-08T00:00:00Z'), 2],
  ].sort((a, b) => String(a[1]).localeCompare(String(b[1]))));
});
