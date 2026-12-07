/**
 * Conventional homes of credentials, which are never served whatever git
 * would commit: an untracked `.env` that no `.gitignore` covers still holds
 * secrets. Matched by file name at any depth, or by directory for the few
 * with generic names (`.kube/config`), ignoring case. `.env` templates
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
  ".vault-token",
  ".s3cfg",
  ".boto",
  ".terraformrc",
  "terraform.rc",
  "credentials",
  "credentials.json",
  "kubeconfig",
  "deploy_key",
  "deploy-key",
]);
const SECRET_EXTENSIONS = [
  ".env",
  ".pem",
  ".key",
  ".p8",
  ".p12",
  ".pfx",
  ".jks",
  ".keystore",
  ".kdbx",
  ".gpg",
  ".kubeconfig",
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
  /firebase-adminsdk.*\.json$/,
  /^secrets?\.(?:ya?ml|json|toml)$/,
  // SSH private keys, also under custom names (`id_ed25519_sk`, `deploy_rsa`).
  /^[^.]+_(?:rsa|dsa|ecdsa|ed25519)(?:_sk)?$/,
  /^id_(?:rsa|dsa|ecdsa|ed25519)[-_][^.]*$/,
  /^[^.]+[-_]deploy[-_]key$/,
];
/** Credentials named by their directory, matched against the whole path. */
const SECRET_PATH_PATTERNS = [
  /(?:^|\/)\.ssh\//,
  /(?:^|\/)\.kube\/config$/,
  /(?:^|\/)\.docker\/config\.json$/,
];
const TEMPLATE_EXTENSIONS = [".example", ".sample", ".template", ".dist"];

export const isSecretPath = (path: string): boolean => {
  const lowerPath = path.toLowerCase();
  const name = lowerPath.split("/").pop() ?? "";
  if (TEMPLATE_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return false;
  }
  return (
    SECRET_FILE_NAMES.has(name) ||
    SECRET_EXTENSIONS.some((extension) => name.endsWith(extension)) ||
    SECRET_NAME_PATTERNS.some((pattern) => pattern.test(name)) ||
    SECRET_PATH_PATTERNS.some((pattern) => pattern.test(lowerPath))
  );
};
