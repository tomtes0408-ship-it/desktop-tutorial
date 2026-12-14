import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Life ops lists local calendar events.",
  async test(t) {
    await t.send("Use list_events to show my calendar.");
    t.succeeded();
    t.calledTool("list_events");
  },
});
