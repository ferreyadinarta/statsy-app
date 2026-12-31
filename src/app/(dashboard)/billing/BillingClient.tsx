"use client";

import Busy from "@/components/ui/Busy";
import Modal from "@/components/ui/Modal";
import { useEffect, useRef, useState } from "react";
import { CheckCircle, AlertCircle, Zap, ArrowRight, Clock, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/lib/use-toast";
import { PLAN_LIMITS } from "@/lib/plan-shared";
import { CHECKOUT_FAILED, loadPaddle } from "@/lib/paddle-client";

type Subscription = {
    plan: "free" | "pro";
    status: string;
    paddle_subscription_id: string | null;
    current_period_end: string | null;
} | null;

type Props = {
    userId: string;
    userEmail: string;
    subscription: Subscription;
};

const FREE_FEATURES = [
    { text: `${PLAN_LIMITS.free.pages} status page` },
    { text: `${PLAN_LIMITS.free.services} services per page` },
    { text: `${PLAN_LIMITS.free.subscribers} subscribers per page` },
    { text: `${PLAN_LIMITS.free.historyDays}-day incident history` },
    { text: "Checks every 5 minutes" },
    { text: "Email, Slack and Discord alerts" },
    { text: "Status badge for your site" },
];

const PRO_FEATURES = [
    { text: `${PLAN_LIMITS.pro.pages} status pages`, note: `vs ${PLAN_LIMITS.free.pages} on Free` },
    { text: `${PLAN_LIMITS.pro.services} services per page`, note: `vs ${PLAN_LIMITS.free.services} on Free` },
    { text: `${PLAN_LIMITS.pro.subscribers} subscribers per page`, note: `vs ${PLAN_LIMITS.free.subscribers} on Free` },
    { text: `${PLAN_LIMITS.pro.historyDays}-day incident history`, note: `vs ${PLAN_LIMITS.free.historyDays} days on Free` },
    { text: "Checks every minute, or your own interval", note: "vs 5 minutes on Free" },
    { text: "Custom domain", note: null },
    { text: "No Statsy link on your page or badge", note: null },
];

export default function BillingClient({
    userId,
    userEmail,
    subscription,
}: Props) {
    const isCancelledButActive =
        subscription?.status === "cancelled" &&
        subscription?.current_period_end != null &&
        new Date() < new Date(subscription.current_period_end);

    const plan =
        subscription?.status === "active" ||
        subscription?.status === "trialing" ||
        isCancelledButActive
            ? (subscription!.plan ?? "free")
            : "free";
    const isPastDue = subscription?.status === "past_due";
    // A failed payment is fixed on the existing subscription, not with a new checkout.
    const isPro = plan === "pro" || isPastDue;
    const isCancelling = subscription?.status === "cancelled";
    const isTrialing = subscription?.status === "trialing";
    const trialDaysLeft = isTrialing && subscription?.current_period_end
        ? Math.max(0, Math.ceil((new Date(subscription.current_period_end).getTime() - Date.now()) / 86400000))
        : 0;

    const [paddleReady, setPaddleReady] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [reactivating, setReactivating] = useState(false);
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [inlineCTAVisible, setInlineCTAVisible] = useState(false);
    const [billingInterval, setBillingInterval] = useState<"monthly" | "annual">("monthly");
    const [activating, setActivating] = useState(false);
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [checkoutError, setCheckoutError] = useState(false);
    const [activationSlow, setActivationSlow] = useState(false);
    const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const inlineCTARef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const el = inlineCTARef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => setInlineCTAVisible(entry.isIntersecting),
            { threshold: 0.5 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        if (isPro && activating) setActivating(false);
    }, [isPro, activating]);

    const { success, error: showError } = useToast();
    const router = useRouter();

    useEffect(() => loadPaddle(
        ({ name }) => {
            if (name === "checkout.loaded") clearTimeout(openTimer.current);
            if (name === "checkout.completed") {
                setCheckoutOpen(false);
                setActivating(true);
                // The webhook can take a while, so keep checking.
                [3000, 6000, 10000, 15000, 20000].forEach((ms) => setTimeout(() => router.refresh(), ms));
                setTimeout(() => {
                    setActivating(false);
                    setActivationSlow(true);
                }, 30_000);
            }
            if (name === "checkout.closed" || name === "checkout.error") {
                clearTimeout(openTimer.current);
                setCheckoutOpen(false);
            }
            if (name === "checkout.error") setCheckoutError(true);
        },
        () => setPaddleReady(true),
        () => setCheckoutError(true),
    ), [router]);

    function handleUpgrade() {
        if (!window.Paddle || checkoutOpen) return;
        const fail = () => {
            setCheckoutOpen(false);
            setCheckoutError(true);
        };
        setCheckoutError(false);
        setCheckoutOpen(true);
        clearTimeout(openTimer.current);
        openTimer.current = setTimeout(fail, 20_000);
        const priceId = billingInterval === "annual"
            ? process.env.NEXT_PUBLIC_PADDLE_ANNUAL_PRICE_ID
            : process.env.NEXT_PUBLIC_PADDLE_PRICE_ID;
        try {
            window.Paddle.Checkout.open({
                items: [{ priceId, quantity: 1 }],
                customer: { email: userEmail },
                customData: { user_id: userId },
            });
        } catch (e) {
            console.error("Checkout failed to open:", e);
            clearTimeout(openTimer.current);
            fail();
        }
    }

    async function handleOpenPortal() {
        try {
            const res = await fetch("/api/paddle/portal", { method: "POST" });
            const data = await res.json();
            if (data.url) window.open(data.url, "_blank");
            else showError("Could not open billing portal. Try again.");
        } catch {
            showError("Something went wrong. Please try again.");
        }
    }

    async function handleReactivate() {
        setReactivating(true);
        try {
            const res = await fetch("/api/paddle/reactivate", { method: "POST" });
            const data = await res.json();
            if (!res.ok) {
                showError(data.error ?? "Failed to reactivate. Please try again.");
                return;
            }
            success("Subscription reactivated! You're back on Pro.");
            router.refresh();
        } catch {
            showError("Something went wrong. Please try again.");
        } finally {
            setReactivating(false);
        }
    }

    async function handleCancel() {
        setCancelling(true);
        try {
            const res = await fetch("/api/paddle/cancel", { method: "POST" });
            const data = await res.json();
            if (!res.ok) {
                showError(data.error ?? "Failed to cancel. Please try again.");
                return;
            }
            success(
                "Subscription cancelled. You'll stay on Pro until the end of your billing period.",
            );
            setShowCancelConfirm(false);
            router.refresh();
        } catch {
            showError("Something went wrong. Please try again.");
        } finally {
            setCancelling(false);
        }
    }

    function formatDate(iso: string | null) {
        if (!iso) return null;
        return new Date(iso).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    }

    // ── ACTIVATING OVERLAY ────────────────────────────────────────────────────
    if (activating) {
        return (
            <Modal label="Activating your Pro plan" busy size="sm" className="p-8 text-center">
                    <div
                        className="w-2.5 h-2.5 rounded-full mx-auto mb-5"
                        style={{ background: "#e8500a", animation: "blink 1s ease-in-out infinite" }}
                    />
                    <h3
                        style={{
                            fontFamily: "var(--font-head)",
                            fontWeight: 900,
                            fontSize: "1.2rem",
                            color: "#1a1714",
                            letterSpacing: "-0.03em",
                        }}
                    >
                        Activating your Pro plan
                    </h3>
                    <p className="text-sm mt-2" style={{ color: "#665d50" }}>
                        Payment confirmed. Hang on a moment…
                    </p>
            </Modal>
        );
    }

    // ── PRO VIEW ──────────────────────────────────────────────────────────────
    if (isPro) {
        const cardBorder = isPastDue ? "1.5px solid #d32f2f" : isCancelling ? "1.5px solid #e8500a" : "1.5px solid #1a7a4a";

        return (
            <>
                <div
                    className="rounded-[4px] p-5 sm:p-8"
                    style={{ background: "white", border: cardBorder }}
                >
                    {/* Header row */}
                    <div className="flex items-start justify-between mb-5">
                        <div>
                            <p
                                className="text-xs font-bold mb-2"
                                style={{ color: "#665d50" }}
                            >
                                Current plan
                            </p>
                            <div className="flex items-center gap-3 mb-1">
                                <h2
                                    style={{
                                        fontFamily: "var(--font-head)",
                                        fontWeight: 900,
                                        fontSize: "2.4rem",
                                        letterSpacing: "-0.04em",
                                        color: "#1a1714",
                                    }}
                                >
                                    Pro
                                </h2>
                                {isTrialing && (
                                    <span
                                        className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-[2px]"
                                        style={{
                                            background: "rgba(232,80,10,0.08)",
                                            color: "#b83a06",
                                            border: "1.5px solid #e8500a",
                                        }}
                                    >
                                        <Clock size={11} strokeWidth={2.5} />
                                        Trial
                                    </span>
                                )}
                                {!isCancelling && !isTrialing && !isPastDue && (
                                    <span
                                        className="text-xs font-bold px-2.5 py-1 rounded-[2px]"
                                        style={{
                                            background: "#e8f5ee",
                                            color: "#1a7a4a",
                                            border: "1.5px solid #1a7a4a",
                                        }}
                                    >
                                        Active
                                    </span>
                                )}
                                {isCancelling && !isTrialing && (
                                    <span
                                        className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-[2px]"
                                        style={{
                                            background: "rgba(232,80,10,0.08)",
                                            color: "#b83a06",
                                            border: "1.5px solid #e8500a",
                                        }}
                                    >
                                        <Clock size={11} strokeWidth={2.5} />
                                        Cancels{" "}
                                        {formatDate(subscription?.current_period_end ?? null)}
                                    </span>
                                )}
                            </div>
                            {isTrialing && subscription?.current_period_end && (
                                <p className="text-sm" style={{ color: "#665d50" }}>
                                    Trial ends {formatDate(subscription.current_period_end)}
                                    {trialDaysLeft > 0 && (
                                        <span style={{ color: "#b83a06", fontWeight: 600 }}>
                                            {" "}({trialDaysLeft} day{trialDaysLeft === 1 ? "" : "s"} left)
                                        </span>
                                    )}
                                </p>
                            )}
                            {!isTrialing && !isCancelling && !isPastDue && subscription?.current_period_end && (
                                <p className="text-sm" style={{ color: "#665d50" }}>
                                    Renews {formatDate(subscription.current_period_end)}
                                </p>
                            )}
                            {isCancelling && !isTrialing && (
                                <p className="text-sm" style={{ color: "#665d50" }}>
                                    Access continues until{" "}
                                    {formatDate(subscription?.current_period_end ?? null)}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Trial notice banner */}
                    {isTrialing && (
                        <div
                            className="rounded-[4px] px-5 py-4 mb-5 flex items-start gap-3"
                            style={{
                                background: "rgba(232,80,10,0.06)",
                                border: "1.5px solid rgba(232,80,10,0.25)",
                            }}
                        >
                            <Clock
                                size={15}
                                strokeWidth={2}
                                style={{ color: "#b83a06", flexShrink: 0, marginTop: 1 }}
                            />
                            <div>
                                <p className="text-sm font-semibold" style={{ color: "#1a1714" }}>
                                    {trialDaysLeft === 0
                                        ? "Your trial ends today"
                                        : `Your trial ends in ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"}`}
                                </p>
                                <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>
                                    Your plan starts automatically after that. Cancel before then and you pay nothing.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Payment failed banner */}
                    {isPastDue && (
                        <div
                            className="rounded-[4px] px-5 py-4 mb-5 flex items-start justify-between gap-3"
                            style={{
                                background: "rgba(211,47,47,0.06)",
                                border: "1.5px solid rgba(211,47,47,0.3)",
                            }}
                        >
                            <div className="flex items-start gap-3">
                                <AlertCircle size={15} strokeWidth={2} style={{ color: "#b71c1c", flexShrink: 0, marginTop: 1 }} />
                                <div>
                                    <p className="text-sm font-semibold" style={{ color: "#1a1714" }}>
                                        Payment failed
                                    </p>
                                    <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>
                                        We couldn&apos;t charge your payment method. Update it to keep Pro.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleOpenPortal}
                                className="flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded-[3px] cursor-pointer transition-colors"
                                style={{ background: "#d32f2f", color: "white", border: "1.5px solid #d32f2f" }}
                            >
                                Update payment
                            </button>
                        </div>
                    )}

                    {/* Cancellation notice banner */}
                    {isCancelling && !isTrialing && (
                        <div
                            className="rounded-[4px] px-5 py-4 mb-5 flex items-start gap-3"
                            style={{
                                background: "rgba(232,80,10,0.06)",
                                border: "1.5px solid rgba(232,80,10,0.25)",
                            }}
                        >
                            <Clock
                                size={15}
                                strokeWidth={2}
                                style={{ color: "#b83a06", flexShrink: 0, marginTop: 1 }}
                            />
                            <div>
                                <p className="text-sm font-semibold" style={{ color: "#1a1714" }}>
                                    Your subscription is scheduled to end
                                </p>
                                <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>
                                    All Pro features remain active until{" "}
                                    <span style={{ color: "#1a1714", fontWeight: 500 }}>
                                        {formatDate(subscription?.current_period_end ?? null)}
                                    </span>
                                    . Changed your mind? Reactivate below.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* What's included */}
                    <div
                        className="rounded-[4px] p-6 mb-6"
                        style={{
                            background: "#f5f2eb",
                            border: "1.5px solid #e4dfd4",
                        }}
                    >
                        <p
                            className="text-xs font-bold mb-4"
                            style={{ color: "#665d50" }}
                        >
                            Your plan includes
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                            {PRO_FEATURES.map(({ text }) => (
                                <div key={text} className="flex items-center gap-2">
                                    <CheckCircle
                                        size={14}
                                        style={{ color: "#1a7a4a", flexShrink: 0 }}
                                    />
                                    <span className="text-sm" style={{ color: "#3d3830" }}>
                                        {text}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer actions */}
                    {!isCancelling && (
                        <div className="flex justify-end">
                            <button
                                onClick={() => setShowCancelConfirm(true)}
                                className="text-xs font-medium transition-colors cursor-pointer text-[#665d50] hover:underline hover:text-[#1a1714]"
                            >
                                Cancel subscription
                            </button>
                        </div>
                    )}
                    {isCancelling && (
                        <div className="flex items-center justify-between">
                            <p className="text-xs" style={{ color: "#665d50" }}>
                                No further charges will be made
                            </p>
                            <button
                                onClick={handleReactivate}
                                disabled={reactivating}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                style={{
                                    background: "#1a1714",
                                    color: "#f5f2eb",
                                    border: "1.5px solid #1a1714",
                                    boxShadow: reactivating ? "none" : "3px 3px 0 #665d50",
                                }}
                            >
                                <RotateCcw size={13} strokeWidth={2.5} />
                                {reactivating ? <Busy>Reactivating…</Busy> : "Reactivate subscription"}
                            </button>
                        </div>
                    )}
                </div>

                {showCancelConfirm && (
                    <CancelModal
                        cancelling={cancelling}
                        onKeep={() => setShowCancelConfirm(false)}
                        onCancel={handleCancel}
                    />
                )}
            </>
        );
    }

    // ── FREE VIEW ─────────────────────────────────────────────────────────────
    // True for any user who previously had Pro (trial or paid) — no second trial
    const hadTrial = subscription !== null && subscription?.paddle_subscription_id !== null;

    return (
        <>
            {(checkoutError || activationSlow) && (
                <div
                    role="alert"
                    className="rounded-[4px] px-5 py-4 mb-6 flex items-start gap-3"
                    style={{ background: "white", border: `1.5px solid ${activationSlow ? "#1a7a4a" : "#d32f2f"}` }}
                >
                    <AlertCircle size={15} strokeWidth={2} style={{ color: activationSlow ? "#1a7a4a" : "#b71c1c", flexShrink: 0, marginTop: 3 }} />
                    <p className="text-sm" style={{ color: "#1a1714" }}>
                        {activationSlow
                            ? "Your order went through, but Pro is taking longer than usual to switch on. Reload in a few minutes. Still on Free? Email "
                            : `${CHECKOUT_FAILED} Still stuck? Email `}
                        <a href="mailto:hello@statsy.page" className="font-semibold underline underline-offset-2">hello@statsy.page</a>
                    </p>
                </div>
            )}

            {/* Trial ended notice */}
            {hadTrial && (
                <div
                    className="rounded-[4px] px-5 py-4 mb-6 flex items-start gap-3"
                    style={{
                        background: "rgba(232,80,10,0.06)",
                        border: "1.5px solid rgba(232,80,10,0.25)",
                    }}
                >
                    <Clock size={15} strokeWidth={2} style={{ color: "#b83a06", flexShrink: 0, marginTop: 2 }} />
                    <div>
                        <p className="text-sm font-semibold" style={{ color: "#1a1714" }}>
                            Your Pro access has ended
                        </p>
                        <p className="text-sm mt-0.5" style={{ color: "#665d50" }}>
                            You&apos;re back on Free. Any extra services or pages are saved. Upgrade to get them back.
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start pb-24 lg:pb-0">
                {/* Left — current plan (2/5 width) */}
                <div
                    className="lg:col-span-2 rounded-[4px] p-6"
                    style={{
                        background: "white",
                        border: "1.5px solid #e4dfd4",
                    }}
                >
                    <p
                        className="text-xs font-bold mb-3"
                        style={{ color: "#665d50" }}
                    >
                        Current plan
                    </p>
                    <div className="flex items-baseline justify-between mb-4">
                        <h2
                            style={{
                                fontFamily: "var(--font-head)",
                                fontWeight: 900,
                                fontSize: "2.4rem",
                                letterSpacing: "-0.04em",
                                color: "#1a1714",
                            }}
                        >
                            Free
                        </h2>
                        <span
                            style={{
                                fontFamily: "var(--font-head)",
                                fontWeight: 900,
                                fontSize: "1.4rem",
                                color: "#665d50",
                            }}
                        >
                            $0/mo
                        </span>
                    </div>

                    {/* What's included */}
                    <div
                        className="rounded-[4px] p-6"
                        style={{
                            background: "#f5f2eb",
                            border: "1.5px solid #e4dfd4",
                        }}
                    >
                        <p
                            className="text-xs font-bold mb-4"
                            style={{ color: "#665d50" }}
                        >
                            Your plan includes
                        </p>
                        <div className="grid grid-cols-1 gap-y-2.5">
                            {FREE_FEATURES.map(({ text }) => (
                                <div key={text} className="flex items-center gap-2">
                                    <CheckCircle
                                        size={14}
                                        style={{ color: "#1a7a4a", flexShrink: 0 }}
                                    />
                                    <span className="text-sm" style={{ color: "#3d3830" }}>
                                        {text}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right — upgrade card (3/5 width) */}
                <div
                    className="lg:col-span-3 rounded-[4px] overflow-hidden"
                    style={{
                        border: "1.5px solid #1a1714",
                        boxShadow: "4px 4px 0 #1a1714",
                    }}
                >
                    {/* Header */}
                    <div
                        className="px-6 pt-5 pb-4"
                        style={{ background: "#1a1714" }}
                    >
                        {/* Billing toggle */}
                        <div className="flex items-center gap-1.5 mb-4 p-1 rounded-[4px] w-fit" style={{ background: "rgba(255,255,255,0.08)" }}>
                            <button
                                onClick={() => setBillingInterval("monthly")}
                                className="px-3 py-1 rounded-[3px] text-xs font-bold transition-all cursor-pointer"
                                style={{
                                    background: billingInterval === "monthly" ? "#f5f2eb" : "transparent",
                                    color: billingInterval === "monthly" ? "#1a1714" : "#a89d8c",
                                }}
                            >
                                Monthly
                            </button>
                            <button
                                onClick={() => setBillingInterval("annual")}
                                className="flex items-center gap-1.5 px-3 py-1 rounded-[3px] text-xs font-bold transition-all cursor-pointer"
                                style={{
                                    background: billingInterval === "annual" ? "#f5f2eb" : "transparent",
                                    color: billingInterval === "annual" ? "#1a1714" : "#a89d8c",
                                }}
                            >
                                Annual
                                <span
                                    className="text-xs font-bold px-1.5 py-0.5 rounded-[2px]"
                                    style={{ background: "#e8500a", color: "#1a1714" }}
                                >
                                    Save 20%
                                </span>
                            </button>
                        </div>

                        <div className="flex items-end justify-between">
                            <div>
                                <p
                                    className="text-xs font-bold mb-0.5"
                                    style={{ color: "#a89d8c" }}
                                >
                                    Upgrade to
                                </p>
                                <p
                                    style={{
                                        fontFamily: "var(--font-head)",
                                        fontWeight: 900,
                                        fontSize: "1.4rem",
                                        letterSpacing: "-0.03em",
                                        color: "#f5f2eb",
                                    }}
                                >
                                    Statsy Pro
                                </p>
                            </div>
                            <div className="text-right">
                                <p
                                    style={{
                                        fontFamily: "var(--font-head)",
                                        fontWeight: 900,
                                        fontSize: "1.8rem",
                                        letterSpacing: "-0.03em",
                                        color: "#f5f2eb",
                                    }}
                                >
                                    {billingInterval === "monthly" ? "$15" : "$12"}
                                </p>
                                <p className="text-xs" style={{ color: "#a89d8c" }}>
                                    {billingInterval === "monthly" ? "per month" : "per month, billed $144/yr"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Features list */}
                    <div
                        className="px-6 pt-3 pb-2"
                        style={{ background: "white" }}
                    >
                        {PRO_FEATURES.map(({ text, note }) => (
                            <div
                                key={text}
                                className="flex items-center justify-between py-2.5"
                                style={{ borderBottom: "1px solid #f0ece4" }}
                            >
                                <div className="flex items-center gap-2.5">
                                    <CheckCircle
                                        size={14}
                                        style={{
                                            color: "#1a7a4a",
                                            flexShrink: 0,
                                        }}
                                    />
                                    <span
                                        className="text-sm font-medium"
                                        style={{ color: "#1a1714" }}
                                    >
                                        {text}
                                    </span>
                                </div>
                                {note && (
                                    <span
                                        className="text-xs px-2 py-0.5 rounded-[2px]"
                                        style={{
                                            background: "#f5f2eb",
                                            color: "#665d50",
                                        }}
                                    >
                                        {note}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* CTA */}
                    <div className="px-6 py-5" style={{ background: "white" }}>
                        <button
                            ref={inlineCTARef}
                            onClick={handleUpgrade}
                            disabled={!paddleReady || checkoutOpen}
                            className="w-full flex items-center justify-center gap-2 rounded-[4px] px-6 py-3.5 text-sm font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{
                                background: "#b83a06",
                                color: "white",
                                border: "1.5px solid #b83a06",
                                boxShadow: "3px 3px 0 #1a1714",
                            }}
                        >
                            <Zap size={15} strokeWidth={2.5} />
                            {hadTrial ? "Upgrade to Pro" : "Start 14-day free trial"}
                            <ArrowRight size={15} strokeWidth={2.5} />
                        </button>
                        <p
                            className="text-xs text-center mt-3"
                            style={{ color: "#665d50" }}
                        >
                            {hadTrial
                                ? billingInterval === "monthly"
                                    ? "$15/mo · cancel anytime · no contracts"
                                    : "$144/yr · cancel anytime · no contracts"
                                : billingInterval === "monthly"
                                    ? "14-day free trial · then $15/mo · cancel anytime"
                                    : "14-day free trial · then $144/yr · cancel anytime"}
                            <br />
                            Tax is added at checkout in some countries.
                        </p>
                    </div>
                </div>
            </div>

            {/* Sticky upgrade CTA — mobile only, hidden when inline CTA is visible */}
            <div
                className={`lg:hidden fixed bottom-0 left-0 right-0 p-4 z-50 transition-transform duration-300 ${inlineCTAVisible ? "translate-y-full" : "translate-y-0"}`}
                style={{
                    background: "rgba(245, 242, 235, 0.95)",
                    backdropFilter: "blur(8px)",
                    borderTop: "1.5px solid #e4dfd4",
                }}
            >
                <button
                    onClick={handleUpgrade}
                    disabled={!paddleReady || checkoutOpen}
                    className="w-full flex items-center justify-center gap-2 rounded-[4px] px-6 py-3.5 text-sm font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                        background: "#b83a06",
                        color: "white",
                        border: "1.5px solid #b83a06",
                        boxShadow: "3px 3px 0 #1a1714",
                    }}
                >
                    <Zap size={15} strokeWidth={2.5} />
                    {hadTrial ? "Upgrade to Pro" : "Start 14-day free trial"}
                    <ArrowRight size={15} strokeWidth={2.5} />
                </button>
            </div>

            {showCancelConfirm && (
                <CancelModal
                    cancelling={cancelling}
                    onKeep={() => setShowCancelConfirm(false)}
                    onCancel={handleCancel}
                />
            )}
        </>
    );
}

// ── Shared cancel modal ────────────────────────────────────────────────────
function CancelModal({
    cancelling,
    onKeep,
    onCancel,
}: {
    cancelling: boolean;
    onKeep: () => void;
    onCancel: () => void;
}) {
    return (
        <Modal label="Cancel subscription?" onClose={onKeep} busy={cancelling} size="sm" className="p-8">
                <div className="flex items-center gap-3 mb-4">
                    <AlertCircle size={20} style={{ color: "#b71c1c" }} />
                    <h3
                        style={{
                            fontFamily: "var(--font-head)",
                            fontWeight: 900,
                            fontSize: "1.1rem",
                            color: "#1a1714",
                        }}
                    >
                        Cancel subscription?
                    </h3>
                </div>
                <p
                    className="text-sm mb-6 leading-relaxed"
                    style={{ color: "#3d3830" }}
                >
                    You&apos;ll stay on Pro until the end of your billing
                    period. After that, you&apos;ll be moved to the Free plan
                    and some features will be restricted.
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={onKeep}
                        disabled={cancelling}
                        className="flex-1 rounded-[4px] px-4 py-2.5 text-sm font-semibold cursor-pointer"
                        style={{
                            border: "1.5px solid #e4dfd4",
                            color: "#3d3830",
                            background: "white",
                        }}
                    >
                        Keep Pro
                    </button>
                    <button
                        onClick={onCancel}
                        disabled={cancelling}
                        className="flex-1 rounded-[4px] px-4 py-2.5 text-sm font-semibold cursor-pointer"
                        style={{
                            background: cancelling ? "#e4dfd4" : "#d32f2f",
                            color: cancelling ? "#665d50" : "white",
                            border: `1.5px solid ${cancelling ? "#e4dfd4" : "#d32f2f"}`,
                        }}
                    >
                        {cancelling ? <Busy>Cancelling…</Busy> : "Yes, cancel"}
                    </button>
                </div>
        </Modal>
    );
}
