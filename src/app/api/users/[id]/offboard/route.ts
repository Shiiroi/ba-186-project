import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canOffboardUsers } from "@/lib/rbac";

const offboardSchema = z.object({
  action: z.enum(["OFFBOARD", "REACTIVATE"]).default("OFFBOARD"),
  reason: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser();
    if (!canOffboardUsers(actor)) {
      throw new ForbiddenError(
        "Only Executive Board Admins can offboard or reactivate members."
      );
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = offboardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid offboard payload" },
        { status: 400 }
      );
    }

    if (id === actor.id && parsed.data.action === "OFFBOARD") {
      return NextResponse.json(
        { error: "You cannot offboard your own active Executive Admin account." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      include: { department: true },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isOffboarding = parsed.data.action === "OFFBOARD";
    const updated = await prisma.user.update({
      where: { id },
      data: {
        status: isOffboarding ? "OFFBOARDED" : "ACTIVE",
        offboardedAt: isOffboarding ? new Date() : null,
        offboardedById: isOffboarding ? actor.id : null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        studentNumber: true,
        role: true,
        status: true,
        departmentId: true,
        termId: true,
        offboardedAt: true,
        offboardedById: true,
        department: true,
        term: true,
      },
    });

    await logAudit({
      actorId: actor.id,
      action: isOffboarding ? "USER_OFFBOARDED" : "USER_REACTIVATED",
      targetType: "User",
      targetId: updated.id,
      details: isOffboarding
        ? `Revoked access for ${updated.name} (${updated.email}).${
            parsed.data.reason ? ` Reason: ${parsed.data.reason}` : ""
          }`
        : `Reactivated membership for ${updated.name} (${updated.email}).`,
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
