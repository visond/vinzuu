# Vinzuu (MVP v0.4)

A customer types their car's VIN (the 17-character vehicle identification number). The system identifies the car, finds the exact spare part number for it,
shows which Kigali shops have it in stock (price, distance, trust label), and lets the customer book a
garage to fit it.

The project is named Vinzuu (from VIN, the vehicle identification number the matching is built around). To
rename it again later, change `APP_NAME` in `server.js`, the `<title>` and `.brand` text in each HTML file
under `public/`, and the name in `package.json`.

## Run it

You need **Node.js 22.13 or newer** (check with `node --version`; the current LTS from https://nodejs.org works).
No database to install: SQLite is built into Node.

```
npm install
npm start
```

Then open http://localhost:3000

| Page | Address | Who uses it |
|---|---|---|
| Welcome / sign in | `/` | Everyone starts here: sign in, or create an account |
| Customer app | `/index.html` | Car owners: find parts, book installation, see "my cars" if signed in |
| Sell on vinzuu | `/sell.html` | Parts shops and garages apply to join (RDB TIN, certificate and front photos) |
| Vinzuu Sellers & Garages | `/business.html` | Approved shops and garages: parts (price and stock), part requests, bookings, jobs, labour prices, reviews |
| Admin console | `/admin.html` | You: applications, customer reports, parts, shop and garage scorecards (edit, suspend), accounts (block), bookings (filter, cancel), reviews, part numbers, charts, admin log, CSV downloads |

**Who can post parts.** Only an admin account. A shop asks for a part from "Request a part"; an admin checks
the photo, part number and price, then approves it. Shops change only their own price and stock.

**Switching places.** Signing in takes each account to its own home: an admin to `/admin.html`, a shop or
garage to `/business.html`, a customer to their garage. Shop, garage and admin accounts get an account menu
(click their name) to switch: an admin to Sellers & Garages (opening any shop or garage read-only, to see what
its owner sees) or the customer site; a shop or garage to the customer site. Customers have no such menu.

**Admin account.** Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`: the server makes that account an
admin when it starts. **More admins:** the person creates a normal account, then an admin clicks
**Make admin** next to it under Customers (and **Remove admin** to undo; the `ADMIN_EMAIL` account always stays). With demo data, `admin@vinzuu.rw` / `Admin-vinzuu1` also works. The old
`ADMIN_TOKEN` header still works for scripts (default `dev-admin-token`, laptop only).

**Session secret.** Also set `SESSION_SECRET` in `.env` to a long random string before you share the
server with anyone. It signs the "you are signed in" cookie; the default is fine for your own laptop only.

## Put it online (Vercel + Turso, both free)

Vercel runs the server; Turso keeps the database. Vercel has no disk that lasts, so online the data lives in
Turso, a hosted database that speaks the same SQL as the local file. On your laptop nothing changes: without
`TURSO_DATABASE_URL`, Vinzuu uses `data/parts.db` as before.

1. **Turso.** Sign up at https://turso.tech, create a database (pick a location near the one you choose for
   Vercel below, for example Europe), then copy its **URL** (`libsql://...turso.io`) and create a **token**.
2. **Vercel.** Sign up at https://vercel.com with your GitHub account, choose **Add New > Project**, and import
   this repository. `vercel.json` already tells Vercel how to run it; leave the build settings as they are.
3. **Settings.** Before deploying (or under **Settings > Environment Variables**, then redeploy), add:

   | Name | Value |
   |---|---|
   | `TURSO_DATABASE_URL` | the `libsql://...` URL from step 1 |
   | `TURSO_AUTH_TOKEN` | the token from step 1 |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | your admin account |
   | `SESSION_SECRET` | a long random string |
   | `ADMIN_TOKEN` | another long random string |
   | `SEED_DEMO` | `false` for real data only (leave it out to load the demo shops and part numbers) |
   | `GOOGLE_CLIENT_ID` | optional, for Google sign-in |
   | `ANTHROPIC_API_KEY` | optional, turns on the "Ask Vinzuu" car help chat (see Car help chat) |

4. **Region.** Under **Settings > Functions**, set the function region close to your Turso database (each
   page asks the database a few questions, so the two should be near each other).
5. **Google sign-in.** Add your Vercel address (`https://<your-project>.vercel.app`) to the Authorized
   JavaScript origins of your Google client ID (see Google sign-in below).

The first visit after a quiet spell takes a moment longer: Vercel starts the server and Vinzuu checks the
database tables. Every push to the repository's main branch deploys again on its own.

## Customer accounts

The welcome page (`/`) lets a customer create an account or sign in with email and password. Once signed
in:
- A car they register gets saved to their account, and shows up as a row of plate chips ("my cars") the
  next time they visit, so they don't have to retype it.
- If they sign in and re-enter a VIN nobody else had claimed yet, that car is adopted into their account.
- The VIN box on the welcome page, and a plain "Continue without an account" link in the sign-in box, go
  straight to the customer app for anyone who does not want to sign up.
- The plate is still asked for when a car is registered, but only as a label: typing a plate never looks a
  car up, because a plate in Rwanda can move to a different car. The VIN is what finds the car.

Creating an account asks for a full name, email, an optional phone number, and a password typed twice.
New passwords need at least 8 characters, an uppercase letter, a number and a special character (checked
in the browser and again on the server). Accounts made before this rule can still sign in.

Passwords are hashed with `scrypt` (built into Node, no extra dependency). Sessions are a signed cookie,
not a database table, so restarting the server does not sign anyone out early.

### Google sign-in

**Optional.** The sign-in box always shows "Continue with Google", but until `GOOGLE_CLIENT_ID` is set in
`.env`, tapping it just says Google isn't available yet and points people to email. Set it and the
button starts working automatically. It works on `localhost`, so you can test it before deploying.

1. Go to https://console.cloud.google.com/ and create a project (for example "Vinzuu").
2. Open **APIs & Services → OAuth consent screen** (newer consoles call it **Google Auth Platform**).
   Choose **External**, fill in the app name, support email and developer email, and save.
   While the app is in "Testing", only the Google accounts you add under **Test users** can sign in.
   Click **Publish app** when you want anyone to be able to.
3. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**. Choose
   **Web application**.
4. Under **Authorized JavaScript origins** add `http://localhost:3000` and `http://localhost` (Google
   needs both for local testing), plus your real domain (for example `https://your-domain.example`) once you deploy.
   No redirect URIs are needed.
5. Copy the client ID (it ends in `.apps.googleusercontent.com`) into `.env` as `GOOGLE_CLIENT_ID`,
   then restart the server.

The client ID is not a secret (it is visible in the page), so there is no client secret to store.
The server verifies every Google sign-in token itself, checking the signature against Google's
published public keys, rather than trusting whatever the browser sends; see `lib/auth.js`.

## Car help chat ("Ask Vinzuu")

Every customer page has an **Ask Vinzuu** button in the bottom-right corner. It opens a chat where
visitors ask about Kia, Hyundai and Toyota cars and simple mechanics questions (warning lights, noises,
service intervals). The browser sends the conversation to `POST /api/chat`; the server (`lib/chat.js`)
checks it and asks Claude, Anthropic's AI model, with a system prompt that keeps it to cars, tells it
never to invent part numbers or prices, and sends anything unsafe (brakes, steering, overheating) to a
garage. Unrelated questions get a polite "I can only help with car questions".

**Turning it on.** It needs an Anthropic API key, which is pay per use:
1. Sign in at https://console.anthropic.com, add a few dollars of credit under **Billing**, and create a
   key under **API keys**.
2. Locally: put `ANTHROPIC_API_KEY=sk-ant-...` in `.env` and restart. Online: add `ANTHROPIC_API_KEY` in
   Vercel under **Settings > Environment Variables**, then redeploy.

The key stays on the server and never reaches the browser or the repository. Until it is set (or if the
account runs out of credit) the chat shows "assistant not available yet" with links to find parts and
book a garage, instead of an error. It uses Claude Haiku 5.5, the low-cost model ($0.10 per million tokens
read and $0.50 per million written, roughly 750,000 words each, so a typical question costs well under a US cent); `CHAT_MODEL`
picks another model. Each visitor may send 12 questions a minute, and only the last 16 messages of a
chat are sent, so one long chat can't run up the bill.

## Looking after the car

Once a car is open in **My garage**, three more sections help its owner look after it (the rules live in
`lib/garagecare.js`):

- **Service schedule with reminders.** Each item (engine oil, filters, brake pads, battery, wipers) shows
  how often it is due and a status: *Good*, *Due soon* or *Change now*. The owner taps **I changed it** to
  note the date (and the mileage then), and the reminder counts from that day. A garage marking a Vinzuu
  job done adds the record for them. **Service history** lists every record. Like the mileage, only the
  car's owner sees its record.
- **Service packages.** One price for a whole job, such as an oil service (engine oil + oil filter + fitting)
  or front brake pads: the cheapest in-stock part that fits this car, plus each garage's own fitting price.
  Grouped by how often the job comes round. Booking a package makes one booking per part, so each shop
  keeps its own part, and the garage sees them together under the package's name.
- **Booking on one screen.** Choosing a garage shows a strip of the next 14 days and the free hours that
  day, taken from the garage's opening hours (Monday to Saturday, 8:00 to 17:00 when it has not written
  them). An hour already promised to another job can't be picked twice. The garage sees the hour asked
  for and confirms it, or offers another.

