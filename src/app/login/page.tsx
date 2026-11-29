"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ShieldCheck, KeyRound, Building2 } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Executive Board Admin",
    email: "exec@up.edu.ph",
    role: "EXEC_ADMIN",
    dept: "Executive Board",
    note: "Full access, EXEC_ONLY docs, offboarding controls",
    badgeClass: "bg-[#7B1113] text-white",
  },
  {
    label: "Externals Dept Head",
    email: "externals.head@up.edu.ph",
    role: "DEPT_HEAD",
    dept: "Externals & Partnerships",
    note: "Sees Externals + Org-Wide docs, blocked from Exec/Finance",
    badgeClass: "bg-[#014421] text-white",
  },
  {
    label: "Projects Member",
    email: "projects.member@up.edu.ph",
    role: "MEMBER",
    dept: "Projects & Events",
    note: "Sees Projects + Org-Wide docs, blocked from Externals/Exec",
    badgeClass: "bg-[#EFECE6] text-[#1C1917]",
  },
  {
    label: "Offboarded Alumnus",
    email: "alumni.prev@up.edu.ph",
    role: "OFFBOARDED",
    dept: "AY 2024-2025",
    note: "Test revocation: login is blocked with HTTP 403",
    badgeClass: "bg-[#FDECEC] text-[#7B1113]",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("exec@up.edu.ph");
  const [password, setPassword] = useState("sam-up-2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Sign-in failed (HTTP ${res.status})`);
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error while signing in"
      );
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Login Card */}
        <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-11 w-11 rounded-lg bg-[#7B1113] text-white flex items-center justify-center font-bold text-base">
              SOO
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1C1917]">
                Student Org Organizer
              </h1>
              <p className="text-xs text-[#57534E]">
                UP System Portal — Projects, Partnerships &amp; Repository
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-xs text-[#7B1113]"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Authentication Blocked</div>
                <div className="mt-0.5">{error}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                UP Mail / Organization Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@up.edu.ph"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E2DC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7B1113]/25 focus:border-[#7B1113]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-[#1C1917] mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E2DC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#7B1113]/25 focus:border-[#7B1113]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verifying Membership..." : "Sign In to Student Org Organizer"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E5E2DC] flex items-center gap-2 text-xs text-[#57534E]">
            <ShieldCheck className="h-4 w-4 text-[#014421] shrink-0" />
            <span>
              Sessions validate active term membership on every request.
              Offboarded alumni are denied immediately.
            </span>
          </div>
        </div>

        {/* Right: Demo Accounts Quick Fill */}
        <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#1C1917] flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#7B1113]" />
                Quick-Fill Demo Accounts
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                All seeded accounts use password{" "}
                <code className="px-1.5 py-0.5 bg-[#FAF9F6] border border-[#E5E2DC] rounded font-mono text-[11px]">
                  sam-up-2026
                </code>
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                onClick={() => {
                  setEmail(acct.email);
                  setPassword("sam-up-2026");
                  setError(null);
                }}
                className="w-full text-left p-3 rounded-lg border border-[#E5E2DC] hover:border-[#7B1113]/50 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1C1917]">
                    {acct.label}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${acct.badgeClass}`}
                  >
                    {acct.role}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-[#57534E]">
                  <span className="font-mono">{acct.email}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    {acct.dept}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#57534E]">{acct.note}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
