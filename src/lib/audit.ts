import { prisma } from "@/lib/prisma";

interface AuditInput {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}

export async function logAudit(input: AuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details,
    },
  });
}
