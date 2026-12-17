import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Study brief composes a morning skeleton.",
  async test(t) {
    await t.send("Compose a morning brief skeleton with compose_brief.");
    t.succeeded();
    t.calledTool("compose_brief");
  },
});
