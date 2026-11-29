import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { ForbiddenError, handleApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { documentVisibilityWhere } from "@/lib/rbac";
import { saveUploadedFile } from "@/lib/storage";

const uploadMetaSchema = z.object({
  title: z.string().min(2, "Document title is required"),
  description: z.string().default(""),
  category: z
    .enum([
      "MOA",
      "BUDGET",
      "EVENT_PLAN",
      "MINUTES",
      "BRAND_ASSET",
      "TURNOVER_PACKET",
      "OTHER",
    ])
    .default("OTHER"),
  accessLevel: z
    .enum(["ORG_WIDE", "DEPARTMENT_ONLY", "EXEC_ONLY"])
    .default("DEPARTMENT_ONLY"),
  departmentId: z.string().min(1, "Department is required"),
  termId: z.string().min(1, "Term is required"),
  projectId: z.string().optional().nullable(),
  partnerId: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId")?.trim();
    const termId = searchParams.get("termId")?.trim();
    const category = searchParams.get("category")?.trim();
    const query = searchParams.get("q")?.trim();

    const documents = await prisma.document.findMany({
      where: {
        AND: [
          documentVisibilityWhere(user),
          departmentId ? { departmentId } : {},
          termId ? { termId } : {},
          category ? { category } : {},
          query
            ? {
                OR: [
                  { title: { contains: query } },
                  { description: { contains: query } },
                  { fileName: { contains: query } },
                ],
              }
            : {},
        ],
      },
      include: {
        department: true,
        term: true,
        project: { select: { id: true, title: true } },
        partner: { select: { id: true, name: true } },
        uploadedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ documents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const formData = await request.formData();

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "A file upload is required." },
        { status: 400 }
      );
    }

    const parsed = uploadMetaSchema.safeParse({
      title: formData.get("title"),
      description: formData.get("description") ?? "",
      category: formData.get("category") ?? "OTHER",
      accessLevel: formData.get("accessLevel") ?? "DEPARTMENT_ONLY",
      departmentId: formData.get("departmentId"),
      termId: formData.get("termId"),
      projectId: formData.get("projectId") || null,
      partnerId: formData.get("partnerId") || null,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid document metadata" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.accessLevel === "EXEC_ONLY" && user.role !== "EXEC_ADMIN") {
      throw new ForbiddenError(
        "Only Executive Board Admins can upload EXEC_ONLY confidential files."
      );
    }

    if (
      data.accessLevel === "DEPARTMENT_ONLY" &&
      user.role !== "EXEC_ADMIN" &&
      user.departmentId !== data.departmentId
    ) {
      throw new ForbiddenError(
        "You can only upload DEPARTMENT_ONLY files to your own department repository."
      );
    }

    const stored = await saveUploadedFile(file);

    const document = await prisma.document.create({
      data: {
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category,
        fileName: stored.fileName,
        mimeType: stored.mimeType,
        fileSize: stored.fileSize,
        storagePath: stored.storagePath,
        accessLevel: data.accessLevel,
        departmentId: data.departmentId,
        termId: data.termId,
        projectId: data.projectId || null,
        partnerId: data.partnerId || null,
        uploadedById: user.id,
      },
      include: {
        department: true,
        term: true,
        project: { select: { id: true, title: true } },
        partner: { select: { id: true, name: true } },
        uploadedBy: { select: { id: true, name: true, role: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "DOC_UPLOADED",
      targetType: "Document",
      targetId: document.id,
      details: `Uploaded '${document.title}' (${document.accessLevel}) to ${document.department.name}.`,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
