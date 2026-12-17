import { defineConnection } from "@grok/agent-sdk/connections";

export default defineConnection({
  agent: "student-coach",
  description: "Pull live study tasks and briefings from student-coach.",
});
