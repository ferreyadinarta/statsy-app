export type OverallStatus = "operational" | "degraded" | "outage" | "incident" | "empty";

export const OVERALL_LABEL: Record<OverallStatus, string> = {
  operational: "All systems operational",
  degraded: "Some systems degraded",
  outage: "Service outage",
  incident: "Active incident",
  empty: "Not monitoring yet",
};

export function getOverallStatus(
  services: { status: string }[],
  hasActiveIncident: boolean,
): OverallStatus {
  if (services.some((s) => s.status === "outage")) return "outage";
  if (services.some((s) => s.status === "degraded")) return "degraded";
  if (hasActiveIncident) return "incident";
  return services.length === 0 ? "empty" : "operational";
}

// Embedded badges only understand these three values.
export function toBadgeStatus(status: OverallStatus): "operational" | "degraded" | "outage" {
  if (status === "incident") return "degraded";
  return status === "empty" ? "operational" : status;
}

// Names what's wrong: "API is down" helps more than "Service outage".
export function statusHeadline(
  services: { name: string; status: string }[],
  activeIncidentTitle: string | null,
): string {
  const status = getOverallStatus(services, activeIncidentTitle !== null);
  if (status === "outage" || status === "degraded") {
    const word = status === "outage" ? "down" : "slow";
    const affected = services.filter((s) => s.status === status);
    return affected.length === 1 ? `${affected[0].name} is ${word}` : `${affected.length} services are ${word}`;
  }
  if (status === "incident") return activeIncidentTitle!;
  if (status === "operational" && services.length === 1) return `${services[0].name} is up`;
  return OVERALL_LABEL[status];
}
