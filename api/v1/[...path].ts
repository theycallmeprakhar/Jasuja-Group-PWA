import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { fromNodeHeaders } from 'better-auth/node';
import { z } from 'zod';
import { auth } from '../../src/server/auth.js';
import { writeAudit } from '../../src/server/audit.js';
import { AuthorizationError, getActor, isSuperAdminEmail, requirePropertyAccess, requireRole } from '../../src/server/authz.js';
import { db } from '../../src/server/db/index.js';
import {
  floors,
  landAssets,
  ledgerEntries,
  leases,
  memberships,
  notificationEvents,
  occupancies,
  paymentSubmissions,
  properties,
  propertyAssignments,
  serviceRecords,
  ticketMessages,
  tickets,
  units,
  users,
} from '../../src/server/db/schema.js';

type Json = Record<string, unknown> | unknown[];

const propertyInput = z.object({
  name: z.string().trim().min(2).max(120),
  propertyType: z.enum(['residential', 'commercial', 'mixed-use']),
  address: z.string().trim().min(5).max(500),
  landSizeSqFt: z.number().int().nonnegative(),
  totalSizeSqFt: z.number().int().positive(),
  parkingAreaSqFt: z.number().int().nonnegative().default(0),
  twoWheelerParkingSpaces: z.number().int().nonnegative().default(0),
  fourWheelerParkingSpaces: z.number().int().nonnegative().default(0),
  style: z.enum(['slab', 'podium_tower', 'stepped']).default('slab'),
  imageKey: z.string().max(4_000_000).nullable().optional(),
  linkedLandId: z.string().uuid().nullable().optional(),
  assignedManagerId: z.string().nullable().optional(),
  aboutProject: z.string().max(4000).optional(),
  amenities: z.array(z.string().max(80)).max(50).optional(),
  googleMapsUrl: z.string().max(1000).optional(),
});

const ticketInput = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().nullable().optional(),
  category: z.string().trim().min(2).max(80),
  subject: z.string().trim().min(3).max(240),
  priority: z.enum(['normal', 'urgent']).default('normal'),
  message: z.string().trim().min(2).max(5000),
});

const floorInput = z.object({
  propertyId: z.string().uuid(),
  floorNumber: z.number().int().nonnegative(),
  floorName: z.string().trim().min(1).max(80),
  floorSizeSqFt: z.number().int().positive(),
});

const unitInput = z.object({
  propertyId: z.string().uuid(),
  floorId: z.string().uuid(),
  unitType: z.enum(['flat', 'shop']),
  unitNumber: z.string().trim().min(1).max(40),
  carpetAreaSqFt: z.number().int().positive(),
  builtUpAreaSqFt: z.number().int().positive(),
  balconyAreaSqFt: z.number().int().nonnegative().default(0),
  occupancyStatus: z.enum(['vacant', 'occupied', 'notice']).default('vacant'),
});

const landInput = z.object({
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(300),
  surveyOrPlotNumber: z.string().trim().min(1).max(100),
  totalAreaSqFt: z.number().int().positive(),
  linkedPropertyId: z.string().uuid().nullable().optional(),
});

const serviceInput = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().nullable().optional(),
  module: z.enum(['rent-agreement', 'income', 'cleaning', 'security', 'parking', 'property-tax', 'visitor-parking', 'electricity', 'service-request']),
  status: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(240),
  amountPaise: z.number().int().nonnegative().nullable().optional(),
  effectiveAt: z.coerce.date(),
  data: z.record(z.string(), z.unknown()).default({}),
});

const managerInput = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().email(),
  contactNumber: z.string().trim().max(30).default(''),
  propertyIds: z.array(z.string().uuid()).default([]),
  password: z.string().min(8).max(128).optional(),
});

const occupancyInput = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid(),
  occupantType: z.enum(['tenant', 'shopkeeper']),
  displayName: z.string().trim().min(2).max(120),
  email: z.string().email(),
  contactNumber: z.string().trim().min(5).max(30),
  monthlyRentPaise: z.number().int().nonnegative(),
  securityDepositPaise: z.number().int().nonnegative(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
});

const paymentInput = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().nullable().optional(),
  billType: z.enum(['electricity', 'property-tax', 'rent']),
  amountPaise: z.number().int().positive(),
  paymentMode: z.enum(['UPI', 'NEFT / IMPS', 'Bank Transfer', 'Cheque']),
  transactionId: z.string().trim().min(3).max(120),
  proofDocumentId: z.string().uuid().nullable().optional(),
});
const ticketMessageInput = z.object({ body: z.string().trim().min(1).max(5000) });
const ticketStatusInput = z.object({ status: z.enum(['open', 'in_progress', 'replied', 'resolved', 'closed']) });
const paymentRejectInput = z.object({ rejectionReason: z.string().trim().min(2).max(1000) });

function send(response: ServerResponse, status: number, body: Json) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1_000_000) throw new Error('Request body is too large');
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown;
}

