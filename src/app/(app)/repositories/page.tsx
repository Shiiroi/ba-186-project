"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Upload,
  Download,
  Trash2,
  Shield,
  Search,
  FileText,
  X,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface DocItem {
  id: string;
  title: string;
  description: string;
  category: string;
  fileName: string;
  fileSize: number;
  accessLevel: string;
  createdAt: string;
  department: { id: string; name: string };
  term: { id: string; name: string };
  project: { id: string; title: string } | null;
  partner: { id: string; name: string } | null;
  uploadedBy: { id: string; name: string; role: string };
}

interface CurrentUser {
  id: string;
  role: string;
  departmentId: string;
  department: { id: string; name: string };
}

interface MetaData {
  departments: { id: string; name: string }[];
  terms: { id: string; name: string; isCurrent: boolean }[];
  projects: { id: string; title: string }[];
  partners: { id: string; name: string }[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RepositoriesPage() {
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deptTab, setDeptTab] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [query, setQuery] = useState("");

  // Upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("EVENT_PLAN");
  const [accessLevel, setAccessLevel] = useState("DEPARTMENT_ONLY");
  const [departmentId, setDepartmentId] = useState("");
  const [termId, setTermId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (deptTab) params.set("departmentId", deptTab);
      if (categoryFilter) params.set("category", categoryFilter);
      if (termFilter) params.set("termId", termFilter);
      if (query.trim()) params.set("q", query.trim());

      const [docsRes, meRes, metaRes] = await Promise.all([
        fetch(`/api/documents?${params.toString()}`),
        fetch("/api/auth/me"),
        fetch("/api/meta"),
      ]);

      if (!docsRes.ok) {
        const d = await docsRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load documents");
      }
      const docsData = await docsRes.json();
      setDocuments(docsData.documents);

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.user);
        setDepartmentId((prev) => prev || meData.user.departmentId);
      }

