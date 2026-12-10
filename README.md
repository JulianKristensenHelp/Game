# «Har du prøvd å skru den av og på?» – Help Desk Survivors

A pixel-art survivors-style browser game (think *Vampire Survivors*) set in an office. You play someone
from the IT department. Stressed lawyers walk up to you with IT problems, and your IT "solutions" fire
automatically to help them. Helped lawyers give a thumbs-up and leave a support ticket behind. Survive as
long as you can, collect tickets, and climb the shared daily leaderboard.

> All in-game text is in **Norwegian (bokmål)**. Detailed Norwegian documentation for balancing, the map,
> graphics and debug tools is in [DOKUMENTASJON.md](DOKUMENTASJON.md), and the change history is in
> [ENDRINGSLOGG.md](ENDRINGSLOGG.md).

## Features

- **Plain JavaScript, no build step.** HTML5 Canvas 2D and ES modules, with no npm packages, external scripts,
  external images or sound files. Everything (sprites, pixel font, sound) is generated in code. The total size is about 0.4 MB.
- **Pixel art** rendered at 640 × 360 and scaled up with crisp pixels. The only image files are the client's own
  character art in `assets/skins/` (32 small PNGs). Every screen sees the same area of the map.
- **Four playable characters**, each with its own starting weapon and bonus, drawn by the client as pixel art
  (`assets/skins/`, used pixel for pixel with integer scaling).
- **Four skins per character (v7.4)**, picked Smash-style in the character select:
  - ← → or 1–4 picks the character;
  - ↑ ↓ or Q / E, the thumbnails, the arrows or a swipe on the big portrait changes the skin;
  - Enter or Space starts the shift.

  The skin is remembered per character and shown in the game, in the HUD, on the end screen and on the leaderboard.
  Skins are looks only: they never change the round.
- **13 weapons up to level 9** (max 4 at once), **28 passives up to level 5** (max 8 at once), **13 combinations**
  (one per weapon, «level 10»: the weapon at level 9 + its passive) and the rare special combination **The Matrix**
  (Skytsengelen + Livvakten + Shopkeeperen, with code rain and bullet time). See the table below. Every level-up card
  is one specific increment and one level: more help, a shorter interval, one more mouse or cartridge, or an effect
  modifier (pierce, splash, slow, lingering help, knockback, crit, mark, escalation, pull). Every valid card has the
  same chance, an available combination is always shown, and the same set of cards never comes twice in a row. Cards
  have four tiers (common, uncommon, rare, legendary) with bigger increments, and luck («Hesteskoen») makes the rare
  ones more likely.
  Rerolls and banishes, supplier packages from bosses, and tag passives for weapon classes. All weapons aim at the
  nearest lawyer.
- **Brotato-style stats:** critical hits, armour, regeneration, dodge and luck, all shown on a stat sheet with every
  weapon's numbers at every level-up. Lawyers have frustration bars and every hit shows a number with the weapon's icon.
- **Linear difficulty with events:** the curve is a straight line until overtime, with scheduled events on every
  shift (lunch rush, printer queue, partner meeting) and rare ones rolled per day (coffee break, free lunch, server crash).
- **Capture-point events:** now and then you are called to a fixed spot on the map (snacks at Jacobs, a game
  of ping-pong, a meeting). To take it you hold a circle for 15 seconds. Only you count: lawyers in the circle do
  not block it. The circle shrinks from 55 to 30 px as the progress fills. Progress drains twice as fast when you step
  out and resets after 4 seconds outside. Closing rings of lawyers come while you hold it, and from 5:00 there are
  also «Haster!» senders. Taking it gives a permanent bonus and a free level.
- **Game over with the boss Thomas (v7.5, new jump in v7.6):** when the shift is lost (energy gone or a boss's
  countdown ran out), the screen cuts to black and the boss Thomas throws himself at you with his arms out.
  - The jump is 13 choppy frames of 60 ms. He starts tilted and starts shouting halfway.
  - It is comic, with no horror effects, and the only sounds are a «svisj» and a «dunk».
  - Then «DU HAR FÅTT SPARKEN» shows on black for 5 seconds before the statistics, with the reason under it
    (v8.0.3): which boss's countdown ran out, or that the energy did.
  - It can be skipped after 0.5 s and turned off in the settings.
  - It never touches the result.
  - `?debug=jumpscare` plays it right away.

  In player-facing text the weapons are now called «hjelpemidler»; the code still says `weapons`.
