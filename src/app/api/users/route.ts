import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canOffboardUsers } from "@/lib/rbac";

const createUserSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  studentNumber: z.string().min(4, "UP student number is required"),
  password: z.string().min(6, "Password must be at least 6 characters").default("sam-up-2026"),
  role: z.enum(["EXEC_ADMIN", "DEPT_HEAD", "OFFICER", "MEMBER"]).default("MEMBER"),
  departmentId: z.string().min(1, "Department is required"),
  termId: z.string().min(1, "Term is required"),
});

export async function GET() {
  try {
    await requireUser();

    const users = await prisma.user.findMany({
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
        createdAt: true,
        department: true,
        term: true,
      },
      orderBy: [{ status: "asc" }, { role: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireUser();
    if (!canOffboardUsers(actor)) {
      throw new ForbiddenError(
        "Only Executive Board Admins can onboard new member accounts."
      );
    }

    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "A member with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        studentNumber: data.studentNumber.trim(),
        passwordHash,
        role: data.role,
        status: "ACTIVE",
        departmentId: data.departmentId,
        termId: data.termId,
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
        createdAt: true,
        department: true,
        term: true,
      },
    });

    await logAudit({
      actorId: actor.id,
      action: "USER_ONBOARDED",
      targetType: "User",
      targetId: created.id,
      details: `Onboarded ${created.name} (${created.email}) as ${created.role} in ${created.department.name}.`,
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
