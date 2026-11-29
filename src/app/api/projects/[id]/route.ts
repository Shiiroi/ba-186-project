import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageDepartment, documentVisibilityWhere } from "@/lib/rbac";

const updateProjectSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().min(2).optional(),
  status: z.enum(["PLANNING", "IN_PROGRESS", "COMPLETED", "ARCHIVED"]).optional(),
  eventDate: z.string().optional().nullable(),
  budgetAllocated: z.coerce.number().int().min(0).optional(),
  budgetSpent: z.coerce.number().int().min(0).optional(),
  leadId: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        department: true,
        term: true,
        lead: { select: { id: true, name: true, email: true, role: true } },
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
          orderBy: [{ status: "asc" }, { createdAt: "asc" }],
        },
        interactions: {
          include: {
            partner: true,
            term: true,
            assignee: { select: { id: true, name: true } },
          },
          orderBy: { occurredAt: "desc" },
        },
        documents: {
          where: documentVisibilityWhere(user),
          include: {
            department: true,
            uploadedBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid project update" },
        { status: 400 }
      );
    }

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const data = parsed.data;
    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.description !== undefined
          ? { description: data.description.trim() }
          : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.eventDate !== undefined
          ? { eventDate: data.eventDate ? new Date(data.eventDate) : null }
          : {}),
        ...(data.budgetAllocated !== undefined
          ? { budgetAllocated: data.budgetAllocated }
          : {}),
        ...(data.budgetSpent !== undefined ? { budgetSpent: data.budgetSpent } : {}),
        ...(data.leadId !== undefined ? { leadId: data.leadId } : {}),
      },
      include: {
        department: true,
        term: true,
        lead: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PROJECT_UPDATED",
      targetType: "Project",
      targetId: project.id,
      details: `Updated project '${project.title}' (status: ${project.status}, spent: PHP ${project.budgetSpent.toLocaleString()}).`,
    });

    return NextResponse.json({ project });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (!canManageDepartment(user, existing.departmentId) && existing.leadId !== user.id) {
      throw new ForbiddenError(
        "Only Executive Admins, the department head, or the project lead can delete this project."
      );
    }

    await prisma.project.delete({ where: { id } });
    await logAudit({
      actorId: user.id,
      action: "PROJECT_DELETED",
      targetType: "Project",
      targetId: id,
      details: `Deleted project '${existing.title}'.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