**Can't find it? Ask us.** The VIN box, the car check, the details form, the parts list and an empty search
each have an **Ask us** button. The question (with the VIN, car or part it is about) goes to the admin
console's **Questions** tab, where the team calls or messages the customer back and marks it answered.

## Try it with the demo data

The first start loads **invented** demo data: fake shops, fake prices, and part numbers that all start with
`DEMO-`. A yellow banner on every page says so. None of it is real.

| Try this | What it shows |
|---|---|
| **Try a demo car** link under the VIN box (homepage or customer app) | Opens the demo Toyota RAV4 in one tap |
| VIN `JTMBK31V996054321` (the example VIN shown in the box), part **Front Brake Pad** | Toyota RAV4 (plate `RXA001A`): three shops, three different trust labels |
| VIN `KNDPM3AC8J7100002`, part **Front Bumper** | A Korea-built Kia Sportage (plate `RXA002B`) gets part `DEMO-KIA-QL-FB-KR` |
| VIN `5XYPG4A38JG100003`, part **Front Bumper** | The same model built in the USA (plate `RXA003C`) gets a different part, `DEMO-KIA-QL-FB-US` |
| VIN `KMHJ3813DHU100004` | Hyundai Tucson (plate `RXA004D`) |
| Any other valid VIN, for example `JTMBK31V996000999` | The "we do not know this VIN yet" registration form |
| Search "brake noise" | Symptom search finds the brake pads |
| Sign up on the welcome page, then register a car | The car is saved to your account; "Change car" now shows it as a tap-to-select chip |
| `/business.html`, `shop1@vinzuu.rw` to `shop5@`, password `Vinzuu-demo1` | Sign in as a demo shop |
| `/business.html`, `garage1@vinzuu.rw` to `garage3@`, or `both@vinzuu.rw` | A demo garage, or an account with both sides |
| `/admin.html`, `admin@vinzuu.rw` / `Admin-vinzuu1`, **Cars** tab | Add, correct, or delete a car directly |
| `/admin.html`, **Reports** tab | A demo customer's report about a shop's price, to look into and close |
| Sign in as `customer@vinzuu.rw`, password `Vinzuu-demo1`, then try the demo car | A customer with past bookings, to rate or report |
| Demo car, **Service packages**, **Book** | Pick a garage, a day and a free hour, then see the request under My bookings and the garage's Jobs |
| Demo car, **Service schedule**, **I changed it** | The reminder for that item starts counting from the date you give |