function pathSegments(request: IncomingMessage) {
  const pathname = new URL(request.url ?? '/', 'http://internal').pathname;
  return pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
}

async function authenticatedActor(request: IncomingMessage) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  if (!session?.user) throw Object.assign(new Error('Authentication required'), { status: 401 });
  const requestedOrganization = request.headers['x-organization-id'];
  return getActor(
    session.user.id,
    typeof requestedOrganization === 'string' ? requestedOrganization : undefined,
  );
}

async function visiblePropertyIds(actor: Awaited<ReturnType<typeof authenticatedActor>>) {
  if (actor.role === 'builder') {
    const rows = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.organizationId, actor.organizationId));
    return rows.map((row) => row.id);
  }
  if (actor.role === 'tenant') {
    const rows = await db
      .select({ id: occupancies.propertyId })
      .from(occupancies)
      .where(eq(occupancies.userId, actor.userId));
    return [...new Set(rows.map((row) => row.id))];
  }
  const rows = await db
    .select({ id: propertyAssignments.propertyId })
    .from(propertyAssignments)
    .where(eq(propertyAssignments.userId, actor.userId));
  return rows.map((row) => row.id);
}

async function pendingUsersForOrg(actor: Awaited<ReturnType<typeof authenticatedActor>>) {
  if (actor.role !== 'builder' && actor.role !== 'manager') return [];
  const [allUsers, orgMembers] = await Promise.all([
    db.select({
      userId: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
    }).from(users),
    db.select({ userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.organizationId, actor.organizationId)),
  ]);
  const memberIds = new Set(orgMembers.map((member) => member.userId));
  return allUsers
    .filter((user) => !memberIds.has(user.userId) && !isSuperAdminEmail(user.email))
    .map((user) => ({
      userId: user.userId,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    }));
}

async function ensureMonthlyRentReminders(organizationId: string, force = false) {
  const now = new Date();
  const monthKey = now.toISOString().slice(0, 7);
  const year = now.getUTCFullYear();
  const monthIdx = now.getUTCMonth();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(now);
  const currentDay = Number(
    new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'Asia/Kolkata' }).format(now),
  );

  const [orgOccupancies, orgLeases, orgPayments] = await Promise.all([
    db.select().from(occupancies).where(eq(occupancies.organizationId, organizationId)),
    db.select().from(leases),
    db.select().from(paymentSubmissions).where(eq(paymentSubmissions.organizationId, organizationId)),
  ]);

  let createdCount = 0;
  for (const occupancy of orgOccupancies) {
    if (!occupancy.userId || isSuperAdminEmail(occupancy.email)) continue;
    const lease = orgLeases.find((item) => item.occupancyId === occupancy.id);
    if (!lease || lease.monthlyRentPaise <= 0) continue;
    if (lease.endsAt && new Date(lease.endsAt) < now) continue;

    const alreadySubmitted = orgPayments.some(
      (payment) =>
        payment.billType === 'rent' &&
        payment.unitId === occupancy.unitId &&
        payment.status !== 'rejected' &&
        payment.submittedAt.toISOString().slice(0, 7) === monthKey,
    );
    if (alreadySubmitted) continue;

    const startDay = lease.startsAt ? new Date(lease.startsAt).getUTCDate() : 5;
    const dueDay = Math.min(Math.max(startDay, 1), 28);
    if (!force && currentDay < dueDay - 3) continue;

    const dueDate = new Date(Date.UTC(year, monthIdx, dueDay)).toISOString().slice(0, 10);
    const idempotencyKey = `rent-reminder:${occupancy.id}:${monthKey}`;
    const inserted = await db
      .insert(notificationEvents)
      .values({
        organizationId,
        recipientUserId: occupancy.userId,
        channel: 'in_app',
        template: 'rent_due_reminder',
        payload: {
          occupancyId: occupancy.id,
          propertyId: occupancy.propertyId,
          unitId: occupancy.unitId,
          monthKey,
          monthLabel,
          amountPaise: lease.monthlyRentPaise,
          dueDate,
          occupantName: occupancy.displayName,
        },
        status: 'pending',
        idempotencyKey,
        scheduledAt: now,
        sentAt: now,
      })
      .onConflictDoNothing({
        target: [notificationEvents.organizationId, notificationEvents.idempotencyKey],
      })
      .returning({ id: notificationEvents.id });

    if (inserted.length > 0) createdCount += 1;
  }

  return createdCount;
}

