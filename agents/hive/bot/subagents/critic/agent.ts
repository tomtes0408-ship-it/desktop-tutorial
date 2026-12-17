import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description:
    "Independent critic. Reviews a plan, answer or another agent's result that the user will act on: " +
    "re-checks arithmetic, dates (Israeli week Sun-Thu), sources and contradictions, and returns PASS, REVISE or BLOCKED " +
    "with the checks it ran. Use after producing anything with numbers, dates, a decision or factual claims.",
});
