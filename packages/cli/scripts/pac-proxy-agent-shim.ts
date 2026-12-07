// proxy-agent loads pac-proxy-agent only for `pac+…` proxy URLs, which the CLI
// does not support. The real package bundles a JavaScript engine to run PAC
// scripts; bundle.mjs fails the build if it comes back.
export class PacProxyAgent {
  constructor(uri: string | URL) {
    throw new Error(
      `PAC proxy URLs (${new URL(String(uri)).protocol}) are not supported by the Meticulous CLI. ` +
        "Set HTTPS_PROXY / HTTP_PROXY to an http://, https:// or socks:// proxy instead.",
    );
  }
}
