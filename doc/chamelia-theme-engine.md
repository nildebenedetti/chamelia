# Chamelia Theme Engine

This document explains how `utils/theme.js` turns a brand's `theme_config` into
live CSS custom properties, and exactly what happens in the DOM when the user
switches contract or when the mascot's mood changes.

It describes the implementation in:

- `utils/theme.js` — theme resolution and DOM writing
- `components/BrandExperience.jsx` — brand selection, mood state, effect trigger
- `components/BrandSwitcher.jsx` — contract selection buttons
- `components/ChatPanel.jsx` — forwards chat API mood updates
- `app/layout.js` — `next/font` family variables
- `app/globals.css` — `:root` fallback defaults and component styling
- `utils/functions.js` — frontend projection that passes `themeConfig` through

---

## 1. Mental model

The theme engine does **not** inject stylesheets, toggle component classes, or
store theme state in React. It writes **inline CSS custom properties and data
attributes on `<html>`** (`document.documentElement`). Every component consumes
those variables through CSS, so changing one element restyles the entire page.

There are two kinds of updates:

1. **React updates** — `BrandExperience`/`BrandScene` change state, re-render,
   and (when the contract changes) remount the keyed scene.
2. **Imperative DOM writes** — `applyTheme()` runs in `useEffect` after the
   React commit and updates `document.documentElement.style` and dataset/theme
   attributes.

No fetch happens during contract switching: every brand, including its
`themeConfig`, is already present in the initial client props.

---

## 2. Theme data flow

```text
config/chamelia-base.json or Supabase brand row
        │
        ▼
transformForFrontend(data)          utils/functions.js
        │  themeConfig = data.theme_config
        ▼
<BrandExperience brands={...} />    components/BrandExperience.jsx
        │
        ▼
<BrandScene brand={activeBrand} mode={...} />
        │  mood state = brand.defaultMood ?? 'neutral'
        │  moodOverrides = getMoodOverrides(brand.themeConfig, mood)
        ▼
useEffect(() => applyTheme(brand.themeConfig, moodOverrides, {
  brandId: brand.brandId,
  mood,
  mode,
}), [...dependencies])
        │
        ▼
document.documentElement
  - inline CSS variables (--chamelia-*, --bs-*)
  - data-bs-theme="light" | "dark"
  - data-brand="<brandId>"
  - data-mood="<mood>"
  - data-mode="base" | "brand"
```

`themeConfig` is passed through unchanged by `transformForFrontend`; it is not
schema-validated. Unknown keys are ignored by the engine, and missing supported
keys fall back to `FALLBACK_THEME`.

---

## 3. Building the variable map

### 3.1 `buildThemeVariables(themeConfig, moodOverrides)`

This is a pure function: it produces a plain object of CSS variable names to
values without touching the DOM.

It merges three layers:

1. `FALLBACK_THEME` (complete default palette, fonts, radii, shadows)
2. `themeConfig` (brand-specific values, including nested `fonts`, `radii`,
   `shadows`)
3. `moodOverrides` (mood-specific overrides; also merged into nested
   `fonts`/`radii`/`shadows`)

Higher layers win. This guarantees a complete map even for partial configs and
is why the engine can be unit tested or reused for SSR previews.

### 3.2 Base token mapping

| `theme_config` key | Custom property | Bootstrap aliases |
| --- | --- | --- |
| `bg_app` | `--chamelia-bg-app` | `--bs-body-bg` |
| `bg_surface` | `--chamelia-bg-surface` | `--bs-secondary-bg`, `--bs-tertiary-bg`, `--bs-card-bg` |
| `text_primary` | `--chamelia-text-primary` | `--bs-body-color`, `--bs-emphasis-color`, `--bs-heading-color` |
| `text_muted` | `--chamelia-text-muted` | `--bs-secondary-color`, `--bs-tertiary-color` |
| `accent_primary` | `--chamelia-accent-primary` | `--bs-primary`, `--bs-link-color` |
| `camellia_flower` | `--chamelia-camellia-flower` | — (used by motifs and ASCII avatar) |
| `border_subtle` | `--chamelia-border-subtle` | `--bs-border-color`; also `--bs-border-color-translucent` at 60% alpha |
| `fonts.font_body` | `--chamelia-font-body` | `--bs-body-font-family` |
| `fonts.font_display` | `--chamelia-font-display` | — |
| `fonts.font_mono` | `--chamelia-font-mono` | — |
| `radii.sm` | `--chamelia-radius-sm` | `--bs-border-radius-sm` |
| `radii.md` | `--chamelia-radius-md` | `--bs-border-radius` |
| `radii.lg` | `--chamelia-radius-lg` | `--bs-border-radius-lg` |
| `radii.pill` | `--chamelia-radius-pill` | `--bs-border-radius-pill` |
| `shadows.sm` | `--chamelia-shadow-sm` | `--bs-box-shadow-sm` |
| `shadows.md` | `--chamelia-shadow-md` | `--bs-box-shadow` |
| `shadows.lg` | `--chamelia-shadow-lg` | `--bs-box-shadow-lg` |

