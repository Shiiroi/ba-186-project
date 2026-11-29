import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { documentVisibilityWhere } from "@/lib/rbac";

const updatePartnerSchema = z.object({
  name: z.string().min(2).optional(),
  industry: z.string().min(2).optional(),
  tier: z.enum(["PLATINUM", "GOLD", "SILVER", "BRONZE", "COMMUNITY"]).optional(),
  status: z
    .enum(["PROSPECT", "NEGOTIATING", "CONFIRMED", "PAST_PARTNER"])
    .optional(),
  contactName: z.string().min(2).optional(),
  contactEmail: z.string().email().optional(),
  contactRole: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const partner = await prisma.partner.findUnique({
      where: { id },
      include: {
        interactions: {
          include: {
            term: true,
            project: { select: { id: true, title: true } },
            assignee: {
              select: { id: true, name: true, email: true, role: true, status: true },
            },
          },
          orderBy: { occurredAt: "desc" },
        },
        documents: {
          where: documentVisibilityWhere(user),
          include: {
            department: true,
            term: true,
            uploadedBy: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!partner) {
      return NextResponse.json({ error: "Partner not found" }, { status: 404 });
    }

    return NextResponse.json({ partner });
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
    const parsed = updatePartnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid partner update" },
        { status: 400 }
      );
    }

    const existing = await prisma.partner.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Partner not found" }, { status: 404 });
    }

    const data = parsed.data;
    const partner = await prisma.partner.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.industry !== undefined ? { industry: data.industry.trim() } : {}),
        ...(data.tier !== undefined ? { tier: data.tier } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.contactName !== undefined
          ? { contactName: data.contactName.trim() }
          : {}),
        ...(data.contactEmail !== undefined
          ? { contactEmail: data.contactEmail.trim() }
          : {}),
        ...(data.contactRole !== undefined
          ? { contactRole: data.contactRole.trim() }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes.trim() } : {}),
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PARTNER_UPDATED",
      targetType: "Partner",
      targetId: partner.id,
      details: `Updated partner '${partner.name}' (${partner.tier}, ${partner.status}).`,
    });

    return NextResponse.json({ partner });
  } catch (err) {
    return handleApiError(err);
  }
}
