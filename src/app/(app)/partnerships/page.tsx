"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Building,
  Mail,
  History,
  X,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface PartnerSummary {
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
    occurredAt: string;
    term: { name: string };
    assignee: { id: string; name: string } | null;
  }[];
  _count: { documents: number; interactions: number };
}

export default function PartnershipsPage() {
  const [partners, setPartners] = useState<PartnerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [tierFilter, setTierFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [tier, setTier] = useState("GOLD");
  const [status, setStatus] = useState("PROSPECT");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactRole, setContactRole] = useState("Partnerships Manager");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (tierFilter) params.set("tier", tierFilter);

      const res = await fetch(`/api/partners?${params.toString()}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load partners");
      }
      const data = await res.json();
      setPartners(data.partners);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load partners");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, tierFilter]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  async function handleCreatePartner(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          industry,
          tier,
          status,
          contactName,
          contactEmail,
          contactRole,
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to add partner");

      setShowCreate(false);
      setName("");
      setIndustry("");
      setContactName("");
      setContactEmail("");
      setNotes("");
      await loadPartners();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create partner"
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
            Partnerships &amp; Sponsorships CRM
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Searchable institutional memory of corporate sponsors, past point
            persons, negotiations, and multi-term deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#014421] hover:bg-[#013318] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Partner
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-[#E5E2DC] rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search partner name, industry, contact, or notes..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="NEGOTIATING">Negotiating</option>
          <option value="PROSPECT">Prospect</option>
          <option value="PAST_PARTNER">Past Partner</option>
        </select>

        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Tiers</option>
          <option value="PLATINUM">Platinum</option>
          <option value="GOLD">Gold</option>
          <option value="SILVER">Silver</option>
          <option value="BRONZE">Bronze</option>
          <option value="COMMUNITY">Community</option>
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
      ) : partners.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center text-sm text-[#57534E]">
          No corporate partners match your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {partners.map((partner) => {
            const latest = partner.interactions[0];
            const totalHistoricalPledge = partner.interactions.reduce(
              (acc, item) => acc + item.amountPledged,
              0
            );

            return (
              <Link
                key={partner.id}
                href={`/partnerships/${partner.id}`}
                className="bg-white border border-[#E5E2DC] rounded-xl p-5 hover:border-[#014421]/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#1C1917]">
                        {partner.name}
                      </h2>
                      <div className="text-xs text-[#57534E] flex items-center gap-1.5 mt-0.5">
                        <Building className="h-3.5 w-3.5" />
                        <span>{partner.industry}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge value={partner.tier} />
                      <StatusBadge value={partner.status} />
                    </div>
                  </div>

                  <div className="mt-3 text-xs text-[#57534E] flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    <span>
                      {partner.contactName} ({partner.contactRole}) •{" "}
                      {partner.contactEmail}
                    </span>
                  </div>

                  {partner.notes && (
                    <p className="mt-2 text-xs text-[#57534E] line-clamp-2">
                      {partner.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E5E2DC] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="inline-flex items-center gap-1.5 text-[#57534E]">
                    <History className="h-3.5 w-3.5 text-[#014421]" />
                    {latest ? (
                      <span>
                        Last: <strong className="text-[#1C1917]">{latest.term.name}</strong>{" "}
                        ({latest.assignee?.name ?? "Unassigned"})
                      </span>
                    ) : (
                      <span>No interactions logged yet</span>
                    )}
                  </div>
                  <div className="font-mono font-semibold text-[#014421]">
                    PHP {totalHistoricalPledge.toLocaleString()} cumulative
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Add Partner Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl max-w-lg w-full p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                Register Organizational Partner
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

            <form onSubmit={handleCreatePartner} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Company / Org Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Industry
                  </label>
                  <input
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g., Fintech, Telecom"
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Sponsorship Tier
                  </label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="PLATINUM">Platinum</option>
                    <option value="GOLD">Gold</option>
                    <option value="SILVER">Silver</option>
                    <option value="BRONZE">Bronze</option>
                    <option value="COMMUNITY">Community</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="PROSPECT">Prospect</option>
                    <option value="NEGOTIATING">Negotiating</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="PAST_PARTNER">Past Partner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Point Person Name
                  </label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Point Person Email
                  </label>
                  <input
                    required
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Point Person Role
                </label>
                <input
                  value={contactRole}
                  onChange={(e) => setContactRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Institutional Handover Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Lead times, legal preferences, past feedback..."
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
                  className="px-4 py-2 text-xs font-semibold bg-[#014421] text-white rounded-md hover:bg-[#013318] disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Partner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
