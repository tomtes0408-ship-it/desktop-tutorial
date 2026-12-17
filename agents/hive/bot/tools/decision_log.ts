import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const RULE_PREFIX = "decision:rule:";
const DECISION_PREFIX = "decision:made:";
const INDEX_KEY = "decision:index";
const INDEX_LIMIT = 50;

type Rule = { id: string; topic: string; rule: string; createdAt: string };
type Decision = {
  id: string;
  ruleId: string;
  choice: string;
  rationale: string;
  reversalEvidence: string;
  createdAt: string;
};

export default defineTool({
  description:
    "Keep a decision rule separate from the decision. First action 'rule' records how options will be judged; " +
    "then, in a later call, 'decide' records the choice against that rule id. 'decide' fails without an existing rule. " +
    "'list' shows recent rules and decisions.",
  inputSchema: z.object({
    action: z.enum(["rule", "decide", "list"]),
    topic: z.string().min(2).max(200).optional(),
    rule: z.string().min(10).max(3000).optional(),
    ruleId: z.string().min(3).optional(),
    choice: z.string().min(2).max(500).optional(),
    rationale: z.string().min(10).max(3000).optional(),
    reversalEvidence: z.string().min(5).max(1000).optional(),
  }),
  effect: "write",
  dryRunResult: ({ action }) => ({ ok: true, dryRun: true, action }),
  async execute(input, ctx) {
    const index = ((await ctx.host.kv.get(INDEX_KEY)) as string[] | null) ?? [];
    const now = new Date().toISOString();
    const newId = (prefix: string) =>
      `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    if (input.action === "list") {
      const items = await Promise.all(
        index.map(async (key) => ctx.host.kv.get(key) as Promise<Rule | Decision | null>),
      );
      return { ok: true, items: items.filter((item) => item !== null) };
    }

    if (input.action === "rule") {
      if (!input.topic || !input.rule) return { ok: false, error: "topic_and_rule_required" };
      const rule: Rule = { id: newId("rule"), topic: input.topic, rule: input.rule, createdAt: now };
      await ctx.host.kv.put(`${RULE_PREFIX}${rule.id}`, rule);
      await ctx.host.kv.put(INDEX_KEY, [`${RULE_PREFIX}${rule.id}`, ...index].slice(0, INDEX_LIMIT));
      return { ok: true, rule };
    }

    if (!input.ruleId || !input.choice || !input.rationale || !input.reversalEvidence) {
      return { ok: false, error: "ruleId_choice_rationale_reversalEvidence_required" };
    }
    const rule = (await ctx.host.kv.get(`${RULE_PREFIX}${input.ruleId}`)) as Rule | null;
    if (!rule) return { ok: false, error: "rule_not_found", ruleId: input.ruleId };
    const decision: Decision = {
      id: newId("dec"),
      ruleId: rule.id,
      choice: input.choice,
      rationale: input.rationale,
      reversalEvidence: input.reversalEvidence,
      createdAt: now,
    };
    await ctx.host.kv.put(`${DECISION_PREFIX}${decision.id}`, decision);
    await ctx.host.kv.put(INDEX_KEY, [`${DECISION_PREFIX}${decision.id}`, ...index].slice(0, INDEX_LIMIT));
    return { ok: true, rule, decision };
  },
});
