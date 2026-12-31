import { cleanLink, cleanText, dayName, durationWords, formatTime, formatWindow, toFields, toInstant, type When } from "./window";

export const MESSAGE_TYPES = [
  ["planned", "Planned"],
  ["progress", "In progress"],
  ["delayed", "Running late"],
  ["finished", "Finished"],
  ["outage", "Site down"],
] as const;
export const CHANNELS = [
  ["banner", "Website banner"],
  ["email", "Email"],
  ["status", "Status page"],
  ["x", "X or social post"],
] as const;
export const TONES = [
  ["plain", "Plain"],
  ["friendly", "Friendly"],
  ["formal", "Formal"],
] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number][0];
export type Channel = (typeof CHANNELS)[number][0];
export type Tone = (typeof TONES)[number][0];

export type MessageInput = When & {
  type: MessageType;
  channel: Channel;
  tone: Tone;
  app: string;
  affected: string;
  durationMinutes: number;
  extraMinutes: number;
  updateMinutes: number;
  link: string;
};

export type Message = { heading: string; body: string };

type Words = {
  app: string; App: string;
  what: string; What: string;
  it: string; It: string;
  windowShort: string; windowLong: string; day: string;
  start: string; end: string; newEnd: string;
  length: string; more: string; next: string;
};
type Text = (w: Words) => string | [heading: string, body: string];

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// "The dashboard." typed on its own has to sit inside a sentence.
const midSentence = (s: string) =>
  s.replace(/[.,;:!\s]+$/, "").replace(/^(The|Our|All|Your|Some|Everything)\b/, (m) => m.toLowerCase());

