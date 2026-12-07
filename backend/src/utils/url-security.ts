import { lookup as dnsLookup } from 'node:dns';
import { isIP } from 'node:net';

/**
 * SSRF protections for outbound monitoring requests.
 *
 * Design notes / limitations:
 * - URL syntax, credentials, protocol and port are validated before any
 *   network activity.
 * - DNS is resolved through a custom `lookup` hook passed to
 *   http/https.request. The hook resolves the hostname, requires EVERY
 *   returned address to be a public IP, and only then hands the validated
 *   addresses to the socket layer. Because the socket connects to the
 *   addresses returned by this hook, a hostname cannot be rebound to a
 *   private address between validation and connect (the validation *is* the
 *   resolution used for the connection).
 * - Redirects are never followed automatically; a 3xx is recorded as an
 *   unexpected response.
 * - Only GET is used, no cookies/authorization/custom headers are forwarded.
 */

export type UrlValidationError =
  | 'invalid-url'
  | 'unsupported-protocol'
  | 'credentials-not-allowed'
  | 'port-not-allowed'
  | 'blocked-hostname'
  | 'blocked-address';

export interface UrlValidationOptions {
  allowHttp: boolean;
  allowedPorts: ReadonlySet<number>;
}

export interface ValidatedUrl {
  url: URL;
  protocol: 'https:' | 'http:';
  port: number;
}

export type UrlValidationResult =
  | { ok: true; value: ValidatedUrl }
  | { ok: false; error: UrlValidationError };

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'instance-data',
]);

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  if (host.endsWith('.home.arpa') || host.endsWith('.lan') || host.endsWith('.corp')) {
    return true;
  }
  return false;
}

export function validateMonitorableUrl(
  rawUrl: string,
  options: UrlValidationOptions,
): UrlValidationResult {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'invalid-url' };
  }

  const isHttps = url.protocol === 'https:';
  const isHttp = url.protocol === 'http:';
  if (!isHttps && !(isHttp && options.allowHttp)) {
    return { ok: false, error: 'unsupported-protocol' };
  }

  if (url.username || url.password) {
    return { ok: false, error: 'credentials-not-allowed' };
  }

  const hostname = url.hostname;
  if (!hostname) {
    return { ok: false, error: 'invalid-url' };
  }
  if (isBlockedHostname(hostname)) {
    return { ok: false, error: 'blocked-hostname' };
  }

  const port = url.port ? Number(url.port) : isHttps ? 443 : 80;
  if (!options.allowedPorts.has(port)) {
    return { ok: false, error: 'port-not-allowed' };
  }

  // IP-literal hostnames are validated immediately (no DNS involved).
  const bareHost = hostname.replace(/^\[|\]$/g, '');
  if (isIP(bareHost) !== 0 && !isPublicIpAddress(bareHost)) {
    return { ok: false, error: 'blocked-address' };
  }

  return {
    ok: true,
    value: {
      url,
      protocol: isHttps ? 'https:' : 'http:',
      port,
    },
  };
}

// ---------------------------------------------------------------------------
// IP address classification
// ---------------------------------------------------------------------------

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value >>> 0;
}