async function portfolio(actor: Awaited<ReturnType<typeof authenticatedActor>>) {
  await ensureMonthlyRentReminders(actor.organizationId).catch((err) => {
    console.error('rent_reminder_check_error', err);
  });
  const [propertyIds, pendingUsers, orgNotifications] = await Promise.all([
    visiblePropertyIds(actor),
    pendingUsersForOrg(actor),
    db.select().from(notificationEvents).where(eq(notificationEvents.organizationId, actor.organizationId)),
  ]);
  const visibleNotifications = actor.role === 'tenant'
    ? orgNotifications.filter((item) => item.recipientUserId === actor.userId)
    : orgNotifications;
  if (propertyIds.length === 0) {
    const landRows = actor.role === 'builder'
      ? await db.select().from(landAssets).where(eq(landAssets.organizationId, actor.organizationId))
      : [];
    const memberRows = await db.select({
      userId: memberships.userId, role: memberships.role, contactNumber: memberships.contactNumber,
      department: memberships.department, name: users.name, email: users.email,
    }).from(memberships).innerJoin(users, eq(users.id, memberships.userId)).where(eq(memberships.organizationId, actor.organizationId));
    return { actor, properties: [], landAssets: landRows, floors: [], units: [], services: [], payments: [], tickets: [], ticketMessages: [], members: memberRows, pendingUsers, notifications: visibleNotifications, assignments: [], occupancies: [], leases: [] };
  }

  const [propertyRows, landRows, floorRows, unitRows, serviceRows, paymentRows, ticketRows, memberRows, assignmentRows, occupancyRows] = await Promise.all([
    db.select().from(properties).where(inArray(properties.id, propertyIds)),
    actor.role === 'builder'
      ? db.select().from(landAssets).where(eq(landAssets.organizationId, actor.organizationId))
      : Promise.resolve([]),
    db.select().from(floors).where(inArray(floors.propertyId, propertyIds)),
    db.select().from(units).where(inArray(units.propertyId, propertyIds)),
    db.select().from(serviceRecords).where(inArray(serviceRecords.propertyId, propertyIds)),
    db.select().from(paymentSubmissions).where(inArray(paymentSubmissions.propertyId, propertyIds)),
    db.select().from(tickets).where(inArray(tickets.propertyId, propertyIds)),
    db.select({
      userId: memberships.userId, role: memberships.role, contactNumber: memberships.contactNumber,
      department: memberships.department, name: users.name, email: users.email,
    }).from(memberships).innerJoin(users, eq(users.id, memberships.userId)).where(eq(memberships.organizationId, actor.organizationId)),
    db.select().from(propertyAssignments).where(inArray(propertyAssignments.propertyId, propertyIds)),
    db.select().from(occupancies).where(inArray(occupancies.propertyId, propertyIds)),
  ]);
  const builderUserIds = new Set(
    memberRows.filter((member) => member.role === 'builder').map((member) => member.userId),
  );
  const filteredOccupancies = occupancyRows.filter(
    (occupancy) => !isSuperAdminEmail(occupancy.email) && (!occupancy.userId || !builderUserIds.has(occupancy.userId)),
  );
  const messageRows = ticketRows.length
    ? await db.select().from(ticketMessages).where(inArray(ticketMessages.ticketId, ticketRows.map((ticket) => ticket.id)))
    : [];
  const leaseRows = filteredOccupancies.length
    ? await db.select().from(leases).where(inArray(leases.occupancyId, filteredOccupancies.map((item) => item.id)))
    : [];
  return { actor, properties: propertyRows, landAssets: landRows, floors: floorRows, units: unitRows, services: serviceRows, payments: paymentRows, tickets: ticketRows, ticketMessages: messageRows, members: memberRows, pendingUsers, notifications: visibleNotifications, assignments: assignmentRows, occupancies: filteredOccupancies, leases: leaseRows };
}

