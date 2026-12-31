export type Outage = {
  id: string;
  service_id: string;
  started_at: string;
  ended_at: string | null;
  reason: string | null;
};

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

export function formatDowntime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  const [big, small] = hours < 24
    ? [plural(hours, "hour"), minutes % 60 && plural(minutes % 60, "minute")]
    : [plural(Math.floor(hours / 24), "day"), hours % 24 && plural(hours % 24, "hour")];
  return small ? `${big} ${small}` : big;
}

// Adds up downtime, counting only the part between `from` and `to`.
export function totalDowntimeMs(outages: Pick<Outage, "started_at" | "ended_at">[], from: number, to: number): number {
  return outages.reduce((total, o) => {
    const start = Math.max(new Date(o.started_at).getTime(), from);
    const end = Math.min(o.ended_at ? new Date(o.ended_at).getTime() : to, to);
    return total + Math.max(0, end - start);
  }, 0);
}
