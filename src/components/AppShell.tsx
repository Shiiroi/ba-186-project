"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Handshake,
  Archive,
  ArrowLeftRight,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  studentNumber: string;
  role: string;
  status: string;
  departmentId: string;
  termId: string;
  department: {
    id: string;
    name: string;
    slug: string;
    accentColor: string;
  };
  term: {
    id: string;
    name: string;
    isCurrent: boolean;
  };
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects & Events", icon: FolderKanban },
  { href: "/partnerships", label: "Partnerships", icon: Handshake },
  { href: "/repositories", label: "Repositories", icon: Archive },
  { href: "/turnover", label: "Officer Turnover", icon: ArrowLeftRight },
  { href: "/governance", label: "Governance & Access", icon: ShieldCheck },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || "Sign out failed");
      }
      router.push("/login");
      router.refresh();
    } catch (err) {
      setSignOutError(
        err instanceof Error ? err.message : "Failed to sign out"
      );
      setSigningOut(false);
    }
  }

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E2DC]">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-[#E5E2DC]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md bg-[#7B1113] text-white flex items-center justify-center font-bold tracking-tight text-sm shadow-xs">
            SOO
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-[#1C1917]">
              Student Org Organizer
            </div>
            <div className="text-[11px] font-medium text-[#014421]">
              UP System Org Repository
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                active
                  ? "bg-[#7B1113] text-white"
                  : "text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Active User Card */}
      <div className="p-4 border-t border-[#E5E2DC] bg-[#FAF9F6]">
        <div className="mb-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold text-[#1C1917] truncate">
              {user.name}
            </span>
            <StatusBadge value={user.role} />
          </div>
          <div className="text-[11px] text-[#57534E] truncate">{user.email}</div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#57534E]">
            <span className="truncate font-medium">{user.department.name}</span>
            <span className="font-mono shrink-0 ml-2">{user.term.name}</span>
          </div>
        </div>

        {signOutError && (
          <div className="mb-2 text-xs text-[#7B1113] bg-[#FDECEC] border border-[#F2C2C2] rounded px-2 py-1">
            {signOutError}
          </div>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E5E2DC] rounded-md hover:bg-[#F5F4F0] disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#1C1917]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white border-b border-[#E5E2DC]">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded bg-[#7B1113] text-white flex items-center justify-center font-bold text-xs">
              SOO
            </div>
            <span className="font-semibold text-sm">Student Org Organizer</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded border border-[#E5E2DC] text-[#1C1917]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-64 h-full">{sidebarContent}</div>
            <div
              className="flex-1 bg-black/30"
              onClick={() => setMobileOpen(false)}
            />
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
