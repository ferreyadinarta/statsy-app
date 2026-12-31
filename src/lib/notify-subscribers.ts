type Update = { status_page_id: string; incidentTitle: string; incidentStatus: string; incidentMessage: string };

const people = (n: number) => `${n} subscriber${n === 1 ? "" : "s"}`;

// Emails subscribers and says what happened, so the owner isn't left guessing.
export async function notifySubscribers(
  update: Update,
  toast: { success: (text: string) => void; error: (text: string) => void },
) {
  const failed = "Your page is updated, but we couldn't email your subscribers.";
  try {
    const res = await fetch("/api/notify-subscribers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
      keepalive: true,
    });
    if (!res.ok) return toast.error(failed);
    const { sent, failed: missed } = (await res.json()) as { sent: number; failed: number };
    if (missed > 0) toast.error(`Emailed ${people(sent)}. ${missed} didn't go through.`);
    else if (sent > 0) toast.success(`Emailed ${people(sent)}.`);
  } catch {
    toast.error(failed);
  }
}
