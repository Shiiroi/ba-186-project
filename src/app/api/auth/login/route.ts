import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { handleApiError, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().email("Valid UP email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { department: true, term: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!validPassword) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      await logAudit({
        actorId: user.id,
        action: "OFFBOARDED_LOGIN_BLOCKED",
        targetType: "User",
        targetId: user.id,
        details: `Blocked sign-in attempt by offboarded member ${user.email}.`,
      });
      return NextResponse.json(
        {
          error:
            "Access revoked: Your account has been offboarded from active membership. Contact the Executive Board if this is an error.",
        },
        { status: 403 }
      );
    }

    await setSessionCookie(user.id);
    await logAudit({
      actorId: user.id,
      action: "USER_LOGIN",
      targetType: "User",
      targetId: user.id,
      details: `${user.name} (${user.role}) signed in.`,
    });

    const { passwordHash: _passwordHash, ...safeUser } = user;
    void _passwordHash;

    return NextResponse.json({ user: safeUser });
  } catch (err) {
    return handleApiError(err);
  }
}
