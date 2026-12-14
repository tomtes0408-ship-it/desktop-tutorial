import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Hive lists the swarm directory via list_swarm.",
  async test(t) {
    await t.send("הצג את רשימת הסוכנים בנחיל עם הכלי list_swarm.");
    t.succeeded();
    t.calledTool("list_swarm");
  },
});
