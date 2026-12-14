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
