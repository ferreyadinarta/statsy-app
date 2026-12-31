import Link from "next/link";
import { buildMessage, HEADING_LABEL, messageText, type MessageInput } from "@/lib/tools/maintenance-message";
import CopyButton from "../CopyButton";
import { Cta, Faq, H2, Intro, JsonLd, linkClass, proseClass, Related, sectionClass, toolJsonLd, toolMetadata, type Question } from "../parts";
import MessageGenerator from "./MessageGenerator";

const SLUG = "maintenance-message-generator";
const DESCRIPTION =
  "Write a maintenance or site down message for your website, email, status page or X. Fill in the time and what's affected, then copy it. Free, no signup.";

export const metadata = toolMetadata(`/tools/${SLUG}`, "Maintenance Message Generator for Websites and Apps", DESCRIPTION);

const EXAMPLE: MessageInput = {
  type: "planned", channel: "banner", tone: "plain", app: "Acme", affected: "the dashboard and API",
  date: "2027-01-19", time: "02:00", timeZone: "UTC", durationMinutes: 60, extraMinutes: 45, updateMinutes: 30, link: "",
};

const GROUPS: { title: string; note: string; items: [string, Partial<MessageInput>][] }[] = [
  {
    title: "Planned maintenance messages",
    note: "Send these a day or two ahead, or up to a week ahead when the downtime is long.",
    items: [
      ["Website banner", {}],
      ["Email", { channel: "email" }],
      ["Status page, formal", { channel: "status", tone: "formal" }],
      ["X or social post", { channel: "x", tone: "friendly" }],
    ],
  },
  {
    title: "Site maintenance messages while work is in progress",
    note: "Use these on the site itself. The time you expect to be back is the part people look for.",
    items: [
      ["Website message", { type: "progress" }],
      ["Status page", { type: "progress", channel: "status" }],
    ],
  },
  {
    title: "Site down messages",
    note: "For problems you didn't plan. You rarely know the fix time, so promise the next update instead.",
    items: [
      ["Website banner", { type: "outage", affected: "" }],
      ["Email", { type: "outage", channel: "email" }],
      ["Status page", { type: "outage", channel: "status", affected: "logging in" }],
      ["X or social post", { type: "outage", channel: "x", tone: "friendly", affected: "" }],
    ],
  },
  {
    title: "When maintenance runs late",
    note: "Post the new time as soon as you know the old one is wrong.",
    items: [
      ["Website banner", { type: "delayed" }],
      ["Email, friendly", { type: "delayed", channel: "email", tone: "friendly" }],
    ],
  },
  {
    title: "Maintenance finished messages",
    note: "People who planned around the work need to know they can start again.",
    items: [
      ["Website banner", { type: "finished", tone: "friendly" }],
      ["Email", { type: "finished", channel: "email" }],
    ],
  },
];

const FAQ: Question[] = [
  {
    q: "What should a maintenance message say?",
    a: "What is affected, when it starts and ends, and whether people need to do anything. Name the time zone. Two or three sentences is enough for a banner or a status page.",
  },
  {
    q: "How far ahead should I announce maintenance?",
    a: "One or two days is enough for short, routine work. Give closer to a week when the site will be down for tens of minutes or more, and remind people shortly before it starts.",
  },
  {
    q: "Which time zone should I use?",
    a: "UTC is a safe choice when your users are spread around the world, because it never changes for daylight saving. If nearly all of them are in one country, use their local time and name the zone.",
  },
  {
    q: "Should I apologize for planned maintenance?",
    a: "You don't need to. Planned work is normal, and clear times help people more than an apology. Save the apology for outages and for work that runs late.",
  },
];

export default function Page() {
  return (
    <>
      <JsonLd data={toolJsonLd(SLUG, DESCRIPTION, FAQ)} />
      <Intro title="Maintenance message generator">
        Pick what&apos;s happening and where you&apos;ll post it. Copy the text when it looks right.
      </Intro>
      <MessageGenerator />

      <Cta title="Statsy can send this for you" label="Create a free status page">
        Schedule the maintenance once. Statsy puts it on your status page, emails it to your subscribers, and emails them again when it&apos;s finished.
      </Cta>

      <section className={sectionClass}>
        <H2>Maintenance message examples</H2>
        <p className={`${proseClass} mb-10`}>
          These use a made-up app called Acme and a window on 19 January. Copy one and change the details, or fill in the form above.
        </p>
        <div className="flex flex-col gap-12">
          {GROUPS.map((group) => (
            <div key={group.title} className="grid gap-x-12 gap-y-5 lg:grid-cols-[17rem_minmax(0,1fr)] pt-6 border-t-[1.5px] border-[#1a1714]">
              <div>
                <h3 className="text-[1.375rem] font-extrabold tracking-[-0.025em] leading-[1.15] mb-2 text-balance">{group.title}</h3>
                <p className="text-[#665d50]">{group.note}</p>
              </div>
              <ul className="divide-y-[1.5px] divide-[#e4dfd4]">
                {group.items.map(([label, change]) => {
                  const input = { ...EXAMPLE, ...change };
                  const message = buildMessage(input);
                  const heading = HEADING_LABEL[input.channel];
                  return (
                    <li key={label} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8 py-6 first:pt-0 last:pb-0">
                      <div>
                        <h4 className="text-[15px] font-semibold text-[#665d50] mb-1.5 [font-family:var(--font-body)]">{label}</h4>
                        {heading && <p className="font-semibold mb-2">{heading}: {message.heading}</p>}
                        <p className="whitespace-pre-line max-w-[40rem]">{message.body}</p>
                      </div>
                      <div><CopyButton text={messageText(message, input.channel)} /></div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className={sectionClass}>
        <H2>Getting the wording right</H2>
        <div className={proseClass}>
          <p>
            Write for someone in the middle of their own work. They want to know whether the thing they need will load, and when it will load again. The reason for the work can wait for a second sentence, or be left out.
          </p>
          <p>
            Give a time instead of “back soon”. If you aren&apos;t sure how long it will take, pick a longer estimate and finish early. When the plan changes, update every place you posted, because a banner and an email with different times leave people trusting neither.
          </p>
          <p>
            If the whole site will be offline, put the message on a page that doesn&apos;t depend on your app. The{" "}
            <Link href="/tools/maintenance-page-generator" className={linkClass}>maintenance page generator</Link> makes one as a single HTML file.
          </p>
        </div>
      </section>

      <Faq items={FAQ} />
      <Related posts={["maintenance-message-examples-for-your-website", "how-to-announce-scheduled-maintenance-to-users"]} tool="maintenance-page-generator" />
    </>
  );
}
