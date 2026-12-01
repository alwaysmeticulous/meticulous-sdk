/**
 * Conventional homes of credentials, which are never served whatever git
 * would commit: an untracked `.env` that no `.gitignore` covers still holds
 * secrets. Matched by file name at any depth, ignoring case. `.env` templates
 * hold placeholders that tell the agents which settings the app reads, so
 * they are served; so are public keys (`id_rsa.pub`).
 */
const SECRET_FILE_NAMES = new Set([
  ".envrc",
  ".dev.vars",
  ".npmrc",
  ".yarnrc",
  ".yarnrc.yml",
  ".pypirc",
  ".netrc",
  "_netrc",
  ".git-credentials",
  ".pgpass",
  ".htpasswd",
  "credentials.json",
  "deploy_key",
  "deploy-key",
]);
const SECRET_EXTENSIONS = [
  ".env",
  ".pem",
  ".key",
  ".p12",
  ".pfx",
  ".jks",
  ".keystore",
  ".tfvars",
  ".tfvars.json",
  ".tfstate",
  ".tfstate.backup",
];
const SECRET_NAME_PATTERNS = [
  /^\.env\./,
  /^\.dev\.vars\./,
  /\.tfstate\.\d+\.backup$/,
  /service[-_]?account.*\.json$/,
  /[-_]credentials\.json$/,
  /^client_secret.*\.json$/,
  // SSH private keys, also under custom names (`id_ed25519_sk`, `deploy_rsa`).
  /^[^.]+_(?:rsa|dsa|ecdsa|ed25519)(?:_sk)?$/,
  /^id_(?:rsa|dsa|ecdsa|ed25519)[-_][^.]*$/,
  /^[^.]+[-_]deploy[-_]key$/,
];
const TEMPLATE_EXTENSIONS = [".example", ".sample", ".template", ".dist"];

export const isSecretPath = (path: string): boolean => {
  const name = (path.split("/").pop() ?? "").toLowerCase();
  if (TEMPLATE_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return false;
  }
  return (
    SECRET_FILE_NAMES.has(name) ||
    SECRET_EXTENSIONS.some((extension) => name.endsWith(extension)) ||
    SECRET_NAME_PATTERNS.some((pattern) => pattern.test(name))
  );
};
