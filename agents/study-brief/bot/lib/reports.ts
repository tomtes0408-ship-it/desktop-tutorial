export type StoredReport = {
  id: string;
  kind: "morning" | "evening" | "manual";
  body: string;
  createdAt: string;
};

export const REPORTS_KEY = "brief:reports";

export function newReportId(kind: StoredReport["kind"]): string {
  return `${kind}_${Date.now().toString(36)}`;
}