async function route(request: IncomingMessage, response: ServerResponse) {
  const actor = await authenticatedActor(request);
  const [resource, id, action] = pathSegments(request);
  const method = request.method ?? 'GET';
  const requestId = String(request.headers['x-request-id'] ?? randomUUID());
  const ipAddress = String(request.headers['x-forwarded-for'] ?? request.socket.remoteAddress ?? '');

  if (method === 'GET' && resource === 'portfolio') {
    return send(response, 200, await portfolio(actor));
  }

  if (method === 'GET' && resource === 'buildings' && id && action === 'scene') {
    await requirePropertyAccess(actor, id);
    const [building, floorRows, unitRows] = await Promise.all([
      db.select().from(properties).where(and(eq(properties.id, id), eq(properties.organizationId, actor.organizationId))).limit(1),
      db.select().from(floors).where(eq(floors.propertyId, id)),
      db.select().from(units).where(eq(units.propertyId, id)),
    ]);
    if (!building[0]) return send(response, 404, { error: 'Property not found' });
    return send(response, 200, {
      buildingId: building[0].id,
      buildingName: building[0].name,
      style: building[0].style,
      floors: floorRows.map((floor) => ({
        floorId: floor.id,
        order: floor.floorNumber,
        floorLabel: floor.floorName,
        units: unitRows
          .filter((unit) => unit.floorId === floor.id)
          .map((unit) => ({
            unitId: unit.id,
            label: unit.unitNumber,
            meshKey: `unit-${unit.id}`,
            occupancy: unit.occupancyStatus,
            alertBadges: [],
          })),
      })),
    });
  }

  if (method === 'POST' && resource === 'properties' && !id) {
    requireRole(actor, ['builder']);
    const { linkedLandId, assignedManagerId, aboutProject, amenities, googleMapsUrl, ...propertyValues } = propertyInput.parse(await readJson(request));
    const [created] = await db.insert(properties).values({ ...propertyValues, organizationId: actor.organizationId }).returning();
    if (linkedLandId) {
      await db.update(landAssets).set({ linkedPropertyId: created.id, updatedAt: new Date() }).where(and(
        eq(landAssets.id, linkedLandId), eq(landAssets.organizationId, actor.organizationId),
      ));
    }
    if (assignedManagerId) {
      await db.insert(propertyAssignments).values({ userId: assignedManagerId, propertyId: created.id }).onConflictDoNothing();
    }
    if (aboutProject || (amenities && amenities.length > 0) || googleMapsUrl) {
      await db.insert(serviceRecords).values({
        organizationId: actor.organizationId,
        propertyId: created.id,
        module: 'property-profile',
        status: 'active',
        title: `${created.name} Profile`,
        effectiveAt: new Date(),
        data: { aboutProject: aboutProject ?? '', amenities: amenities ?? [], googleMapsUrl: googleMapsUrl ?? '' },
      });
    }
    await writeAudit({ actor, action: 'property.create', entityType: 'property', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'PATCH' && resource === 'properties' && id) {
    requireRole(actor, ['builder']);
    const { linkedLandId, assignedManagerId, aboutProject, amenities, googleMapsUrl, ...propertyValues } = propertyInput.parse(await readJson(request));
    const [updated] = await db.update(properties).set({ ...propertyValues, updatedAt: new Date() }).where(and(
      eq(properties.id, id), eq(properties.organizationId, actor.organizationId),
    )).returning();
    if (!updated) return send(response, 404, { error: 'Property not found' });
    if (linkedLandId !== undefined) {
      await db.update(landAssets).set({ linkedPropertyId: null, updatedAt: new Date() }).where(and(
        eq(landAssets.linkedPropertyId, id), eq(landAssets.organizationId, actor.organizationId),
      ));
      if (linkedLandId) {
        await db.update(landAssets).set({ linkedPropertyId: id, updatedAt: new Date() }).where(and(
          eq(landAssets.id, linkedLandId), eq(landAssets.organizationId, actor.organizationId),
        ));
      }
    }
    if (assignedManagerId !== undefined) {
      await db.delete(propertyAssignments).where(eq(propertyAssignments.propertyId, id));
      if (assignedManagerId) {
        await db.insert(propertyAssignments).values({ userId: assignedManagerId, propertyId: id }).onConflictDoNothing();
      }
    }
    if (aboutProject !== undefined || amenities !== undefined || googleMapsUrl !== undefined) {
      await db.delete(serviceRecords).where(and(
        eq(serviceRecords.propertyId, id), eq(serviceRecords.module, 'property-profile'),
      ));
      if (aboutProject || (amenities && amenities.length > 0) || googleMapsUrl) {
        await db.insert(serviceRecords).values({
          organizationId: actor.organizationId,
          propertyId: id,
          module: 'property-profile',
          status: 'active',
          title: `${updated.name} Profile`,
          effectiveAt: new Date(),
          data: { aboutProject: aboutProject ?? '', amenities: amenities ?? [], googleMapsUrl: googleMapsUrl ?? '' },
        });
      }
    }
    await writeAudit({ actor, action: 'property.update', entityType: 'property', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'DELETE' && resource === 'properties' && id) {
    requireRole(actor, ['builder']);
    const [deleted] = await db.delete(properties).where(and(
      eq(properties.id, id), eq(properties.organizationId, actor.organizationId),
    )).returning();
    if (!deleted) return send(response, 404, { error: 'Property not found' });
    await writeAudit({ actor, action: 'property.delete', entityType: 'property', entityId: id, requestId, ipAddress, before: deleted });
    return send(response, 200, { deletedId: id });
  }

  if (method === 'POST' && resource === 'land-assets' && !id) {
    requireRole(actor, ['builder']);
    const input = landInput.parse(await readJson(request));
    const [created] = await db.insert(landAssets).values({ ...input, organizationId: actor.organizationId }).returning();
    await writeAudit({ actor, action: 'land.create', entityType: 'land_asset', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'PATCH' && resource === 'land-assets' && id) {
    requireRole(actor, ['builder']);
    const input = landInput.parse(await readJson(request));
    const [updated] = await db.update(landAssets).set({ ...input, updatedAt: new Date() }).where(and(
      eq(landAssets.id, id), eq(landAssets.organizationId, actor.organizationId),
    )).returning();
    if (!updated) return send(response, 404, { error: 'Land asset not found' });
    await writeAudit({ actor, action: 'land.update', entityType: 'land_asset', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'DELETE' && resource === 'land-assets' && id) {
    requireRole(actor, ['builder']);
    const [deleted] = await db.delete(landAssets).where(and(
      eq(landAssets.id, id), eq(landAssets.organizationId, actor.organizationId),
    )).returning();
    if (!deleted) return send(response, 404, { error: 'Land asset not found' });
    await writeAudit({ actor, action: 'land.delete', entityType: 'land_asset', entityId: id, requestId, ipAddress, before: deleted });
    return send(response, 200, { deletedId: id });
  }

  if (method === 'POST' && resource === 'floors' && !id) {
    requireRole(actor, ['builder']);
    const input = floorInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [created] = await db.insert(floors).values(input).returning();
    await writeAudit({ actor, action: 'floor.create', entityType: 'floor', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'PATCH' && resource === 'floors' && id) {
    requireRole(actor, ['builder']);
    const input = floorInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [updated] = await db.update(floors).set({ ...input, updatedAt: new Date() }).where(eq(floors.id, id)).returning();
    if (!updated) return send(response, 404, { error: 'Floor not found' });
    await writeAudit({ actor, action: 'floor.update', entityType: 'floor', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'POST' && resource === 'units' && !id) {
    requireRole(actor, ['builder']);
    const input = unitInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [created] = await db.insert(units).values(input).returning();
    await writeAudit({ actor, action: 'unit.create', entityType: 'unit', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'PATCH' && resource === 'units' && id) {
    requireRole(actor, ['builder']);
    const input = unitInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [updated] = await db.update(units).set({ ...input, updatedAt: new Date() }).where(eq(units.id, id)).returning();
    if (!updated) return send(response, 404, { error: 'Unit not found' });
    await writeAudit({ actor, action: 'unit.update', entityType: 'unit', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'DELETE' && resource === 'units' && id) {
    requireRole(actor, ['builder']);
    const [existing] = await db.select().from(units).where(eq(units.id, id)).limit(1);
    if (!existing) return send(response, 404, { error: 'Unit not found' });
    await requirePropertyAccess(actor, existing.propertyId);
    const [deleted] = await db.delete(units).where(eq(units.id, id)).returning();
    await writeAudit({ actor, action: 'unit.delete', entityType: 'unit', entityId: id, requestId, ipAddress, before: deleted });
    return send(response, 200, { deletedId: id });
  }

  if (method === 'POST' && resource === 'service-records' && !id) {
    requireRole(actor, ['builder', 'manager']);
    const input = serviceInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [created] = await db.insert(serviceRecords).values({
      ...input,
      organizationId: actor.organizationId,
    }).returning();
    await writeAudit({ actor, action: 'service.create', entityType: 'service_record', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'POST' && resource === 'managers' && !id) {
    requireRole(actor, ['builder']);
    const input = managerInput.parse(await readJson(request));
    const normalizedEmail = input.email.trim().toLowerCase();
    if (isSuperAdminEmail(normalizedEmail)) {
      return send(response, 409, {
        error: 'The Builder — Super Admin account cannot be reassigned as a Property Manager.',
      });
    }
    let [targetUser] = await db.select().from(users).where(sql`lower(${users.email}) = ${normalizedEmail}`).limit(1);

    if (targetUser) {
      const [existingMembership] = await db
        .select({ role: memberships.role })
        .from(memberships)
        .where(and(eq(memberships.organizationId, actor.organizationId), eq(memberships.userId, targetUser.id)))
        .limit(1);
      if (existingMembership?.role === 'builder') {
        return send(response, 409, {
          error: 'Builder — Super Admin accounts cannot be reassigned as a Property Manager.',
        });
      }
    }

    if (!targetUser) {
      if (!input.password) {
        return send(response, 409, {
          error: 'Enter a temporary password (min 8 characters) to create this manager account, or select a registered account.',
        });
      }
      const displayName = input.name?.trim() || normalizedEmail.split('@')[0];
      try {
        await auth.api.signUpEmail({
          body: {
            name: displayName,
            email: normalizedEmail,
            password: input.password,
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to create manager account';
        return send(response, 400, { error: message });
      }
      [targetUser] = await db.select().from(users).where(sql`lower(${users.email}) = ${normalizedEmail}`).limit(1);
      if (!targetUser) return send(response, 500, { error: 'Manager user creation did not complete' });
    } else if (input.name?.trim() && input.name.trim() !== targetUser.name) {
      const [updatedUser] = await db
        .update(users)
        .set({ name: input.name.trim(), updatedAt: new Date() })
        .where(eq(users.id, targetUser.id))
        .returning();
      if (updatedUser) targetUser = updatedUser;
    }

    await db.insert(memberships).values({
        organizationId: actor.organizationId, userId: targetUser.id, role: 'manager',
        contactNumber: input.contactNumber, status: 'active',
      }).onConflictDoUpdate({
        target: [memberships.organizationId, memberships.userId],
        set: { role: 'manager', contactNumber: input.contactNumber, status: 'active', updatedAt: new Date() },
    });
    await db.delete(propertyAssignments).where(eq(propertyAssignments.userId, targetUser.id));
    if (input.propertyIds.length) {
      await db.insert(propertyAssignments).values(input.propertyIds.map((propertyId) => ({ userId: targetUser.id, propertyId })));
    }
    await writeAudit({ actor, action: 'manager.assign', entityType: 'membership', entityId: targetUser.id, requestId, ipAddress, after: { name: targetUser.name, email: targetUser.email, contactNumber: input.contactNumber, propertyIds: input.propertyIds } });
    return send(response, 201, { userId: targetUser.id, name: targetUser.name, email: targetUser.email });
  }

  if (method === 'POST' && resource === 'occupancies' && !id) {
    requireRole(actor, ['builder', 'manager']);
    const input = occupancyInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const normalizedEmail = input.email.trim().toLowerCase();
    if (isSuperAdminEmail(normalizedEmail)) {
      return send(response, 409, {
        error: 'The Builder — Super Admin account cannot be mapped to a tenant or shopkeeper.',
      });
    }
    const [targetUser] = await db.select().from(users).where(sql`lower(${users.email}) = ${normalizedEmail}`).limit(1);
    if (targetUser) {
      const [existingMembership] = await db
        .select({ role: memberships.role })
        .from(memberships)
        .where(and(eq(memberships.organizationId, actor.organizationId), eq(memberships.userId, targetUser.id)))
        .limit(1);
      if (existingMembership?.role === 'builder') {
        return send(response, 409, {
          error: 'Builder — Super Admin accounts cannot be mapped to a tenant or shopkeeper.',
        });
      }
      await db.insert(memberships).values({
          organizationId: actor.organizationId, userId: targetUser.id, role: 'tenant',
          contactNumber: input.contactNumber, status: 'active',
        }).onConflictDoUpdate({
          target: [memberships.organizationId, memberships.userId],
          set: { role: 'tenant', contactNumber: input.contactNumber, status: 'active', updatedAt: new Date() },
      });
    }
    const [occupancy] = await db.insert(occupancies).values({
        organizationId: actor.organizationId, propertyId: input.propertyId, unitId: input.unitId,
        userId: targetUser?.id, occupantType: input.occupantType, displayName: input.displayName,
        email: normalizedEmail, contactNumber: input.contactNumber,
        startDate: input.startsAt, endDate: input.endsAt,
    }).returning();
    const [lease] = await db.insert(leases).values({
        occupancyId: occupancy.id, monthlyRentPaise: input.monthlyRentPaise,
        securityDepositPaise: input.securityDepositPaise, startsAt: input.startsAt,
        endsAt: input.endsAt, status: 'active',
    }).returning();
    await db.update(units).set({ occupancyStatus: 'occupied', updatedAt: new Date() }).where(eq(units.id, input.unitId));
    const result = { occupancy, lease };
    await writeAudit({ actor, action: 'occupancy.create', entityType: 'occupancy', entityId: result.occupancy.id, requestId, ipAddress, after: result });
    return send(response, 201, result);
  }

  if (method === 'PATCH' && resource === 'occupancies' && id) {
    requireRole(actor, ['builder', 'manager']);
    const input = occupancyInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);

    const [existing] = await db.select().from(occupancies).where(and(
      eq(occupancies.id, id), eq(occupancies.organizationId, actor.organizationId),
    )).limit(1);
    if (!existing) return send(response, 404, { error: 'Occupant record not found' });

    const normalizedEmail = input.email.trim().toLowerCase();
    if (isSuperAdminEmail(normalizedEmail)) {
      return send(response, 409, {
        error: 'The Builder — Super Admin account cannot be mapped to a tenant or shopkeeper.',
      });
    }

    const [targetUser] = await db.select().from(users).where(sql`lower(${users.email}) = ${normalizedEmail}`).limit(1);
    if (targetUser) {
      const [existingMembership] = await db
        .select({ role: memberships.role })
        .from(memberships)
        .where(and(eq(memberships.organizationId, actor.organizationId), eq(memberships.userId, targetUser.id)))
        .limit(1);
      if (existingMembership?.role === 'builder') {
        return send(response, 409, {
          error: 'Builder — Super Admin accounts cannot be mapped to a tenant or shopkeeper.',
        });
      }
      await db.insert(memberships).values({
        organizationId: actor.organizationId, userId: targetUser.id, role: 'tenant',
        contactNumber: input.contactNumber, status: 'active',
      }).onConflictDoUpdate({
        target: [memberships.organizationId, memberships.userId],
        set: { role: 'tenant', contactNumber: input.contactNumber, status: 'active', updatedAt: new Date() },
      });
    }

    const [updatedOccupancy] = await db.update(occupancies).set({
      propertyId: input.propertyId,
      unitId: input.unitId,
      userId: targetUser?.id ?? existing.userId,
      occupantType: input.occupantType,
      displayName: input.displayName,
      email: normalizedEmail,
      contactNumber: input.contactNumber,
      startDate: input.startsAt,
      endDate: input.endsAt,
      updatedAt: new Date(),
    }).where(eq(occupancies.id, id)).returning();

    const [existingLease] = await db.select().from(leases).where(eq(leases.occupancyId, id)).limit(1);
    const [updatedLease] = existingLease
      ? await db.update(leases).set({
          monthlyRentPaise: input.monthlyRentPaise,
          securityDepositPaise: input.securityDepositPaise,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          updatedAt: new Date(),
        }).where(eq(leases.id, existingLease.id)).returning()
      : await db.insert(leases).values({
          occupancyId: id,
          monthlyRentPaise: input.monthlyRentPaise,
          securityDepositPaise: input.securityDepositPaise,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          status: 'active',
        }).returning();

    if (existing.unitId !== input.unitId) {
      const remainingOnOldUnit = await db
        .select({ id: occupancies.id })
        .from(occupancies)
        .where(eq(occupancies.unitId, existing.unitId))
        .limit(1);
      if (!remainingOnOldUnit[0]) {
        await db.update(units).set({ occupancyStatus: 'vacant', updatedAt: new Date() }).where(eq(units.id, existing.unitId));
      }
    }
    await db.update(units).set({ occupancyStatus: 'occupied', updatedAt: new Date() }).where(eq(units.id, input.unitId));

    const result = { occupancy: updatedOccupancy, lease: updatedLease };
    await writeAudit({ actor, action: 'occupancy.update', entityType: 'occupancy', entityId: id, requestId, ipAddress, before: existing, after: result });
    return send(response, 200, result);
  }

  if (method === 'DELETE' && resource === 'occupancies' && id) {
    requireRole(actor, ['builder', 'manager']);
    const [existing] = await db.select().from(occupancies).where(and(
      eq(occupancies.id, id), eq(occupancies.organizationId, actor.organizationId),
    )).limit(1);
    if (!existing) return send(response, 404, { error: 'Occupant record not found' });
    await requirePropertyAccess(actor, existing.propertyId);
    await db.delete(occupancies).where(eq(occupancies.id, id));
    const remainingOnUnit = await db
      .select({ id: occupancies.id })
      .from(occupancies)
      .where(eq(occupancies.unitId, existing.unitId))
      .limit(1);
    if (!remainingOnUnit[0]) {
      await db.update(units).set({ occupancyStatus: 'vacant', updatedAt: new Date() }).where(eq(units.id, existing.unitId));
    }
    await writeAudit({ actor, action: 'occupancy.delete', entityType: 'occupancy', entityId: id, requestId, ipAddress, before: existing });
    return send(response, 200, { deletedId: id });
  }

  if (method === 'PATCH' && resource === 'service-records' && id) {
    requireRole(actor, ['builder', 'manager']);
    const input = serviceInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [updated] = await db.update(serviceRecords).set({ ...input, updatedAt: new Date() }).where(and(
      eq(serviceRecords.id, id), eq(serviceRecords.organizationId, actor.organizationId),
    )).returning();
    if (!updated) return send(response, 404, { error: 'Service record not found' });
    await writeAudit({ actor, action: 'service.update', entityType: 'service_record', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'POST' && resource === 'tickets' && !id) {
    const input = ticketInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [created] = await db.insert(tickets).values({
        organizationId: actor.organizationId,
        propertyId: input.propertyId,
        unitId: input.unitId,
        raisedByUserId: actor.userId,
        category: input.category,
        subject: input.subject,
        priority: input.priority,
    }).returning();
    await db.insert(ticketMessages).values({ ticketId: created.id, senderUserId: actor.userId, body: input.message });
    await writeAudit({ actor, action: 'ticket.create', entityType: 'ticket', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'POST' && resource === 'tickets' && id && action === 'messages') {
    const input = ticketMessageInput.parse(await readJson(request));
    const [ticket] = await db.select().from(tickets).where(and(
      eq(tickets.id, id), eq(tickets.organizationId, actor.organizationId),
    )).limit(1);
    if (!ticket) return send(response, 404, { error: 'Ticket not found' });
    await requirePropertyAccess(actor, ticket.propertyId);
    const [message] = await db.insert(ticketMessages).values({ ticketId: id, senderUserId: actor.userId, body: input.body }).returning();
    await db.update(tickets).set({
      status: actor.role === 'builder' || actor.role === 'manager' ? 'replied' : 'open',
      updatedAt: new Date(),
    }).where(eq(tickets.id, id));
    return send(response, 201, message);
  }

  if (method === 'PATCH' && resource === 'tickets' && id && action === 'status') {
    requireRole(actor, ['builder', 'manager', 'staff']);
    const input = ticketStatusInput.parse(await readJson(request));
    const [ticket] = await db.select().from(tickets).where(and(
      eq(tickets.id, id), eq(tickets.organizationId, actor.organizationId),
    )).limit(1);
    if (!ticket) return send(response, 404, { error: 'Ticket not found' });
    await requirePropertyAccess(actor, ticket.propertyId);
    const [updated] = await db.update(tickets).set({ status: input.status, updatedAt: new Date() }).where(eq(tickets.id, id)).returning();
    await writeAudit({ actor, action: 'ticket.status', entityType: 'ticket', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'POST' && resource === 'payments' && !id) {
    const input = paymentInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const [existing] = await db.select().from(paymentSubmissions).where(and(
      eq(paymentSubmissions.organizationId, actor.organizationId),
      eq(paymentSubmissions.transactionId, input.transactionId),
    )).limit(1);
    if (existing) {
      if (existing.submittedByUserId !== actor.userId) {
        return send(response, 409, { error: 'This transaction reference is already in use' });
      }
      const [updated] = await db.update(paymentSubmissions).set({
        propertyId: input.propertyId,
        unitId: input.unitId ?? null,
        billType: input.billType,
        amountPaise: input.amountPaise,
        paymentMode: input.paymentMode,
        proofDocumentId: input.proofDocumentId ?? existing.proofDocumentId,
        status: 'pending',
        rejectionReason: null,
        reviewedByUserId: null,
        reviewedAt: null,
        updatedAt: new Date(),
      }).where(eq(paymentSubmissions.id, existing.id)).returning();
      await writeAudit({ actor, action: 'payment.resubmit', entityType: 'payment_submission', entityId: updated.id, requestId, ipAddress, after: updated });
      return send(response, 200, updated);
    }
    const [created] = await db.insert(paymentSubmissions).values({
      ...input,
      organizationId: actor.organizationId,
      submittedByUserId: actor.userId,
    }).returning();
    await writeAudit({ actor, action: 'payment.submit', entityType: 'payment_submission', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'POST' && resource === 'payments' && id && action === 'approve') {
    requireRole(actor, ['builder', 'manager']);
    const idempotencyKey = String(request.headers['idempotency-key'] ?? '');
    if (idempotencyKey.length < 8) return send(response, 400, { error: 'Idempotency-Key header is required' });

    const [payment] = await db.select().from(paymentSubmissions).where(and(
        eq(paymentSubmissions.id, id),
        eq(paymentSubmissions.organizationId, actor.organizationId),
    )).limit(1);
    if (!payment) throw Object.assign(new Error('Payment not found'), { status: 404 });
    await requirePropertyAccess(actor, payment.propertyId);
    if (payment.status === 'approved') return send(response, 200, payment);
    if (payment.status !== 'pending') throw Object.assign(new Error('Only pending payments can be approved'), { status: 409 });

    const [result] = await db.update(paymentSubmissions).set({
        status: 'approved',
        reviewedByUserId: actor.userId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
    }).where(and(eq(paymentSubmissions.id, id), eq(paymentSubmissions.status, 'pending'))).returning();
    if (!result) throw Object.assign(new Error('Payment was already reviewed'), { status: 409 });
    await db.insert(ledgerEntries).values({
        organizationId: actor.organizationId,
        paymentSubmissionId: result.id,
        accountCode: `income:${result.billType}`,
        direction: 'credit',
        amountPaise: result.amountPaise,
        description: `Verified ${result.billType} payment`,
        idempotencyKey,
      });
    await writeAudit({ actor, action: 'payment.approve', entityType: 'payment_submission', entityId: result.id, requestId, ipAddress, after: result });
    return send(response, 200, result);
  }

  if (method === 'POST' && resource === 'payments' && id && action === 'reject') {
    requireRole(actor, ['builder', 'manager']);
    const input = paymentRejectInput.parse(await readJson(request));
    const [payment] = await db.select().from(paymentSubmissions).where(and(
      eq(paymentSubmissions.id, id), eq(paymentSubmissions.organizationId, actor.organizationId),
    )).limit(1);
    if (!payment) return send(response, 404, { error: 'Payment not found' });
    await requirePropertyAccess(actor, payment.propertyId);
    if (payment.status !== 'pending') return send(response, 409, { error: 'Only pending payments can be rejected' });
    const [updated] = await db.update(paymentSubmissions).set({
      status: 'rejected', rejectionReason: input.rejectionReason,
      reviewedByUserId: actor.userId, reviewedAt: new Date(), updatedAt: new Date(),
    }).where(eq(paymentSubmissions.id, id)).returning();
    await writeAudit({ actor, action: 'payment.reject', entityType: 'payment_submission', entityId: id, requestId, ipAddress, after: updated });
    return send(response, 200, updated);
  }

  if (method === 'POST' && resource === 'rent-reminders' && id === 'run') {
    requireRole(actor, ['builder', 'manager']);
    const createdCount = await ensureMonthlyRentReminders(actor.organizationId, true);
    await writeAudit({ actor, action: 'rent_reminder.run', entityType: 'notification_event', entityId: actor.organizationId, requestId, ipAddress, after: { createdCount } });
    return send(response, 200, { createdCount });
  }

  return send(response, 404, { error: 'Route not found' });
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    await route(request, response);
  } catch (error) {
    console.error('api_error', error);
    if (error instanceof z.ZodError) return send(response, 400, { error: 'Invalid request', issues: error.issues });
    const status = error instanceof AuthorizationError ? error.status : Number((error as { status?: number }).status ?? 500);
    return send(response, status, { error: status === 500 ? 'Internal server error' : (error as Error).message });
  }
}
