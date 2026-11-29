"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Calendar,
  CheckCircle2,
  Wallet,
  Building2,
  X,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  status: string;
  eventDate: string | null;
  budgetAllocated: number;
  budgetSpent: number;
  department: { id: string; name: string };
  term: { id: string; name: string };
  lead: { id: string; name: string };
  tasks: { id: string; status: string }[];
  _count: { documents: number; interactions: number };
}

interface MetaData {
  departments: { id: string; name: string }[];
  terms: { id: string; name: string; isCurrent: boolean }[];
  activeUsers: { id: string; name: string; role: string }[];
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("PLANNING");
  const [eventDate, setEventDate] = useState("");
  const [budgetAllocated, setBudgetAllocated] = useState("50000");
  const [departmentId, setDepartmentId] = useState("");
  const [termId, setTermId] = useState("");
  const [leadId, setLeadId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (deptFilter) params.set("departmentId", deptFilter);

      const [projRes, metaRes] = await Promise.all([
        fetch(`/api/projects?${params.toString()}`),
        fetch("/api/meta"),
      ]);

      if (!projRes.ok) {
        const d = await projRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load projects");
      }
      if (!metaRes.ok) {
        const d = await metaRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load metadata");
      }

      const projData = await projRes.json();
      const metaData: MetaData = await metaRes.json();
      setProjects(projData.projects);
      setMeta(metaData);

      setDepartmentId((prev) => prev || metaData.departments[0]?.id || "");
      setTermId(
        (prev) =>
          prev ||
          metaData.terms.find((t) => t.isCurrent)?.id ||
          metaData.terms[0]?.id ||
          ""
      );
      setLeadId((prev) => prev || metaData.activeUsers[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, deptFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          status,
          eventDate: eventDate || null,
          budgetAllocated: Number(budgetAllocated) || 0,
          departmentId,
          termId,
          leadId: leadId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to create project");
      }

      setShowCreate(false);
      setTitle("");
      setDescription("");
      setEventDate("");
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create project"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
            Projects &amp; Events
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Unified workspaces consolidating task ownership, event timelines,
            budgets, and institutional files.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Project / Event
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E2DC] rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Departments</option>
          {meta?.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-sm text-[#7B1113]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 bg-white border border-[#E5E2DC] rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center text-sm text-[#57534E]">
          No projects match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const total = p.tasks.length;
            const done = p.tasks.filter((t) => t.status === "DONE").length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="bg-white border border-[#E5E2DC] rounded-xl p-5 hover:border-[#7B1113]/50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-[#1C1917]">
                      {p.title}
                    </h2>
                    <StatusBadge value={p.status} />
                  </div>
                  <p className="mt-2 text-xs text-[#57534E] line-clamp-2">
                    {p.description}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-[#E5E2DC] space-y-2.5 text-xs text-[#57534E]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" />
                      {p.department.name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {p.eventDate
                        ? new Date(p.eventDate).toLocaleDateString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "TBA"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wallet className="h-3.5 w-3.5" />
                      PHP {p.budgetSpent.toLocaleString()} /{" "}
                      {p.budgetAllocated.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#014421]" />
                      {done}/{total} tasks done ({pct}%)
                    </span>
                    <span className="font-mono text-[11px]">
                      Lead: {p.lead.name}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl max-w-lg w-full p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                Create Project / Event Workspace
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 rounded hover:bg-[#FAF9F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded bg-[#FDECEC] border border-[#F2C2C2] text-xs text-[#7B1113]">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., UP Diliman Engineering Week Summit"
                  className="w-full px-3 py-2 text-sm border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    {meta?.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Academic Term
                  </label>
                  <select
                    value={termId}
                    onChange={(e) => setTermId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    {meta?.terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="PLANNING">Planning</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Budget (PHP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={budgetAllocated}
                    onChange={(e) => setBudgetAllocated(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Project Lead
                </label>
                <select
                  value={leadId}
                  onChange={(e) => setLeadId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                >
                  {meta?.activeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold bg-[#7B1113] text-white rounded-md hover:bg-[#5A0C0E] disabled:opacity-50"
                >
                  {submitting ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
