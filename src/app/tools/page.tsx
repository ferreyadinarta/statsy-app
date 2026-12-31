import Link from "next/link";
import { TOOLS } from "@/lib/tools/list";
import { Cta, Intro, JsonLd, toolMetadata } from "./parts";

const DESCRIPTION =
  "Free tools for downtime and maintenance: write a maintenance message, make a 503 maintenance page, work out allowed downtime, or check if a site is down.";

export const metadata = toolMetadata("/tools", "Free Uptime and Maintenance Tools", DESCRIPTION);

const jsonLd = {
  "@type": "CollectionPage",
  name: "Free uptime and maintenance tools",
  url: "https://statsy.page/tools",
  description: DESCRIPTION,
  mainEntity: {
    "@type": "ItemList",
    itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `https://statsy.page/tools/${t.slug}` })),
  },
};

export default function ToolsIndex() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <Intro title="Free tools for when your site is down">
        And for when you&apos;re about to take it down on purpose. They&apos;re free and you don&apos;t need an account.
      </Intro>
      <ul className="border-t-[1.5px] border-[#1a1714]">
        {TOOLS.map((t) => (
          <li key={t.slug} className="group relative grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center py-7 sm:py-9 border-b-[1.5px] border-[#1a1714]">
            <div>
              <h2 className="text-[1.75rem] sm:text-4xl font-black tracking-[-0.035em] leading-[1.05] mb-2.5">
                <Link href={`/tools/${t.slug}`} className="no-underline group-hover:underline decoration-[#e8500a] decoration-[3px] underline-offset-[6px] after:absolute after:inset-0">
                  {t.name}
                </Link>
              </h2>
              <p className="max-w-[34rem] text-[17px] leading-normal text-[#3d3830]">{t.summary}</p>
            </div>
            <p className="whitespace-pre-line rounded-[4px] border-[1.5px] border-[#1a1714] bg-white px-5 py-4 text-[15px] leading-relaxed">{t.sample}</p>
          </li>
        ))}
      </ul>
      <Cta title="The same thing, without you watching" label="Start free">
        Statsy checks your site every 5 minutes, updates a public status page when it goes down, and emails you and your subscribers.
      </Cta>
    </>
  );
}
