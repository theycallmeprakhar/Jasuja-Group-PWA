import { and, eq, sql } from 'drizzle-orm';
import { db } from './db/index.js';
import { memberships, occupancies, propertyAssignments, users } from './db/schema.js';

export type AppRole = 'builder' | 'manager' | 'tenant' | 'staff';

export const SUPER_ADMIN_EMAIL = 'simgaoptimaind@gmail.com';

export function isSuperAdminEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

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

  let actor: { userId: string; organizationId: string; role: AppRole } | undefined = rows[0];
  const [userRow] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (actor && actor.role !== 'builder' && isSuperAdminEmail(userRow?.email)) {
    await db
      .update(memberships)
      .set({ role: 'builder', status: 'active', updatedAt: new Date() })
      .where(and(eq(memberships.organizationId, actor.organizationId), eq(memberships.userId, userId)));
    actor = { ...actor, role: 'builder' };
  }

  if (!actor) {
    actor = await claimPendingOccupancyMembership(userId, userRow?.email, organizationId);
  }
  if (!actor || !['builder', 'manager', 'tenant', 'staff'].includes(actor.role)) {
    throw new AuthorizationError('No active organization membership');
  }
  return actor as Actor;
}

/**
 * Links a newly registered tenant/shopkeeper account to any pre-created occupancy
 * matching their email address and activates their tenant organization membership.
 */
async function claimPendingOccupancyMembership(
  userId: string,
  userEmail?: string | null,
  organizationId?: string,
) {
  const normalizedEmail = userEmail?.trim().toLowerCase();
  if (!normalizedEmail || isSuperAdminEmail(normalizedEmail)) return undefined;

  const [matchedOccupancy] = await db
    .select({
      organizationId: occupancies.organizationId,
      contactNumber: occupancies.contactNumber,
    })
    .from(occupancies)
    .where(
      organizationId
        ? and(eq(occupancies.organizationId, organizationId), sql`lower(${occupancies.email}) = ${normalizedEmail}`)
        : sql`lower(${occupancies.email}) = ${normalizedEmail}`,
    )
    .limit(1);

  if (!matchedOccupancy) return undefined;

  await db
    .update(occupancies)
    .set({ userId, updatedAt: new Date() })
    .where(
      and(
        eq(occupancies.organizationId, matchedOccupancy.organizationId),
        sql`lower(${occupancies.email}) = ${normalizedEmail}`,
      ),
    );

  await db
    .insert(memberships)
    .values({
      organizationId: matchedOccupancy.organizationId,
      userId,
      role: 'tenant',
      contactNumber: matchedOccupancy.contactNumber,
      status: 'active',
    })
    .onConflictDoNothing({
      target: [memberships.organizationId, memberships.userId],
    });

  return {
    userId,
    organizationId: matchedOccupancy.organizationId,
    role: 'tenant' as const,
  };
}

export function requireRole(actor: Actor, roles: AppRole[]) {
  if (!roles.includes(actor.role)) {
    throw new AuthorizationError('This action is not allowed for your role');
  }
}

export async function requirePropertyAccess(actor: Actor, propertyId: string) {
  if (actor.role === 'builder') return;

  if (actor.role === 'tenant') {
    const occupied = await db
      .select({ propertyId: occupancies.propertyId })
      .from(occupancies)
      .where(
        and(
          eq(occupancies.userId, actor.userId),
          eq(occupancies.propertyId, propertyId),
        ),
      )
      .limit(1);

    if (!occupied[0]) throw new AuthorizationError('Property is outside your assigned scope');
    return;
  }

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
