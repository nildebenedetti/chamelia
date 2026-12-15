# Chamelia UI Architecture

This document explains how the Chamelia showcase is assembled: how the server
loads brand data, how the client orchestrates the stage, how `theme_config`
becomes a live visual identity, and where the UI touches server-only modules.

It describes the code as implemented today. For the conversational agent
itself (prompt construction, model call, response schema), see
[`doc/chamelia-agent.md`](./chamelia-agent.md).

---

## 1. System overview

The UI is a Next.js App Router page built on three layers:

1. **A Server Component entry point** (`app/page.js`) that loads configuration,
   sanitizes it, and renders the first paint.
2. **A client-side experience layer** (`components/BrandExperience.jsx` and its
   children) that owns brand selection, mood, chat history, and theming.
3. **A theme engine** (`utils/theme.js`) that maps brand tokens to CSS custom
   properties on `document.documentElement`, including Bootstrap 5 overrides.

The result is a page that renders immediately with the Chamelia base persona,
then transforms in place when the user picks a brand — without refetching
configuration.

### File map

| Concern | File |
| --- | --- |
| Page entry (Server Component) | `app/page.js` |
| Root layout, global CSS, `next/font` families | `app/layout.js` |
| Global theme defaults and component CSS | `app/globals.css` |
| Client orchestrator | `components/BrandExperience.jsx` |
| Brand selector | `components/BrandSwitcher.jsx` |
| Mascot stage | `components/MascotStage.jsx` |
| Chat panel | `components/ChatPanel.jsx` |
| Theme engine | `utils/theme.js` |
| Avatar helpers | `utils/avatar.js` |
| Sanitizer / UI projection | `utils/functions.js` |
| Server config loader | `lib/services/brandConfigService.js` |
| Showcase brand list | `utils/config.js` (`BRAND_LIST`) |
| Base persona config | `config/chamelia-base.json` |
| Chat API route | `app/api/chat/route.js` |
| Agent orchestration | `lib/chameliaAgent.js` |
| Prompt assembly | `lib/promptBuilder.js` |
| Supabase client | `lib/supabase/client.js` |

---

## 2. Rendering model: server shell, client stage

`app/page.js` is an async Server Component. It calls `getShowcaseList()` inside
a `try/catch`, prepends the base persona to the returned brands, and passes the
array to the client component:

```jsx
const brands = [showcase.base, ...(showcase.brands ?? [])].filter(Boolean);

return <BrandExperience brands={brands} errorMessage={errorMessage} />;
```

If loading throws, the page does not crash: `errorMessage` is passed down and
`BrandExperience` renders an alert panel instead of the stage.

Only these components are Client Components (`'use client'`):

- `BrandExperience`
- `BrandSwitcher`
- `MascotStage`
- `ChatPanel`

They need interactivity, `useState`/`useEffect`, or DOM access (`applyTheme`
writes to `document.documentElement`). Everything else — config loading, the
chat API, the agent — stays on the server.

### Why config is passed as props

`getShowcaseList()` returns completely sanitized objects, so the client never
needs to call an API to discover brands or themes. That gives:

- a fully server-rendered initial scene;
- instant brand switching;
- no loading state for configuration;
- no brand lore or other sensitive fields in the browser payload.

---

## 3. Data flow from database and local config

### 3.1 Load path

```text
config/chamelia-base.json ──┐
                            ├─► getBaseConfig() ──► transformForFrontend ──┐
                            │      'use cache'                            │
                            │      cacheLife('days')                      │
                            │      cacheTag('baseConfig')                 │
                            │                                             ├─► getShowcaseList()
Supabase public.brands ─────┤                                             │      'use cache'
  BRAND_LIST.map(id)        └─► getBrandFromDB(id) ──► transformForFrontend┘      cacheLife('days')
         │                          select * where brand_id = id                cacheTag('showcaseConfig')
         └──────────────────────────────────────────────────────────────────────────────┘
                                                                                    │
                                                                                    ▼
                                                             { base, brands } ──► app/page.js
                                                                                    │
                                                                                    ▼
                                                                     <BrandExperience brands={...} />
```

