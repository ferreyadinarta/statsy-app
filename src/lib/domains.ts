const OWN_DOMAINS = ["statsy.page", "vercel.app"];

// Statsy's own hosts can't be claimed or removed as a custom domain.
export function isOwnDomain(domain: string): boolean {
  const host = domain.trim().toLowerCase().replace(/\.$/, "");
  return OWN_DOMAINS.some((own) => host === own || host.endsWith(`.${own}`));
}
