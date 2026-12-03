# MANNYO Dispatch — standalone public version

**MANNYO Logistics and Hospitality, LLC — Twin Cities, Minnesota**

A dispatch app for 1099 drivers that lives on the public internet, not inside Muse.
The owner and drivers log in from any computer or phone with a web browser.

- **No owned fleet.** Drivers are 1099 independent contractors who use their own cars.
- **Pay:** per stop, per mile, or flat route rate. Client pays → driver gets → MANNYO keeps.
- **Starts empty:** 0 drivers, 0 routes, 0 stops. No demo/sample data in the database.

> ⚠️ The dollar rates in the app ($12 client / $7 driver / $0.50 other = $4.50 MANNYO margin
> per stop) are **examples only**. Replace them with the real contract rates before quoting,
> hiring, or paying anyone.

## What it does

- **Owner login** — full access: Board, Routes, Drivers, Pay.
- **Driver login** — sees only their own assigned routes, marks stops delivered / picked up / failed.
- **Board** — today's routes, with needs-driver / out / completed counts.
- **Routes** — create a route (client, pickup, area, pay basis, client rate, driver rate,
  other cost, miles). Route detail shows stops, a Navigate link (Google Maps search from
  the stop address), and the live client-pays → driver-gets → MANNYO-keeps breakdown.
- **Drivers** — 1099 roster with six checks: licence, insurance, registration, background
  check, W-9, signed agreement. "Ready to dispatch" only when all six are Yes.
- **Pay** — totals owed per driver, plus a pricing calculator.
- **API** — REST API with JWT auth (see below). All endpoints except login/setup require a token.

## Live tracking (v1.2.0)

- **Driver phone:** on an assigned route that is "out", the driver taps **Start sharing my location**. Their phone sends its GPS position every 15 seconds (or when it moves) while the page is open. It stops when they tap stop or log out. Location sharing needs the phone's permission and works on HTTPS (Render) or localhost.
- **Owner:** open the route to see the driver's live position, last-update time and a map link. It refreshes every 20 seconds while the route is open. The route also shows its customer tracking code and a copyable tracking link.
- **Customer:** every route gets a tracking code like `MNY-K7Q2X9`. Share the link `https://<your-app>/track.html?code=MNY-K7Q2X9` — the customer opens it with no login and sees the delivery status, stops and the driver's live position on a map. The public page never shows pay figures or driver details.

## Installable iPhone app (v1.3.0)

The dispatch app is a web app that installs on an iPhone home screen and opens full-screen like a native app — no App Store needed:

- `public/manifest.json` — app name, navy theme, standalone display.
- `public/icon-180.png` / `icon-192.png` / `icon-512.png` / `icon-maskable-512.png` — MANNYO logo on navy, built from `logo-white.png`.
- `public/sw.js` — service worker caching the app shell (pages, scripts, styles, logo) so the installed app opens fast; API calls always go to the network, never a stale copy.
- `index.html` and `track.html` carry the manifest link and iOS meta tags (`apple-mobile-web-app-capable`, `apple-touch-icon`).

**Install on iPhone:** open the live app URL in Safari → tap Share → **Add to Home Screen** → Add. The MANNYO icon appears on the home screen; tapping it opens the app full-screen, signed in as before. Drivers install the same link; customers can install the tracking page the same way. A real App Store listing would need an Apple Developer account ($99/yr) and a Mac/Xcode build — this installable version is the practical path first.

## Run locally