- **Slow, deliberate levelling (v7.3):** a steep experience curve, one level at a time (exactly one card per level),
  experience bonuses summed under a +50 % cap, and no combination before 7:00. A good player gets the first
  combination around 10 minutes, and you cannot get everything in one round.
- **Tickets never disappear:** experience is always paid in full, but the points go stale after 10 seconds (down to
  25 %). Stale tickets turn yellow and merge into case piles, and the rare «Sky-synk» pickup pulls every ticket on
  the map to you.
- **Diverse, procedurally composed lawyers**, including a ranged type that sends «Haster!» emails, and rare
  **partners** (elites) with a crown, a big frustration bar and a trait: an aura that shields their neighbours,
  delegating to juniors when helped, or a telegraphed dash.
- **Four different bosses in a fixed order** (the consultant at 3:00, the multifunction printer at 6:00, Anonymous
  and her friends at 9:00 and the final boss at 12:00, who returns every 3 minutes after that), each with its own
  telegraphed attacks. Bosses are mandatory: if a boss's countdown
  runs out, you're fired («Du har fått sparken!») and the shift ends.
- **"Today's shift" (Dagens vakt) and the run seed:** the *structure* of the shift is seeded from today's date
  (Europe/Oslo) and is the same for everyone all day: when the bosses come, when the office events and the
  capture-point events come and which ones, the difficulty curve, where the energy drinks and «Sky-synk» appear, and
  when and where the urgent case comes. Everything else is new in every round, from a run seed made with
  `crypto.getRandomValues` when the round starts: the upgrade cards offered, where and when ordinary lawyers appear
  and which types, ring waves and flocks, drops (cookies, Ny PC, packages), «Dobbel skjerm», crits, dodges, the
  ping-pong launch direction and other weapon randomness, the details of the bosses' attacks, and the lawyers' looks.
  The run seed is saved with the leaderboard entry and shown in the debug overlay; `?debug&seed=<seed>` replays a
  round (such a replay is never submitted). The start screen still shows «Dagens vakt: [date]».
- **Shared daily leaderboard** using a tiny Node.js server with built-in SQLite. It resets at midnight Norwegian time.
- Keyboard (WASD/arrow keys) and touch (virtual joystick), with settings for volume, screen size, UI scale,
  minimap, screen shake, reduced flashing, hit numbers and frustration bars. Sound is off by default.

## Weapons, passives and combinations

Every weapon goes from level 1 to 9 (one level per card). At level 9, with its passive at any level, the combination is offered as a highlighted «level 10» card; after it the weapon takes no more cards. Passives go to level 5. The caps live in one place, `CONFIG.limits` in `js/config.js`, and the debug overlay warns if anything ever goes over them. New in v7.2 (Endringsprompt 6) is marked in **bold**.

| Weapon (level 1–9) | Added | + Passive | = Combination (level 10) | Combination added |
| --- | --- | --- | --- | --- |
| Skru av og på | original | Ekstra RAM | Full omstart | original |
| Toner-kast | original | Papirskuff | Kontorprinteren fra helvete | original |
| Passord-reset | original | Raskere SSD | Tofaktor | original |
| HDMI-kabelen | original | Lang skjøteledning | Kabelkaos | original |
| Fjernstyring | original | Admin-rettigheter | Domene-admin | original |
| Trådløse mus | original | Nye batterier | Musematta | original |
| Ctrl+Z | original | Hurtigtaster | Ctrl+Alt+Del | original |
| Oppdateringsstrålen | original | Shopkeeperen | Tvungen oppdatering | original |
| Teams-varsel | original | Dobbel skjerm | Allmøte på Teams | original |
| Skytsengelen | original | Større boks | Himmelsk serviceavtale | original |
| Støydempende headset | original | Ergonomisk stol | Hjemmekontor | original |
| Ping-pong | v7.0 | Joggesko | Ping of Death | v7.0 |
| Livvakten | v7.0 | Brannmur | Neste generasjons brannmur | **new in v7.2** |
| Skytsengelen (level 9 or combined) + Livvakten (level 9 or combined) | v7.0 | Shopkeeperen | The Matrix (special) | v7.0 (Livvakten combined also accepted from **v7.2**) |

