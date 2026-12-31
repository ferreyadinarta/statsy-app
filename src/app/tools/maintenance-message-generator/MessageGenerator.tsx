"use client";

import { useState } from "react";
import {
  buildMessage, CHANNELS, defaultFields, HEADING_LABEL, MESSAGE_TYPES, postLength, TONES,
  type Channel, type MessageType, type Tone,
} from "@/lib/tools/maintenance-message";
import CopyButton from "../CopyButton";
import { ChoiceField, DurationField, SelectField, TextField, useOpenedAt, ZoneField } from "../fields";

const TIME_LABELS: Record<MessageType, string> = {
  planned: "Starts", progress: "Started", delayed: "Started", finished: "Started", outage: "Broke at",
};
const LENGTH_LABELS: Record<MessageType, string> = {
  planned: "How long", progress: "How long", delayed: "Planned length", finished: "How long it took", outage: "",
};

export default function MessageGenerator() {
  const openedAt = useOpenedAt();
  const [type, setType] = useState<MessageType>("planned");
  const [channel, setChannel] = useState<Channel>("banner");
  const [tone, setTone] = useState<Tone>("plain");
  const [app, setApp] = useState("");
  const [affected, setAffected] = useState("");
  const [link, setLink] = useState("");
  const [timeZone, setTimeZone] = useState("UTC");
  const [durationMinutes, setDuration] = useState(60);
  const [extraMinutes, setExtra] = useState(60);
  const [updateMinutes, setUpdate] = useState(30);
  const [typed, setTyped] = useState<{ date?: string; time?: string }>({});

  const when = {
    ...(openedAt ? defaultFields(type, openedAt, durationMinutes, timeZone) : { date: "", time: "" }),
    ...typed,
  };
  const message = buildMessage({
    type, channel, tone, app, affected, link, timeZone, durationMinutes, extraMinutes, updateMinutes, ...when,
  });
  const length = postLength(message.body);
  const headingLabel = HEADING_LABEL[channel];

  return (
    <section aria-label="Message generator" className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="flex flex-col gap-4">
        <ChoiceField label="What's happening" value={type} onChange={(v) => { setType(v as MessageType); setTyped({}); }} options={MESSAGE_TYPES} />
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Where it goes" value={channel} onChange={(v) => setChannel(v as Channel)} options={CHANNELS} />
          <SelectField label="Tone" value={tone} onChange={(v) => setTone(v as Tone)} options={TONES} />
        </div>
      </div>

      <div className="flex flex-col gap-4 max-lg:order-last">
        <div className="grid sm:grid-cols-2 gap-x-3 gap-y-4">
          <TextField label="Site or app name" value={app} onChange={setApp} placeholder="Acme" maxLength={60} autoComplete="organization" />
          <TextField label="What's affected" value={affected} onChange={setAffected} placeholder="The dashboard and API" maxLength={100} />
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <TextField label={type === "outage" ? "Day it broke" : `${TIME_LABELS[type]} on`} type="date" value={when.date} onChange={(date) => setTyped({ ...typed, date })} />
          <TextField label={type === "outage" ? TIME_LABELS.outage : "At"} type="time" value={when.time} onChange={(time) => setTyped({ ...typed, time })} />
          {type === "outage"
            ? <DurationField label="Next update within" value={updateMinutes} onChange={setUpdate} max={240} />
            : <DurationField label={LENGTH_LABELS[type]} value={durationMinutes} onChange={setDuration} />}
          <ZoneField value={timeZone} onChange={setTimeZone} />
          {type === "delayed" && <DurationField label="Extra time needed" value={extraMinutes} onChange={setExtra} />}
        </div>
        <TextField label="Status page link (optional)" type="url" inputMode="url" value={link} onChange={setLink} placeholder="status.yourapp.com" maxLength={200} />
      </div>

      <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 min-w-0">
        <div className="lg:sticky lg:top-24 rounded-[4px] border-[1.5px] border-[#1a1714] bg-white shadow-[5px_5px_0_#1a1714]">
          <div className={`p-5 sm:p-7 lg:min-h-[13.5rem] [overflow-wrap:anywhere] ${channel === "email" ? "text-base sm:text-[17px] leading-[1.6]" : "text-lg sm:text-[1.375rem] leading-[1.5]"}`}>
            {headingLabel && (
              <p className="mb-4 pb-4 border-b-[1.5px] border-[#e4dfd4] font-semibold">
                <span className="font-normal text-[#665d50]">{headingLabel}: </span>
                {message.heading}
              </p>
            )}
            <p className="whitespace-pre-wrap">{message.body}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 px-5 sm:px-7 py-4 border-t-[1.5px] border-[#1a1714]">
            <CopyButton key={`${type}-${channel}`} text={message.body} label={headingLabel ? "Copy text" : "Copy message"} className="btn-orange" />
            {headingLabel && <CopyButton key={channel} text={message.heading} label={`Copy ${headingLabel.toLowerCase()}`} />}
            {channel === "x" && (
              <p className={`text-sm ${length > 280 ? "text-[#b3261e] font-semibold" : "text-[#665d50]"}`}>
                {length} of 280 characters
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
