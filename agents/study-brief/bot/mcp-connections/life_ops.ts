import { defineConnection } from "@grok/agent-sdk/connections";

export default defineConnection({
  agent: "life-ops",
  description: "Pull calendar context from life-ops for daily reports.",
});
