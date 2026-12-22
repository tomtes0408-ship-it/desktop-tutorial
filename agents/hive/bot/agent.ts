import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    // Must match FETCH_ALLOWED_HOSTS in bot/lib/fetch.ts (checked by agents/scripts/smoke.sh).
    egressDomains: ["en.wikipedia.org", "he.wikipedia.org", "www.gov.il", "arxiv.org"],
  },
});
