# Donburi Ramen Bar — Digital Menu 🍜

A mobile-first digital menu for **Donburi Ramen Bar**, a ramen restaurant in Gijón (Spain). Customers scan a QR code on the table and get the menu on their phone; the owner edits sections and dishes from a password-protected admin panel, and changes appear instantly.

The whole app — website, API and database — runs serverless on the **Cloudflare Developer Platform**.

- **Live menu:** https://donburi-ramen-bar.com
- **Specification:** [`requirements.md`](requirements.md) (in Spanish) is the source of truth for features and the test plan. Requirement IDs such as `CL1.2.4` or `PIA5` used below and in test names refer to it.
- **Language:** the user interface and API messages are in Spanish; code and this README are in English.

---

## Contents

1. [Features](#features)
2. [Technology stack](#technology-stack)
3. [Architecture](#architecture)
4. [Code design](#code-design)
5. [Serverless infrastructure](#serverless-infrastructure)
6. [Test suite](#test-suite)
7. [Local development](#local-development)
8. [Deploying to Cloudflare](#deploying-to-cloudflare)
9. [Project structure](#project-structure)
10. [Status and roadmap](#status-and-roadmap)

---

## Features

### Public menu (`/`)
- Opening screen with the restaurant logo, an illustration of an octopus eating ramen, centred and as large as the screen allows, with the restaurant's name in Japanese running down right beside it; a bouncing **"Carta"** arrow invites the customer to scroll down (tapping it scrolls smoothly to the menu).
- Sections (starters, ramen, stir-fries, desserts, drinks…) with a centred title and its **Japanese title** underneath (e.g. *Ramen* / ラーメン).
- Each section can be collapsed (−) and expanded (+) with a smooth animation.
- Each dish shows name, optional description and price, joined by a thin line; spicy dishes show **one to three chilli peppers** 🌶️ and new ones a small blue **¡NUEVO!** badge.
- A small **"Alérgenos"** button appears at the top right on reaching the menu: customers pick their allergies and their symbols appear under the dishes that contain them; with none selected, dishes show no symbols (the button shows how many are selected).
- Empty sections — and an empty menu — show *"Work In Progress..."*.
- The logo hides while scrolling down and comes back, smaller and without its lettering, when scrolling up.
- Sharing the link (e.g. on WhatsApp) shows a preview with the restaurant logo.
- Footer with address, a tap-to-call phone number, WhatsApp (its own number) and Instagram icons, and a copyright notice.
- Warm, light design: the menu is read on a parchment panel with rounded corners, decorated with sparse fine-line cherry blossoms in pastel red, with a large, soft *seigaiha* (wave) pattern on the opening screen and around the panel on wide screens; bold dish names and prices, dark heavier descriptions and generous spacing between sections for readability; espresso-coloured text, **Shippori Mincho** typeface, terracotta frame and footer.

### Admin panel (`/admin/`)
- Protected by **Cloudflare Access**: only the restaurant's own account can sign in.
- Create, rename and delete sections (with an optional Japanese title); deleting asks for confirmation and removes the section's dishes.
- Create, edit and delete dishes: name, optional description, price and spiciness level (0–3).
- Activate or deactivate each dish with a sliding switch: inactive dishes disappear from the public menu, and so does a section whose dishes are all inactive.
- Mark or unmark each dish as new with the outlined "NUEVO" button of its create and edit forms.
- Add or remove each dish's allergens from the "+ Añadir alérgenos" drop-down list of its create and edit forms.
- Reorder sections, and the dishes within each section, by **drag and drop** (mouse, touch or keyboard).
- Section titles are unique across the menu and dish names unique within a section (case-insensitive); duplicates are rejected with a clear error and nothing changes.

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | [React 19](https://react.dev/) + TypeScript, built with [Vite](https://vite.dev/) |
| Drag & drop | [dnd-kit](https://dndkit.com/) (`@dnd-kit/core`, `sortable`, `modifiers`) |
| Typography | [Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho), self-hosted via `@fontsource` |
| Backend / API | [Cloudflare Workers](https://developers.cloudflare.com/workers/) (TypeScript, no framework) |
| Static hosting | [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) |
| Database | [Cloudflare D1](https://developers.cloudflare.com/d1/) (serverless SQLite) |
| Authentication | [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/) (Zero Trust) + JWT verification with [`jose`](https://github.com/panva/jose) |
| Tooling | [Wrangler](https://developers.cloudflare.com/workers/wrangler/), [`@cloudflare/vite-plugin`](https://developers.cloudflare.com/workers/vite-plugin/), [oxlint](https://oxc.rs/) |
| Tests | [Vitest](https://vitest.dev/), [`@cloudflare/vitest-plugin`](https://developers.cloudflare.com/workers/testing/vitest-integration/), [Testing Library](https://testing-library.com/), [Selenium WebDriver](https://www.selenium.dev/) + headless Chromium |

---

## Architecture

The app is a **single Cloudflare Worker** that serves both the React single-page app (as static assets) and a small JSON API backed by a D1 database. There is no separate frontend host and no server to manage.

```mermaid
flowchart LR
    Customer["📱 Customer<br/>(QR code)"]
    Admin["🧑‍🍳 Admin<br/>(restaurant account)"]

    subgraph Cloudflare["Cloudflare edge"]
        Access["Cloudflare Access<br/>(protects /admin,<br/>/api/section, /api/dish)"]
        subgraph Worker["Worker: donburi-web<br/>donburi-ramen-bar.com"]
            Router["Router<br/>worker/index.ts"]
            Auth["JWT check<br/>worker/auth.ts"]
            Assets["Static assets<br/>(React SPA)"]
        end
        D1[("D1 database<br/>donburi-db")]
    end

    Customer -- "GET / and /api/menu" --> Router
    Admin -- "/admin, write API" --> Access
    Access -- "signed JWT" --> Router
    Router --> Auth
    Router --> Assets
    Router -- "SQL" --> D1
```

**How a request flows:**

1. **Public pages and assets** (`/`, scripts, styles, images, fonts) are served directly from Workers Static Assets. Unknown paths fall back to `index.html` (single-page-app routing).
2. **`/api/*` and `/admin*`** always run through the Worker first (`run_worker_first` in `wrangler.jsonc`).
3. **`GET /api/menu`** is public: the Worker reads the menu from D1 and returns it as JSON, without inactive dishes (`Cache-Control: no-store`, so edits show instantly).
4. **Admin routes** are protected twice:
   - **Cloudflare Access** sits in front of `/admin`, `/api/section` and `/api/dish`. Unauthenticated visitors are redirected to the Cloudflare login, where the owner receives a one-time code by email.
   - **The Worker itself** then verifies the Access JWT (signature, issuer and audience) and checks that the token's email is in the `ADMIN_EMAILS` secret. This second barrier keeps the panel closed even if the Access policy were loosened by mistake, and also covers preview URLs that bypass the Access application.
   - If any of the authentication settings is missing, admin routes **fail closed** (HTTP 500) rather than open.

### REST API

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/menu` | public | Public menu: sections in order, each with its active dishes (sections with only inactive dishes are left out) |
| `GET` | `/api/section` | admin | Whole menu, inactive dishes included |
| `POST` | `/api/section` | admin | Create a section `{ title, titleJa? }` |
| `PUT` | `/api/section/:id` | admin | Rename a section `{ title, titleJa? }` |
| `DELETE` | `/api/section/:id` | admin | Delete a section and all its dishes |
| `PUT` | `/api/section/order` | admin | Reorder sections `{ sectionIds: [...] }` (must list every section) |
| `POST` | `/api/dish` | admin | Create a dish `{ sectionId, name, description?, price, spiciness?, active?, isNew?, allergens? }` (by default active, not new and without allergens) |
| `PUT` | `/api/dish/:id` | admin | Update a dish `{ name, description?, price, spiciness?, active?, isNew?, allergens? }` (`active`, `isNew` and `allergens` are kept when omitted) |
| `PUT` | `/api/dish/order` | admin | Reorder the dishes of a section `{ sectionId, dishIds: [...] }` (must list every dish of that section) |
| `DELETE` | `/api/dish/:id` | admin | Delete a dish |

Errors are returned as `{ "error": <code>, "message": <Spanish text> }`, and the admin panel shows the message as-is:

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid body (missing name, negative price, spiciness outside 0–3…) |
| 401 | `UNAUTHORIZED` | Missing or invalid Access token |
| 403 | `FORBIDDEN` | Valid token, but the email is not an administrator |
| 403 | `FORBIDDEN_ORIGIN` | Write request with an `Origin` other than the site itself (CSRF protection) |
| 404 | `NOT_FOUND` | Unknown section, dish or route |
| 409 | `SECTION_EXISTS` / `DISH_EXISTS` | Duplicate section title / dish name in the section |
| 409 | `ORDER_CONFLICT` | Reorder list doesn't match the current sections or dishes (stale page) |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | `POST`/`PUT` body not sent as `application/json` (CSRF protection) |
| 500 | `AUTH_NOT_CONFIGURED` | Access settings or `ADMIN_EMAILS` missing (fail closed) |

---

## Code design

The code is written in a functional style: plain TypeScript **types and modules** on the backend and **function components and hooks** on the frontend, with no class hierarchy. The domain model and the module structure are shown below.

### Domain model

The API types live in [`shared/types.ts`](shared/types.ts) and are imported by both the Worker and the React app, so both sides always agree on the data shape.

```mermaid
classDiagram
    direction LR
    class Menu {
        sections: Section[]
    }
    class Section {
        id: number
        title: string
        titleJa: string | null
        dishes: Dish[]
    }
    class Dish {
        id: number
        sectionId: number
        name: string
        description: string | null
        price: number  «euros»
        spiciness: number  «0–3»
        active: boolean
        isNew: boolean
        allergens: Allergen[]
    }
    Menu "1" *-- "0..*" Section : ordered
    Section "1" *-- "0..*" Dish : ordered, cascade delete
```

### Database schema (D1)

Created by the SQL files in [`migrations/`](migrations), applied in order:

| Table | Column | Notes |
|---|---|---|
| `sections` | `id` | `INTEGER PRIMARY KEY` |
| | `title` | `TEXT UNIQUE COLLATE NOCASE` |
| | `title_ja` | `TEXT`, optional (migration 0004) |
| | `"order"` | `INT`, position on the menu (migration 0002; `order` is a reserved word, so it is always quoted) |
| `dishes` | `id` | `INTEGER PRIMARY KEY` |
| | `section_id` | `REFERENCES sections(id) ON DELETE CASCADE` |
| | `name` | `TEXT COLLATE NOCASE`, `UNIQUE (section_id, name)` |
| | `description` | `TEXT`, optional |
| | `price_cents` | `INTEGER ≥ 0` (the API exposes euros) |
| | `spiciness` | `INTEGER 0–3` (migration 0003, replaced the old `is_spicy` flag) |
| | `"order"` | `INT`, position within its section (migration 0005) |
| | `active` | `INTEGER 0/1`, 1 by default (migration 0006) |
| | `is_new` | `INTEGER 0/1`, 0 by default (migration 0007) |
| | `allergens` | `TEXT`, comma-separated allergen keys, empty by default (migration 0008) |

Uniqueness is enforced by the database itself, so two simultaneous requests can never create duplicates; the Worker maps the constraint error to a `409`.

### Backend modules (`worker/`)

```mermaid
flowchart LR
    index["index.ts<br/>router + HTTP mapping"] --> validation["validation.ts<br/>parse & validate bodies"]
    index --> auth["auth.ts<br/>Access JWT + ADMIN_EMAILS"]
    index --> db["db.ts<br/>D1 queries"]
    validation --> types["shared/types.ts"]
    db --> types
```

| Module | Responsibility |
|---|---|
| [`index.ts`](worker/index.ts) | Entry point (`fetch` handler). Routes `/api/*` and `/admin*`, calls auth for protected routes, maps results to HTTP status codes and Spanish error messages, and hands everything else to the static assets. |
| [`auth.ts`](worker/auth.ts) | Reads the Access token (`Cf-Access-Jwt-Assertion` header or `CF_Authorization` cookie), verifies it against the team's public keys with `jose`, and checks the email against `ADMIN_EMAILS`. Returns `ok` or a reason (`missing_token`, `invalid_token`, `forbidden_email`, `not_configured`). |
| [`validation.ts`](worker/validation.ts) | Turns untrusted JSON into typed inputs (`SectionInput`, `DishInput`, `SectionOrderInput`, `DishOrderInput`), or returns a validation message. |
| [`db.ts`](worker/db.ts) | All SQL. Maps rows to domain types (cents ↔ euros, `title_ja` ↔ `titleJa`), runs multi-statement changes (delete a section with its dishes, reorder sections or dishes) as atomic batches, and reports `not_found` / `conflict`. |

### Frontend modules (`src/`)

```mermaid
flowchart TD
    App["App.tsx<br/>picks page by URL"] --> MenuPage
    App --> AdminPage
    MenuPage --> Hero
    MenuPage --> MenuSection
    MenuPage --> Footer
    MenuPage --> Logo
    MenuPage -.-> useShowOnScrollUp["hooks/useShowOnScrollUp"]
    MenuPage --> AllergenFilter
    AllergenFilter --> AllergenOptions
    AllergenPicker --> AllergenOptions
    AllergenFilter -.-> useReached["hooks/useReached"]
    MenuSection --> AllergenList
    MenuSection --> NewBadge
    MenuSection --> SpicyIcon
    AdminPage --> AdminSection
    AdminPage --> SectionForm
    AdminSection --> ActiveSwitch
    AdminSection --> AllergenList
    DishForm --> AllergenPicker
    DishForm --> NewToggle
    AdminSection --> DishForm
    AdminSection --> SectionForm
    AdminSection --> ConfirmDialog
    AdminPage -.-> useSortableSensors["hooks/useSortableSensors"]
    AdminSection -.-> useSortableSensors
    MenuPage -.-> api["api.ts"]
    AdminPage -.-> api
    AdminSection -.-> api
```

| Area | Files | Notes |
|---|---|---|
| Routing | [`App.tsx`](src/App.tsx), [`routes.ts`](src/routes.ts) | No router library: `/admin…` renders the admin panel, anything else the menu. |
| Public menu | [`pages/MenuPage.tsx`](src/pages/MenuPage.tsx), [`components/`](src/components) | `Hero` (opening screen), `MenuSection` (collapsible section), `NewBadge`, `SpicyIcon`, `AllergenList` and `AllergenFilter` (symbols drawn in `AllergenIcon`), `Footer`, `Logo` (full or compact variant). |
| Admin panel | [`pages/AdminPage.tsx`](src/pages/AdminPage.tsx), [`components/admin/`](src/components/admin) | `AdminSection` (one draggable section whose dishes form their own sortable list), `ActiveSwitch`, `NewToggle`, `AllergenPicker`, `SectionForm`, `DishForm`, `ConfirmDialog`. Reloads the menu after every change; reordering (sections and dishes) is optimistic and rolls back on error. Drag sensors are shared via `hooks/useSortableSensors.ts`. |
| Data access | [`api.ts`](src/api.ts) | Typed `fetch` wrapper for every endpoint; turns error responses into `ApiRequestError` with the server's message. |
| Behaviour | [`hooks/useShowOnScrollUp.ts`](src/hooks/useShowOnScrollUp.ts) | Reports scroll direction and whether the page is at the top, to hide, show or shrink the logo header. |
| Configuration | [`config.ts`](src/config.ts), [`format.ts`](src/format.ts) | Restaurant address, phone, WhatsApp and Instagram, copyright holder; price (`es-ES`, EUR) and spiciness label formatting. |
| Styling | [`index.css`](src/index.css), [`App.css`](src/App.css), [`assets/`](src/assets) | Design tokens (colours, font), layout, phone breakpoint (`max-width: 599px`) and the SVG/WebP artwork. |

---

## Serverless infrastructure

Everything runs on Cloudflare's network; there are no servers, containers or VMs to maintain. All of it fits within Cloudflare's free tiers for a restaurant menu.

| Resource | Name | Purpose | Defined in |
|---|---|---|---|
| Worker | `donburi-web` | Runs the API and serves the SPA | `wrangler.jsonc` (`main: worker/index.ts`) |
| Custom domain | `donburi-ramen-bar.com` | Public address; Cloudflare manages its DNS record and certificate | `wrangler.jsonc` `routes` |
| workers.dev address | `donburi-web.donburi-ramen.workers.dev` | Original address, kept active | `wrangler.jsonc` `workers_dev` |
| HTTP → HTTPS redirect | *Always Use HTTPS* | Redirects plain HTTP requests | Cloudflare dashboard (SSL/TLS → Edge Certificates) |
| Static assets | binding `ASSETS` | The Vite build (HTML, JS, CSS, fonts, SVGs, WebPs) | `wrangler.jsonc` `assets` |
| D1 database | `donburi-db`, binding `DB` | Sections and dishes | `wrangler.jsonc` `d1_databases`, schema in `migrations/` |
| Variables | `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` | Identify the Access team and application (not secret) | `wrangler.jsonc` `vars` |
| Secret | `ADMIN_EMAILS` | Comma-separated list of administrator emails | `wrangler secret put` (never in the repo) |
| Access application | self-hosted, one application covering both hostnames | Login in front of `admin`, `api/section`, `api/dish` | Cloudflare Zero Trust dashboard |
| Access policy | Allow → Emails | Only the restaurant's account may sign in | Cloudflare Zero Trust dashboard |

**Design choices:**
- **One Worker, one origin.** The SPA and the API share the same origin, so there is no CORS to configure (the Worker never sends `Access-Control-Allow-*` headers and answers preflights with 405), and the Access session cookie automatically covers the API calls made by the admin panel.
- **The Worker runs first only where it must.** Static files are served straight from the edge cache; only `/api/*` and `/admin*` execute Worker code.
- **D1 as the single source of truth**, with no images stored: only text and numbers, as required by the specification.
- **Defence in depth.** Cloudflare Access is the gatekeeper; the Worker re-verifies the token and the email and fails closed. The local-only `DEV_AUTH_BYPASS` flag lives in `.dev.vars`, which is never deployed or committed. Writes are also protected against CSRF (AD1.2.1) regardless of the Access cookie's `SameSite` setting: before authenticating, the Worker rejects `POST`/`PUT`/`DELETE` requests whose `Origin` is not the site itself (403 `FORBIDDEN_ORIGIN`) and `POST`/`PUT` bodies not sent as `application/json` (415 `UNSUPPORTED_MEDIA_TYPE`), the only content type a cross-site form cannot send without a CORS preflight.
- **Copyright protection of the artwork.** The opening illustration (octopus and lettering) is published as screen-resolution WebPs with an XMP copyright notice (the vector original is kept out of the site and the repo); the page carries `<meta name="robots" content="noimageindex">`, and [`public/_headers`](public/_headers) adds `X-Robots-Tag: noindex, noimageindex` to every built asset, so the illustration and logos stay out of image search. The link-preview image, [`public/compartir.jpg`](public/compartir.jpg) (1200×630, used by the Open Graph tags in `index.html`), carries the same notice and header. The footer shows a copyright notice (requirement CL1.3.5).
- **Search engines (CL1.9).** `public/robots.txt` allows everything except `/admin` (never block `/api/menu`: Google needs it to render the menu) and points to `public/sitemap.xml`. `index.html` sets the canonical URL to the custom domain, so the workers.dev copy is not indexed, and carries schema.org JSON-LD: `WebSite` (the site name shown in results) and `Restaurant`, which must be kept in sync with `src/config.ts` (PIC7 checks it). The favicon (the logo drawing without the lettering, on a parchment disc: `donburi-logo.svg` with a square viewBox and a clipPath) is deliberately left out of the `X-Robots-Tag: noindex` rules, or Google would not show it. This works without running the Worker for `/`, so crawling does not use the free-plan request quota. Indexing itself is requested in Google Search Console (URL-prefix property, verified by `public/google70384bd59669a4d1.html`: do not delete it, Google re-checks it periodically); for local searches the Google Business Profile matters most.
- **Configuration as code.** `wrangler.jsonc` is the source of truth for bindings: every deploy replaces the Worker's bindings with what the file says, so change bindings there rather than in the dashboard.

---

## Test suite

All tests run with **Vitest**, split into three projects (see [`vitest.config.ts`](vitest.config.ts)). Test names reference the requirement IDs in `requirements.md`.

| Suite | Count | Runs in | What it covers |
|---|---|---|---|
| **worker** — [`test/worker/`](test/worker) | 106 | The real Workers runtime (workerd) via `@cloudflare/vitest-plugin`, with a local D1 | Every API endpoint: validation, uniqueness, cascade delete, section and dish reordering, Japanese titles, spiciness, active/inactive and new dishes, allergens, error codes. Authentication: JWT signature/issuer/audience/expiry with locally generated keys, the `ADMIN_EMAILS` second barrier, and fail-closed behaviour. CSRF protection: foreign and `null` origins, non-JSON bodies, no CORS grants. |
| **client** — [`test/client/`](test/client) | 43 | jsdom with React Testing Library; `fetch` is stubbed | Menu rendering (empty states, peppers, collapse, Japanese titles, footer links, opening screen, logo hide/compact on scroll) and admin flows (create/rename/delete sections with confirmation, add/edit/delete/activate dishes, validation and server errors). |
| **e2e** — [`test/e2e/`](test/e2e) | 32 | Selenium WebDriver driving headless Chromium against a real dev server | The integration test plan from `requirements.md` — **PIC1–PIC7** (public menu) and **PIA1–PIA16** (admin) — plus Japanese titles (CL1.2.6), drag-and-drop reordering of sections and dishes with a real pointer and the keyboard (AD1.1.4.1, AD1.1.2.2.4.1), the logo scroll behaviour, the opening screen and the image-protection measures. |

The **worker** and **client** suites clean the database or stub the network before each test. The **e2e** suite starts its own dev server on port 5317 with a separate local database (`.wrangler/e2e-state`), applies the migrations, and seeds and resets data through the API, so it never touches your development data.

```bash
npm test                 # worker + client suites (~5 s)
npm run test:e2e         # Selenium suite (~30 s); needs Chromium + chromedriver
npm run test:worker      # API and database only
npm run test:client      # React components only
npm run test:watch       # worker + client, re-run on save

npx vitest run test/worker/api.test.ts           # a single file
npx vitest run --project client -t "collapse"    # tests whose name matches
npx vitest run --project e2e -t "PIA3"           # one case of the test plan
```

The e2e suite uses `/usr/bin/chromium` and `/usr/bin/chromedriver` by default; override them with `CHROME_BIN`, `CHROMEDRIVER_PATH` and `E2E_PORT`. The PIC3 test opens the real Instagram link, so it needs internet access.

`npm run build` also type-checks the tests, and `npm run lint` runs oxlint.

---

## Local development

### Prerequisites
- [Node.js](https://nodejs.org/) LTS and npm.
- Chromium and chromedriver, only for the Selenium suite.
- No Cloudflare account is needed for local development: Wrangler is installed as a project dependency and runs the Worker and D1 locally.

### First run
```bash
npm install

# Skip Cloudflare Access locally (it only exists in production).
cp .dev.vars.example .dev.vars

# Create the local D1 database and its tables.
npm run db:migrate:local

# Start Vite + the Worker (hot reload for both).
npm run dev
```

- Menu: http://localhost:5173/
- Admin panel: http://localhost:5173/admin/ (no login locally)

The local database lives in `.wrangler/state/` (git-ignored). Each `database_id` in `wrangler.jsonc` gets its own local database, so after changing the ID run `npm run db:migrate:local` again.

### Testing on your phone
Start the dev server on your network and open the "Network" address it prints from a phone on the same Wi-Fi:

```bash
npm run dev -- --host
```

If your machine runs a firewall (for example `ufw`), allow port 5173 from your local network while testing, and remove the rule afterwards. While the server runs with `--host`, anyone on that network can open the admin panel, because local development skips the login.

### Other commands
```bash
npm run build        # type-check everything (including tests) and build for production
npm run lint         # oxlint
npm run preview      # build and serve the production build locally
npm run cf-typegen   # regenerate worker-configuration.d.ts after editing wrangler.jsonc
```

### Restaurant details and artwork
- Address, phone, WhatsApp number (both with country code) and Instagram handle: [`src/config.ts`](src/config.ts).
- Logo, frame, footer band, background pattern and opening illustration: [`src/assets/`](src/assets). The illustration is split in two black, transparent WebPs with an XMP copyright profile: `pulpo-y-cuenco.webp` (714×1163, cut out of the owner's PNG: white made transparent, lettering removed) and `letras-japonesas.webp` (242×1773, rendered from the vector original, shown beside the octopus). The originals are not in the repo. If the artwork changes, add the profile with ImageMagick (`-profile rights.xmp`) and update `--octopus-ratio` in `src/App.css`. Copyright holder and year: `copyright` in `src/config.ts`. The seigaiha pattern colours are hard-coded in `seigaiha.svg`; keep them in sync with `--paper` in `src/index.css`. The cherry blossoms are `sakura.svg`; their strength is the `opacity` of `.menu-body::before` in `src/App.css`.

---

## Deploying to Cloudflare

You need a Cloudflare account. Steps 1–2 and 4–5 are one-time setup; after that, deploying is just step 6.

### 1. Log in
```bash
npx wrangler login
```

### 2. Create the database and its tables
```bash
npx wrangler d1 create donburi-db
```
Copy the printed `database_id` into `wrangler.jsonc` (`d1_databases[0].database_id`), then:
```bash
npx wrangler d1 migrations apply donburi-db --remote
```
Run the same `migrations apply … --remote` command whenever a new file is added to `migrations/`, **before** deploying the code that needs it.

### 3. First deploy
```bash
npm run deploy
```
This builds the app and publishes the Worker at the custom domain in `routes` (`wrangler.jsonc`; the domain must be in the same Cloudflare account) and at `https://donburi-web.<your-subdomain>.workers.dev` (`workers_dev: true`). To use another domain, change `routes`; a hostname that already has a CNAME record cannot be used. In the dashboard, turn on **SSL/TLS → Edge Certificates → Always Use HTTPS** for the domain. The public menu works straight away; the admin routes return an error until authentication is set up — they fail closed.

### 4. Set up Cloudflare Access
In the Cloudflare dashboard:
1. Open **Zero Trust**, choose a team name and the **Free** plan.
2. Go to **Access → Applications → Add an application → Self-hosted** and add, **in the same application**, three destinations **for each hostname** (the custom domain and the `workers.dev` address) with these paths: `admin`, `api/section`, `api/dish`. Keeping them in one application matters: the Worker accepts a single AUD.
3. Add a policy: **Allow** → Include → **Emails** → the administrator's email.
4. Copy the team domain (`<team>.cloudflareaccess.com`) and the application's **AUD tag** into `wrangler.jsonc`:
   ```jsonc
   "vars": {
     "ACCESS_TEAM_DOMAIN": "<team>.cloudflareaccess.com",
     "ACCESS_AUD": "<AUD tag>"
   }
   ```
   These values are identifiers, not secrets (they appear in the login redirect), so they can be committed.

Do **not** use the Worker-level *Access* tab or the "Enable Cloudflare Access" switch on the `workers.dev` route: it would put the public menu behind the login too.

### 5. Store the administrator email as a secret
```bash
npx wrangler secret put ADMIN_EMAILS
```
Enter the administrator email (several can be separated by commas). Do this **before** deploying code that requires it; otherwise the admin panel stays locked (HTTP 500) until the secret exists.

### 6. Deploy
```bash
npm run deploy
```

### 7. Verify
On the custom domain (a brand-new domain can take a while to resolve on networks that cached its absence):
- `/` and `/api/menu` load without logging in.
- `/admin/` redirects to the Cloudflare login; after entering the one-time code sent to the administrator's email, the panel opens.
- Any other email is refused by Access; if it ever got through, the Worker answers *"Tu cuenta no tiene permiso para administrar la carta."* (HTTP 403).

To remove everything later: `npx wrangler delete --name donburi-web`, `npx wrangler d1 delete donburi-db`, and delete the Access application and its policies in Zero Trust. The domain registration is separate.

---

## Project structure

```
├── worker/              Cloudflare Worker: router, auth, validation, D1 queries
├── shared/types.ts      API types shared by the Worker and the React app
├── src/                 React app
│   ├── pages/           MenuPage (public) and AdminPage
│   ├── components/      Menu components; admin/ for the panel
│   ├── hooks/           useShowOnScrollUp, useSortableSensors
│   ├── assets/          Logo, frame, footer band, wave and blossom patterns (SVG), illustration in two parts (WebP)
│   ├── api.ts           Typed API client
│   └── config.ts        Restaurant contact details and copyright
├── public/              Favicon, link-preview image (compartir.jpg), robots.txt, sitemap.xml, Google Search Console verification file and _headers (X-Robots-Tag)
├── migrations/          D1 schema, applied in order
├── test/
│   ├── worker/          API + auth tests (workerd)
│   ├── client/          React component tests (jsdom)
│   └── e2e/             Selenium integration tests
├── wrangler.jsonc       Worker, custom domain, assets, D1 binding and Access settings
├── vite.config.ts       Vite + Cloudflare plugin
├── vitest.config.ts     The three test projects
├── requirements.md      Functional requirements and test plan (Spanish)
└── CLAUDE.md            Notes for AI coding assistants
```

---

## Status and roadmap

- [x] Public menu: sections, dishes, Japanese titles, spiciness, collapsible sections, contact footer
- [x] Opening screen and scroll-aware logo header
- [x] Admin panel: CRUD for sections and dishes, drag-and-drop ordering of both
- [x] Cloudflare Access login plus Worker-side token and email verification
- [x] Worker, React and Selenium test suites
- [x] Deployed on Cloudflare Workers + D1, at https://donburi-ramen-bar.com
- [ ] Language switcher (Spanish, English, German, French, Portuguese) — requirement CL1.4
- [ ] QR code for the tables
- [ ] `www` redirect to the main domain
