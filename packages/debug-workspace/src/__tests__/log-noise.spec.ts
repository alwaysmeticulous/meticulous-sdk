import { describe, expect, it } from "vitest";
import {
  filterLogLine,
  filterLogLines,
  normalizeLogLineForComparison,
} from "../log-noise";

describe("filterLogLine", () => {
  it("replaces the replay's private host IP, with its port", () => {
    expect(filterLogLine("GET http://10.0.12.7:3000/api/me")).toBe(
      "GET http://<NOISE>/api/me",
    );
    expect(filterLogLine("from 192.168.1.20")).toBe("from <NOISE>");
  });

  it("keeps dotted numbers that can be versions", () => {
    expect(filterLogLine("Chrome 120.0.6099.109, lib 1.2.3.4")).toBe(
      "Chrome 120.0.6099.109, lib 1.2.3.4",
    );
  });

  it("replaces short bundle hashes", () => {
    expect(
      filterLogLine(
        "/assets/index-BdJ3k9xQ.js /static/js/main.3f2a1b9c.chunk.js",
      ),
    ).toBe("/assets/index-<NOISE>.js /static/js/main.<NOISE>.chunk.js");
  });

  it("replaces Vite hashes that contain a dash", () => {
    expect(filterLogLine("/assets/index-D-x3kP9q.js")).toBe(
      "/assets/index-<NOISE>.js",
    );
  });

  it("keeps bundle names that aren't hashes", () => {
    expect(filterLogLine("/js/chunk-vendors.js /js/jQuery.js")).toBe(
      "/js/chunk-vendors.js /js/jQuery.js",
    );
  });

  it("replaces build IDs", () => {
    expect(filterLogLine('{"buildId":"Xk2_9fQ-3a"}')).toBe(
      '{"buildId":"<NOISE>"}',
    );
    expect(filterLogLine("build_id=20261118.4")).toBe("build_id=<NOISE>");
  });
});

describe("filterLogLines", () => {
  it("drops PostHog lines", () => {
    expect(
      filterLogLines("kept\nPOST https://us.i.posthog.com/e?ip=1\nalso kept"),
    ).toBe("kept\nalso kept");
  });
});

describe("normalizeLogLineForComparison", () => {
  it("ignores the virtual time and the scheduler's counters", () => {
    expect(
      normalizeLogLineForComparison(
        '[virtual: 38845.5ms] Executing event {"executeAt":38845.5,"priority":100121}',
      ),
    ).toBe('Executing event {"executeAt":<N>,"priority":<N>}');
  });
});
