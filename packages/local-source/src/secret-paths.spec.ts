import { describe, expect, it } from "vitest";
import { isSecretPath } from "./secret-paths";

describe("isSecretPath", () => {
  it.each([
    ".env",
    ".env.local",
    ".env.production",
    "apps/web/.env",
    "apps/web/.env.development.local",
    ".ENV",
    ".env.example.local",
    "certs/server.pem",
    "certs/server.key",
    "certs/bundle.p12",
    "certs/bundle.pfx",
    "deploy/id_rsa",
    "id_dsa",
    "id_ecdsa",
    "home/.ssh/id_ed25519",
    "ID_RSA",
  ])("refuses %s", (path) => {
    expect(isSecretPath(path)).toBe(true);
  });

  it.each([
    ".env.example",
    ".env.sample",
    ".env.template",
    ".env.dist",
    "apps/web/.env.local.example",
    "apps/web/.env.local.EXAMPLE",
    "deploy/id_rsa.pub",
    "id_ed25519.PUB",
    "src/env.ts",
    "src/.envrc",
    "src/keys.ts",
    "src/monkey.ts",
    "docs/pem-format.md",
    ".npmrc",
    ".pypirc",
    ".netrc",
  ])("serves %s", (path) => {
    expect(isSecretPath(path)).toBe(false);
  });
});
