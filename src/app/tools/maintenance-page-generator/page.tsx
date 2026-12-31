import Link from "next/link";
import { Cta, Faq, H2, Intro, JsonLd, linkClass, proseClass, Related, sectionClass, toolJsonLd, toolMetadata, type Question } from "../parts";
import PageGenerator from "./PageGenerator";

const SLUG = "maintenance-page-generator";
const DESCRIPTION =
  "Make a “down for maintenance” page as one HTML file, with code to serve it as a 503 on nginx, Vercel, Cloudflare and Express. Free, no signup.";

export const metadata = toolMetadata(`/tools/${SLUG}`, "Maintenance Page Generator: Free HTML Template with 503", DESCRIPTION);

const FAQ: Question[] = [
  {
    q: "Does a maintenance page hurt SEO?",
    a: "Short downtime served as a 503 is treated as temporary by search engines. The risk is serving the page with status 200, because then it can be indexed as your real content. Leaving a 503 up for days can also get pages dropped.",
  },
  {
    q: "Can I use this page on any host?",
    a: "Yes. It is one HTML file with its styles inside and no outside requests, so any server or CDN can send it. What differs between hosts is how you set the 503 status.",
  },
  {
    q: "What should a “down for maintenance” page say?",
    a: "That the downtime is temporary, when you expect to be back, and where to find updates. If people may worry about their data, say whether it is affected.",
  },
  {
    q: "How do I check the status code?",
    a: "Run curl -I https://yoursite.com. The first line should say 503, and Retry-After should be in the headers. Run it again when you switch maintenance off and look for 200.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={toolJsonLd(SLUG, DESCRIPTION, FAQ)} />
      <Intro title="Maintenance page generator">
        Make a “down for maintenance” page as a single HTML file, ready to host anywhere.
      </Intro>
      <PageGenerator>
        <Cta title="Give people somewhere to check while you're down" label="Create a free status page">
          A Statsy status page runs apart from your site, so it still loads when yours doesn&apos;t. Link to it from this page and visitors can leave an email address to hear when you&apos;re done.
        </Cta>
      </PageGenerator>

      <section className={sectionClass}>
        <H2>Before you switch it on</H2>
        <div className={proseClass}>
          <p>
            Test the page on something other than production, or on a path nobody uses. Stop your app and check that the page still loads, since the work you&apos;re planning may take down the same server that sends it.
          </p>
          <p>
            API clients can&apos;t read an HTML page. If your site has an API, return a short JSON body on those routes with the same 503 and Retry-After.
          </p>
          <p>
            Tell people before the work starts, too. The <Link href="/tools/maintenance-message-generator" className={linkClass}>maintenance message generator</Link> writes the banner and the email.
          </p>
        </div>
      </section>

      <Faq items={FAQ} />
      <Related posts={["how-to-build-a-maintenance-page-503", "maintenance-message-examples-for-your-website"]} tool="maintenance-message-generator" />
    </>
  );
}
