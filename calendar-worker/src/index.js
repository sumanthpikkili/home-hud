import { eventsFromIcs } from './events.js';
import { parseNotes } from './notes.js';

const DAY = 86400000;
const MAX_NOTES_BYTES = 32768;

// All routes need  Authorization: Bearer <KEY>
//   GET  /events  this week's calendar events
//   GET  /notes   the notes last sent by the iPhone Shortcut
//   POST /notes   body {"text": "..."} (or plain text) from the Shortcut
// Secrets: KEY (any long random string), CALENDARS (JSON: [{"name":"Family","color":"#00e5ff","url":"webcal://..."}])
export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization',
      'Vary': 'Origin',
    };
    const json = (body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
    const path = new URL(req.url).pathname;

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (path !== '/events' && path !== '/notes') return new Response('Not found', { status: 404, headers: cors });
    if (!env.KEY || req.headers.get('Authorization') !== 'Bearer ' + env.KEY) {
      return new Response('Forbidden', { status: 403, headers: cors });
    }

    if (path === '/notes') {
      if (req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > MAX_NOTES_BYTES) return json({ error: 'Too long' }, 413);
        let text = raw;
        if ((req.headers.get('Content-Type') || '').includes('json')) {
          try { text = String(JSON.parse(raw).text ?? ''); } catch { return json({ error: 'Bad JSON' }, 400); }
        }
        const body = { at: Date.now(), notes: parseNotes(text) };
        await env.NOTES.put('notes', JSON.stringify(body));
        return json({ ok: true, notes: body.notes.map((n) => n.title) });
      }
      return json((await env.NOTES.get('notes', 'json')) || { at: 0, notes: [] });
    }

    let cals;
    try { cals = JSON.parse(env.CALENDARS); } catch { cals = null; }
    if (!Array.isArray(cals)) return new Response('CALENDARS secret is not a JSON list', { status: 500, headers: cors });

    const from = Date.now() - DAY;
    const to = Date.now() + 8 * DAY;
    const events = [];
    const failed = [];
    await Promise.all(cals.map(async (c, i) => {
      try {
        const r = await fetch(String(c.url).replace(/^webcal:/i, 'https:'));
        if (!r.ok) throw new Error('http ' + r.status);
        events.push(...eventsFromIcs(await r.text(), from, to, i));
      } catch {
        failed.push(c.name); // one bad feed should not blank the whole screen
      }
    }));

    return json({
      at: Date.now(),
      cals: cals.map((c) => ({ name: c.name, color: c.color || '#00e5ff' })),
      events,
      failed,
    });
  },
};
