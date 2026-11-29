import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createInteractionSchema = z.object({
  termId: z.string().min(1, "Academic term is required"),
  projectId: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  stage: z.enum([
    "OUTREACH",
    "PROPOSAL_SENT",
    "NEGOTIATION",
    "MOA_SIGNED",
    "DELIVERABLES_COMPLETE",
  ]),
  amountPledged: z.coerce.number().int().min(0).default(0),
  deliverables: z.string().default(""),
  summary: z.string().min(4, "Interaction summary is required"),
  occurredAt: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id: partnerId } = await context.params;

    const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
    if (!partner) {
      return NextResponse.json({ error: "Partner not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = createInteractionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid interaction payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const interaction = await prisma.partnerInteraction.create({
      data: {
        partnerId,
        termId: data.termId,
        projectId: data.projectId || null,
        assigneeId: data.assigneeId || user.id,
        stage: data.stage,
        amountPledged: data.amountPledged,
        deliverables: data.deliverables.trim(),
        summary: data.summary.trim(),
        occurredAt: data.occurredAt ? new Date(data.occurredAt) : new Date(),
      },
      include: {
        term: true,
        project: { select: { id: true, title: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PARTNER_INTERACTION_LOGGED",
      targetType: "PartnerInteraction",
      targetId: interaction.id,
      details: `Logged ${interaction.stage} update for '${partner.name}' (PHP ${interaction.amountPledged.toLocaleString()}).`,
    });

    return NextResponse.json({ interaction }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
