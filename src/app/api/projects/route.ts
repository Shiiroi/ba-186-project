import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createProjectSchema = z.object({
  title: z.string().min(2, "Project title is required"),
  description: z.string().min(4, "Project description is required"),
  status: z
    .enum(["PLANNING", "IN_PROGRESS", "COMPLETED", "ARCHIVED"])
    .default("PLANNING"),
  eventDate: z.string().optional().nullable(),
  budgetAllocated: z.coerce.number().int().min(0).default(0),
  budgetSpent: z.coerce.number().int().min(0).default(0),
  departmentId: z.string().min(1, "Department is required"),
  termId: z.string().min(1, "Term is required"),
  leadId: z.string().optional(),
});

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "project"}-${Date.now().toString(36)}`;
}

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const departmentId = searchParams.get("departmentId")?.trim();
    const termId = searchParams.get("termId")?.trim();

    const projects = await prisma.project.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(termId ? { termId } : {}),
      },
      include: {
        department: true,
        term: true,
        lead: { select: { id: true, name: true, email: true, role: true } },
        tasks: { select: { id: true, status: true } },
        _count: { select: { documents: true, interactions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ projects });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid project payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const project = await prisma.project.create({
      data: {
        title: data.title.trim(),
        slug: slugify(data.title),
        description: data.description.trim(),
        status: data.status,
        eventDate: data.eventDate ? new Date(data.eventDate) : null,
        budgetAllocated: data.budgetAllocated,
        budgetSpent: data.budgetSpent,
        departmentId: data.departmentId,
        termId: data.termId,
        leadId: data.leadId || user.id,
      },
      include: {
        department: true,
        term: true,
        lead: { select: { id: true, name: true, email: true, role: true } },
        tasks: { select: { id: true, status: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PROJECT_CREATED",
      targetType: "Project",
      targetId: project.id,
      details: `Created project '${project.title}' with PHP ${project.budgetAllocated.toLocaleString()} budget.`,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
