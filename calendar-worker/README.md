# Calendar Worker

A small Cloudflare Worker that reads your Apple (iCloud) and Google calendar feeds and gives the HUD this week's events. It also stores the notes and lists your iPhone sends it (see section 5). The feed links and the access key are Cloudflare secrets, so they never go into this public repo.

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

The HUD then rotates JARVIS (45 s), the calendar (20 s) and notes (20 s). Tap the screen to switch straight away. To show only one screen, set `CONFIG.screens.mode` or add `?mode=jarvis`, `?mode=calendar` or `?mode=notes` to the URL.

To change calendars later, run `npx wrangler secret put CALENDARS` again. To lock out the tablet (lost or replaced), change `KEY`.

## 5. Notes and grocery list (iPhone Shortcut)

Apple Notes can't be read from outside your iPhone, so a Shortcut sends them. The dashboard shows every note in a Notes folder called **HUD**, plus the unfinished items of a Reminders list called **Groceries**.

**Build the Shortcut** (Shortcuts app → **+**, name it `Send to HUD`):

1. **Find Notes** → Add Filter → **Folder** is **HUD**.
2. **Repeat with Each** (Notes). Inside the repeat, add a **Text** action containing the variable **Repeat Item**, then a new line, then `---`.
3. After **End Repeat**: **Combine Text** → Repeat Results, with **New Lines**.
4. **Find Reminders** → Add Filter → **List** is **Groceries**, and **Is Completed** is off.
5. **Combine Text** → Reminders, with **New Lines**.
6. **Text** action: `Groceries`, new line, the **Combined Text** from step 5. Then a new line and the **Combined Text** from step 3.
7. **Get Contents of URL** → `https://home-hud-calendar.sumanthpikkili.workers.dev/notes`
   - Method: **POST**
   - Headers: `Authorization` = `Bearer ` followed by your key (from `.calkey`)
   - Request Body: **JSON**, add a **Text** field named `text` set to the **Text** from step 6.

Run it once by hand: the result should list your note titles.

**Make it automatic** (Shortcuts → Automation → **+** → **App**): choose **Notes** and **Reminders**, tick **Is Closed**, set **Run Immediately**, and pick `Send to HUD`. Leaving Notes or Reminders then updates the wall within about 5 minutes.

Notes: each note's first line is its title. Ticked checklist items in Notes still show (Shortcuts doesn't pass the tick), so use the Reminders list for anything you tick off. Up to 12 notes and 60 lines each are kept.
