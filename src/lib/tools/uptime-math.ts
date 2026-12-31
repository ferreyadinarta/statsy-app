export const PERIODS = [
  ["day", "Day", 86_400],
  ["week", "Week", 7 * 86_400],
  ["month", "Month", 30 * 86_400],
  ["year", "Year", 365 * 86_400],
] as const;
export type Period = (typeof PERIODS)[number][0];

export const TABLE_LEVELS = [99, 99.5, 99.9, 99.95, 99.99, 99.999];

export const periodSeconds = (period: Period) => PERIODS.find(([id]) => id === period)![2];

// Accepts "99.9", "99,9" and "99.9%". Null when it isn't a number in range.
export function parseNumber(input: string, max: number): number | null {
  const text = input.trim().replace(/\s*%$/, "").replace(",", ".");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  const value = Number(text);
  return value <= max ? value : null;
}

export function allowedDowntime(uptimePercent: number, period: Period): number {
  return (periodSeconds(period) * (100 - uptimePercent)) / 100;
}

export function uptimeFromDowntime(downtimeSeconds: number, period: Period): number {
  return 100 - (downtimeSeconds / periodSeconds(period)) * 100;
}

// "3d 15h 36m", "43m 12s", "0.86s"
export function formatDowntime(seconds: number): string {
  if (seconds <= 0) return "0s";
  if (seconds < 10) return `${Math.max(0.01, Math.round(seconds * 100) / 100)}s`;
  let left = Math.round(seconds);
  // Seconds are noise once it runs to days.
  if (left >= 86_400) left = Math.round(left / 60) * 60;
  const parts: string[] = [];
  for (const [size, unit] of [[86_400, "d"], [3_600, "h"], [60, "m"], [1, "s"]] as const) {
    const n = Math.floor(left / size);
    if (n) parts.push(`${n}${unit}`);
    left -= n * size;
  }
  return parts.join(" ");
}

// Never rounds a real outage up to 100%.
export function formatPercent(value: number): string {
  if (value >= 100) return "100%";
  const cut = Math.floor(value * 10_000 + 1e-6) / 10_000;
  return `${cut}%`;
}
