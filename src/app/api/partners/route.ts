import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createPartnerSchema = z.object({
  name: z.string().min(2, "Partner name is required"),
  industry: z.string().min(2, "Industry is required"),
  tier: z
    .enum(["PLATINUM", "GOLD", "SILVER", "BRONZE", "COMMUNITY"])
    .default("SILVER"),
  status: z
    .enum(["PROSPECT", "NEGOTIATING", "CONFIRMED", "PAST_PARTNER"])
    .default("PROSPECT"),
  contactName: z.string().min(2, "Contact person name is required"),
  contactEmail: z.string().email("Valid contact email is required"),
  contactRole: z.string().default("Partnerships Manager"),
  notes: z.string().default(""),
});

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();
    const status = searchParams.get("status")?.trim();
    const tier = searchParams.get("tier")?.trim();

    const partners = await prisma.partner.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(tier ? { tier } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query } },
                { industry: { contains: query } },
                { contactName: { contains: query } },
                { notes: { contains: query } },
              ],
            }
          : {}),
      },
      include: {
        interactions: {
          include: {
            term: true,
            assignee: { select: { id: true, name: true } },
            project: { select: { id: true, title: true } },
          },
          orderBy: { occurredAt: "desc" },
        },
        _count: { select: { documents: true, interactions: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ partners });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createPartnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid partner payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const partner = await prisma.partner.create({
      data: {
        name: data.name.trim(),
        industry: data.industry.trim(),
        tier: data.tier,
        status: data.status,
        contactName: data.contactName.trim(),
        contactEmail: data.contactEmail.trim(),
        contactRole: data.contactRole.trim(),
        notes: data.notes.trim(),
      },
      include: {
        interactions: true,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PARTNER_CREATED",
      targetType: "Partner",
      targetId: partner.id,
      details: `Added corporate partner '${partner.name}' (${partner.tier}, ${partner.status}).`,
    });

    return NextResponse.json({ partner }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
