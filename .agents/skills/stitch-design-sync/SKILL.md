---
name: stitch-design-sync
description: Sync the Maldives island picker implementation with the latest designs in its Stitch canvas, fetching at most one screen per agent context to prevent overflow.
metadata:
  short-description: Fetch Stitch designs safely
---

# Stitch Design Sync

Use this skill when the user references Stitch, asks to use the selected
Maldives screens, or wants the UI updated to match the latest Stitch design.

## Project

- Project ID: `11222138798038208954`
- Canonical URL: https://stitch.google.com/projects/11222138798038208954
- CLI docs: https://stitch.google.com/docs/cli/overview/

Read [references/project.md](references/project.md) for stable project
information. Do not treat any checked-in screen table as permanent: Stitch
Canvas files and nodes can be added, removed, renamed, or moved.

## Refresh the Screen Catalog

Before selecting screens for a new design-sync task, query metadata and
regenerate the catalog:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .agents/skills/stitch-design-sync/scripts/sync-screen-catalog.ps1
```

The script reads node and file metadata only, never screen HTML, and rewrites
[references/screens.generated.md](references/screens.generated.md). Its JSON
output reports whether the catalog changed. Use the freshly generated catalog
for screen selection and include its update with the implementation when the
roster changed.

Treat an existing catalog or a screen list pasted by the user as a snapshot.
If it conflicts with live metadata, live metadata wins.

## Context Safety

Stitch screen HTML is large enough to overflow the model context. These rules
are mandatory:

1. Fetch exactly one screen per agent context. Never use `batch-get`, never
   loop over all screens in one agent, and never request the whole project's
   file contents in one response.
2. When more than one screen must be reviewed, dispatch one subagent per
   screen. Each subagent may fetch and inspect only its assigned screen, then
   must return a compact spec or diff summary. Do not ask it to paste the HTML.
3. If subagents are unavailable, process one screen per turn and reduce it to
   a short implementation note before moving to the next screen.
4. Download to disk with `--out`, but also redirect the CLI stdout. Even with
   `--out`, `stitch get file` prints the complete file content in its JSON
   response.
5. Read the downloaded file only in targeted slices or with searches. Do not
   load the complete file into chat.

Listing metadata is safe and does not count as fetching a screen. The catalog
script already performs the required calls:

```powershell
npx --yes @google/stitch find files `
  --project 11222138798038208954 `
  --directory screens `
  --fields id,path,mimeType,sizeBytes,updateTime `
  --json
```

## Fetch One Screen

Use the helper, passing exactly one Canvas file path:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .agents/skills/stitch-design-sync/scripts/fetch-screen.ps1 `
  -Path screens/desktop-main-chart/DesktopMainChart.html
```

The helper:

- fetches with `--no-cache`;
- writes the artifact under `%TEMP%\stitch-design-sync`;
- redirects the verbose Stitch JSON to a local log;
- prints only the local path and file metadata.

If Stitch authentication is missing or expired, run:

```powershell
npx --yes @google/stitch status
npx --yes @google/stitch login
```

## Network Note

On the current Windows workstation, authentication is stored by the Stitch
CLI, but Node/undici does not automatically use the system proxy. The helper
defaults to the active local proxy at `http://127.0.0.1:1080`. If that changes,
pass `-Proxy <url>`; use `-Direct` only when direct Node access works.

## Sync Workflow

1. Refresh `references/screens.generated.md` with the catalog script.
2. Select one current screen row from that generated catalog.
3. Fetch that single file with the helper.
4. Search and inspect only the parts relevant to the requested behavior:
   layout, labels, controls, responsive variants, tokens, and interaction
   states.
5. Map the design change to the existing React components, styles, domain
   types, and tests. Preserve repository patterns and unrelated user changes.
6. Add or update focused tests when behavior or state changes.
7. Run the narrowest relevant test, then broaden based on risk.

For a multi-screen redesign, keep a compact shared implementation plan, then
dispatch screens independently. Integration and final verification belong to
the main agent so one coherent result is produced.
