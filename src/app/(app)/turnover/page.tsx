"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ArrowLeftRight,
  Plus,
  CheckSquare,
  Square,
  CheckCircle2,
  X,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface ChecklistItem {
  label: string;
  done: boolean;
}

interface TurnoverItem {
  id: string;
  status: string;
  summary: string;
  checklistJson: string;
  acknowledgedAt: string | null;
  createdAt: string;
  department: { id: string; name: string };
  fromTerm: { id: string; name: string };
  toTerm: { id: string; name: string };
  outgoingOfficer: { id: string; name: string; email: string; status: string };
  incomingOfficer: { id: string; name: string; email: string; status: string } | null;
}

interface MetaData {
  departments: { id: string; name: string }[];
  terms: { id: string; name: string; isCurrent: boolean }[];
  activeUsers: { id: string; name: string; role: string }[];
}

function parseChecklist(json: string): ChecklistItem[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to parse turnover checklist JSON:", err);
    return [];
  }
}

export default function TurnoverPage() {
  const [turnovers, setTurnovers] = useState<TurnoverItem[]>([]);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [deptFilter, setDeptFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [departmentId, setDepartmentId] = useState("");
  const [fromTermId, setFromTermId] = useState("");
  const [toTermId, setToTermId] = useState("");
  const [incomingOfficerId, setIncomingOfficerId] = useState("");
  const [summary, setSummary] = useState("");
  const [checklistText, setChecklistText] = useState(
    "Upload department documents & templates\nBrief incoming officer on active projects\nConfirm sponsor / partner handoff notes"
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (deptFilter) params.set("departmentId", deptFilter);

      const [tRes, mRes] = await Promise.all([
        fetch(`/api/turnovers?${params.toString()}`),
        fetch("/api/meta"),
      ]);
      if (!tRes.ok) {
        const d = await tRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load turnover records");
      }
      const tData = await tRes.json();
      setTurnovers(tData.turnovers);

      if (mRes.ok) {
        const mData: MetaData = await mRes.json();
        setMeta(mData);
        setDepartmentId((prev) => prev || mData.departments[0]?.id || "");
        const pastTerm = mData.terms.find((t) => !t.isCurrent) ?? mData.terms[0];
        const currTerm = mData.terms.find((t) => t.isCurrent) ?? mData.terms[0];
        setFromTermId((prev) => prev || pastTerm?.id || "");
        setToTermId((prev) => prev || currTerm?.id || "");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load turnovers"
      );
    } finally {
      setLoading(false);
    }
  }, [deptFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateTurnover(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const checklist = checklistText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((label) => ({ label, done: false }));

      const res = await fetch("/api/turnovers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId,
          fromTermId,
          toTermId,
          incomingOfficerId: incomingOfficerId || null,
          status: "SUBMITTED",
          summary,
          checklist,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to create turnover");

      setShowCreate(false);
      setSummary("");
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create turnover"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleChecklist(
    turnover: TurnoverItem,
    index: number
  ) {
    setActionError(null);
    const items = parseChecklist(turnover.checklistJson);
    const updated = items.map((item, i) =>
      i === index ? { ...item, done: !item.done } : item
    );

    try {
      const res = await fetch(`/api/turnovers/${turnover.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checklist: updated }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update checklist");
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update checklist"
      );
    }
  }

  async function handleStatusTransition(turnoverId: string, status: string) {
    setActionError(null);
    try {
      const res = await fetch(`/api/turnovers/${turnoverId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update turnover status"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
            Officer Turnover &amp; Continuity
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Auditable handover packets ensuring incoming UP student leaders
            acknowledge records before outgoing officers are offboarded.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Turnover Packet
        </button>
      </div>

      <div className="bg-white border border-[#E5E2DC] rounded-xl p-4 flex items-center gap-3">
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

      {(error || actionError) && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-sm text-[#7B1113]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error || actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="h-48 bg-white border border-[#E5E2DC] rounded-xl animate-pulse" />
      ) : turnovers.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center text-sm text-[#57534E]">
          No turnover records found.
        </div>
      ) : (
        <div className="space-y-4">
          {turnovers.map((t) => {
            const checklist = parseChecklist(t.checklistJson);
            const doneCount = checklist.filter((c) => c.done).length;

            return (
              <div
                key={t.id}
                className="bg-white border border-[#E5E2DC] rounded-xl p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5E2DC]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ArrowLeftRight className="h-4 w-4 text-[#7B1113]" />
                    <h2 className="text-base font-bold text-[#1C1917]">
                      {t.department.name}
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E5E2DC] font-mono text-[11px]">
                      {t.fromTerm.name} → {t.toTerm.name}
                    </span>
                    <StatusBadge value={t.status} />
                  </div>

                  {t.status !== "ACKNOWLEDGED" ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusTransition(t.id, "ACKNOWLEDGED")
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#014421] hover:bg-[#013318] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Acknowledge Turnover
                    </button>
                  ) : (
                    <span className="text-xs text-[#014421] font-medium">
                      Acknowledged{" "}
                      {t.acknowledgedAt
                        ? new Date(t.acknowledgedAt).toLocaleDateString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : ""}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs text-[#1C1917]">{t.summary}</p>

                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#57534E]">
                  <span>
                    Outgoing:{" "}
                    <strong className="text-[#1C1917]">
                      {t.outgoingOfficer.name}
                    </strong>{" "}
                    ({t.outgoingOfficer.status})
                  </span>
                  <span>
                    Incoming:{" "}
                    <strong className="text-[#1C1917]">
                      {t.incomingOfficer?.name ?? "Pending assignment"}
                    </strong>
                  </span>
                  <span className="font-mono">
                    Checklist: {doneCount}/{checklist.length} completed
                  </span>
                </div>

                {checklist.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    {checklist.map((item, idx) => (
                      <button
                        key={`${t.id}-${idx}`}
                        type="button"
                        onClick={() => handleToggleChecklist(t, idx)}
                        className="w-full text-left flex items-center gap-2.5 p-2 rounded-md hover:bg-[#FAF9F6] text-xs cursor-pointer"
                      >
                        {item.done ? (
                          <CheckSquare className="h-4 w-4 text-[#014421] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-[#57534E] shrink-0" />
                        )}
                        <span
                          className={
                            item.done
                              ? "line-through text-[#57534E]"
                              : "text-[#1C1917]"
                          }
                        >
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Turnover Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl max-w-lg w-full p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                Submit Department Turnover Packet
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

            <form onSubmit={handleCreateTurnover} className="space-y-3">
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    From Term
                  </label>
                  <select
                    value={fromTermId}
                    onChange={(e) => setFromTermId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    {meta?.terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    To Term
                  </label>
                  <select
                    value={toTermId}
                    onChange={(e) => setToTermId(e.target.value)}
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

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Incoming Officer (Optional)
                </label>
                <select
                  value={incomingOfficerId}
                  onChange={(e) => setIncomingOfficerId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                >
                  <option value="">Assign later</option>
                  {meta?.activeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Handover Summary
                </label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Key pending items, OSA requirements, partner status..."
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Checklist Items (one per line)
                </label>
                <textarea
                  rows={3}
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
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
                  {submitting ? "Submitting..." : "Submit Packet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