| Passive (level 1–5) | Added | Effect per level | Used in combination |
| --- | --- | --- | --- |
| Ekstra RAM | original | +10 % større område på alle våpen. | Full omstart |
| Papirskuff | original | +5 % hjelp på alle våpen. | Kontorprinteren fra helvete |
| Nye batterier | original | +10 % varighet og hastighet på våpen. | Musematta |
| Raskere SSD | original | −8 % tid mellom hver aktivering av våpen. | Tofaktor |
| Joggesko | original | +8 % bevegelseshastighet. | Ping of Death |
| Større boks | original | +20 maks energi og fyller opp 20 energi. | Himmelsk serviceavtale |
| Lang skjøteledning | original | +25 % større radius for å plukke opp ticket-lapper. | Kabelkaos |
| Admin-rettigheter | original | +10 % hjelp på alle våpen. | Domene-admin |
| Dobbel skjerm | v3 | +5 % sjanse for at et våpen aktiveres to ganger på rad. | Allmøte på Teams |
| Hurtigtaster | v3 | +12 % fart på prosjektiler, bumeranger og kjeder. | Ctrl+Alt+Del |
| Ergonomisk stol | v3 | −6 % skade fra treff. | Hjemmekontor |
| Shopkeeperen | v3 (renamed v7.0) | +8 % erfaring fra ticket-lapper. | Tvungen oppdatering, The Matrix |
| Kaffemaskin | v5–6 (other developer) | +5 % kritisk sjanse (kritiske treff gir ekstra hjelp). | – |
| Mekanisk tastatur | v5–6 (other developer) | +25 % hjelp fra kritiske treff. | – |
| Overtid | v5–6 (other developer) | +15 % hjelp på alle våpen, men −4 % bevegelseshastighet. | – |
| Hev-senk-pult | v5–6 (other developer) | +0,35 energi per sekund i regenerering. | – |
| Brannmur | v5–6 (other developer) | +6 % sjanse for å unngå et treff helt. | Neste generasjons brannmur (**new in v7.2**) |
| Hesteskoen | v5–6 (other developer) | +25 % flaks: sjeldnere kort oftere, og +12 % sjanse for et fjerde kort. | – |
| Kastekurs | v6 (other developer) | +15 % hjelp fra prosjektilvåpen: Toner-kast, Ctrl+Z, Teams-varsel og Ping-pong. | – |
| Nettverkssertifisering | v6 (other developer) | +15 % hjelp fra kjedevåpen: Passord-reset og Fjernstyring. | – |
| Åpent landskap | v6 (other developer) | +15 % hjelp fra områdevåpen: Skru av og på, Trådløse mus, HDMI-kabelen og Oppdateringsstrålen. | – |
| Sommervikar | v6 (other developer) | +15 % hjelp fra hjelperne: Skytsengelen, Livvakten og Støydempende headset. | – |
| Sikkerhetskopi | v6.1 (other developer) | Overlever ett dødelig treff per vakt per nivå (maks nivå 3) og får halv energi tilbake. Max level 3 since Endringsprompt 12. | – |
| Takknemlige advokater | v6.1 (other developer) | +0,04 energi for hver advokat du hjelper. | – |
| Post-it-blokk | v6.1 (other developer) | Lappene gir full erfaring og full poengverdi i 2 sekunder lenger. | – |
| Bonusordning | v6.1 (other developer) | +10 % poeng fra lapper, hastesaker og bosser. | – |
| Termos | v6.1 (other developer) | Energidrikken gir +10 energi og sukkerkicket varer 2 sekunder lenger. | – |
| Vaktmester | v6.1 (other developer) | −15 % treghet fra papirbunker, blekk og ventemusikk. | – |

## Requirements

