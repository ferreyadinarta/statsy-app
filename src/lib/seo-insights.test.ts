import { describe, expect, it } from "vitest";
import { cleanSource, expectedCtr, findOpportunities, withChange } from "./seo-insights";

const row = (page: string, query: string, impressions: number, position: number, clicks = 0) => ({ page, query, impressions, position, clicks });
const kinds = (o: { kind: string }[]) => o.map((x) => x.kind);

describe("findOpportunities", () => {
  it("flags page 1 results nobody clicks, and leaves healthy ones alone", () => {
    const out = findOpportunities([row("/a", "status page tips", 200, 5), row("/b", "other", 100, 2, 14)], [], []);
    expect(kinds(out)).toEqual(["low_ctr"]);
    expect(out[0].potentialClicks).toBe(10);
  });
  it("ranks close results above distant ones with the same demand", () => {
    const out = findOpportunities([row("/far", "x", 100, 50), row("/near", "y", 100, 12)], [], []);
    expect(out.map((o) => o.page)).toEqual(["/near", "/far"]);
  });
  it("ignores the brand name and tiny samples", () => {
    expect(findOpportunities([row("/", "statsy login", 500, 6), row("/a", "rare", 3, 15)], [], [])).toEqual([]);
  });
  it("spots two pages competing for one query", () => {
    const out = findOpportunities([row("/a", "down message", 8, 30), row("/b", "down message", 9, 44)], [], []);
    expect(out[0]).toMatchObject({ kind: "competing_pages", page: "/a" });
    expect(out[0].note).toContain("/b");
  });
  it("spots pages losing and gaining ground", () => {
    const k = (key: string, impressions: number) => ({ key, impressions, clicks: 0, position: 20 });
    const out = findOpportunities([], [k("/down", 50), k("/up", 90), k("/new", 90)], [k("/down", 100), k("/up", 40)]);
    expect(kinds(out).sort()).toEqual(["losing_ground", "rising"]);
  });
});

it("compares with the period before", () => {
  const r = { clicks: 2, impressions: 10, position: 8.5 };
  const [a, b] = withChange([{ key: "a", ...r }, { key: "b", ...r }], [{ key: "a", clicks: 1, impressions: 4, position: 12 }]);
  expect(a.change).toEqual({ clicks: 1, impressions: 6, position: -3.5 });
  expect(b.change).toBeNull();
});

it("expects fewer clicks further down", () => {
  const all = [1, 3, 5, 10, 15, 40].map(expectedCtr);
  expect(all).toEqual([...all].sort((x, y) => y - x));
});

it("keeps only short, plain sources", () => {
  expect(cleanSource("/blog/Post-One?email=a@b.com")).toBe("/blog/post-one");
  expect(cleanSource("a@b.com")).toBeNull();
  expect(cleanSource("<script>")).toBeNull();
  expect(cleanSource(undefined)).toBeNull();
});