Key points:

- `BRAND_LIST` in `utils/config.js` is the allowlist of showcase brands. It
  currently contains `aegis-apex` and `acorn-mesh`. Entries may be plain strings
  or objects with a `brand_id`.
- `getShowcaseList()` loads base and brands concurrently with `Promise.all`.
- Both sources pass through `transformForFrontend()` before leaving the server.
- `getShowcaseList()` is cached with `cacheLife('days')` and tagged
  `showcaseConfig`; the base JSON load is separately cached and tagged
  `baseConfig`. Revalidation must target these tags (or wait for the cache
  lifetime).
- `getInitialConfigList` is a backwards-compatible alias for
  `getShowcaseList`.
- `getConfigByMode({ mode, brandId })` is available for request-time loading:
  it returns the base config for `base`, missing, or `chamelia-base`, otherwise
  fetches the brand row. The showcase page does not use it; it receives the full
  list instead.

### 3.2 The sanitizer contract

`utils/functions.js` → `transformForFrontend(data)` is the boundary between
database rows and the browser. It is an allowlist projection: only the fields
below are returned.

| Field | Source | Used by |
| --- | --- | --- |
| `brandId` | `brand_id` | selection, chat slug, `data-brand` |
| `brandName` | `brand_name` | switcher, banners, stage, chat header |
| `tagline` | `tagline ?? catchphrase` | mascot stage fallback |
| `mascotName` | `mascot_identity.mascot_name` | stage, chat, avatar lookup |
| `mascotRole` | `mascot_identity.role` | stage, brand banner |
| `mascotCatchphrase` | `mascot_identity.catchphrase ?? catchphrase` | mascot stage (preferred over `tagline`) |
| `themeConfig` | `theme_config` | theme engine |
| `avatarConfig` | `avatar_config` | ASCII avatar lookup |
| `icebreakers` | `icebreakers` (must be an array) | chat panel |
| `defaultMood` | `mascot_identity.ui_prompts.default_mood`, default `neutral` | initial mood |

Anything not listed — `company_lore`, `forbidden_styles`, creator profiles, and
so on — is dropped. That data is only read by the server-side prompt builder.

