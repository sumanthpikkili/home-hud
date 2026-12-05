import { eventsFromIcs } from './events.js';

const DAY = 86400000;

// GET /events  with  Authorization: Bearer <KEY>
// Secrets: KEY (any long random string), CALENDARS (JSON: [{"name":"Family","color":"#00e5ff","url":"webcal://..."}])
export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (new URL(req.url).pathname !== '/events') return new Response('Not found', { status: 404, headers: cors });
    if (!env.KEY || req.headers.get('Authorization') !== 'Bearer ' + env.KEY) {
      return new Response('Forbidden', { status: 403, headers: cors });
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

    const body = {
      at: Date.now(),
      cals: cals.map((c) => ({ name: c.name, color: c.color || '#00e5ff' })),
      events,
      failed,
    };
    return new Response(JSON.stringify(body), {
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  },
};
