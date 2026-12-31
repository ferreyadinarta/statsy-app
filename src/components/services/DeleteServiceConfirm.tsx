"use client";

import Busy from "@/components/ui/Busy";
import Modal from "@/components/ui/Modal";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, AlertTriangle } from "lucide-react";
import { useToast } from "@/lib/use-toast";

type Service = {
  id: string;
  name: string;
};

type Props = {
  service: Service;
  onClose: () => void;
  onSuccess: (serviceId: string) => void;
};

export default function DeleteServiceConfirm({ service, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const { success, error: showError } = useToast();

  async function handleDelete() {
    setLoading(true);

    const res = await fetch(`/api/services/${service.id}`, { method: "DELETE" });

    if (!res.ok) {
      setLoading(false);
      showError("Failed to delete service. Please try again.");
      return;
    }

    onSuccess(service.id);
    success("Service deleted.");
    onClose();
    router.refresh();
  }

  return (
    <Modal label="Delete service" onClose={onClose} busy={loading}>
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
            Delete service
          </h2>
          <button
            onClick={onClose}
            className="transition-colors rounded-[4px] p-1 cursor-pointer"
            style={{ color: "#665d50" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#1a1714")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#665d50")}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="px-8 py-6 flex flex-col gap-5">
          <div
            className="flex gap-3 px-4 py-4 rounded-[4px]"
            style={{
              background: "#fdeae8",
              border: "1px solid #d32f2f",
            }}
          >
            <AlertTriangle size={20} style={{ color: "#b71c1c", flexShrink: 0 }} />
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: "#1a1714" }}>
                Are you sure?
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "#3d3830" }}>
                This will permanently delete the service{" "}
                <strong>&quot;{service.name}&quot;</strong>. This action cannot be undone.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-[4px] px-5 py-3 text-sm font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "white",
                color: "#3d3830",
                border: "1.5px solid #e4dfd4",
              }}
              onMouseEnter={(e) => {
                if (!loading) e.currentTarget.style.background = "#f5f2eb";
              }}
              onMouseLeave={(e) => {
                if (!loading) e.currentTarget.style.background = "white";
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 rounded-[4px] px-5 py-3 text-sm font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: loading ? "#665d50" : "#d32f2f",
                color: "white",
                border: `1.5px solid ${loading ? "#665d50" : "#d32f2f"}`,
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = "#b71c1c";
                  e.currentTarget.style.borderColor = "#b71c1c";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = "#d32f2f";
                  e.currentTarget.style.borderColor = "#d32f2f";
                }
              }}
            >
              {loading ? <Busy>Deleting…</Busy> : "Delete service"}
            </button>
          </div>
        </div>
    </Modal>
  );
}
