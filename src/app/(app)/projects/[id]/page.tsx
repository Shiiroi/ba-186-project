"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  Wallet,
  Handshake,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
}

interface ProjectDetail {
  id: string;
  title: string;
  description: string;
  status: string;
  eventDate: string | null;
  budgetAllocated: number;
  budgetSpent: number;
  department: { id: string; name: string };
  term: { id: string; name: string };
  lead: { id: string; name: string; email: string };
  tasks: TaskItem[];
  interactions: {
    id: string;
    stage: string;
    amountPledged: number;
    partner: { id: string; name: string; tier: string };
    assignee: { id: string; name: string } | null;
  }[];
  documents: {
    id: string;
    title: string;
    category: string;
    accessLevel: string;
    fileName: string;
    uploadedBy: { id: string; name: string };
  }[];
}

interface ActiveUser {
  id: string;
  name: string;
  role: string;
}

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // New task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskAssigneeId, setTaskAssigneeId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  // Budget form
  const [budgetAllocated, setBudgetAllocated] = useState("0");
  const [budgetSpent, setBudgetSpent] = useState("0");
  const [projectStatus, setProjectStatus] = useState("PLANNING");
  const [savingBudget, setSavingBudget] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, metaRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`),
        fetch("/api/meta"),
      ]);
      if (!projRes.ok) {
        const d = await projRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load project");
      }
      const projData = await projRes.json();
      setProject(projData.project);
      setBudgetAllocated(String(projData.project.budgetAllocated));
      setBudgetSpent(String(projData.project.budgetSpent));
      setProjectStatus(projData.project.status);

      if (metaRes.ok) {
        const metaData = await metaRes.json();
        setUsers(metaData.activeUsers);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setAddingTask(true);
    setActionError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskTitle,
          priority: taskPriority,
          assigneeId: taskAssigneeId || null,
          dueDate: taskDueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to create task");

      setTaskTitle("");
      setTaskDueDate("");
      await loadProject();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not add task"
      );
    } finally {
      setAddingTask(false);
    }
  }

  async function handleTaskStatusChange(taskId: string, nextStatus: string) {
    setActionError(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update task");
      await loadProject();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update task"
      );
    }
  }

  async function handleDeleteTask(taskId: string) {
    setActionError(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete task");
      await loadProject();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not delete task"
      );
    }
  }

  async function handleSaveProjectMeta(e: React.FormEvent) {
    e.preventDefault();
    setSavingBudget(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: projectStatus,
          budgetAllocated: Number(budgetAllocated) || 0,
          budgetSpent: Number(budgetSpent) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update project");
      await loadProject();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update project"
      );
    } finally {
      setSavingBudget(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 bg-white border border-[#E5E2DC] rounded-xl text-sm text-[#57534E]">
        Loading project workspace...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1113]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
        </Link>
        <div className="p-4 rounded-lg bg-[#FDECEC] border border-[#F2C2C2] text-sm text-[#7B1113]">
          {error || "Project not found"}
        </div>
      </div>
    );
  }

  const budgetPct =
    project.budgetAllocated > 0
      ? Math.min(
          100,
          Math.round((project.budgetSpent / project.budgetAllocated) * 100)
        )
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1113] hover:underline mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-[#1C1917]">
                {project.title}
              </h1>
              <StatusBadge value={project.status} />
            </div>
            <p className="text-sm text-[#57534E] mt-1">{project.description}</p>
            <div className="mt-2 text-xs text-[#57534E]">
              {project.department.name} • {project.term.name} • Lead:{" "}
              <span className="font-medium text-[#1C1917]">
                {project.lead.name}
              </span>
            </div>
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
        {/* Left: Tasks */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-base font-bold text-[#1C1917] mb-3">
              Task Assignments &amp; Deadlines ({project.tasks.length})
            </h2>

            <form
              onSubmit={handleAddTask}
              className="mb-5 p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E5E2DC] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add new task deliverable..."
                className="sm:col-span-5 px-3 py-1.5 text-xs bg-white border border-[#E5E2DC] rounded-md"
              />
              <select
                value={taskAssigneeId}
                onChange={(e) => setTaskAssigneeId(e.target.value)}
                className="sm:col-span-3 px-2 py-1.5 text-xs bg-white border border-[#E5E2DC] rounded-md"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
                className="sm:col-span-2 px-2 py-1.5 text-xs bg-white border border-[#E5E2DC] rounded-md"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="sm:col-span-2 px-2 py-1.5 text-xs bg-white border border-[#E5E2DC] rounded-md"
              />
              <button
                type="submit"
                disabled={addingTask}
                className="sm:col-span-12 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#7B1113] text-white text-xs font-semibold rounded-md hover:bg-[#5A0C0E] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingTask ? "Adding..." : "Add Task"}
              </button>
            </form>

            {project.tasks.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No tasks added yet for this project.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E2DC]">
                {project.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-[#1C1917]">
                          {task.title}
                        </span>
                        <StatusBadge value={task.priority} />
                      </div>
                      <div className="mt-1 text-xs text-[#57534E]">
                        Assignee: {task.assignee?.name ?? "Unassigned"} • Due:{" "}
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString("en-PH", {
                              month: "short",
                              day: "numeric",
                            })
                          : "No deadline"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          handleTaskStatusChange(task.id, e.target.value)
                        }
                        className="px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E5E2DC] rounded-md"
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="REVIEW">Review</option>
                        <option value="DONE">Done</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1.5 text-[#57534E] hover:text-[#7B1113] rounded hover:bg-[#FDECEC]"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Linked Documents (RBAC filtered by server) */}
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-base font-bold text-[#1C1917] mb-3">
              Linked Repository Documents ({project.documents.length})
            </h2>
            {project.documents.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No accessible documents linked to this project yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {project.documents.map((doc) => (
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
                        {doc.fileName} • Uploaded by {doc.uploadedBy.name}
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

        {/* Right: Budget & Sponsors */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#1C1917] flex items-center gap-2 mb-3">
              <Wallet className="h-4 w-4 text-[#7B1113]" />
              Budget &amp; Status Controls
            </h2>

            <div className="mb-4">
              <div className="flex justify-between text-xs text-[#57534E] mb-1">
                <span>Utilization</span>
                <span className="font-mono font-semibold">{budgetPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full bg-[#7B1113]"
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleSaveProjectMeta} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Project Status
                </label>
                <select
                  value={projectStatus}
                  onChange={(e) => setProjectStatus(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                >
                  <option value="PLANNING">Planning</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Allocated Budget (PHP)
                </label>
                <input
                  type="number"
                  min="0"
                  value={budgetAllocated}
                  onChange={(e) => setBudgetAllocated(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Actual Spent (PHP)
                </label>
                <input
                  type="number"
                  min="0"
                  value={budgetSpent}
                  onChange={(e) => setBudgetSpent(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-[#E5E2DC] rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={savingBudget}
                className="w-full py-2 bg-[#014421] hover:bg-[#013318] text-white text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50"
              >
                {savingBudget ? "Saving..." : "Save Budget & Status"}
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#1C1917] flex items-center gap-2 mb-3">
              <Handshake className="h-4 w-4 text-[#014421]" />
              Linked Sponsors ({project.interactions.length})
            </h2>
            {project.interactions.length === 0 ? (
              <p className="text-xs text-[#57534E]">
                No sponsors linked to this event yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {project.interactions.map((item) => (
                  <Link
                    key={item.id}
                    href={`/partnerships/${item.partner.id}`}
                    className="block p-3 rounded-lg bg-[#FAF9F6] border border-[#E5E2DC] hover:border-[#014421]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1917]">
                        {item.partner.name}
                      </span>
                      <StatusBadge value={item.stage} />
                    </div>
                    <div className="mt-1 text-[11px] text-[#57534E]">
                      Pledged: PHP {item.amountPledged.toLocaleString()} • Point:{" "}
                      {item.assignee?.name ?? "Unassigned"}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