Radii and shadows can also be supplied as flat keys (`radius_md`,
`shadow_lg`, etc.); the flat key wins over the nested object.

### 3.3 Derived values

The engine computes companion colors so CSS never has to do color math:

| Variable | Derivation |
| --- | --- |
| `--chamelia-accent-strong` | accent mixed 18% toward black |
| `--chamelia-accent-soft` | accent at 16% alpha |
| `--chamelia-accent-glow` | accent at 16% alpha |
| `--chamelia-accent-line` | accent at 45% alpha |
| `--chamelia-accent-contrast` | `#0B1020` or `#FFFFFF` based on accent luminance |
| `--chamelia-accent-rgb` | accent as `r, g, b` triple |
| `--bs-primary-rgb`, `--bs-link-color-rgb` | same accent triple |
| `--bs-primary-bg-subtle` | accent at 16% alpha |
| `--bs-primary-border-subtle` | accent at 32% alpha |
| `--chamelia-bg-raised` | surface mixed 8% toward accent |
| `--chamelia-border-soft` | border at 60% alpha |
| `--chamelia-flower-glow` | camellia flower at 12% alpha |
| `--chamelia-flower-rgb` | camellia flower as `r, g, b` triple |
| `--bs-link-hover-color` | same as accent strong |
| `--bs-focus-ring-color` | accent at 35% alpha |

Color-derived values require valid hex input (3- or 6-digit, with or without
`#`). Invalid hex values are ignored by the color math and fall back to the
base token where applicable.

### 3.4 Font resolution

`app/layout.js` loads six `next/font` families and exposes them as CSS
variables on `<html>`:

- `--font-inter`, `--font-plus-jakarta`, `--font-jetbrains-mono`
- `--font-outfit`, `--font-dm-sans`, `--font-fira-code`

`theme_config.fonts` contains human-readable stacks such as
`"Inter, sans-serif"`. `resolveFontStack()` checks the first family name and,
when it matches an alias in `FONT_FAMILY_ALIASES`, replaces it with the
self-hosted `next/font` variable while preserving the remaining fallbacks:

```text
"Inter, sans-serif" → "var(--font-inter), sans-serif"
```

An unknown family passes through unchanged.

---

## 4. Mood overrides

### 4.1 `getMoodOverrides(themeConfig, mood)`

Mood changes can adjust theme tokens without changing contract. Resolution
priority:

1. **Explicit override**: `theme_config.mood_overrides[mood]` or
   `theme_config.moods[mood]`. If it is an object, it is returned as-is
   (including `{}`).
2. **Derived accent blend** from `MOOD_ACCENT_BLENDS`:
   - `neutral`: no override
   - `proud`: accent mixed 55% toward `camellia_flower`
   - `wink`: accent mixed 35% toward `camellia_flower`
   - `curious`: accent mixed 18% toward `text_primary`
   - `grumpy`: accent mixed 55% toward `#EF4444`

The derived result is `{ accent_primary: <blendedHex> }`. Because
`buildThemeVariables()` recalculates derived colors after merging, overriding
`accent_primary` for a mood also updates accent-soft/glow/rgb/focus variables.

An unknown mood with no explicit override yields `{}`.

---

## 5. `applyTheme()` — the only DOM writer

