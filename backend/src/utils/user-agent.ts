import type {
  AnalyticsBrowserCategory,
  AnalyticsDeviceCategory,
} from '../entities/analytics.entity.js';

const BOT_PATTERN =
  /bot|crawler|spider|crawling|slurp|facebookexternalhit|preview|headless|phantom|puppeteer|playwright|selenium|lighthouse|pagespeed|pingdom|uptime|monitor|scrapy|curl|wget|httpclient|python-requests|go-http|java\/|okhttp|axios|node-fetch|deno|bun\/|postman|insomnia/i;

export function isBotUserAgent(userAgent: string | undefined): boolean {
  if (!userAgent) return true;
  return BOT_PATTERN.test(userAgent);
}

export function parseDeviceCategory(
  userAgent: string | undefined,
): AnalyticsDeviceCategory {
  if (!userAgent) return 'unknown';
  const ua = userAgent;
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(ua)) {
    return 'mobile';
  }
  if (/windows|macintosh|mac os|linux|x11|cros/i.test(ua)) {
    return 'desktop';
  }
  return 'unknown';
}

export function parseBrowserCategory(
  userAgent: string | undefined,
): AnalyticsBrowserCategory {
  if (!userAgent) return 'unknown';
  const ua = userAgent;
  if (/edg\//i.test(ua)) return 'edge';
  if (/opr\/|opera/i.test(ua)) return 'opera';
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'chrome';
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}
