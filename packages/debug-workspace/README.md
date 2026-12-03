# @alwaysmeticulous/debug-workspace

Shared package that provides the debug workspace pipeline used by the
[Meticulous](https://meticulous.ai) CLI (`meticulous debug`) to investigate visual diffs
and replay issues.

## What it does

Given a replay diff ID or replay ID(s), this package:

1. **Resolves context** -- Fetches metadata about the test run and its replay diffs from the
   Meticulous API, producing a `DebugContext` with all related IDs.

2. **Downloads debug data** -- Downloads replay data (logs, timeline, params, assets), session
   recordings, replay diffs, and test run metadata into a local workspace directory. Downloads
   run in parallel with configurable concurrency.

3. **Generates a workspace** -- Scaffolds a structured directory with:
   - **Templates** -- `CLAUDE.md` and settings copied into
     `.claude/` for use with Claude Code.
   - **Derived analysis files** -- Pre-computed artifacts that make large replay data greppable
     and manageable:
     - Filtered logs (noise-stripped deterministic logs)
     - Diff summaries (compact screenshot diff results)
     - Events index (one-line-per-event timeline summary)
     - Network log (compact request log)
     - VT progression (virtual time values for diffing)
     - Logs index (one-line-per-entry log summary)
     - Screenshot timeline context (events surrounding each screenshot)
     - Errors diffs (errors only one replay hit) and coverage diffs (head vs base JS coverage,
       plus the PR diff with each changed line marked as run or not)
     - Head-vs-base comparisons (diffs of the filtered logs, network log and events index that
       ignore per-replay noise, and the replay settings and feature-flag overrides that differ)
     - Session summaries, session request indexes with full bodies of long requests, assets diffs
     - The targeted screenshot's head and base images
     - Formatted assets (pretty-printed JS/CSS)
     - Screenshot DOM snapshots (per-screenshot `<name>.html` files extracted from
       `<name>.metadata.json`, written alongside each replay's `screenshots/` directory)
     - DOM diffs (per-screenshot unified diffs of HEAD vs BASE pretty-printed HTML, fetched
       from the Meticulous backend and written to `dom-diffs/` as `.diff` files, sibling
       `.full.diff` files with full-file context, and a per-pair `.summary.txt`. The diffs
       are identical to those shown in the Meticulous product. Only generated on the
       `replay-diff` path.)
     - PR diff (source code changes between base and head commits; generated and very large
       files are moved to `pr-diff.omitted.txt`)
   - **Context JSON** -- Machine-readable metadata with all IDs, paths, file sizes, screenshot
     map of the relevant screenshots (all of them are in `screenshot-map.tsv`), and replay and
     head-vs-base comparison stats.

## Overlay templates

`generateDebugWorkspace` accepts an optional `additionalTemplatesDir` parameter. Files in this
overlay directory take precedence over the base templates bundled with this package. For
subdirectories (agents, skills), base files are copied first, then overlay files
are copied on top -- so overlays can add new files or replace specific ones by name.

This is used by `met_debug` (in the internal Meticulous repo) to provide admin-specific
templates, skills, and a custom `CLAUDE.md` without forking the base package.

## Usage

This package is consumed by `@alwaysmeticulous/cli` via the `meticulous debug` command.

```typescript
import { runDebugPipeline } from "@alwaysmeticulous/debug-workspace";

await runDebugPipeline({
  client,
  replayDiffId: "some-replay-diff-id",
  screenshot: "screenshot-after-event-00042.png",
  createWorktree: (ctx, workspaceDir) =>
    createProjectWorktree({ debugContext: ctx, workspaceDir }),
  onWorkspaceReady: (workspaceDir, projectRepoDir) =>
    presentWorkspace({ workspaceDir, projectRepoDir }),
});
```

Or use individual steps for more control:

```typescript
import {
  resolveDebugContext,
  downloadDebugData,
  generateDebugWorkspace,
} from "@alwaysmeticulous/debug-workspace";

const debugContext = await resolveDebugContext({ client, replayDiffId });
await downloadDebugData({ client, debugContext, workspaceDir });
await generateDebugWorkspace({
  client,
  debugContext,
  workspaceDir,
  projectRepoDir,
});
```

## Key exports

- `runDebugPipeline` -- Runs the full pipeline (resolve, download, generate workspace).
- `resolveDebugContext` -- Resolves a `DebugContext` from a replay diff ID or replay ID(s).
- `downloadDebugData` -- Downloads replay data and artifacts into a workspace directory.
- `generateDebugWorkspace` -- Scaffolds the workspace directory from templates and generates
  all derived analysis files.
- `DebugContext`, `ReplayDiffInfo` -- Types describing the resolved debug context.
- `DEBUG_DATA_DIRECTORY`, `getDebugSessionsDir` -- Path constants.

## Part of the Meticulous SDK

This package is part of the [meticulous-sdk](https://github.com/alwaysmeticulous/meticulous-sdk)
monorepo.
