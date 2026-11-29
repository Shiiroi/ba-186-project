import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageDepartment } from "@/lib/rbac";
import { deleteStoredFile } from "@/lib/storage";

export async function DELETE(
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

    const canDelete =
      doc.uploadedById === user.id || canManageDepartment(user, doc.departmentId);
    if (!canDelete) {
      throw new ForbiddenError(
        "Only the uploader, department head, or Executive Admin can remove this document."
      );
    }

    await deleteStoredFile(doc.storagePath);
    await prisma.document.delete({ where: { id } });

    await logAudit({
      actorId: user.id,
      action: "DOC_DELETED",
      targetType: "Document",
      targetId: id,
      details: `Removed document '${doc.title}' from ${doc.department.name}.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
