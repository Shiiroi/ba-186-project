"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  UserPlus,
  UserX,
  UserCheck,
  X,
  AlertCircle,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface MemberItem {
  id: string;
  email: string;
  name: string;
  studentNumber: string;
  role: string;
  status: string;
  offboardedAt: string | null;
  department: { id: string; name: string };
  term: { id: string; name: string; isCurrent: boolean };
}

interface AuditItem {
  id: string;
  action: string;
  targetType: string;
  details: string;
  createdAt: string;
  actor: { id: string; name: string; email: string; role: string } | null;
}

interface MetaData {
  departments: { id: string; name: string }[];
  terms: { id: string; name: string; isCurrent: boolean }[];
}

interface CurrentUser {
  id: string;
  role: string;
}

export default function GovernancePage() {
  const [users, setUsers] = useState<MemberItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState("");

  // Batch offboard
  const [batchTermId, setBatchTermId] = useState("");
  const [batchRunning, setBatchRunning] = useState(false);

  // Add member modal
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentNumber, setStudentNumber] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [departmentId, setDepartmentId] = useState("");
  const [termId, setTermId] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, lRes, meRes, mRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/audit?limit=100"),
        fetch("/api/auth/me"),
        fetch("/api/meta"),
      ]);

      if (!uRes.ok) {
        const d = await uRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load members");
      }
      if (!lRes.ok) {
        const d = await lRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load audit logs");
      }

      const uData = await uRes.json();
      const lData = await lRes.json();
      setUsers(uData.users);
      setLogs(lData.logs);

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
      }
      if (mRes.ok) {
        const mData: MetaData = await mRes.json();
        setMeta(mData);
        setDepartmentId((prev) => prev || mData.departments[0]?.id || "");
        const curr = mData.terms.find((t) => t.isCurrent) ?? mData.terms[0];
        const past = mData.terms.find((t) => !t.isCurrent);
        setTermId((prev) => prev || curr?.id || "");
        setBatchTermId((prev) => prev || past?.id || "");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load governance data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isExecAdmin = currentUser?.role === "EXEC_ADMIN";

  async function handleToggleOffboard(member: MemberItem) {
    setError(null);
    setActionMsg(null);
    const action = member.status === "ACTIVE" ? "OFFBOARD" : "REACTIVATE";
    try {
      const res = await fetch(`/api/users/${member.id}/offboard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason:
            action === "OFFBOARD"
              ? "Offboarded via Student Org Organizer Governance console"
              : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Action failed");
      setActionMsg(
        action === "OFFBOARD"
          ? `Access immediately revoked for ${member.name}.`
          : `Reactivated membership for ${member.name}.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update member");
    }
  }

  async function handleBatchOffboard() {
    if (!batchTermId) return;
    setBatchRunning(true);
    setError(null);
    setActionMsg(null);
    try {
      const res = await fetch("/api/users/batch-offboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ termId: batchTermId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Batch offboard failed");
      setActionMsg(
        `Batch offboarded ${data.offboardedCount} member(s) from ${data.termName}.`
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Batch offboarding failed"
      );
    } finally {
      setBatchRunning(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          studentNumber,
          role,
          departmentId,
          termId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to add member");

      setShowAdd(false);
      setName("");
      setEmail("");
      setStudentNumber("");
      setActionMsg(`Onboarded ${data.user.name} (default password: sam-up-2026).`);
      await loadData();
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Could not add member"
      );
    } finally {
      setAdding(false);
    }
  }

  const filteredLogs = logs.filter((log) => {
    if (!logFilter.trim()) return true;
    const q = logFilter.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      (log.actor?.name ?? "").toLowerCase().includes(q)
    );
  });

  const pastTerms = meta?.terms.filter((t) => !t.isCurrent) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
            Governance, Offboarding &amp; Audit Log
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Enforce active membership, revoke alumni access immediately, and
            inspect security events across the repository.
          </p>
        </div>

        {isExecAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Onboard Member
          </button>
        )}
      </div>

      {!isExecAdmin && currentUser && (
        <div className="bg-[#FEF6E6] border border-[#F3D9A4] rounded-xl p-4 text-xs text-[#8A5300] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            You are viewing Governance in read-only mode. Only{" "}
            <strong>EXEC_ADMIN</strong> officers can onboard or offboard member
            accounts.
          </span>
        </div>
      )}

      {isExecAdmin && pastTerms.length > 0 && (
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#1C1917]">
              Automated Term-End Alumni Offboarding
            </div>
            <div className="text-xs text-[#57534E]">
              Revoke repository access for all remaining active members from a
              completed academic year.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={batchTermId}
              onChange={(e) => setBatchTermId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
            >
              {pastTerms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBatchOffboard}
              disabled={batchRunning}
              className="px-3 py-1.5 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
            >
              {batchRunning ? "Processing..." : "Batch Offboard Term"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-sm text-[#7B1113]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionMsg && (
        <div className="p-3.5 rounded-lg bg-[#E8F2EC] border border-[#B7D7C2] text-xs font-medium text-[#014421]">
          {actionMsg}
        </div>
      )}

      {/* Member Directory */}
      <section className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E2DC]">
          <h2 className="text-base font-bold text-[#1C1917]">
            Organization Roster ({users.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-[#57534E]">Loading roster...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] text-[#57534E] border-b border-[#E5E2DC]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Member</th>
                  <th className="py-3 px-4 font-semibold">Student No.</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Term</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  {isExecAdmin && (
                    <th className="py-3 px-4 font-semibold text-right">
                      Access Control
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF9F6]/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1C1917]">
                        {u.name}
                      </div>
                      <div className="text-[11px] text-[#57534E] font-mono">
                        {u.email}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono">{u.studentNumber}</td>
                    <td className="py-3 px-4">{u.department.name}</td>
                    <td className="py-3 px-4">
                      <StatusBadge value={u.role} />
                    </td>
                    <td className="py-3 px-4 font-mono">{u.term.name}</td>
                    <td className="py-3 px-4">
                      <StatusBadge value={u.status} />
                    </td>
                    {isExecAdmin && (
                      <td className="py-3 px-4 text-right">
                        {u.id === currentUser?.id ? (
                          <span className="text-[11px] text-[#57534E]">
                            Current Session
                          </span>
                        ) : u.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => handleToggleOffboard(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#F2C2C2] bg-[#FDECEC] text-[#7B1113] font-semibold hover:bg-[#fbd8d8] cursor-pointer"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            Offboard
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleOffboard(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#B7D7C2] bg-[#E8F2EC] text-[#014421] font-semibold hover:bg-[#d5eadc] cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Reactivate
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Log */}
      <section className="bg-white border border-[#E5E2DC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1C1917]">
            Security &amp; Institutional Audit Log
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              placeholder="Filter by action, actor, or detail..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
            />
          </div>
        </div>

        <div className="divide-y divide-[#E5E2DC] max-h-[420px] overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono font-semibold text-[11px] px-1.5 py-0.5 rounded ${
                      log.action.includes("DENIED") ||
                      log.action.includes("BLOCKED") ||
                      log.action.includes("OFFBOARD")
                        ? "bg-[#FDECEC] text-[#7B1113]"
                        : "bg-[#FAF9F6] text-[#014421] border border-[#E5E2DC]"
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-[#1C1917] font-medium">
                    {log.details}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#57534E]">
                  Actor: {log.actor ? `${log.actor.name} (${log.actor.role})` : "System"}
                </div>
              </div>
              <span className="text-[11px] font-mono text-[#57534E] shrink-0">
                {new Date(log.createdAt).toLocaleString("en-PH")}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Add Member Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl max-w-md w-full p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                Onboard Organization Member
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1 rounded hover:bg-[#FAF9F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {addError && (
              <div className="mb-4 p-3 rounded bg-[#FDECEC] border border-[#F2C2C2] text-xs text-[#7B1113]">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    UP Email
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@up.edu.ph"
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Student Number
                  </label>
                  <input
                    required
                    value={studentNumber}
                    onChange={(e) => setStudentNumber(e.target.value)}
                    placeholder="2024-12345"
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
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
                  <label className="block text-xs font-semibold mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="MEMBER">Member</option>
                    <option value="OFFICER">Officer</option>
                    <option value="DEPT_HEAD">Dept Head</option>
                    <option value="EXEC_ADMIN">Exec Admin</option>
                  </select>
                </div>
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

              <p className="text-[11px] text-[#57534E]">
                Initial password will be set to <code>sam-up-2026</code>.
              </p>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 text-xs font-semibold bg-[#7B1113] text-white rounded-md hover:bg-[#5A0C0E] disabled:opacity-50"
                >
                  {adding ? "Onboarding..." : "Onboard Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
