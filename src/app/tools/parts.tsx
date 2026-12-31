import Link from "next/link";
import type { Metadata } from "next";
import { scriptJson } from "@/lib/html";
import { getPost } from "@/lib/blog";
import { TOOLS } from "@/lib/tools/list";
import { H2_CLASS, SECTION_CLASS } from "./styles";

export { linkClass } from "./styles";

const SITE = "https://statsy.page";

export function toolMetadata(path: string, title: string, description: string): Metadata {
  const url = `${SITE}${path}`;
  const images = ["/statsy-og-image.png"];
  return {
    title: `${title} | Statsy`,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Statsy", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson({ "@context": "https://schema.org", ...data }) }} />;
}

export type Question = { q: string; a: string };

export function toolJsonLd(slug: string, description: string, faq: Question[]) {
  const tool = TOOLS.find((t) => t.slug === slug)!;
  const url = `${SITE}/tools/${slug}`;
  return {
    "@graph": [
      {
        "@type": "WebApplication",
        name: tool.name,
        url,
        description,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: "Statsy", url: SITE },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Free tools", item: `${SITE}/tools` },
          { "@type": "ListItem", position: 2, name: tool.name, item: url },
        ],
      },
    ],
  };
}

export function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 sm:mb-9">
      <h1 className="text-[2rem] sm:text-[3.25rem] font-black tracking-[-0.04em] leading-none mb-2.5 sm:mb-4 text-balance">{title}</h1>
      <p className="max-w-[42rem] text-base sm:text-lg leading-normal text-pretty text-[#3d3830]">{children}</p>
    </div>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className={H2_CLASS}>{children}</h2>;
}

export const sectionClass = SECTION_CLASS;
export const proseClass = "max-w-[42rem] flex flex-col gap-4 text-[17px] leading-[1.65] text-[#3d3830]";

export function Cta({ title, children, label, href = "/signup" }: { title: string; children: React.ReactNode; label: string; href?: string }) {
  return (
    <section className="mt-12 sm:mt-16 grid gap-5 md:grid-cols-[1fr_auto] md:items-center md:gap-12 rounded-[4px] border-[1.5px] border-[#1a1714] bg-[#ede9e0] p-5 sm:p-8">
      <div>
        <h2 className="text-2xl sm:text-[1.75rem] font-black tracking-[-0.03em] leading-[1.1] mb-2 text-balance">{title}</h2>
        <p className="max-w-[40rem] text-[#3d3830]">{children}</p>
      </div>
      <Link href={href} className="btn btn-orange no-underline">{label}</Link>
    </section>
  );
}

export function Faq({ items }: { items: Question[] }) {
  return (
    <section className={sectionClass}>
      <H2>Common questions</H2>
      <dl className="grid gap-x-16 md:grid-cols-2">
        {items.map(({ q, a }) => (
          <div key={q} className="py-5 border-t-[1.5px] border-[#d8d1c3]">
            <dt className="text-xl font-extrabold font-head tracking-[-0.02em] leading-tight mb-2">{q}</dt>
            <dd className="text-[#3d3830]">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export async function Related({ posts, tool }: { posts: string[]; tool: string }) {
  const found = await Promise.all(posts.map(getPost));
  const other = TOOLS.find((t) => t.slug === tool)!;
  return (
    <section className={sectionClass}>
      <H2>Read next</H2>
      <ul className="border-t-[1.5px] border-[#d8d1c3]">
        {[
          ...found.flatMap((p) => (p ? [[`/blog/${p.slug}`, p.title, p.description]] : [])),
          [`/tools/${other.slug}`, other.name, other.summary],
        ].map(([href, title, text]) => (
          <li key={href} className="py-5 border-b-[1.5px] border-[#d8d1c3]">
            <Link href={href} className="text-xl font-extrabold font-head tracking-[-0.02em] leading-tight underline decoration-[#e8500a] decoration-2 underline-offset-4 hover:text-[#b83a06]">
              {title}
            </Link>
            <p className="mt-1.5 max-w-[46rem] text-[#665d50]">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
