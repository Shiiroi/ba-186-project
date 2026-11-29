import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canOffboardUsers } from "@/lib/rbac";

const batchOffboardSchema = z.object({
  termId: z.string().min(1, "Academic term is required"),
});

export async function POST(request: Request) {
  try {
    const actor = await requireUser();
    if (!canOffboardUsers(actor)) {
      throw new ForbiddenError(
        "Only Executive Board Admins can perform batch term offboarding."
      );
    }

    const body = await request.json();
    const parsed = batchOffboardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid batch offboard request" },
        { status: 400 }
      );
    }

    const term = await prisma.term.findUnique({
      where: { id: parsed.data.termId },
    });
    if (!term) {
      return NextResponse.json({ error: "Term not found" }, { status: 404 });
    }
    if (term.isCurrent) {
      return NextResponse.json(
        {
          error:
            "Cannot batch-offboard the current active academic term. Select a past term instead.",
        },
        { status: 400 }
      );
    }

    const result = await prisma.user.updateMany({
      where: {
        termId: term.id,
        status: "ACTIVE",
        id: { not: actor.id },
      },
      data: {
        status: "OFFBOARDED",
        offboardedAt: new Date(),
        offboardedById: actor.id,
      },
    });

    await logAudit({
      actorId: actor.id,
      action: "BATCH_TERM_OFFBOARD",
      targetType: "Term",
      targetId: term.id,
      details: `Batch offboarded ${result.count} member(s) from ${term.name}.`,
    });

    return NextResponse.json({
      offboardedCount: result.count,
      termName: term.name,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
