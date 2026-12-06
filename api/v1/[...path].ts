import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import { fromNodeHeaders } from 'better-auth/node';
import { z } from 'zod';
import { auth } from '../../src/server/auth';
import { writeAudit } from '../../src/server/audit';
import { AuthorizationError, getActor, requirePropertyAccess, requireRole } from '../../src/server/authz';
import { db } from '../../src/server/db';
import {
  floors,
  ledgerEntries,
  paymentSubmissions,
  properties,
  propertyAssignments,
  serviceRecords,
  ticketMessages,
  tickets,
  units,
} from '../../src/server/db/schema';

type Json = Record<string, unknown> | unknown[];

const propertyInput = z.object({
  name: z.string().trim().min(2).max(120),
  propertyType: z.enum(['residential', 'commercial', 'mixed-use']),
  address: z.string().trim().min(5).max(500),
  landSizeSqFt: z.number().int().nonnegative(),
  totalSizeSqFt: z.number().int().positive(),
  parkingAreaSqFt: z.number().int().nonnegative().default(0),
  style: z.enum(['slab', 'podium_tower', 'stepped']).default('slab'),
  imageKey: z.string().max(80).optional(),
});

const ticketInput = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().nullable().optional(),
  category: z.string().trim().min(2).max(80),
  subject: z.string().trim().min(3).max(240),
  priority: z.enum(['normal', 'urgent']).default('normal'),
  message: z.string().trim().min(2).max(5000),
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
  const rows = await db
    .select({ id: propertyAssignments.propertyId })
    .from(propertyAssignments)
    .where(eq(propertyAssignments.userId, actor.userId));
  return rows.map((row) => row.id);
}

async function portfolio(actor: Awaited<ReturnType<typeof authenticatedActor>>) {
  const propertyIds = await visiblePropertyIds(actor);
  if (propertyIds.length === 0) return { actor, properties: [], floors: [], units: [], services: [], tickets: [] };

  const [propertyRows, floorRows, unitRows, serviceRows, ticketRows] = await Promise.all([
    db.select().from(properties).where(inArray(properties.id, propertyIds)),
    db.select().from(floors).where(inArray(floors.propertyId, propertyIds)),
    db.select().from(units).where(inArray(units.propertyId, propertyIds)),
    db.select().from(serviceRecords).where(inArray(serviceRecords.propertyId, propertyIds)),
    db.select().from(tickets).where(inArray(tickets.propertyId, propertyIds)),
  ]);
  return { actor, properties: propertyRows, floors: floorRows, units: unitRows, services: serviceRows, tickets: ticketRows };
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
    const input = propertyInput.parse(await readJson(request));
    const [created] = await db.insert(properties).values({ ...input, organizationId: actor.organizationId }).returning();
    await writeAudit({ actor, action: 'property.create', entityType: 'property', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'POST' && resource === 'tickets' && !id) {
    const input = ticketInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
    const created = await db.transaction(async (tx) => {
      const [ticket] = await tx.insert(tickets).values({
        organizationId: actor.organizationId,
        propertyId: input.propertyId,
        unitId: input.unitId,
        raisedByUserId: actor.userId,
        category: input.category,
        subject: input.subject,
        priority: input.priority,
      }).returning();
      await tx.insert(ticketMessages).values({ ticketId: ticket.id, senderUserId: actor.userId, body: input.message });
      return ticket;
    });
    await writeAudit({ actor, action: 'ticket.create', entityType: 'ticket', entityId: created.id, requestId, ipAddress, after: created });
    return send(response, 201, created);
  }

  if (method === 'POST' && resource === 'payments' && !id) {
    const input = paymentInput.parse(await readJson(request));
    await requirePropertyAccess(actor, input.propertyId);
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

    const result = await db.transaction(async (tx) => {
      const [payment] = await tx.select().from(paymentSubmissions).where(and(
        eq(paymentSubmissions.id, id),
        eq(paymentSubmissions.organizationId, actor.organizationId),
      )).limit(1);
      if (!payment) throw Object.assign(new Error('Payment not found'), { status: 404 });
      await requirePropertyAccess(actor, payment.propertyId);
      if (payment.status === 'approved') return payment;
      if (payment.status !== 'pending') throw Object.assign(new Error('Only pending payments can be approved'), { status: 409 });

      const [approved] = await tx.update(paymentSubmissions).set({
        status: 'approved',
        reviewedByUserId: actor.userId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      }).where(and(eq(paymentSubmissions.id, id), eq(paymentSubmissions.status, 'pending'))).returning();
      if (!approved) throw Object.assign(new Error('Payment was already reviewed'), { status: 409 });
      await tx.insert(ledgerEntries).values({
        organizationId: actor.organizationId,
        paymentSubmissionId: approved.id,
        accountCode: `income:${approved.billType}`,
        direction: 'credit',
        amountPaise: approved.amountPaise,
        description: `Verified ${approved.billType} payment`,
        idempotencyKey,
      });
      return approved;
    });
    await writeAudit({ actor, action: 'payment.approve', entityType: 'payment_submission', entityId: result.id, requestId, ipAddress, after: result });
    return send(response, 200, result);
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

