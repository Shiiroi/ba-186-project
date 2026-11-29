"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  Building,
  History,
  Download,
  Plus,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface PartnerDetail {
  id: string;
  name: string;
  industry: string;
  tier: string;
  status: string;
  contactName: string;
  contactEmail: string;
  contactRole: string;
  notes: string;
  interactions: {
    id: string;
    stage: string;
    amountPledged: number;
    deliverables: string;
    summary: string;
    occurredAt: string;
    term: { id: string; name: string };
    project: { id: string; title: string } | null;
    assignee: {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
    } | null;
  }[];
  documents: {
    id: string;
    title: string;
    category: string;
    accessLevel: string;
    fileName: string;
    term: { name: string };
    department: { name: string };
  }[];
}

interface MetaData {
  terms: { id: string; name: string; isCurrent: boolean }[];
  projects: { id: string; title: string }[];
  activeUsers: { id: string; name: string; role: string }[];
}

export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const partnerId = params.id;

  const [partner, setPartner] = useState<PartnerDetail | null>(null);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Update partner status/tier
  const [partnerStatus, setPartnerStatus] = useState("PROSPECT");
  const [partnerTier, setPartnerTier] = useState("GOLD");
  const [savingPartner, setSavingPartner] = useState(false);

  // Log interaction form
  const [termId, setTermId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [stage, setStage] = useState("NEGOTIATION");
  const [amountPledged, setAmountPledged] = useState("0");
  const [deliverables, setDeliverables] = useState("");
  const [summary, setSummary] = useState("");
  const [logging, setLogging] = useState(false);

  const loadPartner = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, mRes] = await Promise.all([
        fetch(`/api/partners/${partnerId}`),
        fetch("/api/meta"),
      ]);
      if (!pRes.ok) {
        const d = await pRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load partner");
      }
      const pData = await pRes.json();
      setPartner(pData.partner);
      setPartnerStatus(pData.partner.status);
      setPartnerTier(pData.partner.tier);

      if (mRes.ok) {
        const mData: MetaData = await mRes.json();
        setMeta(mData);
        setTermId(
          (prev) =>
            prev ||
            mData.terms.find((t) => t.isCurrent)?.id ||
            mData.terms[0]?.id ||
            ""
        );
        setAssigneeId((prev) => prev || mData.activeUsers[0]?.id || "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load partner");
    } finally {
      setLoading(false);
    }
  }, [partnerId]);

  useEffect(() => {
    loadPartner();
  }, [loadPartner]);

  async function handleSavePartnerMeta(e: React.FormEvent) {
    e.preventDefault();
    setSavingPartner(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/partners/${partnerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: partnerStatus, tier: partnerTier }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update partner");
      await loadPartner();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update partner"
      );
    } finally {
      setSavingPartner(false);
    }
  }

  async function handleLogInteraction(e: React.FormEvent) {
    e.preventDefault();
    setLogging(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/partners/${partnerId}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          termId,
          projectId: projectId || null,
          assigneeId: assigneeId || null,
          stage,
          amountPledged: Number(amountPledged) || 0,
          deliverables,
          summary,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to log interaction");

      setAmountPledged("0");
      setDeliverables("");
      setSummary("");
      await loadPartner();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not log interaction"
      );
    } finally {
      setLogging(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 bg-white border border-[#E5E2DC] rounded-xl text-sm text-[#57534E]">
        Loading partner history...
      </div>
    );
  }

  if (error || !partner) {
    return (
      <div className="space-y-4">
        <Link
          href="/partnerships"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1113]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Partnerships
        </Link>
        <div className="p-4 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-sm text-[#7B1113]">
          {error || "Partner not found"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/partnerships"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1113] hover:underline mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Partnerships
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[#1C1917]">
                {partner.name}
              </h1>
              <StatusBadge value={partner.tier} />
              <StatusBadge value={partner.status} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#57534E]">
              <span className="inline-flex items-center gap-1">
                <Building className="h-3.5 w-3.5" />
                {partner.industry}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {partner.contactName} ({partner.contactRole}) •{" "}
                {partner.contactEmail}
              </span>
            </div>
            {partner.notes && (
              <p className="mt-2 text-xs text-[#57534E] max-w-2xl">
                {partner.notes}
              </p>
            )}
          </div>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-xs text-[#7B1113]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Multi-term History Timeline & Linked MOAs */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-base font-bold text-[#1C1917] flex items-center gap-2 mb-4">
              <History className="h-4 w-4 text-[#014421]" />
              Cross-Term Sponsorship &amp; Negotiation History
            </h2>

            {partner.interactions.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No interactions recorded yet.
              </p>
            ) : (
              <div className="space-y-4">
                {partner.interactions.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-lg bg-[#FAF9F6] border border-[#E5E2DC]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-white border border-[#E5E2DC] font-mono text-[11px] font-semibold">
                          {item.term.name}
                        </span>
                        <StatusBadge value={item.stage} />
                        {item.project && (
                          <Link
                            href={`/projects/${item.project.id}`}
                            className="text-xs font-medium text-[#7B1113] hover:underline"
                          >
                            {item.project.title}
                          </Link>
                        )}
                      </div>
                      <span className="font-mono text-xs font-bold text-[#014421]">
                        PHP {item.amountPledged.toLocaleString()}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs text-[#1C1917]">
                      {item.summary}
                    </p>

                    {item.deliverables && (
                      <div className="mt-2 text-xs text-[#57534E]">
                        <span className="font-semibold text-[#1C1917]">
                          Deliverables:
                        </span>{" "}
                        {item.deliverables}
                      </div>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-[#E5E2DC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
                      <div className="flex items-center gap-1.5">
                        <span>Point Person:</span>
                        <strong className="text-[#1C1917]">
                          {item.assignee?.name ?? "Unassigned"}
                        </strong>
                        {item.assignee?.status === "OFFBOARDED" && (
                          <StatusBadge value="OFFBOARDED" label="Past Officer (Offboarded)" />
                        )}
                      </div>
                      <span>
                        {new Date(item.occurredAt).toLocaleDateString("en-PH", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-base font-bold text-[#1C1917] mb-3">
              Linked Agreements &amp; MOAs ({partner.documents.length})
            </h2>
            {partner.documents.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No accessible agreements linked to this partner (or restricted
                to Externals &amp; Executive Board).
              </p>
            ) : (
              <div className="space-y-2.5">
                {partner.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-lg border border-[#E5E2DC] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#1C1917]">
                          {doc.title}
                        </span>
                        <StatusBadge value={doc.accessLevel} />
                      </div>
                      <div className="text-[11px] text-[#57534E] mt-0.5">
                        {doc.department.name} • {doc.term.name} • {doc.fileName}
                      </div>
                    </div>
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded border border-[#E5E2DC] hover:bg-[#FAF9F6]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Update Status + Log Term Interaction */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#1C1917] mb-3">
              Relationship Status
            </h2>
            <form onSubmit={handleSavePartnerMeta} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={partnerStatus}
                  onChange={(e) => setPartnerStatus(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                >
                  <option value="PROSPECT">Prospect</option>
                  <option value="NEGOTIATING">Negotiating</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PAST_PARTNER">Past Partner</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tier</label>
                <select
                  value={partnerTier}
                  onChange={(e) => setPartnerTier(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                >
                  <option value="PLATINUM">Platinum</option>
                  <option value="GOLD">Gold</option>
                  <option value="SILVER">Silver</option>
                  <option value="BRONZE">Bronze</option>
                  <option value="COMMUNITY">Community</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingPartner}
                className="w-full py-2 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
              >
                {savingPartner ? "Updating..." : "Update Partner"}
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#1C1917] flex items-center gap-1.5 mb-3">
              <Plus className="h-4 w-4 text-[#014421]" />
              Log Term Update / Negotiation
            </h2>
            <form onSubmit={handleLogInteraction} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Academic Term
                </label>
                <select
                  value={termId}
                  onChange={(e) => setTermId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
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
                  Linked Project (Optional)
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                >
                  <option value="">General Partnership</option>
                  {meta?.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Assigned Officer / Point Person
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                >
                  {meta?.activeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="OUTREACH">Outreach</option>
                    <option value="PROPOSAL_SENT">Proposal Sent</option>
                    <option value="NEGOTIATION">Negotiation</option>
                    <option value="MOA_SIGNED">MOA Signed</option>
                    <option value="DELIVERABLES_COMPLETE">
                      Deliverables Complete
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pledged (PHP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={amountPledged}
                    onChange={(e) => setAmountPledged(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Deliverables
                </label>
                <input
                  value={deliverables}
                  onChange={(e) => setDeliverables(e.target.value)}
                  placeholder="Booth, keynote slot, logo placement..."
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Update Summary
                </label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Record negotiation progress, blockers, or fulfillment notes..."
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={logging}
                className="w-full py-2 bg-[#014421] hover:bg-[#013318] text-white text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
              >
                {logging ? "Logging..." : "Log History Entry"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
