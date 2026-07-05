import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../lib/auth";

const DEMO_PASSWORD = "password123";
const DEMO_ACCOUNTS = [
  { label: "HR", email: "hr@rbacrag.com" },
  { label: "Employee", email: "employee@rbacrag.com" },
  { label: "Manager", email: "manager@rbacrag.com" },
  { label: "Admin", email: "admin@rbacrag.com" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function fillDemoAccount(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[28px] border border-border bg-surface shadow-lg md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 py-10 sm:px-12">
          <div className="mb-8 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-[#0B2A9E] via-accent to-[#5B82FF]">
              <JanusIcon />
            </span>
            <span className="text-lg font-bold text-ink">Janus</span>
          </div>

          <h1 className="mb-1 text-2xl font-bold text-ink text-balance">Welcome back</h1>
          <p className="mb-8 text-sm text-ink-muted">Sign in to your authorized knowledge base.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-ink-faint">
                <MailIcon />
              </span>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-border bg-bg py-3 pr-3.5 pl-10 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-wash"
              />
            </label>

            <label className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-ink-faint">
                <LockIcon />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-bg py-3 pr-10 pl-10 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-wash"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 text-ink-faint hover:text-ink"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </label>

            {error && <p className="rounded-lg bg-critical-wash px-3 py-2 text-sm text-critical">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-ink disabled:opacity-60"
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-7 border-t border-border pt-5">
            <p className="mb-2.5 text-xs font-semibold tracking-wide text-ink-faint uppercase">Quick demo login</p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fillDemoAccount(account.email)}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-accent hover:text-accent"
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative hidden overflow-hidden bg-linear-to-br from-[#0B2A9E] via-accent to-[#5B82FF] md:block">
          <DecorativeBites />
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-10 text-center">
            <h2 className="mb-3 text-2xl font-bold text-balance text-white">Two faces. One gate.</h2>
            <p className="max-w-xs text-sm leading-relaxed text-white/80">
              Janus checks every answer against your role before it reaches you — so private stays
              private, always.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DecorativeBites() {
  const bites = [
    { top: "-10%", left: "-18%", size: 190 },
    { top: "14%", left: "-6%", size: 90 },
    { top: "66%", left: "-10%", size: 130 },
    { top: "88%", left: "-4%", size: 80 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0">
      {bites.map((bite, index) => (
        <span
          key={index}
          className="absolute rounded-full bg-surface"
          style={{ top: bite.top, left: bite.left, width: bite.size, height: bite.size }}
        />
      ))}
    </div>
  );
}

function JanusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12 2L4 5.5V11C4 16 7.4 20.4 12 22C16.6 20.4 20 16 20 11V5.5L12 2Z"
        stroke="white"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 6.5L12 13L20.5 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 11V7.5C8 5 9.8 3.5 12 3.5C14.2 3.5 16 5 16 7.5V11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M2 12C2 12 5.5 5.5 12 5.5C18.5 5.5 22 12 22 12C22 12 18.5 18.5 12 18.5C5.5 18.5 2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 3L21 21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M9.9 5.1C10.6 5 11.3 4.9 12 4.9C18.5 4.9 22 12 22 12C21.5 13 20.6 14.3 19.3 15.5M6.7 6.7C4.2 8.3 2 12 2 12C2 12 5.5 19 12 19C13.6 19 15 18.6 16.2 18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.9 14.1C9.3 13.5 9 12.7 9 12C9 10.3 10.3 9 12 9C12.7 9 13.5 9.3 14.1 9.9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
