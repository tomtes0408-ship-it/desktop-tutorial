/**
 * Hosts fetch_page may read. Keep this list in step with hosting.egressDomains
 * in bot/agent.ts: a hosted agent can only reach hosts declared there.
 */
export const FETCH_ALLOWED_HOSTS = [
  "en.wikipedia.org",
  "he.wikipedia.org",
  "www.gov.il",
  "arxiv.org",
] as const;

export const FETCH_MAX_BYTES = 1_000_000;
export const FETCH_MAX_CHARS = 8_000;
export const FETCH_TIMEOUT_MS = 15_000;

export type UrlCheck = { ok: true; url: URL } | { ok: false; error: string };

/** Accept only https URLs on an allow-listed host, with no credentials or custom port. */
export function checkFetchUrl(raw: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "invalid_url" };
  }
  if (url.protocol !== "https:") return { ok: false, error: "https_only" };
  if (url.username || url.password) return { ok: false, error: "credentials_not_allowed" };
  if (url.port && url.port !== "443") return { ok: false, error: "port_not_allowed" };
  const host = url.hostname.toLowerCase();
  if (!(FETCH_ALLOWED_HOSTS as readonly string[]).includes(host)) {
    return { ok: false, error: "host_not_allowed" };
  }
  return { ok: true, url };
}

/** Plain text from HTML: drop scripts/styles/tags, decode common entities, squeeze spaces. */
export function htmlToText(html: string): { title?: string; text: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const text = html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => codePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => codePoint(parseInt(n, 16)))
    // &amp; last, so "&amp;lt;" stays the literal text "&lt;".
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return { title, text };
}

function codePoint(n: number): string {
  return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
}

/** Read at most maxBytes of the body as UTF-8, then stop the download. */
export async function readCapped(
  response: Response,
  maxBytes: number,
): Promise<{ body: string; truncated: boolean }> {
  if (!response.body) return { body: "", truncated: false };
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let body = "";
  let bytes = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const room = maxBytes - bytes;
    const chunk = value.byteLength > room ? value.subarray(0, room) : value;
    body += decoder.decode(chunk, { stream: true });
    bytes += chunk.byteLength;
    if (bytes >= maxBytes) {
      truncated = true;
      await reader.cancel();
      break;
    }
  }
  return { body: body + decoder.decode(), truncated };
}
