/**
 * Conventional homes of credentials, which are never served whatever git
 * would commit: an untracked `.env` that no `.gitignore` covers still holds
 * secrets. Matched by file name at any depth, ignoring case. `.env` templates
 * hold placeholders that tell the agents which settings the app reads, so
 * they are served; so are public keys (`id_rsa.pub`).
 */
const SECRET_FILE_NAMES = new Set([
  "id_rsa",
  "id_dsa",
  "id_ecdsa",
  "id_ed25519",
]);
const SECRET_EXTENSIONS = [".pem", ".key", ".p12", ".pfx"];
const ENV_TEMPLATE_EXTENSIONS = [".example", ".sample", ".template", ".dist"];

export const isSecretPath = (path: string): boolean => {
  const name = (path.split("/").pop() ?? "").toLowerCase();
  if (name === ".env" || name.startsWith(".env.")) {
    return !ENV_TEMPLATE_EXTENSIONS.some((extension) =>
      name.endsWith(extension),
    );
  }
  return (
    SECRET_FILE_NAMES.has(name) ||
    SECRET_EXTENSIONS.some((extension) => name.endsWith(extension))
  );
};