```js
applyTheme(themeConfig, moodOverrides, { brandId, mood, mode })
```

`applyTheme()` is called from the `useEffect` in `BrandScene`. It returns `null`
when `document` is undefined (server rendering) and otherwise mutates
`document.documentElement`:

### 5.1 Inline CSS variables

1. Calls `buildThemeVariables(themeConfig, moodOverrides)`.
2. For each `[name, value]`:
   - if `value` is `undefined`, `null`, or `''`, calls
     `root.style.removeProperty(name)`;
   - otherwise calls `root.style.setProperty(name, value)`.

This places the variables directly in the `style` attribute of `<html>`, which
overrides the `:root` defaults in `app/globals.css`.

### 5.2 Attributes

| DOM target | Value | Purpose |
| --- | --- | --- |
| `html[data-bs-theme]` | `light` if `bg_app` luminance > 0.5, otherwise `dark` | Lets Bootstrap's mode variables engage |
| `html[data-brand]` | `meta.brandId` (set only if truthy) | CSS/debug hook for active brand |
| `html[data-mood]` | `meta.mood` (set only if truthy) | CSS/debug hook for active mood |
| `html[data-mode]` | `base` or `brand` | Enables mode-specific component CSS |

`globals.css` currently reads `data-mode` in two places:

- `:root[data-mode="brand"] .mascot-stage` — accent border and deeper shadow
- `:root[data-mode="brand"] .chat-panel` — accent border

`data-brand` and `data-mood` are set as styling/debugging hooks but have no
current CSS rules targeting them.

`applyTheme()` never writes to React-owned nodes, never changes `className` on
components, and does not call `setState`.

---

## 6. Timeline: what happens when changing contract

A contract change is triggered by clicking a button in `BrandSwitcher`. Its
`onClick` calls `onSelect(brand.brandId)`, which is `setActiveBrandId` in
`BrandExperience`.

### Step-by-step

1. **State update**: `activeBrandId` changes to the clicked brand's `brandId`.
2. **React re-render**:
   - `activeBrand` is recomputed from the already-loaded `brands` array (no
     network request).
   - `isBase` and `mode` (`'base'` or `'brand'`) are recomputed.
   - `ModeIntro`, `BrandSwitcher`, and `BrandScene` render with new props.
3. **Scene remount**: `<BrandScene key={activeBrand.brandId} ... />` gets a new
   `key`. React unmounts the old `BrandScene` subtree and mounts a new one.
   - Old `MascotStage` and `ChatPanel` DOM/state are discarded.
   - Chat messages, input, error, and image-failure state reset.
   - `BrandScene`'s `mood` state initializes to the new brand's
     `brand.defaultMood ?? 'neutral'`.
4. **Mood overrides computed**: `useMemo` calls
   `getMoodOverrides(newBrand.themeConfig, newMood)`. This does not touch the
   DOM.
5. **React commit**: the browser DOM now contains the new brand's markup and
   text (banner, mascot stage, chat panel, icebreakers, avatar config).
6. **Effect runs after commit/hydration**: the `useEffect` in `BrandScene` calls
   `applyTheme(brand.themeConfig, moodOverrides, { brandId, mood, mode })`.
7. **Root DOM mutations**:
   - CSS variables are written/removed on `document.documentElement.style`.
   - `data-bs-theme` is set to `light` or `dark`.
   - `data-brand`, `data-mood`, and `data-mode` are updated.
8. **Style recalculation and paint**: CSS variables cascade from `<html>` to
   all descendants. Components using those variables restyle, and elements
   with CSS transitions (for example `background-color`, `border-color`,
   `box-shadow`, `color`) animate to the new theme.

### Important consequences

- **No theme fetch**: switching contracts is instantaneous and offline after
  initial page load.
- **No extra React render from theming**: `applyTheme()` is imperative and only
  mutates the root element. The re-render was already caused by
  `activeBrandId`.
- **Chat state resets** because the entire keyed scene remounts, not because of
  `applyTheme()`.
- **Mood resets** to the new brand's `defaultMood` when the brand changes.
- **First paint during a switch** shows the new brand's markup with the old
  root CSS variables until the effect runs; for a frame the new content can
  briefly inherit the previous palette. On normal initial load the base theme
  matches the SSR defaults, so there is no base-theme flash.

