import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { ENTRY_SCRIPT } from "./signup-source";

function entryFor(url: string, referrer = "", stored?: string) {
  const store = new Map<string, string>(stored ? [["statsy-entry", stored]] : []);
  const sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
  new Function("location", "document", "sessionStorage", ENTRY_SCRIPT)(new URL(url), { referrer }, sessionStorage);
  return store.get("statsy-entry");
}

it("remembers the campaign, the first page, or the site that sent the visitor", () => {
  expect(entryFor("https://statsy.page/?utm_source=badge")).toBe("badge");
  expect(entryFor("https://statsy.page/blog/post", "https://www.google.com/")).toBe("/blog/post");
  expect(entryFor("https://statsy.page/", "https://news.ycombinator.com/item?id=1")).toBe("news.ycombinator.com");
  expect(entryFor("https://statsy.page/")).toBe("/");
  expect(entryFor("https://statsy.page/tools", "", "badge")).toBe("badge");
});

it("is the same script on the landing page", () => {
  expect(readFileSync("public/landing/index.html", "utf8")).toContain(ENTRY_SCRIPT);
});
