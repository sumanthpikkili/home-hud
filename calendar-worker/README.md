# Calendar Worker

A small Cloudflare Worker that reads your Apple (iCloud) and Google calendar feeds and gives the HUD this week's events. The feed links and the access key are Cloudflare secrets, so they never go into this public repo.

Needs Node 18 or newer (`node --version`). On a Mac: `brew install node@22`.

## 1. Get your calendar links

**Apple (iPhone):** Calendar → Calendars → tap ⓘ next to a calendar → turn on **Public Calendar** → **Share Link** → Copy. You get a `webcal://p…-caldav.icloud.com/published/…` link. The link is long and random, but anyone who has it can read that calendar, so treat it like a password. Changes can take 5–15 minutes to appear.

**Google:** calendar.google.com → ⚙ Settings → pick the calendar → **Integrate calendar** → copy **Secret address in iCal format**.

## 2. Deploy

```bash
cd calendar-worker
npm install
npx wrangler login
npm test
npx wrangler deploy
```

Note the URL it prints, e.g. `https://home-hud-calendar.YOUR-NAME.workers.dev`.

## 3. Add the secrets

Make up a long random key (for example the output of `openssl rand -hex 24`), then:

```bash
npx wrangler secret put KEY
npx wrangler secret put CALENDARS
```

For `CALENDARS`, paste one line of JSON, one entry per calendar (`color` is the stripe colour on the HUD):

```json
[{"name":"Family","color":"#00e5ff","url":"webcal://p01-caldav.icloud.com/published/2/..."},{"name":"Google","color":"#b48cff","url":"https://calendar.google.com/calendar/ical/.../basic.ics"}]
```

Check it:

```bash
curl -H "Authorization: Bearer YOUR-KEY" https://home-hud-calendar.YOUR-NAME.workers.dev/events
```

`failed` lists any calendar whose link did not load.

## 4. Turn it on in the HUD

1. In `index.html`, set `CONFIG.calendar.url` to `https://home-hud-calendar.YOUR-NAME.workers.dev/events` and commit.
2. On the tablet, in Fully Kiosk → Start URL, add `#calkey=YOUR-KEY` to the end, e.g. `https://sumanthpikkili.github.io/home-hud/#calkey=YOUR-KEY`. The part after `#` is never sent to GitHub. The tablet stores the key after the first load.

The HUD then shows the main screen for 45 s and the calendar for 20 s (`mainSeconds` / `calendarSeconds`). Tap the screen to switch straight away.

To change calendars later, run `npx wrangler secret put CALENDARS` again. To lock out the tablet (lost or replaced), change `KEY`.
