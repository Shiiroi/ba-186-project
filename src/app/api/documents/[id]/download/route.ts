import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canAccessDocument } from "@/lib/rbac";
import { readStoredFile } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const doc = await prisma.document.findUnique({
      where: { id },
      include: { department: true },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    if (!canAccessDocument(user, doc)) {
      await logAudit({
        actorId: user.id,
        action: "DOC_ACCESS_DENIED",
        targetType: "Document",
        targetId: doc.id,
        details: `Blocked ${user.email} (${user.role}) from downloading '${doc.title}' (${doc.accessLevel}, ${doc.department.name}).`,
      });
      return NextResponse.json(
        {
          error: `Access denied: '${doc.title}' requires ${doc.accessLevel} clearance in ${doc.department.name}.`,
        },
        { status: 403 }
      );
    }

    const fileBuffer = await readStoredFile(doc.storagePath);

    await logAudit({
      actorId: user.id,
      action: "DOC_DOWNLOADED",
      targetType: "Document",
      targetId: doc.id,
      details: `${user.name} downloaded '${doc.title}'.`,
    });

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${doc.fileName}"`,
        "Content-Length": String(fileBuffer.byteLength),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
