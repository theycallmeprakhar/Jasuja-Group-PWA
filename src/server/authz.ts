import { and, eq } from 'drizzle-orm';
import { db } from './db/index.js';
import { memberships, propertyAssignments } from './db/schema.js';

export type AppRole = 'builder' | 'manager' | 'tenant' | 'staff';

export type Actor = {
  userId: string;
  organizationId: string;
  role: AppRole;
};

export class AuthorizationError extends Error {
  status = 403;
}

export async function getActor(userId: string, organizationId?: string): Promise<Actor> {
  const rows = await db
    .select({
      userId: memberships.userId,
      organizationId: memberships.organizationId,
      role: memberships.role,
    })
    .from(memberships)
    .where(
      organizationId
        ? and(eq(memberships.userId, userId), eq(memberships.organizationId, organizationId))
        : eq(memberships.userId, userId),
    )
    .limit(1);

  const actor = rows[0];
  if (!actor || !['builder', 'manager', 'tenant', 'staff'].includes(actor.role)) {
    throw new AuthorizationError('No active organization membership');
  }
  return actor as Actor;
}

export function requireRole(actor: Actor, roles: AppRole[]) {
  if (!roles.includes(actor.role)) {
    throw new AuthorizationError('This action is not allowed for your role');
  }
}

export async function requirePropertyAccess(actor: Actor, propertyId: string) {
  if (actor.role === 'builder') return;

  const assigned = await db
    .select({ propertyId: propertyAssignments.propertyId })
    .from(propertyAssignments)
    .where(
      and(
        eq(propertyAssignments.userId, actor.userId),
        eq(propertyAssignments.propertyId, propertyId),
      ),
    )
    .limit(1);

  if (!assigned[0]) throw new AuthorizationError('Property is outside your assigned scope');
}

