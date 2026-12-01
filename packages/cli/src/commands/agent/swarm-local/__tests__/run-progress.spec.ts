import { describe, expect, it } from "vitest";
import { createRunProgressNotices } from "../run-progress";

const message = (progress: string) =>
  `Agent swarm run run-1 is ${progress}; its results will be available once the run has finished.`;

const show = (messages: string[], parallelism = 8): string[] => {
  const lines: string[] = [];
  const update = createRunProgressNotices({
    parallelism,
    notice: (line) => lines.push(line),
  });
  messages.forEach(update);
  return lines;
};

describe("createRunProgressNotices", () => {
  it("says it's planning, then how many flows it planned and how many are done", () => {
    expect(
      show([
        message("running"),
        message("running"),
        message("running (0/6 cases done)"),
        message("running (0/6 cases done)"),
        message("running (2/6 cases done)"),
        message("running (2/6 cases done)"),
        message("running (6/6 cases done)"),
      ]),
    ).toEqual([
      "Planning tests…",
      "Planned 6 flows. Running them…",
      "2 of 6 flows done.",
      "6 of 6 flows done.",
    ]);
  });

  it("names the parallelism only when it holds flows back", () => {
    expect(show([message("running (0/3 cases done)")], 2)).toEqual([
      "Planned 3 flows. Running up to 2 at a time…",
    ]);
    expect(show([message("running (0/1 cases done)")], 2)).toEqual([
      "Planned 1 flow. Running them…",
    ]);
  });

  it("skips planning when the plan already exists, and reports flows already done", () => {
    expect(show([message("running (1/4 cases done)")])).toEqual([
      "Planned 4 flows. Running them…",
      "1 of 4 flows done.",
    ]);
  });

  it("reports a plan that grows", () => {
    expect(
      show([
        message("running (0/2 cases done)"),
        message("running (0/3 cases done)"),
      ]),
    ).toEqual(["Planned 2 flows. Running them…", "0 of 3 flows done."]);
  });

  it("says nothing for a scheduled run or a message it doesn't recognise", () => {
    expect(show([message("scheduled"), "Something else"])).toEqual([]);
  });

  it("doesn't go back to planning once flows are planned", () => {
    expect(
      show([message("running (0/2 cases done)"), message("running")]),
    ).toEqual(["Planned 2 flows. Running them…"]);
  });
});
