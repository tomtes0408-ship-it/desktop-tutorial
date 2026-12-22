export type SwarmAgent = {
  id: string;
  description: string;
  kind: "peer" | "external";
  peerSlug?: string;
  endpointHint?: string;
  registeredAt: string;
};

export const SWARM_KEY = "swarm:registry";

export const BUILTIN_PEERS: SwarmAgent[] = [
  {
    id: "student-coach",
    description: "משימות לימודים, תזכורות ודדליינים",
    kind: "peer",
    peerSlug: "student-coach",
    registeredAt: "builtin",
  },
  {
    id: "study-brief",
    description: "תדריכים ודיווחים מתוזמנים",
    kind: "peer",
    peerSlug: "study-brief",
    registeredAt: "builtin",
  },
  {
    id: "life-ops",
    description: "יומן ואירועי חיים מקומיים",
    kind: "peer",
    peerSlug: "life-ops",
    registeredAt: "builtin",
  },
];

export function normalizeId(id: string): string {
  return id.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
}

/** One id per agent whatever the spelling: "Student_Coach" and "student-coach" are the same agent. */
export function canonicalAgentId(id: string): string {
  return normalizeId(id).replace(/[._]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

/** Reviewers that are not peers: hive's own critic subagent and the human user. No agent may register under these ids. */
export const NON_PEER_REVIEWERS = ["critic", "user"];

/** Find a built-in or registered agent by id, matching canonical ids so any spelling finds the same agent. */
export function findAgent(registered: SwarmAgent[], id: string): SwarmAgent | undefined {
  const wanted = canonicalAgentId(id);
  return (
    BUILTIN_PEERS.find((peer) => canonicalAgentId(peer.id) === wanted) ??
    registered.find((entry) => canonicalAgentId(entry.id) === wanted)
  );
}

export const DISPATCH_PREFIX = "swarm:dispatch:";
export const DISPATCH_INDEX_KEY = "swarm:dispatch:index";
export const DISPATCH_INDEX_LIMIT = 50;

export type DispatchStatus = "queued" | "running" | "completed" | "failed";

export type DispatchRecord = {
  id: string;
  agentId: string;
  task: string;
  toolName?: string;
  status: DispatchStatus;
  sessionId?: string;
  reply?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
  /** A peer's answer counts as self-reported until an independent reviewer records a verdict. */
  verification?: Verification;
  /** Earlier verdicts, oldest first, when a task was reviewed more than once. */
  reviewHistory?: Verification[];
};

export type VerificationState = "self-reported" | "pass" | "revise" | "blocked";

export type Verification = {
  state: VerificationState;
  reviewer?: string;
  checks?: string[];
  note?: string;
  reviewedAt?: string;
  sessionId?: string;
};

/** Peer connection name for a slug: the file name under bot/mcp-connections. */
export function connectionName(slug: string): string {
  return slug.replace(/-/g, "_");
}

type McpResult = { content?: Array<{ type: string; text?: string }>; isError?: boolean };

/** Read the payload a peer's ask/check/call_tool returns. */
export function parsePeerReply(result: unknown): {
  status: string;
  sessionId?: string;
  reply?: string;
  error?: string;
} {
  const r = result as McpResult;
  const text = r?.content?.find((part) => part.type === "text")?.text;
  if (text === undefined) {
    return { status: "failed", error: "peer returned no text payload" };
  }
  let parsed: Record<string, unknown> | undefined;
  try {
    const value = JSON.parse(text) as unknown;
    if (value && typeof value === "object") parsed = value as Record<string, unknown>;
  } catch {
    parsed = undefined;
  }
  if (!parsed) {
    return r.isError ? { status: "failed", error: text.slice(0, 2000) } : { status: "completed", reply: text };
  }
  const sessionId = typeof parsed.sessionId === "string" ? parsed.sessionId : undefined;
  const failed = r.isError === true || parsed.isError === true || parsed.status === "error";
  if (failed) {
    const message = parsed.errorMessage ?? parsed.error ?? parsed.result ?? text;
    return {
      status: "failed",
      sessionId,
      error: (typeof message === "string" ? message : JSON.stringify(message)).slice(0, 2000),
    };
  }
  // call_tool answers { result }, ask/check answer { status, sessionId, reply }.
  const reply =
    typeof parsed.reply === "string"
      ? parsed.reply
      : "result" in parsed
        ? JSON.stringify(parsed.result)
        : undefined;
  return {
    status: typeof parsed.status === "string" ? parsed.status : "completed",
    sessionId,
    reply,
  };
}

/**
 * Records completed before verification existed have none. Read them as
 * self-reported, never as verified. Returns true when the record was changed.
 */
export function backfillVerification(record: DispatchRecord): boolean {
  if (record.status === "completed" && !record.verification) {
    record.verification = { state: "self-reported" };
    return true;
  }
  return false;
}

export function toDispatchStatus(peerStatus: string): DispatchStatus {
  if (peerStatus === "completed") return "completed";
  if (peerStatus === "running" || peerStatus === "queued") return "running";
  return "failed";
}
