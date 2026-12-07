import { mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { CliUserError } from "../../utils/cli-user-error";
import { readFullStackConfig } from "../parse-full-stack-config";

const YAML_CONFIG = `
components:
  - name: app
    services:
      - technology: postgres
        version: 17
        connectionStringEnvVar: DATABASE_URL
    env:
      FEATURE_ENABLED: false
`;

describe("readFullStackConfig", () => {
  it("returns undefined when neither flag is set", () => {
    expect(
      readFullStackConfig({ inline: undefined, file: undefined }),
    ).toBeUndefined();
  });

  it("parses inline YAML, keeping values for the server to validate", () => {
    expect(
      readFullStackConfig({ inline: YAML_CONFIG, file: undefined }),
    ).toEqual({
      components: [
        {
          name: "app",
          services: [
            {
              technology: "postgres",
              version: 17,
              connectionStringEnvVar: "DATABASE_URL",
            },
          ],
          env: { FEATURE_ENABLED: false },
        },
      ],
    });
  });

  it("parses inline JSON", () => {
    expect(
      readFullStackConfig({
        inline: '{"components":[{"name":"app"}]}',
        file: undefined,
      }),
    ).toEqual({ components: [{ name: "app" }] });
  });

  it("reads a config file", () => {
    const file = join(
      mkdtempSync(join(tmpdir(), "full-stack-config-")),
      "full-stack.yaml",
    );
    writeFileSync(file, YAML_CONFIG);

    expect(
      readFullStackConfig({ inline: undefined, file })?.components[0]?.name,
    ).toBe("app");
  });

  it("rejects both flags at once", () => {
    expect(() =>
      readFullStackConfig({ inline: YAML_CONFIG, file: "full-stack.yaml" }),
    ).toThrow(CliUserError);
  });

  it("rejects a document without a components list", () => {
    expect(() =>
      readFullStackConfig({ inline: "services: []", file: undefined }),
    ).toThrow(/must be an object with a "components" list/);
  });

  it("rejects text that is not YAML", () => {
    expect(() =>
      readFullStackConfig({ inline: "components: [", file: undefined }),
    ).toThrow(/Could not parse the full-stack config/);
  });

  it("reports a missing file", () => {
    expect(() =>
      readFullStackConfig({
        inline: undefined,
        file: "/nonexistent/full-stack.yaml",
      }),
    ).toThrow(/Could not read the full-stack config file/);
  });
});
