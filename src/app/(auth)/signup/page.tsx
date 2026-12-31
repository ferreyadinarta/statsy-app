"use client";

import Busy from "@/components/ui/Busy";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { rememberStartSite } from "@/lib/start-site";
import { normalizeUrl } from "@/lib/slug";
import { OAuthButtons } from "@/components/auth/OAuthButtons";

type FieldErrors = {
  email?: string;
  password?: string;
  terms?: string;
};

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [site, setSite] = useState<string | null>(null);
  const [wantsPro, setWantsPro] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email");
    if (emailParam) setEmail(emailParam);
    const url = normalizeUrl(params.get("site") ?? "");
    if (url) {
      setSite(url);
      rememberStartSite(url);
    }
    setWantsPro(params.get("plan") === "pro");
  }, []);

  // Which of our own pages sent this visitor, so we know what brings people in.
  function signupSource(): string {
    const campaign = new URLSearchParams(window.location.search).get("utm_source");
    if (campaign) return campaign;
    try {
      const from = new URL(document.referrer);
      return from.host === window.location.host ? from.pathname : from.hostname;
    } catch {
      return "direct";
    }
  }

  function validate(): boolean {
    const errors: FieldErrors = {};
    if (!email.trim()) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    }
    if (!agreedToTerms) {
      errors.terms = "You must agree to the Terms & Conditions to continue.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function requestLink(): Promise<boolean> {
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, site, plan: wantsPro ? "pro" : undefined, source: signupSource() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setAuthError(body.error ?? "Something went wrong. Please try again.");
      return res.ok;
    } catch {
      setAuthError("Network error. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (validate() && (await requestLink())) setSuccess(true);
  }

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f2eb] px-6 py-12">
        <Link
          href="/"
          className="flex flex-col items-center gap-2 mb-10 no-underline"
        >
          <div className="flex items-center justify-center gap-2">
            <span
              className="w-3 h-3 rounded-full bg-[#e8500a] flex-shrink-0"
              style={{ animation: "blink 2.4s ease-in-out infinite" }}
            />
            <span
              style={{
                fontFamily: "var(--font-head)",
                fontWeight: 900,
                fontSize: "1.7rem",
                letterSpacing: "-0.04em",
                color: "#1a1714",
              }}
            >
              Statsy
            </span>
          </div>
        </Link>
        <div
          className="w-full max-w-md bg-white rounded-[4px] px-8 py-12 text-center"
          style={{
            border: "1.5px solid #1a1714",
            boxShadow: "6px 6px 0 #1a1714",
          }}
        >
          <h1
            style={{
              fontFamily: "var(--font-head)",
              fontWeight: 900,
              fontSize: "1.6rem",
              letterSpacing: "-0.04em",
            }}
          >
            Check your email
          </h1>
          <p
            className="mt-3 text-sm leading-relaxed"
            style={{ color: "#665d50" }}
          >
            We sent a confirmation link to{" "}
            <strong style={{ color: "#1a1714" }}>{email}</strong>.<br />
            Click it to {site ? "finish setting up your page" : "activate your account"}.
          </p>
          <p className="mt-6 text-sm" style={{ color: "#665d50" }}>
            Nothing after a minute? Check your spam folder, or
          </p>
          <button
            type="button"
            disabled={loading || resent}
            onClick={async () => { if (await requestLink()) setResent(true); }}
            className="btn btn-secondary mt-3"
          >
            {loading ? <Busy>Sending…</Busy> : resent ? "Sent again" : "Send it again"}
          </button>
          {authError && <p role="alert" className="mt-3 text-sm" style={{ color: "#b71c1c" }}>{authError}</p>}
        </div>
        
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f5f2eb] px-6 py-12">
      <Link
        href="/"
        className="flex flex-col items-center gap-2 mb-10 no-underline"
      >
        <div className="flex items-center justify-center gap-2">
          <span
            className="w-3 h-3 rounded-full bg-[#e8500a] flex-shrink-0"
            style={{ animation: "blink 2.4s ease-in-out infinite" }}
          />
          <span
            style={{
              fontFamily: "var(--font-head)",
              fontWeight: 900,
              fontSize: "1.7rem",
              letterSpacing: "-0.04em",
              color: "#1a1714",
            }}
          >
            Statsy
          </span>
        </div>
      </Link>

      <div
        className="w-full max-w-md bg-white rounded-[4px]"
        style={{
          border: "1.5px solid #1a1714",
          boxShadow: "6px 6px 0 #1a1714",
        }}
      >
        <div
          className="px-8 pt-10 pb-8"
          style={{ borderBottom: "1.5px solid #e4dfd4" }}
        >
          <h1
            style={{
              fontFamily: "var(--font-head)",
              fontWeight: 900,
              fontSize: "1.9rem",
              letterSpacing: "-0.04em",
              lineHeight: 1.1,
            }}
          >
            Create your account
          </h1>
          <p className="mt-1 text-sm" style={{ color: "#665d50" }}>
            {site
              ? `We'll set up a status page for ${new URL(site).hostname}.`
              : wantsPro
                ? "Next, you'll start your 14-day Pro trial."
                : "Free for one page and three services. No card needed."}
          </p>
        </div>

        <form
          onSubmit={handleSignup}
          noValidate
          className="px-8 py-8 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="signup-email"
              className="text-sm font-semibold"
              style={{ color: "#3d3830" }}
            >
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              autoFocus
              placeholder="you@yoursite.com"
              className="rounded-[4px] px-4 py-3 text-base sm:text-sm bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#1a1714] placeholder:text-[#7a7163]"
              style={{
                border: `1.5px solid ${fieldErrors.email ? "#b71c1c" : "#8a8070"}`,
                color: "#1a1714",
                fontFamily: "var(--font-body)",
              }}
              onFocus={(e) => {
                if (!fieldErrors.email) e.target.style.borderColor = "#1a1714";
              }}
              onBlur={(e) => {
                if (!fieldErrors.email) e.target.style.borderColor = "#8a8070";
              }}
            />
            {fieldErrors.email && (
              <p role="alert" className="text-xs" style={{ color: "#b71c1c" }}>
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="signup-password"
              className="text-sm font-semibold"
              style={{ color: "#3d3830" }}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="Minimum 6 characters"
                className="w-full rounded-[4px] px-4 py-3 pr-11 text-base sm:text-sm bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#1a1714] placeholder:text-[#7a7163]"
                style={{
                  border: `1.5px solid ${fieldErrors.password ? "#b71c1c" : "#8a8070"}`,
                  color: "#1a1714",
                  fontFamily: "var(--font-body)",
                }}
                onFocus={(e) => {
                  if (!fieldErrors.password)
                    e.target.style.borderColor = "#1a1714";
                }}
                onBlur={(e) => {
                  if (!fieldErrors.password)
                    e.target.style.borderColor = "#8a8070";
                }}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-0 h-full w-11 flex items-center justify-center transition-colors cursor-pointer"
                style={{ color: "#665d50" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#1a1714")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#665d50")}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p role="alert" className="text-xs" style={{ color: "#b71c1c" }}>
                {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Terms & Conditions */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <div className="relative flex-shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => {
                    setAgreedToTerms(e.target.checked);
                    if (e.target.checked) setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                  }}
                  className="peer sr-only"
                />
                <div
                  className="peer-focus-visible:ring-2 peer-focus-visible:ring-[#1a1714] peer-focus-visible:ring-offset-2 w-4 h-4 rounded-[3px] flex items-center justify-center transition-all"
                  style={{
                    border: `1.5px solid ${fieldErrors.terms ? "#b71c1c" : agreedToTerms ? "#1a1714" : "#8a8070"}`,
                    background: agreedToTerms ? "#1a1714" : "white",
                  }}
                >
                  {agreedToTerms && (
                    <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                      <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-sm leading-snug" style={{ color: "#3d3830" }}>
                I agree to the{" "}
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                  style={{ color: "#b83a06" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  Terms &amp; Conditions and Privacy Policy
                </a>
              </span>
            </label>
            {fieldErrors.terms && (
              <p role="alert" className="text-xs" style={{ color: "#b71c1c" }}>
                {fieldErrors.terms}
              </p>
            )}
          </div>

          {authError && (
            <p role="alert"
              className="text-sm px-4 py-2.5 rounded-[4px]"
              style={{
                color: "#b83a06",
                background: "rgba(232,80,10,0.06)",
                border: "1.5px solid rgba(232,80,10,0.2)",
              }}
            >
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 rounded-[4px] py-3 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            style={{
              background: "#1a1714",
              color: "#f5f2eb",
              border: "1.5px solid #1a1714",
              fontFamily: "var(--font-body)",
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.background = "#b83a06";
                e.currentTarget.style.borderColor = "#b83a06";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#1a1714";
              e.currentTarget.style.borderColor = "#1a1714";
            }}
          >
            {loading ? <Busy>Creating account…</Busy> : "Create account"}
          </button>

          <OAuthButtons next={wantsPro ? "/billing" : undefined} />
        </form>

        <div
          className="px-8 py-7 text-center"
          style={{ borderTop: "1.5px solid #e4dfd4" }}
        >
          <p className="text-sm" style={{ color: "#665d50" }}>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold"
              style={{ color: "#1a1714" }}
            >
              Log in
            </Link>
          </p>
        </div>
      </div>

      
    </div>
  );
}