const TEXTS: Record<MessageType, Record<Channel, Record<Tone, Text>>> = {
  planned: {
    banner: {
      plain: (w) => `Planned maintenance on ${w.windowShort}. ${w.What} will be unavailable for up to ${w.length}.`,
      friendly: (w) => `Heads up: we're doing some maintenance on ${w.windowShort}. ${w.What} will be offline for up to ${w.length}.`,
      formal: (w) => `Scheduled maintenance: ${w.windowShort}. ${w.What} will be temporarily unavailable during this period.`,
    },
    email: {
      plain: (w) => [
        `Scheduled maintenance: ${w.windowShort}`,
        `Hi,\n\nWe have maintenance planned for ${w.windowLong}. During that time, ${w.what} will be unavailable.\n\nYou don't need to do anything. If you have scripts or integrations that run in that window, expect them to fail and retry them afterwards.\n\nWe'll email you again when it's finished.`,
      ],
      friendly: (w) => [
        `We're doing maintenance on ${w.day}`,
        `Hi there,\n\nA quick note so this doesn't catch you out: we're doing maintenance on ${w.windowLong}. ${w.What} will be offline while we work.\n\nIf you'll be online around then, save what you're doing before ${w.start}. Otherwise there's nothing you need to do, and we'll write again when it's done.`,
      ],
      formal: (w) => [
        `Notice of scheduled maintenance: ${w.windowShort}`,
        `Hello,\n\nWe will carry out scheduled maintenance on ${w.windowLong}. ${w.What} will be temporarily unavailable during this period.\n\nPlease complete any work in progress before ${w.start}, and run automated requests outside the window where possible. No other action is required.\n\nWe will confirm by email when the work is complete.`,
      ],
    },
    status: {
      plain: (w) => ["Scheduled maintenance", `${w.What} will be unavailable on ${w.windowLong}. You don't need to do anything.`],
      friendly: (w) => [
        `Maintenance on ${w.day}`,
        `We're doing some maintenance on ${w.windowLong}. ${w.What} will be offline while we work, and we'll update this page when it's done.`,
      ],
      formal: (w) => [
        "Scheduled maintenance window",
        `Maintenance is scheduled for ${w.windowLong}. ${w.What} will be temporarily unavailable during this period. No action is required.`,
      ],
    },
    x: {
      plain: (w) => `Planned maintenance for ${w.app} on ${w.windowShort}. ${w.It} will be unavailable for up to ${w.length}.`,
      friendly: (w) => `Heads up: maintenance is coming to ${w.app} on ${w.windowShort}. ${w.It} will be offline for up to ${w.length}, so plan around it if you can.`,
      formal: (w) => `Scheduled maintenance for ${w.app}: ${w.windowShort}. ${w.It} will be temporarily unavailable during this period.`,
    },
  },
  progress: {
    banner: {
      plain: (w) => `Maintenance in progress. ${w.What} will be unavailable until about ${w.end}.`,
      friendly: (w) => `We're doing some maintenance right now. ${w.What} should be back by ${w.end}. Thanks for waiting.`,
      formal: (w) => `Scheduled maintenance is in progress. ${w.What} will be temporarily unavailable until approximately ${w.end}.`,
    },
    email: {
      plain: (w) => [
        `Maintenance on ${w.app} has started`,
        `Hi,\n\nThe maintenance we planned has started. You won't be able to use ${w.what} until about ${w.end}.\n\nIf something fails in the meantime, try it again after that. We'll email you when the work is finished.`,
      ],
      friendly: (w) => [
        `Maintenance is under way until ${w.end}`,
        `Hi there,\n\nWe've just started the maintenance on ${w.app}. ${w.It} will be offline while we work, and we expect to be done by ${w.end}.\n\nYou don't need to do anything. We'll send one more email when it's finished.`,
      ],
      formal: (w) => [
        `Maintenance in progress: ${w.app}`,
        `Hello,\n\nScheduled maintenance on ${w.app} began at ${w.start} and is expected to finish by ${w.end}. ${w.It} will be temporarily unavailable until then.\n\nPlease retry any failed requests once the work is complete. We will confirm by email when service is restored.`,
      ],
    },
    status: {
      plain: (w) => ["Maintenance in progress", `We started work at ${w.start} and expect to finish by ${w.end}. ${w.What} will be unavailable until then.`],
      friendly: (w) => ["Maintenance is under way", `We started at ${w.start}. ${w.What} should be back by ${w.end}, and we'll post here if that changes.`],
      formal: (w) => [
        "Scheduled maintenance in progress",
        `Maintenance began at ${w.start} and is expected to finish by ${w.end}. ${w.What} will be temporarily unavailable until the work is complete.`,
      ],
    },
    x: {
      plain: (w) => `Maintenance on ${w.app} is in progress. ${w.It} will be unavailable until about ${w.end}.`,
      friendly: (w) => `We're doing planned maintenance on ${w.app} right now. ${w.It} should be back by ${w.end}. We'll post here when it's done.`,
      formal: (w) => `Scheduled maintenance on ${w.app} is in progress. ${w.It} will be temporarily unavailable until approximately ${w.end}.`,
    },
  },
  delayed: {
    banner: {
      plain: (w) => `Maintenance is taking longer than planned. ${w.What} should be back by ${w.newEnd}.`,
      friendly: (w) => `Sorry, our maintenance is running late. We now expect ${w.what} to be back by ${w.newEnd}.`,
      formal: (w) => `Scheduled maintenance has been extended. ${w.What} will be temporarily unavailable until approximately ${w.newEnd}.`,
    },
    email: {
      plain: (w) => [
        `Maintenance is running late, now until ${w.newEnd}`,
        `Hi,\n\nThe maintenance on ${w.app} is taking longer than we planned. We meant to finish by ${w.end} and now expect to finish by ${w.newEnd}.\n\nUntil then, ${w.it} will still be unavailable. We'll email you when it's done, or if the time changes again.`,
      ],
      friendly: (w) => [
        "Our maintenance is running late",
        `Hi there,\n\nWe said we'd be finished by ${w.end}, and we won't make it. The work needs about another ${w.more}, so ${w.what} should be back by ${w.newEnd}.\n\nSorry for the extra wait. We'll email you when it's done.`,
      ],
      formal: (w) => [
        `Maintenance window extended to ${w.newEnd}`,
        `Hello,\n\nThe scheduled maintenance on ${w.app} requires more time than planned. The work was due to finish by ${w.end} and is now expected to finish by ${w.newEnd}.\n\n${w.What} will be temporarily unavailable until the work is complete. We apologize for the longer interruption and will confirm by email when service is restored.`,
      ],
    },
    status: {
      plain: (w) => ["Maintenance is taking longer than planned", `We expected to finish by ${w.end}. The new estimate is ${w.newEnd}. ${w.What} will be unavailable until then.`],
      friendly: (w) => ["Maintenance is running late", `This is taking longer than we thought. ${w.What} should be back by ${w.newEnd} instead of ${w.end}. We'll update this page if that changes.`],
      formal: (w) => ["Maintenance window extended", `The end of the maintenance window has moved from ${w.end} to ${w.newEnd}. ${w.What} will be temporarily unavailable until the work is complete.`],
    },
    x: {
      plain: (w) => `Maintenance on ${w.app} is taking longer than planned. ${w.It} should be back by ${w.newEnd}.`,
      friendly: (w) => `Sorry, our maintenance on ${w.app} is running late. We now expect to be done by ${w.newEnd}, not ${w.end}.`,
      formal: (w) => `The maintenance window for ${w.app} has been extended. ${w.It} will be temporarily unavailable until approximately ${w.newEnd}.`,
    },
  },
  finished: {
    banner: {
      plain: (w) => `Maintenance is finished. You can use ${w.what} as normal.`,
      friendly: (w) => `Our maintenance is done, and ${w.what} should be working as usual. Thanks for waiting.`,
      formal: (w) => `Scheduled maintenance is complete. Access to ${w.what} has been restored.`,
    },
    email: {
      plain: (w) => [
        `Maintenance on ${w.app} is finished`,
        `Hi,\n\nThe maintenance finished at ${w.end} and you can use ${w.what} again.\n\nIf you paused any scripts or integrations, you can turn them back on. If something looks wrong, reply to this email and we'll look into it.`,
      ],
      friendly: (w) => [
        "Our maintenance is done",
        `Hi there,\n\nWe finished the maintenance at ${w.end}, and ${w.what} should be working as usual.\n\nIf anything looks off, reply to this email and tell us what you're seeing. Thanks for waiting.`,
      ],
      formal: (w) => [
        `Maintenance complete: ${w.app}`,
        `Hello,\n\nThe scheduled maintenance was completed at ${w.end}. Access to ${w.what} has been restored.\n\nAutomated requests that failed during the window can now be retried. If you experience any problems, please reply to this email.`,
      ],
    },
    status: {
      plain: (w) => ["Maintenance finished", `The work finished at ${w.end}. You can use ${w.what} as normal.`],
      friendly: (w) => ["Maintenance is done", `We finished at ${w.end}, and ${w.what} should be working as usual. If something looks off, let us know.`],
      formal: (w) => ["Scheduled maintenance completed", `The maintenance was completed at ${w.end}. Access to ${w.what} has been restored.`],
    },
    x: {
      plain: (w) => `Maintenance on ${w.app} is finished. You can use ${w.it} as normal.`,
      friendly: (w) => `The maintenance on ${w.app} is done, and ${w.it} should be working as usual. If anything looks off, let us know.`,
      formal: (w) => `Scheduled maintenance on ${w.app} was completed at ${w.end}. Normal service has resumed.`,
    },
  },
  outage: {
    banner: {
      plain: (w) => `We're having a problem with ${w.what} and we're working on it. Next update within ${w.next}.`,
      friendly: (w) => `Sorry, something's wrong with ${w.what}. We're working on it and will post an update within ${w.next}.`,
      formal: (w) => `We are investigating a service disruption affecting ${w.what}. The next update will follow within ${w.next}.`,
    },
    email: {
      plain: (w) => [
        `Problem with ${w.what}`,
        `Hi,\n\nThere has been a problem with ${w.what} since ${w.start}. You may see errors, or pages may not load. We're working on it now.\n\nWe don't have a fix time yet. We'll send the next update within ${w.next}, even if there's nothing new to report.`,
      ],
      friendly: (w) => [
        `Something's wrong with ${w.what}`,
        `Hi there,\n\nSorry about this: ${w.what} stopped working properly at ${w.start}. We know about it and we're working on a fix.\n\nWe can't give you a time yet, but you'll hear from us again within ${w.next} either way. If you're in the middle of something, it's best to leave it until then.`,
      ],
      formal: (w) => [
        `Service disruption: ${w.what}`,
        `Hello,\n\nWe are investigating a disruption affecting ${w.what}, which began at ${w.start}.\n\nWe are not yet able to say when service will be fully restored. We will send a further update within ${w.next}.\n\nWe apologize for the disruption.`,
      ],
    },
    status: {
      plain: (w) => [`Problem with ${w.what}`, `This started at ${w.start}. You may see errors, or pages may not load. We're working on it and will post again within ${w.next}.`],
      friendly: (w) => [`Something's wrong with ${w.what}`, `This started at ${w.start} and we're working on it now. We'll post again within ${w.next}, even if there's no news.`],
      formal: (w) => [`Service disruption: ${w.what}`, `We are investigating a disruption that began at ${w.start}. ${w.What} may be unavailable or return errors. The next update will follow within ${w.next}.`],
    },
    x: {
      plain: (w) => `We're having a problem with ${w.app}. ${w.It} may not load right now. We're working on it, next update within ${w.next}.`,
      friendly: (w) => `Sorry, we're having trouble with ${w.app}. ${w.It} may not load right now. We're working on it and will post again within ${w.next}.`,
      formal: (w) => `We are investigating a service disruption on ${w.app}. ${w.It} may be unavailable. The next update will follow within ${w.next}.`,
    },
  },
};

