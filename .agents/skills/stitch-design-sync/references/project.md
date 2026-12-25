# Stitch Project Reference

## Project

- Title: 马尔代夫选岛工作台改版设计
- ID: `11222138798038208954`
- URL: https://stitch.google.com/projects/11222138798038208954
- CLI overview: https://stitch.google.com/docs/cli/overview/

This is a Stitch Canvas project. Screen content is fetched by Canvas file path
with `stitch get file <path>`.

## Stable Rules

- Use Canvas file paths to fetch content.
- Use node IDs to open, discuss, or inspect a specific canvas placement.
- A node can be removed without deleting its backing file, and files can be
  renamed or deleted independently.
- The generated catalog is the current metadata snapshot:
  [screens.generated.md](screens.generated.md).
- Never infer that the canvas is unchanged from a checked-in catalog. Refresh
  it from Stitch at the start of every design-sync task.

## References

Uploaded images and other reference nodes are included when Stitch returns them
as Canvas nodes. Their paths remain part of the generated catalog and can be
fetched with the same single-file helper.