      if (metaRes.ok) {
        const metaData: MetaData = await metaRes.json();
        setMeta(metaData);
        setTermId(
          (prev) =>
            prev ||
            metaData.terms.find((t) => t.isCurrent)?.id ||
            metaData.terms[0]?.id ||
            ""
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load repository"
      );
    } finally {
      setLoading(false);
    }
  }, [deptTab, categoryFilter, termFilter, query]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setUploadError("Please choose a file to upload.");
      return;
    }
    setUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("description", description);
      formData.append("category", category);
      formData.append("accessLevel", accessLevel);
      formData.append("departmentId", departmentId);
      formData.append("termId", termId);
      if (projectId) formData.append("projectId", projectId);
      if (partnerId) formData.append("partnerId", partnerId);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setShowUpload(false);
      setTitle("");
      setDescription("");
      setFile(null);
      await loadData();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(docId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete document");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete document"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
            Departmental Repositories
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Structured, RBAC-enforced institutional files organized by UP
            committee and academic term.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#7B1113] hover:bg-[#5A0C0E] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* RBAC Visibility Notice */}
      {currentUser && (
        <div className="bg-[#E8F2EC] border border-[#B7D7C2] rounded-xl p-4 flex items-start gap-3 text-xs text-[#014421]">
          <Shield className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">
              Active Clearance ({currentUser.role} — {currentUser.department.name}):
            </span>{" "}
            {currentUser.role === "EXEC_ADMIN"
              ? "You have Executive Board clearance and can view ORG_WIDE, all DEPARTMENT_ONLY, and EXEC_ONLY documents."
              : `You can view ORG_WIDE documents and ${currentUser.department.name} DEPARTMENT_ONLY files. Other departments' confidential files and EXEC_ONLY minutes are hidden and blocked at download.`}
          </div>
        </div>
      )}

      {/* Department Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDeptTab("")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
            deptTab === ""
              ? "bg-[#7B1113] text-white border-[#7B1113]"
              : "bg-white text-[#57534E] border-[#E5E2DC] hover:bg-[#FAF9F6]"
          }`}
        >
          All Departments
        </button>
        {meta?.departments.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDeptTab(d.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
              deptTab === d.id
                ? "bg-[#7B1113] text-white border-[#7B1113]"
                : "bg-white text-[#57534E] border-[#E5E2DC] hover:bg-[#FAF9F6]"
            }`}
          >
            {d.name}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E2DC] rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, description, or filename..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Categories</option>
          <option value="MOA">MOA</option>
          <option value="BUDGET">Budget</option>
          <option value="EVENT_PLAN">Event Plan</option>
          <option value="MINUTES">Minutes</option>
          <option value="BRAND_ASSET">Brand Asset</option>
          <option value="TURNOVER_PACKET">Turnover Packet</option>
          <option value="OTHER">Other</option>
        </select>
        <select
          value={termFilter}
          onChange={(e) => setTermFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
        >
          <option value="">All Academic Terms</option>
          {meta?.terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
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
        <div className="h-48 bg-white border border-[#E5E2DC] rounded-xl animate-pulse" />
      ) : documents.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-xl p-10 text-center text-sm text-[#57534E]">
          No accessible documents match these filters.
        </div>
      ) : (
        <div className="bg-white border border-[#E5E2DC] rounded-xl divide-y divide-[#E5E2DC]">
          {documents.map((doc) => {
            const canDelete =
              currentUser &&
              (currentUser.role === "EXEC_ADMIN" ||
                doc.uploadedBy.id === currentUser.id ||
                (currentUser.role === "DEPT_HEAD" &&
                  currentUser.departmentId === doc.department.id));

            return (
              <div
                key={doc.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#FAF9F6] border border-[#E5E2DC] text-[#7B1113] shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#1C1917]">
                        {doc.title}
                      </span>
                      <StatusBadge value={doc.accessLevel} />
                      <StatusBadge value={doc.category} />
                    </div>
                    {doc.description && (
                      <p className="text-xs text-[#57534E] mt-1">
                        {doc.description}
                      </p>
                    )}
                    <div className="mt-1.5 text-[11px] text-[#57534E] flex flex-wrap gap-x-3 gap-y-1">
                      <span>{doc.department.name}</span>
                      <span>•</span>
                      <span>{doc.term.name}</span>
                      <span>•</span>
                      <span className="font-mono">
                        {doc.fileName} ({formatBytes(doc.fileSize)})
                      </span>
                      <span>•</span>
                      <span>Uploaded by {doc.uploadedBy.name}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#E5E2DC] hover:bg-[#FAF9F6]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="p-1.5 text-[#57534E] hover:text-[#7B1113] rounded hover:bg-[#FDECEC] cursor-pointer"
                      aria-label="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl max-w-lg w-full p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                Upload Institutional Document
              </h2>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="p-1 rounded hover:bg-[#FAF9F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {uploadError && (
              <div className="mb-4 p-3 rounded bg-[#FDECEC] border border-[#F2C2C2] text-xs text-[#7B1113]">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Document Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., OSA Venue Permit Form 5A"
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Department Repository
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
                    Access Level (RBAC)
                  </label>
                  <select
                    value={accessLevel}
                    onChange={(e) => setAccessLevel(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="ORG_WIDE">Org-Wide (All Active)</option>
                    <option value="DEPARTMENT_ONLY">
                      Department Only (+ Exec)
                    </option>
                    {currentUser?.role === "EXEC_ADMIN" && (
                      <option value="EXEC_ONLY">Exec Board Only</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="EVENT_PLAN">Event Plan</option>
                    <option value="MOA">MOA</option>
                    <option value="BUDGET">Budget</option>
                    <option value="MINUTES">Minutes</option>
                    <option value="BRAND_ASSET">Brand Asset</option>
                    <option value="TURNOVER_PACKET">Turnover Packet</option>
                    <option value="OTHER">Other</option>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Link Project (Optional)
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="">None</option>
                    {meta?.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Link Partner (Optional)
                  </label>
                  <select
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E5E2DC] rounded-md"
                  >
                    <option value="">None</option>
                    {meta?.partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  File (Max 10 MB)
                </label>
                <input
                  required
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs border border-[#E5E2DC] rounded-md p-2 bg-[#FAF9F6]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 text-xs font-semibold bg-[#7B1113] text-white rounded-md hover:bg-[#5A0C0E] disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Upload File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
