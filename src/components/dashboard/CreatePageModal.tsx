"use client";

import { startNavProgress } from "@/components/ui/NavProgress";
import Busy from "@/components/ui/Busy";
import Modal from "@/components/ui/Modal";
import { useState } from "react";
import DiscardConfirmModal from "@/components/ui/DiscardConfirmModal";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useToast } from "@/lib/use-toast";
import { slugError, slugify } from "@/lib/slug";

type PageData = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

type Props = {
  onClose: () => void;
  onSuccess: (page: PageData) => void;
};

type FieldErrors = {
  name?: string;
  slug?: string;
};

export default function CreatePageModal({ onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);

  const router = useRouter();
  const { success, error: showError } = useToast();

  function handleClose() {
    if (name.trim() || slug.trim()) {
      setShowDiscard(true);
      return;
    }
    onClose();
  }

  function handleNameChange(val: string) {
    setName(val);
    setFieldErrors((prev) => ({ ...prev, name: undefined }));
    if (!slugManuallyEdited) {
      setSlug(slugify(val));
      setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    }
  }

  function handleSlugChange(val: string) {
    setSlugManuallyEdited(true);
    setSlug(slugify(val));
    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
  }

  function validate(): boolean {
    const errors: FieldErrors = {};
    if (!name.trim()) {
      errors.name = "Name is required.";
    }
    if (!slug.trim()) {
      errors.slug = "Slug is required.";
    } else {
      errors.slug = slugError(slug) ?? undefined;
    }
    setFieldErrors(errors);
    return !errors.name && !errors.slug;
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);

    const res = await fetch("/api/status-pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), slug: slug.trim() }),
    });

    if (!res.ok) {
      const { error } = await res.json();
      setLoading(false);
      if (res.status === 409) {
        setFieldErrors((prev) => ({ ...prev, slug: "This slug is already taken. Try another." }));
        showError("This slug is already taken.");
      } else {
        showError(error ?? "Something went wrong. Please try again.");
      }
      return;
    }

    const { page } = await res.json();
    onSuccess(page);
    success(`${name.trim()} is live.`);
    setLoading(false);
    startNavProgress();
    router.push(`/dashboard/${page.slug}`);
  }

  return (
    <>
    <Modal label="New status page" onClose={handleClose} busy={loading}>
        {/* Header */}
        <div
          className="flex items-center justify-between px-8 pt-7 pb-6"
          style={{ borderBottom: "1.5px solid #e4dfd4" }}
        >
          <h2
            style={{
              fontFamily: "var(--font-head)",
              fontWeight: 900,
              fontSize: "1.4rem",
              letterSpacing: "-0.03em",
            }}
          >
            New status page
          </h2>
          <button
            onClick={handleClose}
            disabled={loading}
            className="transition-colors rounded-[4px] p-1 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            style={{ color: "#665d50" }}
            onMouseEnter={(e) => !loading && (e.currentTarget.style.color = "#1a1714")}
            onMouseLeave={(e) => !loading && (e.currentTarget.style.color = "#665d50")}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="px-8 py-6 flex flex-col gap-5"
        >
          {/* Name */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="create-page-modal-page-name"
              className="text-sm font-semibold"
              style={{ color: "#3d3830" }}
            >
              Page name
            </label>
            <input
              id="create-page-modal-page-name"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Acme Status"
              disabled={loading}
              className="rounded-[4px] px-4 py-3 text-base sm:text-sm bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#1a1714] placeholder:text-[#7a7163] disabled:opacity-50"
              style={{
                border: `1.5px solid ${fieldErrors.name ? "#b71c1c" : "#8a8070"}`,
                color: "#1a1714",
              }}
            />
            {fieldErrors.name && (
              <p role="alert" className="text-xs" style={{ color: "#b71c1c" }}>
                {fieldErrors.name}
              </p>
            )}
          </div>

          {/* Slug */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="create-page-modal-url-slug"
              className="text-sm font-semibold"
              style={{ color: "#3d3830" }}
            >
              URL slug
            </label>
            <input
              id="create-page-modal-url-slug"
              type="text"
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="your-slug"
              disabled={loading}
              className="rounded-[4px] px-4 py-3 text-base sm:text-sm bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#1a1714] placeholder:text-[#7a7163] disabled:opacity-50"
              style={{
                border: `1.5px solid ${fieldErrors.slug ? "#b71c1c" : "#8a8070"}`,
                color: "#1a1714",
              }}
            />
            {fieldErrors.slug ? (
              <p className="text-xs" style={{ color: "#b83a06" }}>
                {fieldErrors.slug}
              </p>
            ) : slug ? (
              <p className="text-xs" style={{ color: "#1a7a4a" }}>
                Your page will be live at{" "}
                <span className="font-mono font-medium">{slug}.statsy.page</span>
              </p>
            ) : (
              <p className="text-xs" style={{ color: "#665d50" }}>
                Lowercase letters, numbers, and hyphens only.
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 rounded-[4px] py-3 text-sm font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                border: "1.5px solid #e4dfd4",
                color: "#3d3830",
                background: "white",
                fontFamily: "var(--font-body)",
              }}
              onMouseEnter={(e) => !loading && (e.currentTarget.style.borderColor = "#1a1714")}
              onMouseLeave={(e) => !loading && (e.currentTarget.style.borderColor = "#e4dfd4")}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-[4px] py-3 text-sm font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              style={{
                background: loading ? "#665d50" : "#1a1714",
                color: "#f5f2eb",
                border: `1.5px solid ${loading ? "#665d50" : "#1a1714"}`,
                fontFamily: "var(--font-body)",
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = "#b83a06";
                  e.currentTarget.style.borderColor = "#b83a06";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = "#1a1714";
                  e.currentTarget.style.borderColor = "#1a1714";
                }
              }}
            >
              {loading ? <Busy>Creating…</Busy> : "Create page"}
            </button>
          </div>
        </form>
    </Modal>
    <DiscardConfirmModal
      isOpen={showDiscard}
      onConfirm={onClose}
      onCancel={() => setShowDiscard(false)}
    />
    </>
  );
}
