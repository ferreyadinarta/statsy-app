import { NextRequest } from "next/server";
import { runCertificateChecks } from "@/lib/certificates";
import { runJob } from "@/lib/cron";

// Runs daily from vercel.json. Needs node:tls.
export const runtime = "nodejs";
export const maxDuration = 300;

export function GET(req: NextRequest) {
  return runJob(req, "certificate-checks", runCertificateChecks);
}
