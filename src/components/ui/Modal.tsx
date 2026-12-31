"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

type Props = {
  label: string;
  onClose?: () => void;
  // Blocks closing while a request is running.
  busy?: boolean;
  size?: "sm" | "md" | "xl";
  // Sits above another open modal.
  stacked?: boolean;
  className?: string;
  children: React.ReactNode;
};

const WIDTH = { sm: "max-w-sm", md: "max-w-md", xl: "max-w-xl" };
const EXIT_MS = 150;
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

const noSubscribe = () => () => {};

// Only the top modal reacts to the keyboard.
const openModals: HTMLElement[] = [];

export default function Modal({ label, onClose, busy = false, size = "md", stacked = false, className = "", children }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const [opener] = useState(() => (typeof document === "undefined" ? null : document.activeElement));

  // False only while hydrating, where a portal would mismatch.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    openModals.push(overlay);
    if (!overlay.contains(document.activeElement)) panelRef.current?.focus({ preventScroll: true });

    return () => {
      openModals.splice(openModals.indexOf(overlay), 1);
      // A copy plays the exit, so closing never has to wait for it.
      const ghost = overlay.cloneNode(true) as HTMLElement;
      const scrollTop = overlay.scrollTop;
      queueMicrotask(() => {
        if (overlay.isConnected) return;
        ghost.dataset.closing = "";
        ghost.inert = true;
        document.body.append(ghost);
        ghost.scrollTop = scrollTop;
        setTimeout(() => ghost.remove(), EXIT_MS);
        if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [opener, mounted]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (openModals.at(-1) !== overlayRef.current) return;
      if (e.key === "Escape" && !busy) onClose?.();
      if (e.key !== "Tab") return;
      const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (items.length === 0) return e.preventDefault();
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      const outside = !items.includes(document.activeElement as HTMLElement);
      if (document.activeElement === edge || (outside && e.shiftKey)) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={`modal-overlay fixed inset-0 flex overflow-y-auto px-4 sm:px-6 py-6 ${stacked ? "z-[60]" : "z-50"}`}
      onMouseDown={(e) => { pressedBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        e.stopPropagation();
        // Selecting text and letting go outside must not close it.
        if (e.target === e.currentTarget && pressedBackdrop.current && !busy) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-busy={busy}
        tabIndex={-1}
        className={`modal-panel m-auto w-full rounded-[4px] bg-white outline-none ${WIDTH[size]} ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
