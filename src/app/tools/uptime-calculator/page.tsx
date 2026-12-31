import { allowedDowntime, formatDowntime, PERIODS, TABLE_LEVELS } from "@/lib/tools/uptime-math";
import { Cta, Faq, H2, Intro, JsonLd, proseClass, Related, sectionClass, toolJsonLd, toolMetadata, type Question } from "../parts";
import UptimeCalculator from "./UptimeCalculator";

const SLUG = "uptime-calculator";
const DESCRIPTION =
  "See how much downtime 99.9%, 99.95% or 99.99% uptime allows per day, week, month and year, or turn your downtime into an uptime percentage.";

export const metadata = toolMetadata(`/tools/${SLUG}`, "Uptime Calculator: Allowed Downtime for 99% to 99.999%", DESCRIPTION);

const FAQ: Question[] = [
  {
    q: "How much downtime is 99.9% uptime?",
    a: "43 minutes and 12 seconds in a 30-day month, or 8 hours, 45 minutes and 36 seconds in a year. Per day it is about 86 seconds.",
  },
  {
    q: "How is uptime percentage calculated?",
    a: "Take the total time, subtract the time you were down, divide by the total time and multiply by 100. With 45 minutes down in a 30-day month: (43,200 − 45) ÷ 43,200 × 100 = 99.896%.",
  },
  {
    q: "Does planned maintenance count as downtime?",
    a: "It depends on what you promise. Many uptime agreements leave out maintenance that was announced ahead of time. If yours does, say so in the agreement and announce every window.",
  },
  {
    q: "What uptime should a small app aim for?",
    a: "99.9% is a realistic target for an app on one ordinary host. It leaves room for one bad deploy a month. 99.99% allows a bit over 4 minutes a month, which is hard to meet if a person has to wake up and fix things.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={toolJsonLd(SLUG, DESCRIPTION, FAQ)} />
      <Intro title="Uptime calculator">
        Turn an uptime percentage into the downtime it allows, or your downtime into a percentage.
      </Intro>
      <UptimeCalculator />

      <Cta title="See your real number" label="Track your uptime free">
        Statsy checks your site every 5 minutes on the Free plan and shows the uptime percentage on a public page. Free keeps 7 days of history, Pro keeps 90.
      </Cta>

      <section className={sectionClass}>
        <H2>Allowed downtime from 99% to 99.999%</H2>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Allowed downtime table">
          <table className="w-full border-collapse max-sm:text-sm text-left tabular-nums">
            <thead>
              <tr className="border-b-[1.5px] border-[#1a1714]">
                <th scope="col" className="py-3 pr-2.5 sm:pr-4 font-semibold">Uptime</th>
                {PERIODS.map(([id, label]) => <th key={id} scope="col" className="py-3 pr-2.5 sm:pr-4 font-semibold">Per {label.toLowerCase()}</th>)}
              </tr>
            </thead>
            <tbody>
              {TABLE_LEVELS.map((level) => (
                <tr key={level} className="border-b-[1.5px] border-[#d8d1c3]">
                  <th scope="row" className="py-3.5 pr-2.5 sm:pr-4 text-base sm:text-xl font-black font-head tracking-[-0.02em]">{level}%</th>
                  {PERIODS.map(([id]) => <td key={id} className="py-3.5 pr-2.5 sm:pr-4">{formatDowntime(allowedDowntime(level, id))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[15px] text-[#665d50]">A month is 30 days and a year is 365 days.</p>
      </section>

      <section className={sectionClass}>
        <H2>What the percentage hides</H2>
        <div className={proseClass}>
          <p>
            The same percentage can describe very different months. At 99.9%, you might have had one outage of 43 minutes, or a blip of a minute and a half every day. Users remember the first one.
          </p>
          <p>
            Measurement matters as well. A monitor that checks every 5 minutes can miss a 2-minute outage completely, and 99.99% allows only 4 minutes and 19 seconds a month. To report a number that high, you need checks every minute or faster.
          </p>
        </div>
      </section>

      <Faq items={FAQ} />
      <Related posts={["how-often-should-uptime-checks-run", "status-page-vs-uptime-monitoring"]} tool="website-down-checker" />
    </>
  );
}
