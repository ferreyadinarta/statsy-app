export type DailyStat = {
  service_id: string;
  day: string;
  checks: number;
  failures: number;
  response_ms_total: number;
};

// quiet: not measured, but the service existed and nobody reported an incident.
export type UptimeDay = { day: string; uptime: number | null; quiet?: boolean };

export type ReportedIncident = { created_at: string; status: string; incident_updates: { created_at: string }[] };

export type ServiceUptime = {
  days: UptimeDay[];
  uptimePct: number | null;
  avgResponseMs: number | null;
  measuredDays: number;
  // Only loaded for the dashboard.
  responseDays?: ResponseDay[];
};

// null: nothing answered that day, or nothing was checked.
export type ResponseDay = { day: string; ms: number | null };

export type UptimeMap = Record<string, ServiceUptime>;

// Rounds down so an imperfect record never shows as 100%.
function percent(checks: number, failures: number): number {
  return Math.floor(((checks - failures) / checks) * 10000) / 100;
}

export function dayWindow(days: number, today: Date): string[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - (days - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}

// Days without checks stay null: unknown is not the same as up.
export function buildUptime(rows: DailyStat[], days: number, today: Date, withResponse = false): UptimeMap {
  const window = dayWindow(days, today);
  const byService = new Map<string, Map<string, DailyStat>>();
  for (const row of rows) {
    if (row.checks <= 0 || row.day < window[0]) continue;
    const stats = byService.get(row.service_id) ?? new Map<string, DailyStat>();
    stats.set(row.day, row);
    byService.set(row.service_id, stats);
  }

  const result: UptimeMap = {};
  for (const [id, stats] of byService) {
    let checks = 0;
    let failures = 0;
    let responseMs = 0;
    for (const s of stats.values()) {
      checks += s.checks;
      failures += s.failures;
      responseMs += Number(s.response_ms_total);
    }
    const successes = checks - failures;
    result[id] = {
      days: window.map((day) => {
        const s = stats.get(day);
        return { day, uptime: s ? percent(s.checks, s.failures) : null };
      }),
      uptimePct: percent(checks, failures),
      measuredDays: stats.size,
      avgResponseMs: successes > 0 ? Math.round(responseMs / successes) : null,
      ...(withResponse ? {
        responseDays: window.map((day) => {
          const s = stats.get(day);
          const answered = s ? s.checks - s.failures : 0;
          return { day, ms: answered > 0 ? Math.round(Number(s!.response_ms_total) / answered) : null };
        }),
      } : {}),
    };
  }
  return result;
}

export const MIN_CHART_DAYS = 5;

// Always the full row. Marks quiet days, up to the first measured one.
export function chartDays(days: UptimeDay[], serviceCreatedAt: string, incidents: ReportedIncident[]): UptimeDay[] {
  const utcDay = (date: string) => new Date(date).toISOString().slice(0, 10);
  const created = utcDay(serviceCreatedAt);
  const spans = incidents.map((i) => {
    const dates = [i.created_at, ...i.incident_updates.map((u) => u.created_at)].map(utcDay).sort();
    return { from: dates[0], to: i.status === "resolved" ? dates[dates.length - 1] : "9999" };
  });
  const firstMeasured = days.findIndex((d) => d.uptime !== null);
  return days.map((d, i) => {
    const quiet = (firstMeasured < 0 || i < firstMeasured) && d.day >= created && !spans.some((s) => d.day >= s.from && d.day <= s.to);
    return quiet ? { ...d, quiet } : d;
  });
}

export function responseChartDays(days: ResponseDay[] = []): ResponseDay[] {
  if (days.filter((d) => d.ms !== null).length < MIN_CHART_DAYS) return [];
  return days.slice(days.findIndex((d) => d.ms !== null));
}

// An SVG path from 0 to max. Days without data leave a gap instead of a guess.
export function responsePath(days: ResponseDay[], max: number, width: number, height: number): string {
  const step = width / Math.max(1, days.length - 1);
  const at = (n: number) => Number(n.toFixed(2));
  return days.flatMap(({ ms }, i) => {
    if (ms === null) return [];
    const x = at(i * step);
    const y = at(height - (ms / max) * height);
    if (i > 0 && days[i - 1].ms !== null) return [`L${x} ${y}`];
    // A lone day still shows, as a round line cap.
    return [`M${x} ${y}${days[i + 1]?.ms == null ? "h0.01" : ""}`];
  }).join("");
}

// Says how much history the number covers, so one good day never reads as 90.
export function uptimeSpan(u: Pick<ServiceUptime, "days" | "measuredDays">): string {
  if (u.measuredDays > 1) return `uptime over ${u.measuredDays} days`;
  return u.days.at(-1)?.uptime != null ? "uptime today" : "uptime over 1 day";
}

export function uptimeColor(uptime: number | null, quiet = false): string {
  if (uptime === null) return quiet ? "#a3cdb4" : "#e4dfd4";
  if (uptime >= 99) return "#1a7a4a";
  return uptime >= 90 ? "#e8500a" : "#d32f2f";
}
