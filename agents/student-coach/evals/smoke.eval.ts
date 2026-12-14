import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Student coach builds a daily briefing.",
  async test(t) {
    await t.send('Use the daily_briefing tool and summarize what is due.');
    t.succeeded();
    t.calledTool("daily_briefing");
  },
});