The demo plates use the `RXA` series, which Rwanda has not issued, so they cannot belong to a real car. The
demo VINs are invented too. A demo database created before the demo cars had VINs gets them filled in on the
next start.

**To start clean (real use):** stop the server, run `npm run reset-db`, then `npm run start:real`.

## Run the tests

```
npm test
```

`TEST_LIBSQL=1 npm test` runs the same tests through the libsql client that Vinzuu uses with Turso (on a
temporary file), so both database paths stay checked.

37 tests cover the algorithms, the trust rules, privacy, access control, accounts, and the admin
add/correct/delete-a-car endpoints. Several were checked by deliberately breaking the rule in the code and
confirming the test failed.

## How it maps to the specification

| Spec | Where |
|---|---|
| Algorithm A: vehicle registration, VIN and WMI decode | `lib/algorithms.js` (`decodeWmi`), `POST /api/vehicles/register` |
| Algorithm B: vehicle to OE part number, with safe fallback | `lib/matching.js` (`findCompatible`) |
| Algorithm C: part number to shops in stock | `lib/matching.js` (`resolveListings`) |
| Algorithm D: distance ranking | `lib/algorithms.js` (`haversineKm`) |
| Algorithm E: confidence to customer badge | `lib/algorithms.js` (`badgeFor`) |
| Database schema | `db.js` |
| REST API | `server.js` |
| Customer accounts, sessions, Google sign-in | `lib/auth.js` |

Safety rules worth knowing:

- **Origin market and generation are never relaxed.** If the engine is unknown the system shows close matches marked
  Unverified. If the build country is unknown and parts differ by country, it asks instead of guessing.
