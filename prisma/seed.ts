import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

async function writeSeedFile(storageName: string, content: string): Promise<number> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const filePath = path.join(UPLOAD_DIR, storageName);
  const buffer = Buffer.from(content, "utf-8");
  await fs.writeFile(filePath, buffer);
  return buffer.byteLength;
}

async function main() {
  console.log("Seeding Student Org Organizer UP System database...");

  // Clear existing data in dependency order for a clean deterministic seed
  await prisma.auditLog.deleteMany();
  await prisma.turnoverRecord.deleteMany();
  await prisma.document.deleteMany();
  await prisma.partnerInteraction.deleteMany();
  await prisma.partner.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.term.deleteMany();

  // Clean existing seed files
  try {
    const existing = await fs.readdir(UPLOAD_DIR);
    await Promise.all(
      existing.map((file) => fs.unlink(path.join(UPLOAD_DIR, file)))
    );
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }

  // 1. Academic Terms
  const termPrev = await prisma.term.create({
    data: {
      name: "AY 2024-2025",
      isCurrent: false,
      startDate: new Date("2024-08-12T00:00:00Z"),
      endDate: new Date("2025-06-15T23:59:59Z"),
    },
  });

  const termCurrent = await prisma.term.create({
    data: {
      name: "AY 2025-2026",
      isCurrent: true,
      startDate: new Date("2025-08-11T00:00:00Z"),
      endDate: new Date("2026-06-15T23:59:59Z"),
    },
  });

  // 2. Departments
  const deptExec = await prisma.department.create({
    data: {
      name: "Executive Board",
      slug: "executive-board",
      description:
        "Overall organizational governance, UP Diliman OSA compliance, and inter-committee oversight.",
      accentColor: "#7B1113",
    },
  });

  const deptExternals = await prisma.department.create({
    data: {
      name: "Externals & Partnerships",
      slug: "externals-partnerships",
      description:
        "Corporate sponsorships, alumni relations, MOA negotiation, and deliverable fulfillment.",
      accentColor: "#014421",
    },
  });

  const deptProjects = await prisma.department.create({
    data: {
      name: "Projects & Events",
      slug: "projects-events",
      description:
        "Flagship student summits, hackathons, freshie assemblies, and campus venue reservations.",
      accentColor: "#8E1B1E",
    },
  });

  const deptFinance = await prisma.department.create({
    data: {
      name: "Finance & Logistics",
      slug: "finance-logistics",
      description:
        "Budget allocations, reimbursement vouchers, SEC/OSA financial audits, and equipment procurement.",
      accentColor: "#1E3A5F",
    },
  });

  const deptCreatives = await prisma.department.create({
    data: {
      name: "Creatives & Publicity",
      slug: "creatives-publicity",
      description:
        "Brand guidelines, event pubmats, sponsor visibility assets, and campus media coverage.",
      accentColor: "#6B4226",
    },
  });

  // 3. Users (password: sam-up-2026)
  const passwordHash = await bcrypt.hash("sam-up-2026", 10);

  const userExec = await prisma.user.create({
    data: {
      email: "exec@up.edu.ph",
      name: "Maria Clara Santos",
      studentNumber: "2022-04182",
      passwordHash,
      role: "EXEC_ADMIN",
      status: "ACTIVE",
      departmentId: deptExec.id,
      termId: termCurrent.id,
    },
  });

  const userExternalsHead = await prisma.user.create({
    data: {
      email: "externals.head@up.edu.ph",
      name: "Jose Miguel Reyes",
      studentNumber: "2022-08914",
      passwordHash,
      role: "DEPT_HEAD",
      status: "ACTIVE",
      departmentId: deptExternals.id,
      termId: termCurrent.id,
    },
  });

  const userProjectsMember = await prisma.user.create({
    data: {
      email: "projects.member@up.edu.ph",
      name: "Ana Patricia Cruz",
      studentNumber: "2023-11205",
      passwordHash,
      role: "MEMBER",
      status: "ACTIVE",
      departmentId: deptProjects.id,
      termId: termCurrent.id,
    },
  });

  const userFinanceHead = await prisma.user.create({
    data: {
      email: "finance.head@up.edu.ph",
      name: "Carlo Mendoza",
      studentNumber: "2022-05671",
      passwordHash,
      role: "DEPT_HEAD",
      status: "ACTIVE",
      departmentId: deptFinance.id,
      termId: termCurrent.id,
    },
  });

  const userCreativesOfficer = await prisma.user.create({
    data: {
      email: "creatives.officer@up.edu.ph",
      name: "Bianca Villanueva",
      studentNumber: "2023-07432",
      passwordHash,
      role: "OFFICER",
      status: "ACTIVE",
      departmentId: deptCreatives.id,
      termId: termCurrent.id,
    },
  });

  const userAlumni = await prisma.user.create({
    data: {
      email: "alumni.prev@up.edu.ph",
      name: "Rafael Bautista",
      studentNumber: "2020-01944",
      passwordHash,
      role: "OFFICER",
      status: "OFFBOARDED",
      departmentId: deptExternals.id,
      termId: termPrev.id,
      offboardedAt: new Date("2025-06-20T10:00:00Z"),
      offboardedById: userExec.id,
    },
  });

  // 4. Projects & Events
  const projectTechFair = await prisma.project.create({
    data: {
      title: "UP Diliman Tech Fair 2026",
      slug: "upd-tech-fair-2026",
      description:
        "Annual two-day career & innovation fair at the UP Bahay ng Alumni featuring 20+ tech partners, student project exhibits, and panel talks.",
      status: "IN_PROGRESS",
      eventDate: new Date("2026-03-18T09:00:00Z"),
      budgetAllocated: 185000,
      budgetSpent: 92400,
      departmentId: deptProjects.id,
      termId: termCurrent.id,
      leadId: userProjectsMember.id,
    },
  });

  const projectHackathon = await prisma.project.create({
    data: {
      title: "Hackathon: Iskolar Build",
      slug: "hackathon-iskolar-build",
      description:
        "36-hour civic tech and campus sustainability hackathon hosted at UP Engineering Theater and DCS Building.",
      status: "PLANNING",
      eventDate: new Date("2026-04-25T08:00:00Z"),
      budgetAllocated: 120000,
      budgetSpent: 18500,
      departmentId: deptProjects.id,
      termId: termCurrent.id,
      leadId: userExec.id,
    },
  });

  const projectFreshie = await prisma.project.create({
    data: {
      title: "Freshie Welcome Assembly",
      slug: "freshie-welcome-assembly",
      description:
        "Orientation and org fair onboarding incoming UP Diliman freshmen with academic survival kits and committee sign-ups.",
      status: "COMPLETED",
      eventDate: new Date("2025-09-05T13:00:00Z"),
      budgetAllocated: 45000,
      budgetSpent: 41800,
      departmentId: deptProjects.id,
      termId: termCurrent.id,
      leadId: userProjectsMember.id,
    },
  });

  const projectPastSummit = await prisma.project.create({
    data: {
      title: "UP Tech Fair 2025",
      slug: "upd-tech-fair-2025",
      description:
        "Previous academic year flagship career fair. Archived with full post-event liquidation and sponsor fulfillment records.",
      status: "ARCHIVED",
      eventDate: new Date("2025-03-14T09:00:00Z"),
      budgetAllocated: 160000,
      budgetSpent: 154200,
      departmentId: deptProjects.id,
      termId: termPrev.id,
      leadId: userAlumni.id,
    },
  });

  // 5. Tasks
  await prisma.task.createMany({
    data: [
      {
        projectId: projectTechFair.id,
        title: "Secure UP Bahay ng Alumni permit & OSA clearance",
        description: "Submit Form 5A and event safety plan to Office for Student Activities.",
        status: "DONE",
        priority: "HIGH",
        dueDate: new Date("2026-01-20T17:00:00Z"),
        assigneeId: userProjectsMember.id,
      },
      {
        projectId: projectTechFair.id,
        title: "Finalize Platinum & Gold sponsor booth floorplan",
        description: "Confirm power outlets and Wi-Fi access points for Maya and GCash booths.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: new Date("2026-02-10T17:00:00Z"),
        assigneeId: userExternalsHead.id,
      },
      {
        projectId: projectTechFair.id,
        title: "Publish speaker lineup & pre-registration pubmats",
        description: "Coordinate approved sponsor logos with Creatives & Publicity.",
        status: "REVIEW",
        priority: "MEDIUM",
        dueDate: new Date("2026-02-18T17:00:00Z"),
        assigneeId: userCreativesOfficer.id,
      },
      {
        projectId: projectTechFair.id,
        title: "Process initial catering & AV supplier downpayment",
        description: "Release 50% tranche upon official invoice receipt.",
        status: "TODO",
        priority: "HIGH",
        dueDate: new Date("2026-02-25T17:00:00Z"),
        assigneeId: userFinanceHead.id,
      },
      {
        projectId: projectHackathon.id,
        title: "Draft problem statements with industry mentors",
        description: "Align civic tech tracks with Globe Telecom and Accenture engineering leads.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: new Date("2026-03-05T17:00:00Z"),
        assigneeId: userExternalsHead.id,
      },
      {
        projectId: projectHackathon.id,
        title: "Reserve DCS Auditorium & overnight security pass",
        description: "Coordinate 36-hour building access request with College of Engineering.",
        status: "TODO",
        priority: "MEDIUM",
        dueDate: new Date("2026-03-12T17:00:00Z"),
        assigneeId: userProjectsMember.id,
      },
      {
        projectId: projectFreshie.id,
        title: "Submit post-event liquidation report to Finance",
        description: "All official receipts scanned and reconciled.",
        status: "DONE",
        priority: "MEDIUM",
        dueDate: new Date("2025-09-19T17:00:00Z"),
        assigneeId: userFinanceHead.id,
      },
    ],
  });

  // 6. Corporate Partners & Multi-Term Interactions
  const partnerMaya = await prisma.partner.create({
    data: {
      name: "Maya Philippines",
      industry: "Fintech & Digital Banking",
      tier: "PLATINUM",
      status: "CONFIRMED",
      contactName: "Clarisse Navarro",
      contactEmail: "clarisse.navarro@maya.ph",
      contactRole: "University Relations & Employer Branding Lead",
      notes:
        "Long-standing partner since AY 2024-2025. Requires 30-day lead time for legal MOA review and strict logo safe-zone compliance.",
    },
  });

  const partnerGcash = await prisma.partner.create({
    data: {
      name: "GCash / Mynt",
      industry: "Fintech & Payments",
      tier: "GOLD",
      status: "NEGOTIATING",
      contactName: "Lorenzo Tan",
      contactEmail: "lorenzo.tan@mynt.xyz",
      contactRole: "Campus Talent Acquisition Specialist",
      notes:
        "Interested in resume book access and a 45-minute fintech engineering fireside chat.",
    },
  });

  const partnerGlobe = await prisma.partner.create({
    data: {
      name: "Globe Telecom",
      industry: "Telecommunications & Cloud",
      tier: "GOLD",
      status: "CONFIRMED",
      contactName: "Patricia Lim",
      contactEmail: "patricia.lim@globe.com.ph",
      contactRole: "Developer Advocacy Manager",
      notes:
        "Provides event pocket Wi-Fi kits plus mentorship judges for Iskolar Build.",
    },
  });

  const partnerAccenture = await prisma.partner.create({
    data: {
      name: "Accenture Philippines",
      industry: "Technology Consulting",
      tier: "SILVER",
      status: "PAST_PARTNER",
      contactName: "Miguel Soriano",
      contactEmail: "miguel.soriano@accenture.com",
      contactRole: "Campus Recruitment Lead",
      notes:
        "Sponsored AY 2024-2025 Tech Fair; warm lead for AY 2025-2026 Hackathon judging.",
    },
  });

  await prisma.partnerInteraction.createMany({
    data: [
      {
        partnerId: partnerMaya.id,
        termId: termPrev.id,
        projectId: projectPastSummit.id,
        assigneeId: userAlumni.id,
        stage: "DELIVERABLES_COMPLETE",
        amountPledged: 75000,
        deliverables: "Main stage keynote slot, Platinum booth, 120-student resume book",
        summary:
          "Completed AY 2024-2025 Platinum sponsorship. Maya rated booth foot traffic 4.8/5 and requested early renewal outreach in November.",
        occurredAt: new Date("2025-03-20T14:00:00Z"),
      },
      {
        partnerId: partnerMaya.id,
        termId: termCurrent.id,
        projectId: projectTechFair.id,
        assigneeId: userExternalsHead.id,
        stage: "MOA_SIGNED",
        amountPledged: 90000,
        deliverables: "Co-presenter branding, prime corner booth, 2 technical workshop slots",
        summary:
          "Signed updated MOA for UP Diliman Tech Fair 2026 with a 20% tier increase. Invoice sent via Finance.",
        occurredAt: new Date("2026-01-15T11:30:00Z"),
      },
      {
        partnerId: partnerGcash.id,
        termId: termPrev.id,
        projectId: projectPastSummit.id,
        assigneeId: userAlumni.id,
        stage: "DELIVERABLES_COMPLETE",
        amountPledged: 50000,
        deliverables: "Gold booth, 3 social media spotlights, internship flyer distribution",
        summary:
          "Fulfilled AY 2024-2025 Gold package. Previous contact (K. Santos) transferred roles; handed over to Lorenzo Tan.",
        occurredAt: new Date("2025-03-25T16:00:00Z"),
      },
      {
        partnerId: partnerGcash.id,
        termId: termCurrent.id,
        projectId: projectTechFair.id,
        assigneeId: userExternalsHead.id,
        stage: "NEGOTIATION",
        amountPledged: 60000,
        deliverables: "Gold booth, fintech engineering panelist, CV drop portal",
        summary:
          "Sent revised Gold sponsorship deck. Legal reviewing exclusivity clause regarding competing e-wallets.",
        occurredAt: new Date("2026-01-28T10:15:00Z"),
      },
      {
        partnerId: partnerGlobe.id,
        termId: termCurrent.id,
        projectId: projectHackathon.id,
        assigneeId: userExternalsHead.id,
        stage: "MOA_SIGNED",
        amountPledged: 55000,
        deliverables: "PHP 40k cash + PHP 15k connectivity kits, 2 hackathon mentors",
        summary:
          "Confirmed Globe Telecom as co-host sponsor for Hackathon: Iskolar Build.",
        occurredAt: new Date("2026-01-22T09:45:00Z"),
      },
      {
        partnerId: partnerAccenture.id,
        termId: termPrev.id,
        projectId: projectPastSummit.id,
        assigneeId: userAlumni.id,
        stage: "DELIVERABLES_COMPLETE",
        amountPledged: 35000,
        deliverables: "Silver booth, logo placement on event lanyards",
        summary:
          "Completed AY 2024-2025 Silver deliverables. Post-event appreciation kit delivered.",
        occurredAt: new Date("2025-03-19T15:00:00Z"),
      },
      {
        partnerId: partnerAccenture.id,
        termId: termCurrent.id,
        projectId: projectHackathon.id,
        assigneeId: userExternalsHead.id,
        stage: "OUTREACH",
        amountPledged: 0,
        deliverables: "Proposed Silver mentorship & prize pool package",
        summary:
          "Sent initial AY 2025-2026 Hackathon partnership invitation referencing last year's Tech Fair collaboration.",
        occurredAt: new Date("2026-01-29T13:20:00Z"),
      },
    ],
  });

  // 7. Departmental Documents with real files & mixed RBAC access levels
  const doc1Name = "upd-constitution-handbook-2025.txt";
  const doc1Size = await writeSeedFile(
    doc1Name,
    "STUDENT ORG ORGANIZER (UP SYSTEM) - CONSTITUTION & GENERAL HANDBOOK (AY 2025-2026)\n\n" +
      "1. Mission: Foster technical leadership and civic engagement across UP Diliman.\n" +
      "2. Access Governance: All official records must reside in Student Org Organizer departmental repositories.\n" +
      "3. Turnover Policy: Outgoing heads must submit auditable turnover packets before offboarding.\n"
  );

  const doc2Name = "tech-fair-2026-logistics-plan.txt";
  const doc2Size = await writeSeedFile(
    doc2Name,
    "UP DILIMAN TECH FAIR 2026 - VENUE & LOGISTICS PLAN\n\n" +
      "Venue: UP Bahay ng Alumni (Main Hall & Lobby)\n" +
      "Ingress: March 17, 2026 | 1:00 PM - 7:00 PM\n" +
      "Event Days: March 18-19, 2026 | 9:00 AM - 5:00 PM\n" +
      "Safety Lead: Ana Patricia Cruz (Projects & Events)\n"
  );

  const doc3Name = "maya-ph-moa-2026-signed.txt";
  const doc3Size = await writeSeedFile(
    doc3Name,
    "MEMORANDUM OF AGREEMENT (CONFIDENTIAL - EXTERNALS)\n\n" +
      "Parties: UP Student Organization & Maya Philippines\n" +
      "Tier: Platinum Sponsor (PHP 90,000)\n" +
      "Term: AY 2025-2026 | Project: UP Diliman Tech Fair 2026\n" +
      "Deliverables: Co-presenter branding, prime booth, 2 workshop slots.\n"
  );

  const doc4Name = "finance-audit-ledger-ay2526.txt";
  const doc4Size = await writeSeedFile(
    doc4Name,
    "CONFIDENTIAL FINANCE & REIMBURSEMENT LEDGER (AY 2025-2026)\n\n" +
      "Starting Org Fund: PHP 210,000.00\n" +
      "Tech Fair Allocated: PHP 185,000.00 | Disbursed: PHP 92,400.00\n" +
      "Hackathon Allocated: PHP 120,000.00 | Disbursed: PHP 18,500.00\n" +
      "Restricted to Finance & Logistics Department and Executive Board.\n"
  );

  const doc5Name = "exec-board-confidential-minutes.txt";
  const doc5Size = await writeSeedFile(
    doc5Name,
    "EXECUTIVE BOARD CLOSED-DOOR MINUTES (EXEC_ONLY)\n\n" +
      "Date: January 24, 2026\n" +
      "Agenda:\n" +
      "1. Alumni access audit — confirmed AY 2024-2025 officers offboarded.\n" +
      "2. Disciplinary & grievance resolution guidelines.\n" +
      "3. Contingency reserve threshold approval.\n"
  );

  const doc6Name = "externals-turnover-ay2425-packet.txt";
  const doc6Size = await writeSeedFile(
    doc6Name,
    "EXTERNALS & PARTNERSHIPS TURNOVER PACKET (AY 2024-2025 -> AY 2025-2026)\n\n" +
      "Outgoing Officer: Rafael Bautista\n" +
      "Incoming Head: Jose Miguel Reyes\n" +
      "Key Notes: Maya and GCash warm for renewal; Accenture contact updated.\n"
  );

  await prisma.document.createMany({
    data: [
      {
        title: "Org Constitution & Member Handbook (AY 2025-2026)",
        description:
          "Official organizational governance handbook, OSA guidelines, and standard operating procedures.",
        category: "OTHER",
        fileName: "UP-Org-Constitution-Handbook-2025.txt",
        mimeType: "text/plain",
        fileSize: doc1Size,
        storagePath: doc1Name,
        accessLevel: "ORG_WIDE",
        departmentId: deptExec.id,
        termId: termCurrent.id,
        uploadedById: userExec.id,
      },
      {
        title: "UP Diliman Tech Fair 2026 — Venue & Ingress Plan",
        description:
          "Bahay ng Alumni floorplan checklist, OSA permit reference, and marshals schedule.",
        category: "EVENT_PLAN",
        fileName: "Tech-Fair-2026-Logistics-Plan.txt",
        mimeType: "text/plain",
        fileSize: doc2Size,
        storagePath: doc2Name,
        accessLevel: "DEPARTMENT_ONLY",
        departmentId: deptProjects.id,
        termId: termCurrent.id,
        projectId: projectTechFair.id,
        uploadedById: userProjectsMember.id,
      },
      {
        title: "Maya Philippines — Signed Platinum MOA (2026)",
        description:
          "Executed sponsorship agreement with deliverables schedule and payment milestones.",
        category: "MOA",
        fileName: "Maya-PH-MOA-2026-Signed.txt",
        mimeType: "text/plain",
        fileSize: doc3Size,
        storagePath: doc3Name,
        accessLevel: "DEPARTMENT_ONLY",
        departmentId: deptExternals.id,
        termId: termCurrent.id,
        projectId: projectTechFair.id,
        partnerId: partnerMaya.id,
        uploadedById: userExternalsHead.id,
      },
      {
        title: "AY 2025-2026 Master Budget & Disbursement Ledger",
        description:
          "Detailed bank balances, official receipt references, and committee budget caps.",
        category: "BUDGET",
        fileName: "Finance-Audit-Ledger-AY2526.txt",
        mimeType: "text/plain",
        fileSize: doc4Size,
        storagePath: doc4Name,
        accessLevel: "DEPARTMENT_ONLY",
        departmentId: deptFinance.id,
        termId: termCurrent.id,
        uploadedById: userFinanceHead.id,
      },
      {
        title: "Executive Board Closed-Door Minutes & Audit Review",
        description:
          "Restricted executive board deliberations, offboarding audit, and reserve policy.",
        category: "MINUTES",
        fileName: "Exec-Board-Confidential-Minutes.txt",
        mimeType: "text/plain",
        fileSize: doc5Size,
        storagePath: doc5Name,
        accessLevel: "EXEC_ONLY",
        departmentId: deptExec.id,
        termId: termCurrent.id,
        uploadedById: userExec.id,
      },
      {
        title: "Externals & Partnerships Turnover Packet (AY 2024-2025)",
        description:
          "Complete sponsor relationship handover notes and contact directory from previous term.",
        category: "TURNOVER_PACKET",
        fileName: "Externals-Turnover-AY2425.txt",
        mimeType: "text/plain",
        fileSize: doc6Size,
        storagePath: doc6Name,
        accessLevel: "DEPARTMENT_ONLY",
        departmentId: deptExternals.id,
        termId: termPrev.id,
        uploadedById: userAlumni.id,
      },
    ],
  });

  // 8. Turnover Records
  await prisma.turnoverRecord.create({
    data: {
      departmentId: deptExternals.id,
      fromTermId: termPrev.id,
      toTermId: termCurrent.id,
      outgoingOfficerId: userAlumni.id,
      incomingOfficerId: userExternalsHead.id,
      status: "ACKNOWLEDGED",
      summary:
        "Transferred all AY 2024-2025 sponsor MOAs, point-person contacts (Maya, GCash, Accenture), and post-event fulfillment decks before alumni offboarding.",
      checklistJson: JSON.stringify([
        { label: "Upload all signed AY 2024-2025 MOAs to repository", done: true },
        { label: "Log final partner deliverable status & renewal notes", done: true },
        { label: "Introduce incoming head to corporate point persons via email", done: true },
        { label: "Revoke alumni access upon incoming acknowledgment", done: true },
      ]),
      acknowledgedAt: new Date("2025-06-19T16:30:00Z"),
    },
  });

  await prisma.turnoverRecord.create({
    data: {
      departmentId: deptFinance.id,
      fromTermId: termPrev.id,
      toTermId: termCurrent.id,
      outgoingOfficerId: userExec.id,
      incomingOfficerId: userFinanceHead.id,
      status: "SUBMITTED",
      summary:
        "Handover of UP OSA financial clearance templates, BIR/bank signatory transition checklist, and AY 2025-2026 opening reserve breakdown.",
      checklistJson: JSON.stringify([
        { label: "Reconcile AY 2024-2025 petty cash & official receipts", done: true },
        { label: "Upload OSA financial clearance packet", done: true },
        { label: "Update bank account signatories with incoming Finance Head", done: false },
        { label: "Verify opening balance in Master Budget Ledger", done: false },
      ]),
    },
  });

  // 9. Initial Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        actorId: userExec.id,
        action: "USER_OFFBOARDED",
        targetType: "User",
        targetId: userAlumni.id,
        details:
          "Offboarded Rafael Bautista (alumni.prev@up.edu.ph) following AY 2024-2025 Externals turnover completion.",
      },
      {
        actorId: userExternalsHead.id,
        action: "TURNOVER_ACKNOWLEDGED",
        targetType: "TurnoverRecord",
        targetId: deptExternals.id,
        details:
          "Jose Miguel Reyes acknowledged AY 2024-2025 Externals & Partnerships turnover packet.",
      },
      {
        actorId: userExternalsHead.id,
        action: "DOC_UPLOADED",
        targetType: "Document",
        targetId: partnerMaya.id,
        details:
          "Uploaded 'Maya Philippines — Signed Platinum MOA (2026)' with DEPARTMENT_ONLY access.",
      },
      {
        actorId: userExec.id,
        action: "DOC_UPLOADED",
        targetType: "Document",
        targetId: deptExec.id,
        details:
          "Uploaded 'Executive Board Closed-Door Minutes & Audit Review' with EXEC_ONLY access.",
      },
    ],
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
