import {
  Agent,
  ProxyAgent,
  fetch as undiciFetch,
  type Dispatcher,
} from "undici";

const DEFAULT_PORTS: Partial<Record<string, number>> = {
  "http:": 80,
  "https:": 443,
};

/** Undici's own `headersTimeout` and `bodyTimeout`. */
const UNDICI_DEFAULT_TIMEOUT_MS = 300_000;

let directDispatcher: Dispatcher | undefined;
const proxyDispatchers = new Map<string, Dispatcher>();

export interface MeticulousFetchOptions {
  /**
   * Extends undici's 5-minute headers and body timeouts; never shortens them.
   * For a shorter deadline, abort via `init.signal`.
   */
  timeoutMs?: number;
}

/**
 * A caller-supplied `init.dispatcher` replaces the proxy-aware default, so
 * that caller owns proxying and timeouts for its requests.
 */
export const meticulousFetch = (
  input: Parameters<typeof undiciFetch>[0],
  init?: Parameters<typeof undiciFetch>[1],
  { timeoutMs }: MeticulousFetchOptions = {},
) => {
  return undiciFetch(input, {
    ...init,
    dispatcher:
      init?.dispatcher ??
      withTimeout(getDispatcherForInput(input), normalizeTimeoutMs(timeoutMs)),
  });
};

function normalizeTimeoutMs(timeoutMs: number | undefined): number {
  if (timeoutMs === undefined || !Number.isFinite(timeoutMs)) {
    return UNDICI_DEFAULT_TIMEOUT_MS;
  }
  return Math.max(Math.ceil(timeoutMs), UNDICI_DEFAULT_TIMEOUT_MS);
}

/**
 * Sets the timeouts per request rather than per dispatcher, so requests with
 * different timeouts share the one connection pool.
 */
function withTimeout(dispatcher: Dispatcher, timeoutMs: number): Dispatcher {
  if (timeoutMs === UNDICI_DEFAULT_TIMEOUT_MS) {
    return dispatcher;
  }
  return dispatcher.compose(
    (dispatch) => (options, handler) =>
      dispatch(
        { ...options, headersTimeout: timeoutMs, bodyTimeout: timeoutMs },
        handler,
      ),
  );
}

function getDispatcherForInput(
  input: Parameters<typeof undiciFetch>[0],
): Dispatcher {
  const url = getUrlFromInput(input);
  if (!url) {
    return getDirectDispatcher();
  }

  const { httpProxy, httpsProxy, noProxy } = getProxyConfiguration();
  if (!shouldProxy(url, noProxy)) {
    return getDirectDispatcher();
  }

  const proxy = url.protocol === "https:" ? httpsProxy : httpProxy;
  return proxy ? getProxyDispatcher(proxy) : getDirectDispatcher();
}

function getUrlFromInput(
  input: Parameters<typeof undiciFetch>[0],
): URL | undefined {
  try {
    if (typeof input === "string" || input instanceof URL) {
      return new URL(input.toString());
    }

    if (typeof input === "object" && input !== null && "url" in input) {
      const requestUrl = input.url;
      if (typeof requestUrl === "string") {
        return new URL(requestUrl);
      }
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function getProxyConfiguration(): {
  httpProxy?: string;
  httpsProxy?: string;
  noProxy: string;
} {
  const httpProxy = process.env["http_proxy"] ?? process.env["HTTP_PROXY"];
  const httpsProxy =
    process.env["https_proxy"] ?? process.env["HTTPS_PROXY"] ?? httpProxy;
  const noProxy = process.env["no_proxy"] ?? process.env["NO_PROXY"] ?? "";

  const proxyConfiguration: {
    httpProxy?: string;
    httpsProxy?: string;
    noProxy: string;
  } = { noProxy };
  if (httpProxy) {
    proxyConfiguration.httpProxy = httpProxy;
  }
  if (httpsProxy) {
    proxyConfiguration.httpsProxy = httpsProxy;
  }

  return proxyConfiguration;
}

function shouldProxy(url: URL, noProxy: string): boolean {
  const entries = parseNoProxyEntries(noProxy);
  if (entries.length === 0) {
    return true;
  }

  if (noProxy === "*") {
    return false;
  }

  const hostname = url.hostname.toLowerCase();
  const port =
    Number.parseInt(url.port, 10) || DEFAULT_PORTS[url.protocol] || 0;

  for (const entry of entries) {
    if (entry.port !== 0 && entry.port !== port) {
      continue;
    }

    if (!/^[.*]/.test(entry.hostname)) {
      if (hostname === entry.hostname) {
        return false;
      }
      continue;
    }

    if (hostname.endsWith(entry.hostname.replace(/^\*/, ""))) {
      return false;
    }
  }

  return true;
}

function parseNoProxyEntries(
  noProxy: string,
): Array<{ hostname: string; port: number }> {
  return noProxy
    .split(/[,\s]/)
    .filter(Boolean)
    .map((entry) => {
      const parsed = entry.match(/^(.+):(\d+)$/);

      return {
        hostname: (parsed ? parsed[1] : entry).toLowerCase(),
        port: parsed ? Number.parseInt(parsed[2], 10) : 0,
      };
    });
}

function getProxyDispatcher(uri: string): Dispatcher {
  const existingDispatcher = proxyDispatchers.get(uri);
  if (existingDispatcher) {
    return existingDispatcher;
  }

  const dispatcher = new ProxyAgent({ uri });
  proxyDispatchers.set(uri, dispatcher);
  return dispatcher;
}

function getDirectDispatcher(): Dispatcher {
  directDispatcher ??= new Agent();
  return directDispatcher;
}
