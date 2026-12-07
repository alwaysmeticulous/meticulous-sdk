import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * What the cloud browser may reach on this machine: the app's port and each
 * `--allowPort`, on loopback, and each `--allowHost` name on those ports. It
 * is enforced here, on the developer's machine, so nothing the cloud sends can
 * widen it.
 */
export interface ForwardAllowlist {
  ports: ReadonlySet<number>;
  /** Lower-case, without a trailing dot. */
  hosts: ReadonlySet<string>;
}

export interface ForwardAddress {
  address: string;
  family: 4 | 6;
}

type ForwardDecision =
  | {
      allowed: true;
      /** Tried in order until one accepts the connection. */
      addresses: ForwardAddress[];
    }
  | {
      allowed: false;
      reason: string;
      /** Set when the browser asked for a `localhost` port nobody announced. */
      blockedLocalPort?: number;
    };

export type HostLookup = (
  hostname: string,
) => Promise<Array<{ address: string; family: number }>>;

const IPV4_LOOPBACK: ForwardAddress = { address: "127.0.0.1", family: 4 };
const IPV6_LOOPBACK: ForwardAddress = { address: "::1", family: 6 };

/**
 * Ports never forwarded whatever the flags, nor suggested for `--allowPort`:
 * a browser that reaches one can run code on this machine, and the agent
 * driving the cloud browser reads pages it doesn't control.
 */
const UNFORWARDABLE_PORTS = new Map<number, string>([
  [2375, "the Docker Engine API port"],
  [2376, "the Docker Engine API port"],
  [9222, "Chrome's remote debugging port"],
  [9229, "the Node.js inspector port"],
]);

/** What an unforwardable port is, e.g. "the Node.js inspector port", or undefined. */
export const unforwardablePort = (port: number): string | undefined =>
  UNFORWARDABLE_PORTS.get(port);

export const createForwardAllowlist = ({
  appPort,
  allowPorts,
  allowHosts,
}: {
  appPort: number;
  allowPorts: number[];
  allowHosts: string[];
}): ForwardAllowlist => ({
  ports: new Set([appPort, ...allowPorts]),
  hosts: new Set(allowHosts.map(normalizeHost)),
});

/**
 * Whether `--appUrl` is on a host a connected run accepts, as the backend
 * checks it: `localhost`, a `*.localhost` name, 127.0.0.0/8 or `[::1]`.
 */
export const isLoopbackAppUrl = (url: URL): boolean => {
  const host = url.hostname.toLowerCase();
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "[::1]" ||
    IPV4_LOOPBACK_BLOCK.test(host)
  );
};

const IPV4_LOOPBACK_BLOCK = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;

/**
 * Where to connect for an `app/<id>` stream's `open {host, port}`, or why not.
 * `localhost`, `*.localhost` names, `127.0.0.1` and `::1` go straight to
 * loopback without DNS.
 * An `--allowHost` name is resolved here, and only to loopback addresses, so
 * a name can't be used to reach another machine. Every other host, including
 * every other IP address, is refused.
 */
export const decideForwardTarget = async (
  allowlist: ForwardAllowlist,
  { host, port }: { host: string; port: number },
  lookup: HostLookup = defaultLookup,
): Promise<ForwardDecision> => {
  const normalized = normalizeHost(host);
  const unforwardable = unforwardablePort(port);
  if (unforwardable != null) {
    return {
      allowed: false,
      reason: `${formatTarget(normalized, port)} is never forwarded: it's ${unforwardable}, which can run code on this machine`,
    };
  }
  const loopback = loopbackAddressesFor(normalized);
  if (loopback != null) {
    if (!allowlist.ports.has(port)) {
      return {
        allowed: false,
        reason: `${formatTarget(normalized, port)} is not forwarded: rerun with --allowPort ${port}`,
        blockedLocalPort: port,
      };
    }
    return { allowed: true, addresses: loopback };
  }
  if (isIP(normalized) !== 0) {
    return {
      allowed: false,
      reason: `${formatTarget(normalized, port)} is not forwarded: only localhost, 127.0.0.1, ::1 and --allowHost names are`,
    };
  }
  if (!allowlist.hosts.has(normalized)) {
    return {
      allowed: false,
      reason: `${formatTarget(normalized, port)} is not forwarded: rerun with --allowHost ${normalized}`,
    };
  }
  if (!allowlist.ports.has(port)) {
    return {
      allowed: false,
      reason: `${formatTarget(normalized, port)} is not forwarded: rerun with --allowPort ${port}`,
    };
  }
  let resolved: Array<{ address: string; family: number }>;
  try {
    resolved = await lookup(normalized);
  } catch (error) {
    return {
      allowed: false,
      reason: `${normalized} does not resolve on this machine: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  const addresses = resolved.flatMap(toLoopbackAddress);
  if (addresses.length === 0) {
    return {
      allowed: false,
      reason: `${normalized} resolves to ${resolved.map(({ address }) => address).join(", ") || "nothing"}, not to this machine: --allowHost names must resolve to a loopback address`,
    };
  }
  return { allowed: true, addresses };
};

/** Lower-cases, unbrackets IPv6 and drops one trailing dot. */
export const normalizeHost = (host: string): string => {
  const lower = host.trim().toLowerCase();
  const unbracketed =
    lower.startsWith("[") && lower.endsWith("]") ? lower.slice(1, -1) : lower;
  if (isIP(unbracketed) === 6) {
    return canonicalIpv6(unbracketed);
  }
  return unbracketed.endsWith(".") ? unbracketed.slice(0, -1) : unbracketed;
};

const loopbackAddressesFor = (host: string): ForwardAddress[] | null => {
  switch (host) {
    case "localhost":
      // Dev servers bind either family depending on the tool and Node version.
      return [IPV4_LOOPBACK, IPV6_LOOPBACK];
    case IPV4_LOOPBACK.address:
      return [IPV4_LOOPBACK];
    case IPV6_LOOPBACK.address:
      return [IPV6_LOOPBACK];
    default:
      // `*.localhost` is loopback by definition (RFC 6761), but the OS
      // resolver doesn't always know that.
      return host.endsWith(".localhost")
        ? [IPV4_LOOPBACK, IPV6_LOOPBACK]
        : null;
  }
};

const toLoopbackAddress = ({
  address,
  family,
}: {
  address: string;
  family: number;
}): ForwardAddress[] => {
  if (family === 4 && isIP(address) === 4 && address.startsWith("127.")) {
    return [{ address, family: 4 }];
  }
  if (
    family === 6 &&
    isIP(address) === 6 &&
    canonicalIpv6(address) === IPV6_LOOPBACK.address
  ) {
    return [IPV6_LOOPBACK];
  }
  return [];
};

const canonicalIpv6 = (address: string): string =>
  new URL(`http://[${address}]/`).hostname.slice(1, -1);

const formatTarget = (host: string, port: number): string =>
  isIP(host) === 6 ? `[${host}]:${port}` : `${host}:${port}`;

const defaultLookup: HostLookup = (hostname) =>
  dnsLookup(hostname, { all: true, verbatim: true });
