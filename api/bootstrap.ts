import type { IncomingMessage, ServerResponse } from 'node:http';
import { fromNodeHeaders } from 'better-auth/node';
import { count, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '../src/server/auth.js';
import { db } from '../src/server/db/index.js';
import { memberships, organizations, users } from '../src/server/db/schema.js';

const inputSchema = z.object({
  organizationName: z.string().trim().min(2).max(120).default('Jasuja Group'),
  city: z.string().trim().min(2).max(80).default('Pune'),
});

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown;
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

export default async function bootstrap(request: IncomingMessage, response: ServerResponse) {
  try {
    if (request.method !== 'POST') return send(response, 405, { error: 'Method not allowed' });
    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session?.user) return send(response, 401, { error: 'Authentication required' });

    const [{ value: organizationCount }] = await db.select({ value: count() }).from(organizations);
    if (organizationCount > 0) return send(response, 409, { error: 'Bootstrap has already completed' });

    const input = inputSchema.parse(await readJson(request));
    const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
    if (!user) return send(response, 404, { error: 'Sign up with this email before bootstrapping' });

    const result = await db.transaction(async (tx) => {
      const [organization] = await tx.insert(organizations).values({
        name: input.organizationName,
        city: input.city,
        timezone: 'Asia/Kolkata',
      }).returning();
      await tx.insert(memberships).values({
        organizationId: organization.id,
        userId: user.id,
        role: 'builder',
        status: 'active',
      });
      return organization;
    });

    return send(response, 201, { organizationId: result.id, builderUserId: user.id });
  } catch (error) {
    console.error('bootstrap_error', error);
    if (error instanceof z.ZodError) return send(response, 400, { error: 'Invalid request', issues: error.issues });
    return send(response, 500, { error: 'Bootstrap failed' });
  }
}

