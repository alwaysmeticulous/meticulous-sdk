# @alwaysmeticulous/agent-traces

## 3.17.0

### Patch Changes

- [#20592](https://github.com/alwaysmeticulous/meticulous/pull/20592) [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c) Thanks [@narobertson42](https://github.com/narobertson42)! - The published packages no longer include compiled tests, and the CLI no longer ships its source maps, which shrinks the CLI download by about a third.

## 3.16.0

### Minor Changes

- [#19722](https://github.com/alwaysmeticulous/meticulous/pull/19722) [`e82b7d7`](https://github.com/alwaysmeticulous/meticulous/commit/e82b7d77bce93c4beffac7d1282e9657136dea78) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add Antigravity as an agent: `AGENT_TRACE_AGENTS` gains `antigravity`, with `buildAntigravityPayload` converting a session's conversation transcripts (and its subagents') to ATIF and `stripAntigravityToolOutputs` for tool output exclusion. `meticulous traces upload` doesn't read Antigravity sessions from files, so `FILE_TRACE_AGENTS` excludes it. Code that switches exhaustively over `AgentTraceAgent` needs an `antigravity` case.

- [#19659](https://github.com/alwaysmeticulous/meticulous/pull/19659) [`939d046`](https://github.com/alwaysmeticulous/meticulous/commit/939d046812b2185be59d669be6871d99c37d2b21) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Record the skills Claude Code, Codex and Cursor load into a session without a file read (Claude Code's `/name` and `Skill` tool, Codex's `$name`, Cursor's `/name`) by name and `SKILL.md` path in the step's `extra.loaded_skills`, readable with `getLoadedSkills`. The skill's body is still left out of the trajectory.

## 3.2.0

### Minor Changes

- [#15939](https://github.com/alwaysmeticulous/meticulous/pull/15939) [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Adds `findTraceSessions`, which finds the agent sessions in trace files and
  directories a user names (Claude Code, Codex, Cursor and Pi transcripts,
  `opencode export` files and ATIF trajectories), detecting each file's format
  from its contents and grouping subagents with their sessions. Adds the
  `other` agent for ATIF from other harnesses, the `imported` environment,
  `rawFormat: "atif"` on raw envelopes (so tool output exclusion strips raw
  ATIF files), `statsFromAtif`, `validateAtifTrajectory`, and the
  `~/.meticulous/traces-config.json` reader.

- [#15939](https://github.com/alwaysmeticulous/meticulous/pull/15939) [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - New package: converts Claude Code, Codex, Cursor, Devin, OpenCode and Pi
  session transcripts to ATIF trajectories and prepares them for upload to
  Meticulous's agent traces (tool output exclusion, secret redaction, gzip and
  content hashing).
