import { request as httpsRequest } from 'node:https';
import { request as httpRequest } from 'node:http';
import type { MonitoredResource } from '../entities/monitoring.entity.js';
import {
  createSecureLookup,
  urlValidationOptions,
  validateMonitorableUrl,
} from '../utils/url-security.js';

export type ProbeFailureCategory =
  | 'dns'
  | 'timeout'
  | 'connection'
  | 'tls'
  | 'redirect'
  | 'invalid-url'
  | 'blocked'
  | 'unknown';

export type ProbeOutcome =
  | {
      kind: 'response';
      statusCode: number;
      responseTimeMs: number;
    }
  | {
      kind: 'failure';
      errorCategory: ProbeFailureCategory;
      publicMessage: string;
      responseTimeMs: number | null;
    };

const USER_AGENT = 'ProjectUniverse-Monitor/1.0';

const PUBLIC_MESSAGES: Record<ProbeFailureCategory, string> = {
  dns: 'Hostname could not be resolved',
  timeout: 'Request timed out',
  connection: 'Connection failed',
  tls: 'TLS handshake failed',
  redirect: 'Endpoint returned a redirect',
  'invalid-url': 'Configured URL is invalid',
  blocked: 'Destination is not allowed',
  unknown: 'Check failed',
};

function categorizeError(error: NodeJS.ErrnoException | Error): ProbeFailureCategory {
  const code = (error as NodeJS.ErrnoException).code ?? '';
  const message = error.message.toLowerCase();
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'EAI_FAIL') {
    return 'dns';
  }
  if (
    code === 'ETIMEDOUT' ||
    code === 'ESOCKETTIMEDOUT' ||
    message.includes('timed out') ||
    message.includes('timeout')
  ) {
    return 'timeout';
  }
  if (code === 'EACCES' || code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
    return code === 'EACCES' ? 'blocked' : 'tls';
  }
  if (
    code === 'ECONNREFUSED' ||
    code === 'ECONNRESET' ||
    code === 'EHOSTUNREACH' ||
    code === 'ENETUNREACH' ||
    code === 'EPIPE' ||
    code === 'ECONNABORTED'
  ) {
    return 'connection';
  }
  if (
    code.startsWith('ERR_TLS') ||
    code === 'DEPTH_ZERO_SELF_SIGNED_CERT' ||
    code === 'SELF_SIGNED_CERT_IN_CHAIN' ||
    code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
    code === 'CERT_HAS_EXPIRED' ||
    message.includes('certificate') ||
    message.includes('ssl') ||
    message.includes('tls')
  ) {
    return 'tls';
  }
  return 'unknown';
}

/**
 * Performs a single safe HTTP GET against a monitored URL.
 *
 * - Never follows redirects.
 * - Never sends cookies, authorization headers, or custom headers.
 * - Reads only response headers; the body is destroyed immediately.
 * - DNS resolution is pinned to validated public addresses via a custom
 *   `lookup` hook (see utils/url-security.ts).
 */
export function probeUrl(
  rawUrl: string,
  options: { timeoutMs: number },
): Promise<ProbeOutcome> {
  const validation = validateMonitorableUrl(rawUrl, urlValidationOptions());
  if (!validation.ok) {
    const category: ProbeFailureCategory =
      validation.error === 'blocked-address' || validation.error === 'blocked-hostname'
        ? 'blocked'
        : validation.error === 'unsupported-protocol' ||
            validation.error === 'credentials-not-allowed' ||
            validation.error === 'port-not-allowed'
          ? 'invalid-url'
          : 'invalid-url';
    return Promise.resolve({
      kind: 'failure',
      errorCategory: category,
      publicMessage: PUBLIC_MESSAGES[category],
      responseTimeMs: null,
    });
  }

  const { url, protocol } = validation.value;
  const startedAt = Date.now();
  const secureLookup = createSecureLookup();

  return new Promise<ProbeOutcome>((resolve) => {
    let settled = false;
    const finish = (outcome: ProbeOutcome) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    const transport = protocol === 'https:' ? httpsRequest : httpRequest;
    const req = transport(
      {
        protocol,
        hostname: url.hostname.replace(/^\[|\]$/g, ''),
        port: validation.value.port,
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        lookup: secureLookup as never,
        headers: {
          'user-agent': USER_AGENT,
          accept: '*/*',
          'accept-encoding': 'identity',
        },
        agent: false,
      },
      (res) => {
        const statusCode = res.statusCode ?? 0;
        const responseTimeMs = Date.now() - startedAt;
        res.destroy();
        finish({ kind: 'response', statusCode, responseTimeMs });
      },
    );

    req.setTimeout(options.timeoutMs, () => {
      req.destroy(
        Object.assign(new Error('Request timed out'), { code: 'ETIMEDOUT' }),
      );
    });

    req.on('error', (error: NodeJS.ErrnoException) => {
      const category = categorizeError(error);
      finish({
        kind: 'failure',
        errorCategory: category,
        publicMessage: PUBLIC_MESSAGES[category],
        responseTimeMs: Date.now() - startedAt,
      });
    });

    req.end();
  });
}

export function probeResource(
  resource: MonitoredResource,
): Promise<ProbeOutcome> {
  return probeUrl(resource.url, { timeoutMs: resource.timeoutMs });
}
