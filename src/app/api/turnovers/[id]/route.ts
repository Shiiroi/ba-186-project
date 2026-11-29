import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageDepartment } from "@/lib/rbac";

const updateTurnoverSchema = z.object({
  status: z.enum(["DRAFT", "SUBMITTED", "ACKNOWLEDGED"]).optional(),
  summary: z.string().min(4).optional(),
  incomingOfficerId: z.string().optional().nullable(),
  checklist: z
    .array(
      z.object({
        label: z.string().min(1),
        done: z.boolean(),
      })
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateTurnoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid turnover update" },
        { status: 400 }
      );
    }

    const existing = await prisma.turnoverRecord.findUnique({
      where: { id },
      include: { department: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Turnover record not found" },
        { status: 404 }
      );
    }

    const isAuthorized =
      existing.outgoingOfficerId === user.id ||
      existing.incomingOfficerId === user.id ||
      canManageDepartment(user, existing.departmentId);

    if (!isAuthorized) {
      throw new ForbiddenError(
        "Only outgoing/incoming officers, department heads, or Executive Admins can update this turnover record."
      );
    }

    const data = parsed.data;
    const isAcknowledging =
      data.status === "ACKNOWLEDGED" && existing.status !== "ACKNOWLEDGED";

    const turnover = await prisma.turnoverRecord.update({
      where: { id },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.summary !== undefined ? { summary: data.summary.trim() } : {}),
        ...(data.incomingOfficerId !== undefined
          ? { incomingOfficerId: data.incomingOfficerId || null }
          : {}),
        ...(data.checklist !== undefined
          ? { checklistJson: JSON.stringify(data.checklist) }
          : {}),
        ...(isAcknowledging
          ? {
              acknowledgedAt: new Date(),
              incomingOfficerId:
                data.incomingOfficerId ?? existing.incomingOfficerId ?? user.id,
            }
          : {}),
      },
      include: {
        department: true,
        fromTerm: true,
        toTerm: true,
        outgoingOfficer: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
        incomingOfficer: {
          select: { id: true, name: true, email: true, role: true, status: true },
        },
      },
    });

    await logAudit({
      actorId: user.id,
      action: isAcknowledging ? "TURNOVER_ACKNOWLEDGED" : "TURNOVER_UPDATED",
      targetType: "TurnoverRecord",
      targetId: turnover.id,
      details: isAcknowledging
        ? `${user.name} acknowledged turnover packet for ${turnover.department.name}.`
        : `Updated turnover checklist/details for ${turnover.department.name}.`,
    });

    return NextResponse.json({ turnover });
  } catch (err) {
    return handleApiError(err);
  }
}