`themeConfig` and `avatarConfig` are passed through as-is. Their contents are
the brand's presentation data, not secrets, but they are not individually
validated; see [Caveats](#10-caveats-and-gotchas).

### 3.3 Base persona

`config/chamelia-base.json` supplies the Chamelia base mode:

- `brand_id: "chamelia-base"`, brand name, tagline, icebreakers;
- `mascot_identity` with name, role, personality, creator profile, UI prompts,
  and `default_mood: "curious"`;
- `theme_config` for the neutral lavender/slate identity;
- `avatar_config.ascii_avatars` keyed by mood.

Its theme values are mirrored as CSS defaults in `app/globals.css`, so the
server-rendered first paint already matches base mode before JavaScript runs.

---

## 4. Client state and component responsibilities

### 4.1 `BrandExperience` — orchestrator

`components/BrandExperience.jsx` owns the only two pieces of top-level state:

- `activeBrandId` — which brand is on stage;
- (inside `BrandScene`) `mood` — the current mascot mood.

Responsibilities:

- Filters incoming brands to those with a `brandId`.
- Resolves the initial brand: requested `initialBrandId` if present, otherwise
  `chamelia-base`, otherwise the first available brand.
- Renders the mode-aware intro (`ModeIntro`), then `BrandSwitcher`, then the
  keyed scene.
- Renders an error panel for `errorMessage`, and a separate empty-state panel
  when no brand is available.

`BrandScene` is keyed by `brand.brandId`:

```jsx
<BrandScene key={activeBrand.brandId} brand={activeBrand} mode={isBase ? 'base' : 'brand'} />
```

The key is deliberate: switching brands remounts the scene, which resets the
mood to the new brand's `defaultMood` and clears the chat history.

Inside `BrandScene`:

1. `mood` starts at `brand.defaultMood ?? 'neutral'`.
2. `getMoodOverrides(brand.themeConfig, mood)` derives mood-specific tokens.
3. A `useEffect` calls `applyTheme(brand.themeConfig, moodOverrides, { brandId, mood, mode })`.
4. `MascotStage` receives only `brand`. `ChatPanel` receives individual props: `slug`, `brandName`, `mascotName`, `icebreakers`, `avatarConfig`, `mood`, and `onMoodChange`.

`mode` is `'base'` or `'brand'`, and is reflected on the root element for
mode-specific CSS. The `active_mode` value returned by the chat API is not used
to drive the UI; the selected brand is the source of truth.

### 4.2 `ModeIntro` — base banner vs. brand banner

Also defined in `BrandExperience.jsx`.

**Base mode** renders `.intro-banner`:

- a `✿ Chamelia · Base mode` pill;
- a short concept headline and two-sentence lead;
- a decorative camellia mark.

**Brand mode** renders `.brand-banner`:

- a filled `Brand treatment active` pill;
- the active brand name;
- “Now speaking with {mascot} — {role}”;
- a `← Return to Chamelia` button wired to
  `setActiveBrandId('chamelia-base')`.

The banner is intentionally compact; the visual weight belongs to the stage and
chat panel below it.

### 4.3 `BrandSwitcher` — selection and mode indicator

`components/BrandSwitcher.jsx` renders one card per brand, including the base
persona. Each card shows:

- a `Signature` / `Live treatment` label;
- two palette swatches read directly from `themeConfig.accent_primary` and
  `themeConfig.camellia_flower` (with CSS-variable fallbacks);
- brand name and mascot name;
- an explicit call to action: `On stage ✓`, `Return to base →`, or
  `Try this brand →`.

The section heading is “Try a brand treatment” and the right side shows a
`Base mode` / `Brand mode` indicator. Selection calls `onSelect(brandId)`; no
fetch occurs. Buttons expose `aria-pressed` and descriptive `aria-label`s.

### 4.4 `MascotStage` — character-first hero

`components/MascotStage.jsx` renders:

- the mascot name as the section heading;
- the mascot image (`next/image`) when available;
- the mascot role;
- a brand line (`"At Chamelia Mascot Concierge Services"` for Chamelia,
  otherwise `At <brandName or brandId>`);
- the catchphrase/tagline (`brand.mascotCatchphrase ?? brand.tagline`) when
  present.

The image source is derived from the mascot name by `utils/avatar.js`. If the
image fails to load, `onError` sets `imageFailed`, which hides the image. The
ASCII avatar and mood badge live in `ChatPanel` and continue to render
independently. `MascotStage` does not receive the mood or compute `isBase`;
`BrandExperience` computes `isBase` from `brandId === 'chamelia-base'` for the
banner/switcher and the `mode` passed to `BrandScene`.

### 4.5 `ChatPanel` — conversation and mood feedback

`components/ChatPanel.jsx` owns:

- `messages` — local conversation history;
- `input`, `isSending`, `error` — form state;
- `listRef` — auto-scroll to the latest message.

It also renders the mood-specific ASCII avatar returned by
`getAsciiAvatar(avatarConfig, mood)` in a `<pre>`, and a mood badge whose label
comes from `MOOD_LABELS`. Both elements are keyed by mood so their CSS entry
animation (`@keyframes mood-fade`) replays on every change; the `<pre>` is
omitted when no ASCII avatar is available.

Layout order: header → ASCII `<pre>` (if available) → mood badge → icebreakers
→ chat log → error → input form.

Behavior:

- Icebreakers render as pills above the log and send their text immediately.
- Submitting trims the input, ignores empty text, and guards against concurrent
  sends with `isSending`.
- History is normalized to `{ role, content }` for `user` and `assistant`
  messages only.
- The request body is `{ slug, messages }`; the slug is omitted if falsy.
- On success: a non-empty string `reply` is required, and a string `mood` is
  forwarded to `onMoodChange` (`setMood` in `BrandScene`), which updates
  `ChatPanel`'s ASCII avatar and badge and re-applies the theme via the
  `BrandScene` effect. `MascotStage` does not display mood.
- On failure: the error message is shown in an `alert`; the user message stays
  in the local history.

Chat state is never persisted or shared between brands; remounting the scene
clears it.

---

## 5. Theme engine

`utils/theme.js` turns a brand's `theme_config` plus optional mood overrides
into a flat map of CSS variables, then writes them to the document root.

### 5.1 Pipeline

```text
theme_config ──┐
               ├─► merge with FALLBACK_THEME ──► derive companion colors ──► buildThemeVariables()
mood overrides ┘        (top level + fonts/radii/shadows)                         │
                                                                                  ▼
                                                              applyTheme() writes inline styles on <html>
                                                              and sets data-bs-theme / data-brand /
                                                              data-mood / data-mode
```

`FALLBACK_THEME` guarantees a complete palette even when a brand supplies only
some tokens. `buildThemeVariables()` is pure and exported, so it can be tested
or reused for SSR previews. `applyTheme()` is the DOM-writing wrapper and
returns `null` on the server.

### 5.2 Token mapping

| `theme_config` key | CSS custom property | Bootstrap variable(s) |
| --- | --- | --- |
| `bg_app` | `--chamelia-bg-app` | `--bs-body-bg` |
| `bg_surface` | `--chamelia-bg-surface` | `--bs-secondary-bg`, `--bs-tertiary-bg`, `--bs-card-bg` |
| `text_primary` | `--chamelia-text-primary` | `--bs-body-color`, `--bs-emphasis-color`, `--bs-heading-color` |
| `text_muted` | `--chamelia-text-muted` | `--bs-secondary-color`, `--bs-tertiary-color` |
| `accent_primary` | `--chamelia-accent-primary` | `--bs-primary`, `--bs-link-color` |
| `camellia_flower` | `--chamelia-camellia-flower` | — (used by motifs and ASCII art) |
| `border_subtle` | `--chamelia-border-subtle` | `--bs-border-color`; also `--bs-border-color-translucent` at 60% alpha |
| `fonts.font_body` | `--chamelia-font-body` | `--bs-body-font-family` |
| `fonts.font_display` | `--chamelia-font-display` | — |
| `fonts.font_mono` | `--chamelia-font-mono` | — |
| `radii.sm/md/lg/pill` | `--chamelia-radius-sm/md/lg/pill` | `--bs-border-radius-sm`, `--bs-border-radius` (md), `--bs-border-radius-lg`, `--bs-border-radius-pill` |
| `shadows.sm/md/lg` | `--chamelia-shadow-sm/md/lg` | `--bs-box-shadow-sm`, `--bs-box-shadow` (md), `--bs-box-shadow-lg` |

`radii` and `shadows` are optional and fall back to the engine defaults. They
may be supplied either nested (`radii.md`) or flat (`radius_md`); the flat form
wins.

### 5.3 Derived colors

The engine derives companion values so components never need color math:

| Variable | Derivation |
| --- | --- |
| `--chamelia-accent-strong` | accent mixed 18% toward black |
| `--chamelia-accent-soft` | accent at 16% alpha |
| `--chamelia-accent-glow` | accent at 16% alpha |
| `--chamelia-accent-line` | accent at 45% alpha |
| `--chamelia-accent-contrast` | `#0B1020` or `#FFFFFF`, by accent luminance |
| `--chamelia-accent-rgb` / `--bs-primary-rgb` / `--bs-link-color-rgb` | accent as an `r, g, b` triple |
| `--bs-primary-bg-subtle` | accent at 16% alpha |
| `--bs-primary-border-subtle` | accent at 32% alpha |
| `--chamelia-bg-raised` | surface mixed 8% toward accent |
| `--chamelia-border-soft` | border at 60% alpha |
| `--chamelia-flower-glow` | camellia flower at 12% alpha |
| `--chamelia-flower-rgb` | camellia flower as an `r, g, b` triple |
| `--bs-link-hover-color` | same as `--chamelia-accent-strong` |
| `--bs-focus-ring-color` | accent at 35% alpha |

These power hover states, focus rings, gradients, chat bubble tints, and the
ambient background glows in `globals.css`.

### 5.4 Fonts

`theme_config.fonts` stores human-readable stacks, for example
`"Plus Jakarta Sans, sans-serif"`. `app/layout.js` self-hosts the supported
families with `next/font/google` and puts their CSS variables on `<html>`:

| Family | Variable |
| --- | --- |
| Inter | `--font-inter` |
| Plus Jakarta Sans | `--font-plus-jakarta` |
| JetBrains Mono | `--font-jetbrains-mono` |
| Outfit | `--font-outfit` |
| DM Sans | `--font-dm-sans` |
| Fira Code | `--font-fira-code` |

`resolveFontStack()` in `theme.js` inspects the first family in the stack and
swaps it for the matching `var(--font-*)`, preserving the remaining fallbacks.
For example:

```text
"DM Sans, sans-serif"  →  "var(--font-dm-sans), sans-serif"
"Inter, sans-serif"    →  "var(--font-inter), sans-serif"
```

This is why brand typography actually changes: the theme value is not a bare
family name that the browser would have to fetch, but a reference to the
self-hosted font. Body text follows `--chamelia-font-body`, headings and the
mascot name follow `--chamelia-font-display`, and the ASCII avatar and mood
badge follow `--chamelia-font-mono`.

If the first family is not in the alias table, the stack is left unchanged. A
new family therefore requires both a `next/font` entry in `app/layout.js` and a
new alias in `utils/theme.js`.

### 5.5 Mood overrides

Moods are more than a badge: they can tint the whole palette.

`getMoodOverrides(themeConfig, mood)` resolves in this order:

1. An explicit `theme_config.mood_overrides[mood]` or
   `theme_config.moods[mood]` object. It is returned as-is.
2. A derived accent blend from `MOOD_ACCENT_BLENDS`:

| Mood | Blend |
| --- | --- |
| `neutral` | none (brand palette unchanged) |
| `proud` | accent mixed 55% toward `camellia_flower` |
| `wink` | accent mixed 35% toward `camellia_flower` |
| `curious` | accent mixed 18% toward `text_primary` |
| `grumpy` | accent mixed 55% toward `#EF4444` |

The override is merged over the brand theme by `buildThemeVariables()`.
`fonts`, `radii`, and `shadows` are deep-merged; every other key is replaced.
So a mood can, for example, supply only `{ accent_primary: '#...' }` and keep
the rest of the brand intact.

Mood changes originate from the chat API response and are applied on the next
render, animating the ASCII face and badge without a layout shift.

### 5.6 Root attributes and mode immersion

`applyTheme()` sets four attributes on `<html>`:

| Attribute | Value | Purpose |
| --- | --- | --- |
| `data-bs-theme` | `light` or `dark`, derived from `bg_app` luminance | lets Bootstrap's own mode variables engage |
| `data-brand` | active `brandId` | CSS hook for brand-specific rules (currently unused) |
| `data-mood` | active mood | CSS hook for mood-specific rules (currently unused) |
| `data-mode` | `base` or `brand` | drives stronger brand-mode treatment |

`globals.css` currently uses `data-mode` in two places:

- `:root[data-mode="brand"] .mascot-stage` — accent border and a deeper
  accent-tinted shadow;
- `:root[data-mode="brand"] .chat-panel` — accent border.

Everything else transforms through the variables themselves: page background,
ambient gradients, surfaces, borders, buttons, chat bubbles, focus rings,
radii, and shadows. Combined with the brand banner and the mode indicator in
the switcher, the base-to-brand shift is deliberately unmistakable.

`data-brand` and `data-mood` are set and ready for future CSS but no rule
consumes them today.

### 5.7 First paint and transitions

- `app/globals.css` declares the base persona's tokens plus their derived
  defaults, so the HTML delivered by the server is already correctly themed.
- `applyTheme()` runs inside `useEffect`, after hydration. Base mode therefore
  looks identical before and after hydration; brand mode is applied on
  selection.
- Theme-bearing elements include color/background/border transitions so the
  switch reads as a transformation rather than a repaint.
- Because the initial brand is the base persona, there is no brand-theme flash
  on first load. Passing a different `initialBrandId` would show a brief
  base-themed paint before the effect runs.

---

## 6. Integration with server modules

### 6.1 Configuration service

`lib/services/brandConfigService.js` is the only module that loads showcase
configuration for the UI. It depends on:

- `node:fs/promises` for `config/chamelia-base.json`;
- `lib/supabase/client.js` for the `brands` table;
- `utils/functions.js` for sanitization;
- `utils/config.js` for the brand allowlist;
- `next/cache` for `'use cache'`, `cacheLife`, and `cacheTag`.

Exports:

| Export | Behavior |
| --- | --- |
| `getShowcaseList()` | cached `{ base, brands }` for the page |
| `getInitialConfigList` | alias of `getShowcaseList()` |
| `getConfigByMode({ mode, brandId })` | base or single-brand config on demand |

`getBrandFromDB(brandId)` uses `.select('*').eq('brand_id', brandId).single()`
and throws a descriptive error if Supabase returns one. It does not filter on
`is_active`; the chat route does (see below).

### 6.2 Chat API

`app/api/chat/route.js` is a separate server path used only for conversation.
It does not call the config service; it queries Supabase directly so it can
pass the full, unsanitized row to the prompt builder.

Flow:

1. Parse JSON; reject malformed bodies and wrong field types with `400`.
2. Normalize `slug`.
3. `resolveContract(slug)`:
   - `null` for missing slug or `chamelia-base`;
   - otherwise `select * from brands where brand_id = slug and is_active = true`.
4. If a non-base slug has no active contract, return `404`.
5. `runChameliaAgent({ contract, messages })`.
6. Return `{ reply, mood, active_mode }`.

`runChameliaAgent()` derives the mode from the contract (`transformed` when
present, otherwise `base`), builds the matching prompt, calls the structured
model, forces `active_mode` to the expected value, and validates the result
with Zod. Generation failures are caught and returned as an in-character
fallback with HTTP 200. Supabase/resolution failures surface as a generic
`500`.

The client only consumes `reply` and `mood`; `active_mode` is informational.

### 6.3 Security boundary

- Brand lore, forbidden styles, creator bios, and the system prompt never leave
  the server: the page only receives the allowlisted projection.
- The Anthropic key is read by `lib/agent/model.js`, which is imported by
  `lib/chameliaAgent.js` (marked `server-only`), so it cannot be bundled into
  client code.
- The Supabase client uses `NEXT_PUBLIC_*` credentials, which are public by
  design; write protection must come from Supabase RLS policies, not from the
  browser.
- `lib/supabase/client.js` throws when the module is first evaluated if its
  environment variables are missing, so a misconfigured deployment fails
  loudly rather than issuing unauthenticated queries.

---

## 7. Avatar handling

`utils/avatar.js` provides two independent representations:

**Image avatar**

`getMascotAvatarSrc(mascotName)` slugifies the mascot name and returns
`/avatars/{slug}.png`:

| Mascot | Path |
| --- | --- |
| Chamelia | `/avatars/chamelia.png` |
| Finley | `/avatars/finley.png` |
| Pip | `/avatars/pip.png` |

The slugifier lowercases, strips accents, and collapses non-alphanumerics to
hyphens. Files live in `public/avatars`. Missing images are hidden by
`MascotStage` (`imageFailed`); the ASCII avatar in `ChatPanel` remains available
independently.

**ASCII avatar**

`getAsciiAvatar(avatarConfig, mood)` supports both data shapes:

- base config: `avatar_config.ascii_avatars[mood]`;
- brand rows: `avatar_config.mini_by_mood[mood]`.

Lookup order: requested mood in `mini_by_mood`, requested mood in
`ascii_avatars`, `neutral` in either collection, then
`avatar_config.face_ascii`. Arrays are joined with newlines; a missing
configuration returns an empty string and `ChatPanel` simply omits the `<pre>`.

---

## 8. Adding a new showcase brand

1. Insert a row in Supabase `public.brands` with a unique `brand_id`, brand
   name, tagline, mascot identity, `theme_config`, `avatar_config`, and
   `icebreakers`.
2. Add the `brand_id` to `BRAND_LIST` in `utils/config.js`; brands not listed
   are never loaded by the showcase.
3. Ensure `theme_config` uses the supported keys (Section 5.2). Optional
   `radii`/`shadows` and `mood_overrides` may be added.
4. If the brand introduces a new font family, add it to `app/layout.js` with
   `next/font` and register its alias in `utils/theme.js`.
5. Add an avatar image at `public/avatars/{mascot-slug}.png`, or rely on the
   ASCII avatar.
6. Set `mascot_identity.ui_prompts.default_mood` if the brand should not start
   neutral.
7. Verify that `is_active` is true if the brand should also answer chat
   requests.

No client-side registration is needed beyond the list and the assets.

---

## 9. Visual structure reference

| Selector | Role |
| --- | --- |
| `.app-shell` | centered page column and spacing |
| `.intro-banner` | base-mode concept header |
| `.brand-banner` | brand-mode status strip and return button |
| `.brand-switcher` / `.brand-option` | brand cards and mode indicator |
| `.brand-scene` | two-column hero split (single column below `992px`) |
| `.mascot-stage` | portrait, name, role, brand line and tagline |
| `.mascot-stage__ascii` / `.mascot-stage__badges` | ASCII face and mood badge, rendered inside `.chat-panel` by `ChatPanel` |
| `.chat-panel` / `.chat-log` | conversation surface |
| `.chat-bubble--user` / `--assistant` | message differentiation |
| `.icebreaker` | clickable prompt pill |
| `.btn-brand` / `.btn-brand-outline` | themed Bootstrap buttons |
| `.mood-badge` | live mood badge (`.mode-badge` styles exist but are unused) |

`@media (max-width: 991.98px)` stacks the hero; at `767.98px` the intro mark is
hidden, banners wrap, and the chat form stacks.

---

## 10. Caveats and gotchas

- **Fonts must be preloaded.** A family that is not loaded in `app/layout.js`
  and aliased in `utils/theme.js` will pass through as a plain CSS family name,
  so it may silently fall back instead of rendering.
- **`theme_config` is not schema-validated.** The sanitizer drops whole
  top-level fields but does not check token types. Invalid hex values make the
  derived colors fall back to the raw token or a safe default; malformed
  structures can produce incomplete variables.
- **Showcase loading ignores `is_active`.** `getBrandFromDB` does not filter on
  it, while the chat route requires `is_active = true`. An inactive brand can
  therefore appear on stage but return `404` when the user chats. Keep the two
  paths consistent.
- **Mood changes only come from chat.** There is no manual mood control. On a
  brand switch, `BrandScene` remounts and resets to `defaultMood`.
- **Chat history is ephemeral.** It lives in `ChatPanel` state, is cleared on
  brand switch, and is not persisted or streamed.
- **Mode is inferred from selection.** The UI does not read `active_mode` from
  the API response; `brandId === 'chamelia-base'` decides base vs. brand.
- **`mascotCatchphrase` is rendered as the stage tagline when present.**
  `MascotStage` displays `brand.mascotCatchphrase ?? brand.tagline`; the base
  config supplies `tagline` only.
- **`data-brand` and `data-mood` are unused hooks.** They are set by
  `applyTheme()` for future CSS but no current rule targets them.
- **Cache freshness.** Showcase data is cached for days under `showcaseConfig`
  and `baseConfig`. Dashboard changes will not appear until those tags are
  revalidated or the cache expires.
- **Conversation state is per-brand by design.** Switching back and forth
  starts each brand's chat fresh; this is a product choice, not a bug.
