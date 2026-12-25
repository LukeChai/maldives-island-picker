# Repository Guidelines

## Project Structure & Module Organization

This repository is a static Vite, React 19, and TypeScript application for
filtering and comparing Maldives resorts. Application composition and state
live in `src/App.tsx`. UI components are in `src/components/`, domain types and
curated resort data are in `src/data/`, and filtering plus URL-state logic are
in `src/lib/`. The ordered stylesheet entry is `src/styles.css`; component-level
rules live under `src/styles/`. Playwright tests are in `e2e/`; Vitest tests sit
beside the code they cover.

## Build, Test, and Development Commands

- `npm install` installs dependencies.
- `npm run dev` starts the local Vite server.
- `npm test -- src/App.test.tsx` runs a focused Vitest suite.
- `npm test` runs all unit and component tests.
- `npm run test:e2e` runs the Playwright Chromium suite.
- `npm run lint` runs TypeScript checking without emitting files.
- `npm run build` creates the production bundle in `dist/`.
- `npm run verify` runs lint, all Vitest tests, Playwright, and the build.

Run the narrowest relevant test after every change. Run `npm run verify` before
merging, releasing, or pushing a deployment change.

## Coding Style & Naming Conventions

Use two-space indentation and let Prettier-compatible formatting follow the
existing files. Prefer TypeScript types over `any`, small pure functions for
domain logic, and React function components. Components use `PascalCase`;
functions, variables, and file names use `camelCase` except component files.
Keep filter values aligned with the Zod-backed enums in `src/data/types.ts`.
Preserve the existing visual tokens and responsive conventions in
`src/styles.css` and `src/styles/`.

## Testing Guidelines

Vitest and Testing Library cover domain rules, state recovery, and component
behavior. Playwright covers shareable-state flows and mobile layout regressions.
Name tests with the user-visible behavior they protect, not implementation
details. Add a failing regression test before fixing a bug, then verify the
focused suite and the broader suite. Use `src/App.test.tsx` for restored state,
`src/lib/urlState.test.ts` for URL serialization, and `e2e/app.spec.ts` for
responsive or navigation flows. Avoid snapshots unless the visual contract
cannot be asserted directly.

## Commit & Pull Request Guidelines

Follow the existing Conventional Commit style, for example `ci: enable Pages`,
`docs: refine storage contract`, or `fix: sanitize restored shortlist`. Keep
commits scoped and imperative. Pull requests should explain behavior changes,
list verification commands and results, link relevant issues, and include
mobile and desktop screenshots for visible UI changes. Call out data-source or
budget changes explicitly. Do not commit generated `dist/`, Playwright reports,
or local browser artifacts.