function words(input: MessageInput): Words {
  const app = cleanText(input.app) || "our site";
  const affected = midSentence(cleanText(input.affected));
  const what = affected || app;
  const it = affected || "it";
  const start = toInstant(input);
  const zone = input.timeZone;
  const at = (minutes: number) => new Date(start!.getTime() + minutes * 60_000);
  const missing = "[date and time]";
  const end = start && at(input.durationMinutes);
  const newEnd = start && at(input.durationMinutes + input.extraMinutes);
  return {
    app, App: upper(app), what, What: upper(what), it, It: upper(it),
    windowShort: start && end ? formatWindow(start, end, zone, false) : missing,
    windowLong: start && end ? formatWindow(start, end, zone, true) : missing,
    day: start ? dayName(start, zone, false) : "[date]",
    start: start ? formatTime(start, zone, start) : "[time]",
    end: start && end ? formatTime(end, zone, start) : "[time]",
    newEnd: start && newEnd ? formatTime(newEnd, zone, start) : "[time]",
    length: durationWords(input.durationMinutes),
    more: durationWords(input.extraMinutes).replace(/^an? /, ""),
    next: durationWords(input.updateMinutes),
  };
}

export function buildMessage(input: MessageInput): Message {
  const text = TEXTS[input.type][input.channel][input.tone](words(input));
  const [heading, body] = typeof text === "string" ? ["", text] : text;
  const link = cleanLink(input.link);
  // A link to the status page is no use on the status page.
  const label = input.type === "finished" ? "Status page" : input.channel === "email" ? "Live updates" : "Updates";
  const updates = link && input.channel !== "status" ? `${label}: ${link}` : "";
  if (input.channel !== "email") {
    return { heading, body: updates ? `${body}${input.channel === "x" ? "\n\n" : " "}${updates}` : body };
  }
  const app = cleanText(input.app);
  const team = app ? `The ${app} team` : "The team";
  const signOff = input.tone === "formal" ? `Regards,\n${team}` : team;
  return { heading, body: [body, updates, signOff].filter(Boolean).join("\n\n") };
}

export const HEADING_LABEL: Partial<Record<Channel, string>> = { email: "Subject", status: "Title" };

export function messageText(message: Message, channel: Channel): string {
  const label = HEADING_LABEL[channel];
  return label ? `${label}: ${message.heading}\n\n${message.body}` : message.body;
}

// X counts every link as 23 characters.
export function postLength(text: string): number {
  return [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;
}

// Planned work defaults to 02:00 tomorrow, everything else to about now.
export function defaultFields(type: MessageType, now: number, durationMinutes: number, timeZone: string) {
  const step = 5 * 60_000;
  if (type === "planned") return { date: toFields(new Date(now + 86_400_000), timeZone).date, time: "02:00" };
  const recent = Math.floor(now / step) * step;
  const ago = type === "delayed" || type === "finished" ? durationMinutes * 60_000 : 0;
  return toFields(new Date(recent - ago), timeZone);
}
