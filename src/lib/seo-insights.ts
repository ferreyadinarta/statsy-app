export type SearchRow = { clicks: number; impressions: number; position: number };
export type PageQueryRow = SearchRow & { page: string; query: string };
export type KeyedRow = SearchRow & { key: string };

export type Opportunity = {
  kind: "low_ctr" | "striking_distance" | "competing_pages" | "losing_ground" | "rising";
  page: string;
  query?: string;
  impressions: number;
  clicks: number;
  position: number;
  // Rough extra clicks per 28 days if the fix works. Only for ranking the list.
  potentialClicks: number;
  note: string;
};

// Typical share of searchers who click each position. Used to rank ideas, not to forecast.
const CTR = [0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];

export function expectedCtr(position: number): number {
  if (position <= 1) return CTR[0];
  if (position > 20) return 0.002;
  if (position > 10) return 0.008;
  return CTR[Math.round(position) - 1];
}

const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places;

export function withChange<T extends KeyedRow>(now: T[], before: KeyedRow[]) {
  const old = new Map(before.map((r) => [r.key, r]));
  return now.map((r) => {
    const prev = old.get(r.key);
    return {
      ...r,
      change: prev
        ? { clicks: r.clicks - prev.clicks, impressions: r.impressions - prev.impressions, position: round(r.position - prev.position) }
        : null,
    };
  });
}

// Turns raw search rows into a ranked list of things worth fixing.
export function findOpportunities(
  rows: PageQueryRow[], pages: KeyedRow[], pagesBefore: KeyedRow[], brand = /statsy/i, limit = 25,
): Opportunity[] {
  const found: Opportunity[] = [];
  const useful = rows.filter((r) => !brand.test(r.query));

  for (const r of useful) {
    const base = { page: r.page, query: r.query, impressions: r.impressions, clicks: r.clicks, position: r.position };
    if (r.position <= 10 && r.impressions >= 20 && r.clicks < r.impressions * expectedCtr(r.position) * 0.5) {
      found.push({
        ...base, kind: "low_ctr",
        potentialClicks: round(r.impressions * expectedCtr(r.position) - r.clicks),
        note: "On page 1 but rarely clicked. Compare the title and description with the results around it.",
      });
    } else if (r.position > 10 && r.position <= 60 && r.impressions >= 10) {
      // Moving far takes more than one edit, so distant positions count for less.
      const reach = r.position <= 20 ? 0.6 : r.position <= 35 ? 0.3 : 0.15;
      found.push({
        ...base, kind: "striking_distance",
        potentialClicks: round(r.impressions * expectedCtr(5) * reach),
        note: "Google already shows this page for the query. Answer that exact wording better on the page.",
      });
    }
  }

  const byQuery = new Map<string, PageQueryRow[]>();
  for (const r of useful) byQuery.set(r.query, [...(byQuery.get(r.query) ?? []), r]);
  for (const [query, group] of byQuery) {
    const rivals = group.filter((r) => r.impressions >= 5).sort((a, b) => a.position - b.position);
    if (rivals.length < 2) continue;
    const impressions = rivals.reduce((n, r) => n + r.impressions, 0);
    found.push({
      kind: "competing_pages", page: rivals[0].page, query, impressions,
      clicks: rivals.reduce((n, r) => n + r.clicks, 0), position: rivals[0].position,
      potentialClicks: round(impressions * 0.01),
      note: `Also shown: ${rivals.slice(1).map((r) => r.page).join(", ")}. Pick one page for this query and link the others to it.`,
    });
  }

  for (const r of withChange(pages, pagesBefore)) {
    if (!r.change) continue;
    const before = r.impressions - r.change.impressions;
    const base = { page: r.key, impressions: r.impressions, clicks: r.clicks, position: r.position };
    if (before >= 40 && r.change.impressions <= -before * 0.3) {
      found.push({ ...base, kind: "losing_ground", potentialClicks: round(-r.change.impressions * 0.02), note: `Impressions fell from ${before} to ${r.impressions}. Check for dated facts and newer rivals.` });
    } else if (r.impressions >= 30 && r.change.impressions >= before * 0.5) {
      found.push({ ...base, kind: "rising", potentialClicks: round(r.change.impressions * 0.02), note: `Impressions rose from ${before} to ${r.impressions}. Add internal links and cover nearby questions.` });
    }
  }

  return found.sort((a, b) => b.potentialClicks - a.potentialClicks || b.impressions - a.impressions).slice(0, limit);
}

// The page someone signed up from: a short path or campaign name, never a full address.
export function cleanSource(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const source = value.trim().toLowerCase().split(/[?#]/)[0].slice(0, 80);
  return /^[a-z0-9/_.-]+$/.test(source) ? source : null;
}