function inCidr4(ipInt: number, base: string, prefix: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

const BLOCKED_IPV4_CIDRS: Array<[string, number]> = [
  ['0.0.0.0', 8], // "this network"
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local (incl. cloud metadata 169.254.169.254)
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // TEST-NET-1
  ['192.88.99.0', 24], // 6to4 relay anycast (deprecated)
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // TEST-NET-2
  ['203.0.113.0', 24], // TEST-NET-3
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved
];

export function isPublicIpv4(ip: string): boolean {
  const ipInt = ipv4ToInt(ip);
  if (ipInt === null) return false;
  for (const [base, prefix] of BLOCKED_IPV4_CIDRS) {
    if (inCidr4(ipInt, base, prefix)) return false;
  }
  return true;
}

/** Expand an IPv6 address into its eight 16-bit hextets, or null. */
function parseIpv6(ip: string): number[] | null {
  let input = ip.toLowerCase();
  // IPv4-mapped / IPv4-compatible suffix: ::ffff:1.2.3.4 or ::1.2.3.4
  const v4Match = /^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(input);
  if (v4Match) {
    const v4Int = ipv4ToInt(v4Match[2] ?? '');
    if (v4Int === null) return null;
    const hi = (v4Int >>> 16) & 0xffff;
    const lo = v4Int & 0xffff;
    input = `${v4Match[1]}${hi.toString(16)}:${lo.toString(16)}`;
  }
  if (input.includes('%')) return null; // zone identifiers unsupported
  const halves = input.split('::');
  if (halves.length > 2) return null;
  const parseGroups = (part: string): number[] | null => {
    if (part === '') return [];
    const groups = part.split(':');
    const out: number[] = [];
    for (const group of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      out.push(parseInt(group, 16));
    }
    return out;
  };
  const head = parseGroups(halves[0] ?? '');
  const tail = halves.length === 2 ? parseGroups(halves[1] ?? '') : [];
  if (head === null || tail === null) return null;
  if (halves.length === 1) {
    return head.length === 8 ? head : null;
  }
  const missing = 8 - head.length - tail.length;
  if (missing < 1) return null;
  return [...head, ...Array(missing).fill(0), ...tail];
}

function hextetsToPrefixInt(hextets: number[], count: number): bigint {
  let value = 0n;
  for (let i = 0; i < count; i += 1) {
    value = (value << 16n) | BigInt(hextets[i] ?? 0);
  }
  return value;
}

export function isPublicIpv6(ip: string): boolean {
  const hextets = parseIpv6(ip);
  if (!hextets) return false;

  const allZeroPrefix = hextets.slice(0, 7).every((h) => h === 0);
  const last = hextets[7] ?? 0;

  // :: (unspecified) and ::1 (loopback)
  if (allZeroPrefix && (last === 0 || last === 1)) return false;

  // IPv4-mapped ::ffff:a.b.c.d → validate embedded IPv4
  if (
    hextets.slice(0, 5).every((h) => h === 0) &&
    hextets[5] === 0xffff
  ) {
    const v4 = `${(hextets[6] ?? 0) >> 8}.${(hextets[6] ?? 0) & 0xff}.${
      (hextets[7] ?? 0) >> 8
    }.${(hextets[7] ?? 0) & 0xff}`;
    return isPublicIpv4(v4);
  }

  const first = hextets[0] ?? 0;

  // fc00::/7 unique-local
  if ((first & 0xfe00) === 0xfc00) return false;
  // fe80::/10 link-local
  if ((first & 0xffc0) === 0xfe80) return false;
  // ff00::/8 multicast
  if ((first & 0xff00) === 0xff00) return false;
  // ::/96 IPv4-compatible (deprecated) — only :: and ::1 handled above;
  // remaining ::/96 space is not routable public space.
  if (hextets.slice(0, 6).every((h) => h === 0) && hextets[6] !== 0xffff) {
    return false;
  }
  // 2001:db8::/32 documentation
  if (first === 0x2001 && hextets[1] === 0x0db8) return false;
  // 64:ff9b::/96 NAT64 well-known prefix — embedded IPv4 must be public
  if (first === 0x0064 && hextets[1] === 0xff9b && hextets.slice(2, 6).every((h) => h === 0)) {
    const v4 = `${(hextets[6] ?? 0) >> 8}.${(hextets[6] ?? 0) & 0xff}.${
      (hextets[7] ?? 0) >> 8
    }.${(hextets[7] ?? 0) & 0xff}`;
    return isPublicIpv4(v4);
  }
  // 2001::/23 special-purpose block contains Teredo (2001::/32) and others
  // that should not be monitored targets; ORCHID 2001:10::/28 etc.
  if (first === 0x2001) {
    const second = hextets[1] ?? 0;
    if (second <= 0x01ff) {
      // 2001:0000::/23 IETF protocol assignments (Teredo, benchmarking, ORCHID)
      return false;
    }
  }
  // 2002::/16 6to4 — embeds IPv4; validate embedded address conservatively
  if (first === 0x2002) {
    const v4 = `${(hextets[1] ?? 0) >> 8}.${(hextets[1] ?? 0) & 0xff}.${
      (hextets[2] ?? 0) >> 8
    }.${(hextets[2] ?? 0) & 0xff}`;
    return isPublicIpv4(v4);
  }

  // hextetsToPrefixInt retained for future prefix checks.
  void hextetsToPrefixInt;
  return true;
}

export function isPublicIpAddress(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) return isPublicIpv4(ip);
  if (kind === 6) return isPublicIpv6(ip);
  return false;
}

// ---------------------------------------------------------------------------
// DNS-validating lookup for http/https requests
// ---------------------------------------------------------------------------

interface LookupAddress {
  address: string;
  family: number;
}

/**
 * Builds a `lookup` implementation for http.request that resolves the
 * hostname and rejects the connection unless every resolved address is a
 * public IP address.
 */
export function createSecureLookup(): (
  hostname: string,
  options: { family?: number; all?: boolean; hints?: number },
  callback: (
    err: NodeJS.ErrnoException | null,
    address?: string | LookupAddress[] | LookupAddress,
    family?: number,
  ) => void,
) => void {
  return (hostname, options, callback) => {
    dnsLookup(
      hostname,
      { all: true, verbatim: true },
      (err, addresses) => {
        if (err) {
          callback(err);
          return;
        }
        const list = Array.isArray(addresses) ? addresses : [addresses];
        if (list.length === 0) {
          const failure = new Error(
            'DNS resolution returned no addresses',
          ) as NodeJS.ErrnoException;
          failure.code = 'ENOTFOUND';
          callback(failure);
          return;
        }
        const allPublic = list.every((entry) =>
          isPublicIpAddress(entry.address),
        );
        if (!allPublic) {
          const failure = new Error(
            'Hostname resolves to a non-public address',
          ) as NodeJS.ErrnoException;
          failure.code = 'EACCES';
          callback(failure);
          return;
        }
        if (options.all) {
          callback(null, list);
          return;
        }
        const first = list[0];
        callback(null, first?.address ?? '', first?.family ?? 0);
      },
    );
  };
}

// ---------------------------------------------------------------------------
// Environment-driven policy
// ---------------------------------------------------------------------------

export function monitoringAllowHttp(): boolean {
  return process.env.MONITORING_ALLOW_HTTP === 'true';
}

export function monitoringAllowedPorts(): ReadonlySet<number> {
  const ports = new Set<number>([80, 443]);
  const extra = process.env.MONITORING_ALLOWED_PORTS;
  if (extra) {
    for (const part of extra.split(',')) {
      const port = Number(part.trim());
      if (Number.isInteger(port) && port >= 1 && port <= 65535) {
        ports.add(port);
      }
    }
  }
  return ports;
}

export function urlValidationOptions(): UrlValidationOptions {
  return {
    allowHttp: monitoringAllowHttp(),
    allowedPorts: monitoringAllowedPorts(),
  };
}
