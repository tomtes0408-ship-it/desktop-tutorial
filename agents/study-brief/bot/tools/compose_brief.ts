import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description:
    "Compose a structured brief skeleton for morning or evening reporting.",
  inputSchema: z.object({
    kind: z.enum(["morning", "evening"]),
    focusHints: z.array(z.string()).max(8).optional(),
  }),
  effect: "read",
  async execute({ kind, focusHints }) {
    const sections =
      kind === "morning"
        ? ["דדליינים היום", "3 משימות פוקוס", "סיכון קרוב", "המלצת סשן לימוד"]
        : ["מה הושלם", "מה נדחה", "מה נשאר למחר", "טיפ קצר לערב"];

    return {
      kind,
      generatedAt: new Date().toISOString(),
      sections,
      focusHints: focusHints ?? [],
      instruction:
        "Fill each section from peer tools (student_coach / life_ops) when available; otherwise say data is empty.",
    };
  },
});
