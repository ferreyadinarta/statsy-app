import { Faq, H2, Intro, JsonLd, proseClass, Related, sectionClass, toolJsonLd, toolMetadata, type Question } from "../parts";
import DownChecker from "./DownChecker";

const SLUG = "website-down-checker";
const DESCRIPTION =
  "Check whether a website is down or it's only you. Enter an address to see if the site answers, its HTTP status code and its response time. Free.";

export const metadata = toolMetadata(`/tools/${SLUG}`, "Website Down Checker: Is It Down or Just Me?", DESCRIPTION);

const FAQ: Question[] = [
  {
    q: "Why does it say up when the site won't load for me?",
    a: "Our server could reach it, so the problem may be on your side. Try another browser, turn off your VPN, or switch from Wi-Fi to mobile data. A site can also be down in one region and fine in another, which a single check can't see.",
  },
  {
    q: "Why does it say down when the site works for me?",
    a: "Some sites block automated visits, and some take longer than 5 seconds to answer our server. A short network problem between our server and the site looks the same as an outage. Wait a minute and check again.",
  },
  {
    q: "What does the response time measure?",
    a: "The time from starting the check to receiving the first part of the answer, including the domain lookup and any redirects. It does not include images, scripts or drawing the page.",
  },
  {
    q: "Is one check enough?",
    a: "It answers whether the site responds right now. It won't tell you that it went down at night and came back. For that, something has to keep checking and send you a message.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={toolJsonLd(SLUG, DESCRIPTION, FAQ)} />
      <Intro title="Is this website down?">
        Enter an address and our server will try to open it. You&apos;ll see whether it answers and how long it takes.
      </Intro>
      <DownChecker />

      <section className={sectionClass}>
        <H2>What the result means</H2>
        <dl className="border-t-[1.5px] border-[#1a1714]">
          {[
            ["Up", "bg-[#1a7a4a]", "The server answered without an error. A login wall counts as up, because the server is working."],
            ["Slow", "bg-[#e8500a]", "It answered, but took more than 3 seconds. Pages will feel slow, and some visitors will give up."],
            ["Down", "bg-[#d32f2f]", "The server returned an error such as 500 or 503, sent nothing within 5 seconds, or its domain couldn't be found."],
          ].map(([name, dot, text]) => (
            <div key={name} className="grid sm:grid-cols-[10rem_minmax(0,1fr)] gap-x-8 gap-y-1 py-5 border-b-[1.5px] border-[#d8d1c3]">
              <dt className="flex items-center gap-2.5 text-xl font-extrabold font-head tracking-[-0.02em]">
                <span aria-hidden="true" className={`w-3 h-3 rounded-full ${dot}`} />{name}
              </dt>
              <dd className="max-w-[42rem] text-[#3d3830]">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={sectionClass}>
        <H2>If it&apos;s your own site</H2>
        <div className={proseClass}>
          <p>
            Start with the status code. A 502 or 504 usually means the web server is running but the app behind it isn&apos;t answering. A 500 points at your own code, so look at the last deploy first. No status code at all suggests DNS, a certificate, or a server that is switched off.
          </p>
          <p>
            Then tell your users before you dig in. A short note that you know about the problem saves you from answering the same email many times.
          </p>
        </div>
      </section>

      <Faq items={FAQ} />
      <Related posts={["how-to-tell-users-your-app-is-down", "status-page-outage-message-examples"]} tool="maintenance-message-generator" />
    </>
  );
}
