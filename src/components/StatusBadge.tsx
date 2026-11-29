"use client";

import React from "react";

const VARIANT_CLASSES: Record<string, string> = {
  // General / status
  ACTIVE: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  OFFBOARDED: "bg-[#FDECEC] text-[#7B1113] border-[#F2C2C2]",
  // Roles
  EXEC_ADMIN: "bg-[#7B1113] text-white border-[#7B1113]",
  DEPT_HEAD: "bg-[#014421] text-white border-[#014421]",
  OFFICER: "bg-[#EFECE6] text-[#1C1917] border-[#D6D1C7]",
  MEMBER: "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]",
  // Project statuses
  PLANNING: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  IN_PROGRESS: "bg-[#E8F0FE] text-[#1E3A8A] border-[#BFDBFE]",
  COMPLETED: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  ARCHIVED: "bg-[#F3F2EE] text-[#57534E] border-[#E5E2DC]",
  // Task statuses & priorities
  TODO: "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]",
  REVIEW: "bg-[#F3E8FF] text-[#6B21A8] border-[#DDD6FE]",
  DONE: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  HIGH: "bg-[#FDECEC] text-[#7B1113] border-[#F2C2C2]",
  MEDIUM: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  LOW: "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]",
  // Partner tiers & statuses
  PLATINUM: "bg-[#1C1917] text-[#FAF9F6] border-[#1C1917]",
  GOLD: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  SILVER: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
  BRONZE: "bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]",
  COMMUNITY: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  CONFIRMED: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  NEGOTIATING: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  PROSPECT: "bg-[#E8F0FE] text-[#1E3A8A] border-[#BFDBFE]",
  PAST_PARTNER: "bg-[#F3F2EE] text-[#57534E] border-[#E5E2DC]",
  // Interaction stages
  OUTREACH: "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]",
  PROPOSAL_SENT: "bg-[#E8F0FE] text-[#1E3A8A] border-[#BFDBFE]",
  NEGOTIATION: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  MOA_SIGNED: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  DELIVERABLES_COMPLETE: "bg-[#014421] text-white border-[#014421]",
  // Document access levels
  ORG_WIDE: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
  DEPARTMENT_ONLY: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  EXEC_ONLY: "bg-[#FDECEC] text-[#7B1113] border-[#F2C2C2]",
  // Turnovers
  DRAFT: "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]",
  SUBMITTED: "bg-[#FEF6E6] text-[#8A5300] border-[#F3D9A4]",
  ACKNOWLEDGED: "bg-[#E8F2EC] text-[#014421] border-[#B7D7C2]",
};

const LABEL_MAP: Record<string, string> = {
  EXEC_ADMIN: "Exec Admin",
  DEPT_HEAD: "Dept Head",
  OFFICER: "Officer",
  MEMBER: "Member",
  ORG_WIDE: "Org-Wide",
  DEPARTMENT_ONLY: "Dept Only",
  EXEC_ONLY: "Exec Only",
  IN_PROGRESS: "In Progress",
  PAST_PARTNER: "Past Partner",
  PROPOSAL_SENT: "Proposal Sent",
  MOA_SIGNED: "MOA Signed",
  DELIVERABLES_COMPLETE: "Deliverables Complete",
};

export function StatusBadge({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const cls =
    VARIANT_CLASSES[value] ?? "bg-[#F5F4F0] text-[#57534E] border-[#E5E2DC]";
  const text = label ?? LABEL_MAP[value] ?? value.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${cls}`}
    >
      {text}
    </span>
  );
}