---

## 7. Timeline: when mood changes inside a contract

Mood changes do **not** change `activeBrandId`, so `BrandScene` is not
remounted and chat history is preserved.

1. `ChatPanel.sendMessage()` receives a JSON response from `/api/chat`.
2. If `data.mood` is a string, it calls `onMoodChange(data.mood)`, which is
   `setMood` in `BrandScene`.
3. `BrandScene` re-renders.
4. `useMemo` recomputes `moodOverrides` from the same `brand.themeConfig` and
   the new `mood`.
5. The `useEffect` dependencies include `mood` and `moodOverrides`, so it runs
   again and calls `applyTheme()` with the new mood.
6. Root CSS variables may change (for example accent blend), `data-mood` is
   updated, and mood-keyed elements in React (the ASCII `<pre>` and mood badge
   with `key={mood}`) are replaced so their `mood-fade` animation replays.

Mood changes also flow to `ChatPanel` as a prop for the badge label and ASCII
avatar selection.

---

## 8. Server-rendered first paint and CSS defaults

`app/globals.css` declares the base theme variables under `:root`, mirroring
`config/chamelia-base.json`:

- `--chamelia-*` tokens and derived values
- Bootstrap `--bs-*` aliases (the initial CSS omits `--bs-border-color-translucent`
  and `--bs-link-color-rgb`, which `applyTheme()` adds after hydration)
- `body` background gradients and transitions

Because `applyTheme()` only runs in a client `useEffect`:

- Server rendering never accesses `document`.
- The initial HTML already looks like base Chamelia.
- After hydration the effect writes the same base values inline on `<html>` and
  sets `data-bs-theme`, `data-brand`, `data-mood`, `data-mode`.
- If `BrandExperience` is given a non-base `initialBrandId`, the first paint
  uses base defaults until the effect applies the initial brand's theme.

---

## 9. CSS hooks and transitions

Theme changes are consumed through variables such as:

- Surfaces/text/borders: `--chamelia-bg-app`, `--chamelia-bg-surface`,
  `--chamelia-bg-raised`, `--chamelia-text-primary`,
  `--chamelia-text-muted`, `--chamelia-border-subtle`,
  `--chamelia-border-soft`
- Accent treatments: `--chamelia-accent-primary`, `--chamelia-accent-strong`,
  `--chamelia-accent-soft`, `--chamelia-accent-glow`,
  `--chamelia-accent-line`, `--chamelia-accent-contrast`,
  `--bs-primary*`, `--bs-link-*`, `--bs-focus-ring-color`
- Motifs/ASCII: `--chamelia-camellia-flower`, `--chamelia-flower-glow`,
  `--chamelia-flower-rgb`
- Typography/geometry: `--chamelia-font-*`, `--chamelia-radius-*`,
  `--chamelia-shadow-*`

Elements transition only the properties explicitly listed in `globals.css`
(for example chat panel background/border/shadow, mascot stage background/
border/shadow, body background/color, and buttons). A root variable change
invalidates styles for descendants and those transitions animate the change.

---

## 10. Quick debugging checklist

- Inspect `<html>` in DevTools:
  - inline `style` should contain `--chamelia-*` and `--bs-*` variables;
  - attributes should include `data-bs-theme`, `data-brand`, `data-mood`,
    `data-mode`.
- If clicking a brand changes markup but not colors, check:
  - the brand object has `themeConfig` populated from `theme_config`;
  - the `BrandScene` effect is running;
  - expected keys match the token map above (snake_case).
- If only mood colors do not change, check:
  - the chat response actually returns a string `mood`;
  - `onMoodChange` is wired to `setMood`;
  - `theme_config.mood_overrides`/`moods` keys match the mood name, or the
    mood is one of the built-in blend moods.
- If fonts do not change, verify the family is registered in
  `FONT_FAMILY_ALIASES` and loaded in `app/layout.js`; otherwise the raw CSS
  font stack is used.
- For pure inspection without touching the DOM, import
  `buildThemeVariables(themeConfig, getMoodOverrides(themeConfig, mood))` in a
  test or Node script.
