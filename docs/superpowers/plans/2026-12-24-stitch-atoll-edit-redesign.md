# Stitch “Atoll Edit” UI Redesign Implementation Plan

> **For agentic workers:** Use `superpowers:subagent-driven-development` or
> `superpowers:executing-plans` to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current workbench presentation with the nine-screen Stitch
“Atoll Edit” experience while preserving the real resort data, filtering,
mapping, favorite, comparison, URL-state, and accessibility behavior.

**Architecture:** `App` remains the single business-state owner. Shared state
contracts are migrated first to `favorites`; independent visual components are
then rebuilt in parallel. A single integration pass owns `App.tsx` and the
centralized `src/styles.css`.

**Tech Stack:** Vite, React 19, TypeScript, D3 Geo, Zod, Vitest, Testing
Library, Playwright, centralized CSS.

**Spec:** `docs/design.md` and Stitch reference bundle in
`C:\Users\Luke\AppData\Local\Temp\maldives-stitch-redesign`.

## Global Constraints

- Do not change resort facts in `src/data/islands.ts`.
- Use the existing local GeoJSON, real island coordinates, and D3 projection.
- Keep hard-filter exclusions visible on the map and list.
- Keep the 5-favorite and 3-preference limits.
- Hard-cut to `favorites=` and `maldives-island-picker-state-v2`; ignore old
  `list=` links and v1 localStorage.
- Keep styling centralized in `src/styles.css`.
- Run the narrowest affected tests during implementation and `npm run verify`
  before completion.
- Do not commit generated `dist/`, Playwright reports, or browser artifacts.

## Review Focus

- Old links must not restore the wrong state after the contract change.
- Empty recovery actions must be derived from real filter results.
- The right rail must switch cleanly between list, detail, and closed states.
- Desktop, medium, and 390px mobile layouts must not overlap or overflow.
- Favorite and comparison controls must remain keyboard accessible.

---

### Task 1: Migrate the state contract and recovery API

**Files:**
- Modify: `src/lib/urlState.ts`
- Modify: `src/lib/filter.ts`
- Modify: `src/App.tsx`
- Test: `src/lib/urlState.test.ts`
- Test: `src/lib/filter.test.ts`
- Test: `src/App.test.tsx`

**Interfaces:**

```ts
stateToSearch(filters: FilterState, favorites: string[]): string;
searchToState(search: string, fallback: FilterState): {
  filters: FilterState;
  favorites: string[];
};
getRecoverySuggestions(
  islands: Island[],
  filters: FilterState,
): RecoverySuggestion[];
```

- [x] Replace `shortlist` naming with `favorites` throughout the state layer.
- [x] Serialize favorites as `favorites=` and ignore `list=`.
- [x] Read and write only `maldives-island-picker-state-v2`.
- [x] Generate up to three additive one-step recovery suggestions based on real
  match-count gains.
- [x] Cover contract hard-cut, malformed state, deduplication, and recovery
  counts with tests.

### Task 2: Rebuild independent visual components

**Files:**
- Modify: `src/components/MapPanel.tsx`
- Modify: `src/components/FilterPanel.tsx`
- Modify: `src/components/IslandDetail.tsx`
- Modify: `src/components/CompareTray.tsx`
- Create: `src/components/IslandBrowser.tsx`
- Create: `src/components/EmptyRecovery.tsx`

- [x] Rebuild the map as a vertical coastal chart with all existing controls and
  keyboard behavior.
- [x] Rebuild the filter rail and advanced-filter treatment.
- [x] Add a real-data empty recovery card.
- [x] Split the right rail between a ranked island browser and island detail.
- [x] Rebuild the favorite tray and comparison overlay, including a sticky first
  column on narrow screens.

### Task 3: Integrate the application shell

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/main.tsx`
- Modify: `index.html`
- Modify: `package.json`
- Modify: `package-lock.json`

- [x] Implement the light top bar, 308px filter rail, central map, and 368px
  dynamic right rail.
- [x] Implement the medium-width filter drawer and mobile segmented views.
- [x] Implement the closed/list/detail right-rail state machine.
- [x] Add Noto Serif SC, Noto Sans SC, and Red Hat Mono font assets.
- [x] Keep URL and localStorage writes centralized in `App`.

### Task 4: Rebuild the visual system and responsive behavior

**Files:**
- Modify: `src/styles.css`

- [x] Replace the visual tokens with the Stitch coastal palette and typography.
- [x] Implement `>=1200px`, `821–1199px`, and `<=820px` layouts.
- [x] Preserve visible focus, reduced motion, stable control dimensions, and
  mobile safe areas.
- [x] Remove decorative gradients, glass effects, and overlapping floating-card
  compositions that conflict with the editorial map direction.

### Task 5: Update regression coverage and documentation

**Files:**
- Modify: `src/App.test.tsx`
- Modify: `src/lib/urlState.test.ts`
- Modify: `src/lib/filter.test.ts`
- Modify: `e2e/app.spec.ts`
- Modify: `docs/design.md`

- [x] Cover the right-rail list/detail transition, favorites, recovery actions,
  and drawer behavior.
- [x] Cover desktop, medium, and 390×844 responsive flows.
- [x] Confirm the map viewBox is fully visible and the page has no horizontal
  overflow.
- [x] Update the design document's state contract and visual-system sections.

### Task 6: Verification

- [x] Run `npm test -- src/lib/urlState.test.ts src/lib/filter.test.ts src/App.test.tsx`.
- [x] Run `npm run test:e2e`.
- [x] Run `npm run verify`.
- [x] Inspect 1440×900 and 390×844 in Playwright and fix visual regressions.
