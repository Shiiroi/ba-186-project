import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FolderKanban,
  CheckCircle2,
  Handshake,
  FileLock2,
  Users,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { documentVisibilityWhere } from "@/lib/rbac";
import { StatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [
    projects,
    openTasksCount,
    confirmedPartners,
    currentInteractions,
    accessibleDocsCount,
    activeMembersCount,
    offboardedMembersCount,
    pendingTurnoversCount,
    recentLogs,
  ] = await Promise.all([
    prisma.project.findMany({
      include: {
        department: true,
        term: true,
        tasks: { select: { id: true, status: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.task.count({ where: { status: { not: "DONE" } } }),
    prisma.partner.count({ where: { status: "CONFIRMED" } }),
    prisma.partnerInteraction.aggregate({
      where: { term: { isCurrent: true } },
      _sum: { amountPledged: true },
    }),
    prisma.document.count({ where: documentVisibilityWhere(user) }),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "OFFBOARDED" } }),
    prisma.turnoverRecord.count({ where: { status: { not: "ACKNOWLEDGED" } } }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const totalPledged = currentInteractions._sum.amountPledged ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
            Operations &amp; Governance Overview
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Signed in as <span className="font-semibold text-[#1C1917]">{user.name}</span>{" "}
            ({user.department.name} • {user.term.name})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/projects"
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#7B1113] text-white hover:bg-[#5A0C0E] transition-colors"
          >
            Manage Projects
          </Link>
          <Link
            href="/repositories"
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-white border border-[#E5E2DC] text-[#1C1917] hover:bg-[#F5F4F0] transition-colors"
          >
            Open Repository
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span>Open Project Tasks</span>
            <FolderKanban className="h-4 w-4 text-[#7B1113]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1C1917]">
            {openTasksCount}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">
            Across {projects.length} tracked org initiatives
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span>Confirmed Sponsors</span>
            <Handshake className="h-4 w-4 text-[#014421]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1C1917]">
            {confirmedPartners}
          </div>
          <div className="mt-1 text-xs text-[#014421] font-medium">
            PHP {totalPledged.toLocaleString()} pledged this term
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span>Accessible Documents</span>
            <FileLock2 className="h-4 w-4 text-[#7B1113]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1C1917]">
            {accessibleDocsCount}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">
            Filtered by your{" "}
            <span className="font-mono">{user.role}</span> clearance
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
            <span>Member Governance</span>
            <Users className="h-4 w-4 text-[#014421]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1C1917]">
            {activeMembersCount} Active
          </div>
          <div className="mt-1 text-xs text-[#57534E]">
            {offboardedMembersCount} offboarded • {pendingTurnoversCount} pending
            turnover
          </div>
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Project Progress & Budgets */}
        <section className="lg:col-span-7 bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#1C1917]">
              Active Projects &amp; Budget Utilization
            </h2>
            <Link
              href="/projects"
              className="text-xs font-semibold text-[#7B1113] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {projects.map((project) => {
              const totalTasks = project.tasks.length;
              const doneTasks = project.tasks.filter(
                (t) => t.status === "DONE"
              ).length;
              const taskPct =
                totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
              const budgetPct =
                project.budgetAllocated > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (project.budgetSpent / project.budgetAllocated) * 100
                      )
                    )
                  : 0;

              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="block p-4 rounded-lg border border-[#E5E2DC] hover:border-[#7B1113]/50 hover:bg-[#FAF9F6] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#1C1917]">
                        {project.title}
                      </div>
                      <div className="text-xs text-[#57534E] mt-0.5">
                        {project.department.name} • {project.term.name}
                      </div>
                    </div>
                    <StatusBadge value={project.status} />
                  </div>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="flex justify-between text-[#57534E] mb-1">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-[#014421]" />
                          Tasks: {doneTasks}/{totalTasks}
                        </span>
                        <span className="font-mono">{taskPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className="h-full bg-[#014421]"
                          style={{ width: `${taskPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#57534E] mb-1">
                        <span>
                          Budget: PHP {project.budgetSpent.toLocaleString()} /{" "}
                          {project.budgetAllocated.toLocaleString()}
                        </span>
                        <span className="font-mono">{budgetPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className="h-full bg-[#7B1113]"
                          style={{ width: `${budgetPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recent Security & Audit Activity */}
        <section className="lg:col-span-5 bg-white border border-[#E5E2DC] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#1C1917]">
              Security &amp; Audit Activity
            </h2>
            <Link
              href="/governance"
              className="text-xs font-semibold text-[#7B1113] hover:underline inline-flex items-center gap-1"
            >
              Audit log <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E5E2DC]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#7B1113]">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-[#57534E] inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(log.createdAt).toLocaleDateString("en-PH", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#1C1917]">{log.details}</p>
                <div className="mt-1 text-[11px] text-[#57534E]">
                  Actor: {log.actor?.name ?? "System"}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
