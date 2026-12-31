"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Busy from "@/components/ui/Busy";
import { slugError } from "@/lib/slug";
import { useToast } from "@/lib/use-toast";

export default function PageDetailsCard({ page }: { page: { id: string; name: string; slug: string } }) {
    const router = useRouter();
    const { success } = useToast();
    const [name, setName] = useState(page.name);
    const [slug, setSlug] = useState(page.slug);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const slugChanged = slug.trim() !== page.slug;
    const changed = name.trim() !== page.name || slugChanged;

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        const problem = !name.trim() ? "Give your page a name." : slugChanged ? slugError(slug.trim()) : null;
        setError(problem);
        if (problem) return;

        setSaving(true);
        try {
            const res = await fetch(`/api/status-page/${page.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim(), slug: slug.trim() }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error ?? "Couldn't save. Please try again.");
                return;
            }
            success("Page details saved.");
            if (slugChanged) router.replace(`/dashboard/${data.page.slug}/settings`);
            router.refresh();
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    const inputClass =
        "w-full rounded-[4px] px-4 py-3 text-base sm:text-sm bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#1a1714]";
    const inputStyle = { border: "1.5px solid #8a8070", color: "#1a1714" };

    return (
        <form onSubmit={handleSave} className="rounded-[4px] bg-white" style={{ border: "1.5px solid #e4dfd4" }}>
            <div className="px-4 sm:px-7 py-4 sm:py-5" style={{ borderBottom: "1.5px solid #e4dfd4" }}>
                <h2 style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.02em" }}>
                    Page details
                </h2>
                <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>What visitors see at the top of your page</p>
            </div>
            <div className="px-4 sm:px-7 py-5 sm:py-6 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                    <label htmlFor="page-name" className="text-sm font-semibold">Name</label>
                    <input id="page-name" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setError(null); }} className={inputClass} style={inputStyle} />
                </div>
                <div className="flex flex-col gap-2">
                    <label htmlFor="page-slug" className="text-sm font-semibold">Address</label>
                    <div className="flex items-center gap-2">
                        <input
                            id="page-slug"
                            value={slug}
                            maxLength={60}
                            autoCapitalize="none"
                            spellCheck={false}
                            onChange={(e) => { setSlug(e.target.value.toLowerCase()); setError(null); }}
                            className={inputClass}
                            style={inputStyle}
                        />
                        <span className="text-sm flex-shrink-0" style={{ color: "#665d50" }}>.statsy.page</span>
                    </div>
                    {slugChanged && (
                        <p className="text-sm" style={{ color: "#b83a06" }}>
                            Links to {page.slug}.statsy.page, and badges using it, will stop working.
                        </p>
                    )}
                </div>
                {error && <p role="alert" className="text-sm" style={{ color: "#b71c1c" }}>{error}</p>}
                <button type="submit" disabled={saving || !changed} className="btn btn-primary self-start">
                    {saving ? <Busy>Saving…</Busy> : "Save changes"}
                </button>
            </div>
        </form>
    );
}