- **Verified Genuine needs three things:** HIGH confidence, the shop says genuine, and the shop is vetted by you.
- **HIGH confidence needs a named verifier** when entered through the admin console.
- **The public API never returns a full VIN, a password, or an owner's phone number.**
- **Customers can fill in blanks on a car record but cannot overwrite existing details.** Only an admin can.
- **A customer never sees another customer's cars.** "My cars" is always scoped to the signed-in account.
- **Admin can delete a car only if it has no booking history**, so deleting one never silently orphans a
  real booking; the database's own foreign key enforces this even if the application check is ever removed.

## Where this differs from the developer specification

These are deliberate, and each one fixes a gap in the spec:

1. `fitment_reference` has an `origin_market` column (blank means "any"). The spec's own business rules said the
   build country must affect matching but the table had nowhere to store it.
2. `shops` has `vetted` and `access_code`. The first gates the Verified Genuine label, the second is the shop login.
3. `vehicles` has `import_source`: where the owner says the car was imported from. It is not used for matching, but
   it collects real data about Rwanda's import channels that you can use in the thesis.
4. A `search_gaps` table records searches we could not answer, which powers the missing-parts report.
5. **A VIN is exactly 17 characters.** The spec allowed 18 for Korean domestic cars. That was a mistake, and the
   code enforces 17 (the letters I, O and Q are never used).
6. `GET /api/parts/listings` also accepts `plate_number`, so a "close match" stays marked Unverified on the results
   screen, and `part_category` for universal parts (wipers, oil, batteries).
7. **New since the original MVP:** a `users` table and customer accounts (not in the original spec at all), and
   `vehicles.user_id` linking a car to the account that registered it.

## Known limits (this is an MVP, not production)

- **The WMI table is a starter list.** `lib/algorithms.js` lists the codes for Toyota, Hyundai and Kia written from
  public directories. Verify it against ISO 3780 or manufacturer data and extend it as you meet new codes.
- **Demo part numbers are invented** (they start with `DEMO-`). Next to them, `lib/oe/<make>.csv` holds about 640 real
  part numbers for Toyota, Hyundai and Kia service parts (filters, spark plugs, brake pads and discs, and a few more),
  each with the catalogue page it was read from. Most come from US-market dealer catalogues, so they are marked LOW
  or MEDIUM confidence until someone checks them against the part in Kigali. Diesel engines are barely covered.
  The admin adds more one by one under **Part numbers**, or many at once with **Import part numbers from a
  spreadsheet** (same columns as those files). The missing-parts report shows where to look next.
- **Shop login is a simple access code and admin login is one token** (not an account like customers get). Fine
  for a pilot with a handful of shops and one operator, not for the public internet.
- **No "forgot password" flow yet.** If a customer forgets their password, the only fix right now is an admin
  resetting it directly in the database, or the customer signing up again with a different email.
- **Photos are stored inside the database.** Move them to file storage (Cloudinary, S3) before you have many shops.
- **WhatsApp works through pre-filled links.** The customer taps to send, so nothing is sent automatically. The
  WhatsApp Business API is the upgrade path.
- **SQLite (locally) or Turso (online).** Fine for a pilot. The schema moves to PostgreSQL with small changes.
- **No visual map yet.** Shops and garages are ranked by distance in a list, with no map view. The data is
  already there (every shop and garage has latitude/longitude, and distance is already computed server-side),
  so this is a frontend addition, not a redesign. Recommended path: Leaflet + OpenStreetMap, which is free
  and needs no API key, rather than the Google Maps JavaScript API, which has required a billing account
  (credit card on file) since Google's March 2025 pricing change, with 10,000 free map loads a month and
  roughly $7 per 1,000 after that. Worth revisiting if the project later wants Street View or satellite imagery.
- **Not built yet:** shops suggesting new part numbers (with auto-upgrade to MEDIUM when a second shop confirms),
  booking status updates, Kinyarwanda and French translations, SMS.

## Project layout

```
server.js            the API and web server
db.js                schema, demo data, loading the real part numbers
lib/dbclient.js      one database interface: a local SQLite file, or Turso online
vercel.json          how Vercel runs the server
lib/partcatalog.js   every part type (134), grouped like a parts catalogue
lib/oe/*.csv         real part numbers with their sources
lib/fitmentcsv.js    reads part-number spreadsheets (CSV)
lib/algorithms.js    pure functions: plate, VIN, WMI, distance, badges
lib/matching.js      database algorithms: part lookup, shop listings, catalog
lib/garagecare.js    service schedule, service packages, garage opening hours and free booking times
lib/auth.js          passwords, session cookies, Google sign-in verification
public/              the web pages (welcome, customer, shop, admin), scripts, styles, fonts
test/*.test.js       the test suite
scripts/reset-db.js  deletes the local database
```