- **Node.js 22.5 or newer** (uses the built-in `node:sqlite`, so you don't need `npm install`).
- A modern browser: Chrome, Edge, Firefox or Safari.

## Quick start

```bash
git clone <your-repo-url> help-desk-survivors
cd help-desk-survivors
npm start
```

Then open <http://localhost:3000>.

`npm start` is the same as `node server/server.js`. There are no dependencies to install.

**On Windows without Node.js** (but with VS Code installed), run `start.ps1`. It uses the Node runtime that
ships with VS Code:

```powershell
powershell -ExecutionPolicy Bypass -File start.ps1
```

> The game has to be served over http(s). Opening `index.html` directly from disk (`file://`) won't work,
> because browsers block ES modules there.

### Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `DATA_DIR` | `server/data` | Where the leaderboard database (`leaderboard.db`) is stored |
| `TRUST_PROXY` | off | Set to `1` behind a reverse proxy, so submissions are rate-limited per caller (last `X-Forwarded-For` entry) instead of per proxy |
| `STORE` | `sqlite` | Set to `json` to keep the leaderboard in plain files (`leaderboard.json`, `runs.json`) instead of SQLite. Use it when `DATA_DIR` is a network share, such as `/home` on Azure App Service |

Example: `PORT=8080 DATA_DIR=/var/lib/hds node server/server.js`

## How to play

- **Move:** WASD or arrow keys, or drag a finger on touch screens. You never aim or attack; all weapons fire automatically.
- **Level-up cards:** click, or press **1**, **2** or **3**.
- **Pause:** Esc or P, or the pause button on touch screens.
- Pick up the yellow tickets while they are fresh (they never disappear, but their points go stale). Look for
  **energy drinks** and the **Sky-synk** cloud around the map (follow the green arrow), and follow the gold arrow when
  you are called to a capture point.
- **Bosses** show a big countdown at the top of the screen. Help them before it runs out, or you're fired. Every
  boss attack is warned (a pose, a light or a «!») just before it comes, so watch the boss and dodge.

## Deployment

**Everything on one server (recommended):** copy the repository to a server, run `npm start` (for example
as a systemd service, Windows service or `pm2`), and share the URL. The server delivers both the game and
the leaderboard API.

- Only `index.html`, `css/`, `js/` and `fonts/` are served publicly. The server code and database are not.
- Behind a reverse proxy (nginx, IIS, Caddy), forward both `/` and `/api/` to the Node server and set
  `TRUST_PROXY=1`. Otherwise every player shares the proxy's address and the whole office shares one rate limit.
  Only set it when a proxy really is in front: the header is trusted as-is.
- Keep `DATA_DIR` on a normal local disk, not in a OneDrive/Dropbox-synced folder, because syncing can lock SQLite files.
- The server rejects unrealistic scores and rate-limits submissions. This is light anti-cheat meant for a
  friendly internal competition.

### Azure App Service (automatic deploy from GitHub)

`.github/workflows/deploy.yml` deploys every push to `main`. It runs the simulator (a `NEI` from a determinism
check stops the deploy), stages only the runtime files (`index.html`, `package.json`, `css/`, `js/`, `fonts/`,
`assets/`, `video/`, `server/`), smoke-tests that package and pushes it to the web app.

One-time setup in Azure:

1. Create a **Linux** App Service on Basic B1 or higher with the **Node 22 LTS** stack. Keep it at one instance:
   the leaderboard is a local file and the rate limiter lives in memory.
2. App settings: `DATA_DIR=/home/data` (the persistent share; the code folder is replaced on every deploy),
   `STORE=json`, `TRUST_PROXY=1` and `SCM_DO_BUILD_DURING_DEPLOYMENT=false`. Startup command:
   `node server/server.js`. Turn on Always On and HTTPS Only.
   `STORE=json` matters: `/home` is a network share, and SQLite's file locking is not reliable on it. With plain
   JSON files no database is involved at all.
3. Give the service principal behind the organization secrets `ACR_CLIENT_ID` / `ACR_CLIENT_SECRET` the
   *Website Contributor* role on the web app (Access control (IAM) → Add role assignment).
4. Custom domain (for example `spill.example.no`). In the web app, open **Custom domains → Add custom domain**
   and copy the *Custom Domain Verification ID*. In the domain's public DNS zone add:

   | Type | Host | Value |
   | --- | --- | --- |
   | `CNAME` | `spill` | `<app>.azurewebsites.net` (directly, not through another CNAME) |
   | `TXT` | `asuid.spill` | the Custom Domain Verification ID |

   Validate and add the domain, then choose **App Service Managed Certificate** (free, renews itself, needs Basic
   or higher) and the binding *SNI SSL*. Nothing in the game refers to its own host name, so no setting changes.
   The managed certificate is validated from the internet. If the app is locked down (step 5, or IP restrictions),
   expect to upload your own certificate instead.
5. Optional, internal-only access: add a private endpoint in the VNet the office VPN reaches, bind the host name
   with your own certificate, and point internal DNS at the private endpoint.

One-time setup in GitHub (Settings → Secrets and variables → Actions):

| Kind | Name | Value |
| --- | --- | --- |
| Repository variable | `AZURE_WEBAPP_NAME` | Name of the web app |
| Repository secret | `AZURE_TENANT_ID` | Entra tenant ID |
| Repository secret | `AZURE_SUBSCRIPTION_ID` | Subscription that holds the web app |
| Organization secret | `ACR_CLIENT_ID`, `ACR_CLIENT_SECRET` | Already exist. Make sure they are shared with this repository |
| Repository variable | `DEPLOY_RUNNER` | Optional. Label of a self-hosted Linux runner (see below) |

These are repository-level values, not environment ones: the job does not name a GitHub environment, so
environment secrets and variables are not read. When the client secret is rotated in the organization, the
deploy keeps working as long as the organization secret is updated.

**The deploy has to reach the app's deployment site (`<app>.scm.azurewebsites.net`).** With a public app this
just works. A private endpoint (step 5) makes that site private too, so GitHub's own runners cannot deploy to it.
In that case pick one:

- Keep public network access enabled, set the main site's access restrictions to deny everything, and give the
  *Advanced tool site* its own rules that allow the deploy. Players still only get in through the private endpoint.
- Or run the job on a self-hosted Linux runner inside the network and set `DEPLOY_RUNNER` to its label.

The first deploy happens on the first push to `main` after the setup above, or from **Actions → Deploy to Azure →
Run workflow**. Afterwards, check the log stream for `Toppliste-lagring: JSON-fil (/home/data)` and
`Stoler på X-Forwarded-For fra proxyen (TRUST_PROXY).` If either line is missing or says something else, an app
setting from step 2 is not in place. The scoreboard is the two files in `/home/data`; copy them to back it up.

**Static hosting only:** `index.html`, `css/`, `js/` and `fonts/` can go on any static host. For example,
`python -m http.server` works for local testing. The game is fully playable, but it shows "Topplisten er
utilgjengelig" (leaderboard unavailable) until `/api/leaderboard` and `/api/score` respond. To use different
storage, replace `fetchLeaderboard(date)` and `submitScore(entry)` in `js/leaderboard.js`.

### Leaderboard API

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| `GET` | `/api/leaderboard` | `?date=YYYY-MM-DD&name=<name>` | `{ date, top: [...], own, count }` (top 20, plus your own rank; each entry has `fired`) |
| `POST` | `/api/score` | `{ name, date, character, score, time, helped, maxMult, fired }` | `{ ok, improved, spot }` |
| `POST` | `/api/run` | `{ date, character, skin, time, score, helped, weapons: [{id, level, evo}], passives: [{id, level}], combos: [id] }` | `{ ok }` (anonymous run for the statistics page; no name or seed is stored) |
| `GET` | `/api/stats` | `?period=today\|all` | `{ period, date, runs, helped, characters, weapons, passives, combinations }` (counted on the server) |

## Project structure

```
index.html            Page and menus
css/style.css         Menu and HUD styling
fonts/                Pixel font «KontorPiksel» (generated, CC0)
js/config.js          ALL balance numbers (weapons, enemies, curve, characters …)
js/game.js            Game state and fixed-timestep update (60 per second)
js/player.js          The player (movement, energy, pickups)
js/enemies.js         Lawyers and spawning
js/bosses.js          The four bosses: order, countdown («fired»), attacks and enemy projectiles
js/weapons.js         Weapons and combinations
js/upgrades.js        Level-up cards and passives
js/tickets.js, js/score.js   Tickets / energy drinks / new PC, points and multiplier
js/map.js             Office map layout (zones, decorations, doors, capture-point spots)
js/capture.js         Capture-point events (take a spot on the map for a permanent bonus)
js/renderer.js        World renderer (640 × 360 pixel art)
js/hud.js             HUD and minimap
js/figures.js         Characters and lawyers (palette-indexed pixel grids)
js/sprites.js, js/icons.js, js/pixel.js, js/pixelfont.js   Graphics
js/settings.js, js/sound.js, js/input.js   Settings, sound (Web Audio), keyboard/touch
js/leaderboard.js     Leaderboard client
js/main.js, js/ui.js  Game loop, menus, debug mode
js/film.js            Film mode for recording the intro video (?debug=film only)
server/server.js      Static file server + leaderboard API (SQLite)
tools/                Balance simulator, weapon measurement, font generator
tools/trailer/        The intro video: script (manus.js), recorder, compositor, music, MP4/WebM writers
video/                The intro video (intro.webm in the game, intro.mp4 for the intranet), subtitles, thumbnail
```

## Intro video

The start screen has a «Slik spiller du» button that plays `video/intro.webm` over the whole window, and new players
are asked once if they want to see it. The file is only loaded when it is shown, and it follows the sound settings.

The video is made from real footage of the game with one command (Chrome or Edge must be installed; no other tools):

```
npm run trailer
powershell -File tools/node.ps1 tools/trailer/make-trailer.js   # Windows without Node.js
```

It takes about three minutes. The recorder serves the game locally, opens it headless in film mode
(`?debug=film&opptak`) at 1920 × 1080, sets up and records every shot in `tools/trailer/manus.js` frame by frame
(the test player does the walking), and the compositor adds the texts, transitions and the original chiptune music,
encodes with WebCodecs (H.264 + AAC, VP9 + Opus) and writes `video/intro.mp4`, `video/intro.webm`,
`video/intro_tekst.srt` and `video/intro_miniatyr.png`. To change a text or a shot, edit `manus.js` and run it again.
`--stills` also saves one finished picture per shot for a quick check; `--to <seconds>` stops early.

## Development tools

| Command | What it does |
| --- | --- |
| `npm run simulate` | Bots play full runs in seconds and report survival times, plus determinism checks |
| `npm run measure-weapons` | Measures help per second for every weapon at level 9, as its combination (level 10) and The Matrix |
| `npm run bot-test` | The automatic test player plays 2 × 120 rounds with different run seeds and characters, and reports round length, combination timing (earliest, mean, median), player level per minute, where the experience came from, per-character results, help per second per weapon, bosses' fire rates, capture points and card offer counts. `--nybegynner`, `--fokus` (all-in on one combination) and `--alle` add the other groups |
| `npm run build-font` | Rebuilds `fonts/kontorpiksel.ttf` from the glyphs in `js/pixelfont.js` |
| `npm run trailer` | Records and builds the intro video in `video/` (see «Intro video») |

On Windows without Node.js: `powershell -File tools/node.ps1 tools/simulate.js`.

**Debug mode:** add `?debug` to the URL for a performance overlay (FPS, frame time, entity counts, memory,
help per second per weapon, level-up pace) and buttons to skip time, level up, spawn bosses, start each capture-point
event, drop a Sky-synk and run a 5-minute stress test.
`?debug&utenGPU` forces software rendering (the worst case for an office PC). `?debug=karakterer` shows a
preview of the four playable characters, the final boss and Anonymous. `?debug=boss1` … `?debug=boss4` jumps straight to
that boss with a typical build for the time. `?debug=film` is film mode for recording the intro video (HUD on/off,
camera zoom, the test player with directions, a fixed day and run seed, made-up leaderboard data; `hds.film` in the
console). Runs where debug buttons were used are never submitted to the leaderboard.

## Customising

All balance numbers are in **[`js/config.js`](js/config.js)**, with a comment on every field. That includes
character names, titles, starting weapons and bonuses (`CONFIG.characters`), the bosses' names, lines,
countdowns and attacks (`CONFIG.bosses`), the elites (`CONFIG.elites`), the events (`CONFIG.events`), the card
tiers and effect modifiers (`CONFIG.upgrades`), and each weapon's `base` numbers and `growth` rules (one card = one
step of one rule; counts have a hard cap for performance). See [DOKUMENTASJON.md](DOKUMENTASJON.md)
(Norwegian) for how to tune difficulty, edit the map and change the graphics.

## License

No license has been chosen yet. Add a `LICENSE` file before publishing if others should be allowed to reuse the code.
The pixel font in `fonts/` is CC0 (see `fonts/LISENS.txt`).
