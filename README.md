# Chamelia — Brand Concierge Showcase

Chamelia is an interactive, multi-brand mascot concierge built with Next.js.
A visitor starts with Chamelia in **base mode**, then picks a company contract
from the brand switcher. The page immediately transforms its palette,
typography, mascot, caption and conversational persona — without refetching
configuration or reloading the page.

## Features

- **Base persona + showcase brands** loaded on the server and sanitized before
  reaching the client.
- **Live brand switching** in the browser with no extra API calls for brand
  configuration.
- **Theme engine** that maps each brand's `theme_config` to CSS custom
  properties and Bootstrap variables on `document.documentElement`.
- **Mood-driven mascot presentation**: mood badges, mood-specific ASCII avatars
  and optional mascot images.
- **Conversational agent** backed by Anthropic Claude through LangChain, with
  structured output (`reply`, `mood`, `active_mode`) and Zod validation.
- **Supabase-backed brand contracts** with Row Level Security and a read-only
  sanitized view.

## Tech stack

- [Next.js](https://nextjs.org/) App Router (Server + Client Components)
- React 19
- Bootstrap 5 + custom CSS custom-property theming
- Supabase (`@supabase/supabase-js`)
- LangChain + Anthropic (`@langchain/anthropic`, `claude-haiku-4-5`)
- Zod for structured response validation
- pnpm as package manager

## Getting started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create `.env.local` with:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
CLAUDE_API_KEY=your-anthropic-api-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000 # optional
```

`.env.example` contains placeholder values for all required environment variables, including the server-only `CLAUDE_API_KEY`.

### 3. Prepare Supabase

Run the SQL files in order from the Supabase SQL editor (or your migration
workflow):

1. `lib/supabase/queries/001_create_brands_schema.sql` — creates the
   `public.brands` table, RLS policy, triggers and `brands_json_view`.
2. `lib/supabase/queries/002_seed_brands.sql` — inserts/updates the showcase
   brands (`aegis-apex`, `acorn-mesh`).

The local Chamelia base persona lives in `config/chamelia-base.json` and does
not require a database row.

### 4. Run the app

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
pnpm build
pnpm start
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint (`eslint`) |

## Project structure

```text
app/
  api/chat/route.js        Chat API endpoint and brand contract resolution
  globals.css              Base theme CSS variables and component styles
  layout.js                Root layout, next/font families, metadata
  page.js                  Server page; loads base + showcase brands
components/
  BrandExperience.jsx      Client orchestrator: brand selection, mood, theme effect
  BrandSwitcher.jsx        Brand contract selector
  ChatPanel.jsx            Chat log, icebreakers, input and mood updates
  MascotStage.jsx          Mascot image, name, role, brand line and catchphrase/tagline
config/
  chamelia-base.json       Local Chamelia base persona, theme and avatar config
lib/
  agent/model.js           Anthropic model configuration
  chameliaAgent.js         Prompt invocation, structured response and fallback
  promptBuilder.js         Base-mode and transformed brand prompt assembly
  services/
    brandConfigService.js  Cached loading of base config and Supabase brands
  supabase/
    client.js              Supabase browser/server client from env vars
    queries/               Schema and seed SQL
utils/
  avatar.js                Mascot image path and ASCII avatar lookup
  config.js                BRAND_LIST showcase allowlist
  functions.js             transformForFrontend data sanitizer
  theme.js                 Theme variable builder and DOM theme applier
doc/
  chamelia-ui.md           UI architecture and data flow
  chamelia-agent.md        Agent prompt/mood/response design
  chamelia-theme-engine.md Theme engine and DOM manipulation details
```

## How it works

```text
Server (app/page.js)
  getShowcaseList()
    ├─ config/chamelia-base.json ──► transformForFrontend()
    └─ Supabase brands (BRAND_LIST) ──► transformForFrontend()
            │
            ▼
Client (BrandExperience)
  ├─ selects active brand and current mood
  ├─ renders BrandSwitcher, MascotStage, ChatPanel
  └─ applies theme to <html> via applyTheme()
            │
            ▼
POST /api/chat { slug, messages }
  ├─ resolves active brand row from Supabase
  ├─ builds system prompt (base or transformed persona)
  └─ returns { reply, mood, active_mode }
```

- Brand configuration is loaded once on the server and passed as sanitized
  props, so switching brands is instant and does not fetch configuration.
- `BrandScene` is keyed by `brand.brandId`, so switching brands remounts the
  scene and resets mood/chat state.
- Chat responses can change the active mood; `ChatPanel` forwards it through
  `onMoodChange`, which updates the ASCII avatar, mood badge and theme accents.
- `transformForFrontend()` keeps sensitive/large server fields such as company
  lore out of the browser payload; the chat API reads the full brand row on the
  server for prompt building.

## Adding or changing a showcase brand

1. Add a brand row to Supabase with the required fields: `brand_id`,
   `brand_name`, `contract_title`, `tagline`, `icebreakers`,
   `mascot_identity`, `theme_config`, `avatar_config` and `company_lore`.
2. Add its `brand_id` to `BRAND_LIST` in `utils/config.js` (or seed it in
   `lib/supabase/queries/002_seed_brands.sql`).
3. Add a mascot image at `public/avatars/<slugified-mascot-name>.png`, or
   provide ASCII avatars in `avatar_config` (`mini_by_mood` + `face_ascii` for
   database brands; `ascii_avatars` for the base config).
4. Match `theme_config` keys to the supported tokens documented in
   `doc/chamelia-theme-engine.md`. Fonts should use the families loaded in
   `app/layout.js` (or add your family there and to `FONT_FAMILY_ALIASES`).

## Documentation

- [UI architecture](./doc/chamelia-ui.md) — rendering model, sanitizer, client
  components, theme overview and gotchas.
- [Chamelia agent](./doc/chamelia-agent.md) — prompt design, request lifecycle,
  response schema, moods and testing.
- [Theme engine](./doc/chamelia-theme-engine.md) — token mapping, derived colors,
  mood overrides and every DOM mutation performed when switching contracts.

## Notes and gotchas

- `theme_config` and `avatar_config` are passed through by the sanitizer but are
  not individually schema-validated; malformed optional values are ignored or
  fall back to defaults where supported.
- Brand data is cached with Next.js `'use cache'` (`cacheLife('days')`); changes
  in Supabase can remain stale until the cache is revalidated or the app is
  restarted/redeployed.
- The chat API runs only on the server; `CLAUDE_API_KEY` must never be exposed
  with a `NEXT_PUBLIC_` prefix.
- The Supabase anon key is intentionally public-facing; ensure RLS and
  `brands_json_view` policies match your data exposure requirements.
