import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const checklistItemSchema = z.object({
  label: z.string().min(1),
  done: z.boolean().default(false),
});

const createTurnoverSchema = z.object({
  departmentId: z.string().min(1, "Department is required"),
  fromTermId: z.string().min(1, "Outgoing term is required"),
  toTermId: z.string().min(1, "Incoming term is required"),
  incomingOfficerId: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "SUBMITTED"]).default("SUBMITTED"),
  summary: z.string().min(4, "Turnover summary is required"),
  checklist: z.array(checklistItemSchema).default([]),
});

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId")?.trim();

    const turnovers = await prisma.turnoverRecord.findMany({
      where: departmentId ? { departmentId } : undefined,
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
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ turnovers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = createTurnoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid turnover payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const turnover = await prisma.turnoverRecord.create({
      data: {
        departmentId: data.departmentId,
        fromTermId: data.fromTermId,
        toTermId: data.toTermId,
        outgoingOfficerId: user.id,
        incomingOfficerId: data.incomingOfficerId || null,
        status: data.status,
        summary: data.summary.trim(),
        checklistJson: JSON.stringify(data.checklist),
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
      action: "TURNOVER_CREATED",
      targetType: "TurnoverRecord",
      targetId: turnover.id,
      details: `Created ${turnover.status} turnover packet for ${turnover.department.name} (${turnover.fromTerm.name} -> ${turnover.toTerm.name}).`,
    });

    return NextResponse.json({ turnover }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
