import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  checkFetchUrl,
  FETCH_ALLOWED_HOSTS,
  FETCH_MAX_BYTES,
  FETCH_MAX_CHARS,
  FETCH_TIMEOUT_MS,
  htmlToText,
  readCapped,
} from "../lib/fetch.js";

export default defineTool({
  description:
    "Read the text of one web page to check a fact against its source, instead of trusting a search summary. " +
    `Only https pages on these hosts: ${FETCH_ALLOWED_HOSTS.join(", ")}. ` +
    "Quote what the page says; if the fetch fails, say the fact is unverified.",
  inputSchema: z.object({
    url: z.string().min(8).max(2000),
    maxChars: z.number().int().min(200).max(FETCH_MAX_CHARS).default(4000),
  }),
  effect: "read",
  async execute({ url, maxChars }) {
    const checked = checkFetchUrl(url);
    if (!checked.ok) {
      return { ok: false, error: checked.error, allowedHosts: FETCH_ALLOWED_HOSTS };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(checked.url, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "hive-fetch-page/1.0", accept: "text/html,text/plain" },
      });
      if (response.status >= 300 && response.status < 400) {
        // Redirects are not followed, so a redirect can never leave the allowlist.
        return {
          ok: false,
          error: "redirect_not_followed",
          status: response.status,
          location: response.headers.get("location"),
        };
      }
      if (!response.ok) return { ok: false, error: "http_error", status: response.status };
      const type = response.headers.get("content-type") ?? "";
      if (!/text\/(html|plain)/i.test(type)) {
        return { ok: false, error: "unsupported_content_type", contentType: type };
      }
      const declared = Number(response.headers.get("content-length") ?? "0");
      if (declared > FETCH_MAX_BYTES * 5) {
        await response.body?.cancel();
        return { ok: false, error: "page_too_large", contentLength: declared };
      }
      const { body, truncated: truncatedBytes } = await readCapped(response, FETCH_MAX_BYTES);
      const { title, text } = /html/i.test(type)
        ? htmlToText(body)
        : { title: undefined, text: body };
      return {
        ok: true,
        url: checked.url.toString(),
        fetchedAt: new Date().toISOString(),
        title,
        text: text.slice(0, maxChars),
        truncated: truncatedBytes || text.length > maxChars,
      };
    } catch (error) {
      return {
        ok: false,
        error: controller.signal.aborted ? "timeout" : "network_error",
        detail: error instanceof Error ? error.message : String(error),
      };
    } finally {
      clearTimeout(timer);
    }
  },
});
