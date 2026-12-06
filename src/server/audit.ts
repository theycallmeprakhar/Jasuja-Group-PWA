import { db } from './db';
import { auditLogs } from './db/schema';
import type { Actor } from './authz';

export async function writeAudit(input: {
  actor: Actor;
  action: string;
  entityType: string;
  entityId?: string;
  requestId: string;
  ipAddress?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}) {
  await db.insert(auditLogs).values({
    organizationId: input.actor.organizationId,
    actorUserId: input.actor.userId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    requestId: input.requestId,
    ipAddress: input.ipAddress,
    before: input.before,
    after: input.after,
  });
}

