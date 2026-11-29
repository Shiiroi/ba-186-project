import { NextResponse } from "next/server";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireUser();

    const [departments, terms, activeUsers, projects, partners] = await Promise.all([
      prisma.department.findMany({ orderBy: { name: "asc" } }),
      prisma.term.findMany({ orderBy: { startDate: "desc" } }),
      prisma.user.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          departmentId: true,
          department: { select: { name: true, slug: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        select: { id: true, title: true, slug: true, termId: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.partner.findMany({
        select: { id: true, name: true, tier: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      departments,
      terms,
      activeUsers,
      projects,
      partners,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