Requires Node.js 22 or newer (the app uses Node's built-in SQLite — no native build step).

```bash
npm install
cp .env.example .env
# Edit .env and set a long random JWT_SECRET, e.g.:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm start
```

Open http://localhost:3000

## First login (owner setup)

1. Open the site. The first time, it shows **"Set up the owner account"** — this only
   appears when no owner exists.
2. Enter your name, email, and a password (at least 8 characters). That creates the
   owner account. Keep that password safe — it is stored only as a bcrypt hash in the
   database, never in a file or in chat.
3. Log in as owner, go to **Drivers**, and add each driver with their email and a
   password. Give the driver that email + password securely (in person or by a private
   message — never in a public post).

## How drivers log in from any computer

Drivers open the same public web address, enter the email and password the owner gave
them, and see only their assigned routes. They do not need Muse, an app install, or
an account of their own — just a browser.

## Deploy publicly — Render (recommended, free tier)

1. Put this folder in a GitHub repository (do **not** commit `.env` or `mannyo.db` —
   they are in `.gitignore`).
2. Go to https://dashboard.render.com → **New + → Web Service** → pick the repo.
3. Settings: **Runtime:** Node (set the Node version to 22 or newer — `package.json`
   already requires Node 22+) · **Build Command:** `npm install` ·
   **Start Command:** `npm start` · **Instance Type:** Free.
4. Under **Environment**, add:
   - `JWT_SECRET` = a long random string (generate one as above)
   - `NODE_ENV` = `production`
5. Click **Create Web Service**. Render gives you a public URL like
   `https://mannyo-dispatch.onrender.com` — that is the address you and drivers use.
6. Open that URL and do the owner setup above.

Note: Render's free tier uses an ephemeral disk, so the SQLite file (`mannyo.db`) can be
lost if the service restarts or redeploys. That is fine for getting started. For a
business-critical database, attach a Render persistent disk (mount it at `/app` and
set `DATABASE_URL` to the file on that disk), or move the data to a hosted database later.

## Deploy publicly — Railway

1. Put this folder in a GitHub repository.
2. Go to https://railway.app → **New Project → Deploy from GitHub repo** → pick the repo.
3. Railway detects Node and runs `npm install` / `npm start` automatically.
4. Under **Variables**, add `JWT_SECRET` = a long random string.
5. Under **Settings → Networking**, generate a public domain. That is your login address.
6. Open it and do the owner setup above. (Same note as Render: add a Railway volume
   for the SQLite file if you want the data to survive restarts.)

## Deploy with Docker

```bash
docker build -t mannyo-dispatch .
docker run -p 3000:3000 -e JWT_SECRET='<your-long-random-secret>' -v mannyo-data:/app mannyo-dispatch
```

## API

Base URL is the site address. Send the login token as `Authorization: Bearer <token>`.

| Method | Endpoint | Who | What |
|---|---|---|---|
| GET | `/api/health` | anyone | Server check |
| GET | `/api/auth/setup-needed` | anyone | Is first-owner setup still open? |
| POST | `/api/auth/setup` | first owner only | `{name, email, password}` → owner + token |
| POST | `/api/auth/login` | anyone with an account | `{email, password}` → user + token |
| GET | `/api/auth/me` | logged in | Current user |
| GET / POST | `/api/drivers` | owner | List / create driver (+ login account) |
| PATCH | `/api/drivers/:id` | owner | Update driver, incl. the six checks |
| GET / POST | `/api/routes` | owner creates; driver lists only theirs | List / create route |
| GET / PATCH | `/api/routes/:id` | owner | Route detail / assign driver / status |
| POST | `/api/routes/:id/stops` | owner | Add a stop |
| PATCH | `/api/stops/:id` | owner or assigned driver | Mark stop delivered / picked_up / failed |
| GET | `/api/pay` | owner (all) / driver (own) | Pay totals per driver |
| POST | `/api/pricing/calculate` | logged in | Pay breakdown for given rates |

Pay math: per stop, client = client rate × stops, driver = driver rate × stops,
other = other cost × stops; per mile uses miles instead of stops; flat uses the
rates as whole-route totals. MANNYO keeps = client − driver − other.

## Files

- `server.js` — Express API + static frontend server + SQLite setup (Node built-in `node:sqlite`)
- `public/index.html`, `public/app.js`, `public/styles.css` — the web app
- `public/track.html` — public customer tracking page (no login, map + live driver position)
- `package.json` — dependencies and `npm start`
- `.env.example` — settings to copy to `.env` (JWT_SECRET, PORT)
- `Dockerfile` — container build
- `README.md` — this file

## Security notes

- No passwords are in this code or in any file. Passwords are hashed with bcrypt
  (bcryptjs) and stored only in `mannyo.db`.
- Set a long random `JWT_SECRET` on every deployment — if it changes, everyone must
  log in again.
- This is a small-business dispatch tool, not legal advice. Keep the 1099 checks in
  the Drivers tab up to date (licence, insurance, registration, background check,
  W-9, signed agreement) and pay drivers per stop / per mile / per route as agreed,
  not by the hour.

## Website bookings (v1.4.0)

The mannyologistics.com website is a separate app, so a customer booking made
there does not reach this app on its own. The website sends each confirmed
booking to this app, which turns it into a route on the board with a tracking
code the customer can follow.

- `POST /api/bookings` with header `x-api-key: <BOOKING_API_KEY>` and a JSON
  body. Accepts flexible field names (the website's exact payload may vary):
  `customer_name` (or `client`/`name`, required), `pickup_address` (or
  `pickup`, required), `dropoff_address` (or `dropoff`/`delivery_address`),
  `area`, `date`, `service`, `price` (or `total`/`client_rate`),
  `customer_email`, `customer_phone`, `external_id` (or `booking_id` — the
  website's booking id, used to ignore duplicate deliveries), and an optional
  `stops` array of `{address, notes}` for multi-stop bookings.
- On success it answers `201` with the created route, its `tracking_code`
  (e.g. `MNY-QJMXY5`) and a `track_url` the website can show the customer.
  The route starts as `needs-driver` with driver pay 0 — the owner assigns a
  driver and sets the driver rate in the app.
- Sending the same `external_id` twice returns the first route with
  `duplicate: true` instead of creating a second one.
- Without the key it answers `401`; if `BOOKING_API_KEY` is not set at all it
  answers `503`. The key must be set on Render (Environment) and in the
  website's booking code — never put it in chat or in a committed file.
- `DELETE /api/routes/:id` (owner login required) removes a route and its
  stops, e.g. to clear a test booking.
