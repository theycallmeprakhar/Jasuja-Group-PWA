import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { fromNodeHeaders } from 'better-auth/node';
import { get, put } from '@vercel/blob';
import { auth } from '../src/server/auth.js';
import { writeAudit } from '../src/server/audit.js';
import { getActor } from '../src/server/authz.js';
import { db } from '../src/server/db/index.js';
import { documents } from '../src/server/db/schema.js';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 4_000_000;

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
}

async function actorFor(request: IncomingMessage) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
  if (!session?.user) throw Object.assign(new Error('Authentication required'), { status: 401 });
  const organizationId = request.headers['x-organization-id'];
  return getActor(session.user.id, typeof organizationId === 'string' ? organizationId : undefined);
}

function safeName(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-180) || 'document';
}

export default async function documentHandler(request: IncomingMessage, response: ServerResponse) {
  try {
    const actor = await actorFor(request);
    const requestId = String(request.headers['x-request-id'] ?? randomUUID());

    if (request.method === 'POST') {
      const contentType = String(request.headers['content-type'] ?? '').split(';')[0];
      const fileName = safeName(String(request.headers['x-file-name'] ?? 'document'));
      const purpose = String(request.headers['x-document-purpose'] ?? 'attachment').slice(0, 80);
      if (!ALLOWED_TYPES.has(contentType)) return send(response, 415, { error: 'Unsupported file type' });

      const chunks: Buffer[] = [];
      let byteSize = 0;
      for await (const chunk of request) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        byteSize += buffer.length;
        if (byteSize > MAX_BYTES) return send(response, 413, { error: 'File exceeds 4 MB limit' });
        chunks.push(buffer);
      }
      if (byteSize === 0) return send(response, 400, { error: 'File is empty' });

      const blob = await put(`${actor.organizationId}/${purpose}/${fileName}`, Buffer.concat(chunks), {
        access: 'private',
        addRandomSuffix: true,
        contentType,
      });
      const [record] = await db.insert(documents).values({
        organizationId: actor.organizationId,
        uploadedByUserId: actor.userId,
        blobPath: blob.pathname,
        fileName,
        contentType,
        byteSize,
        purpose,
      }).returning();
      await writeAudit({ actor, action: 'document.upload', entityType: 'document', entityId: record.id, requestId, after: { fileName, purpose, byteSize } });
      return send(response, 201, record);
    }

    if (request.method === 'GET') {
      const id = new URL(request.url ?? '/', 'http://internal').searchParams.get('id');
      if (!id) return send(response, 400, { error: 'Document id is required' });
      const [record] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
      if (!record || record.organizationId !== actor.organizationId) return send(response, 404, { error: 'Document not found' });
      const result = await get(record.blobPath, { access: 'private' });
      if (!result || result.statusCode !== 200) return send(response, 404, { error: 'File not found' });

      await writeAudit({ actor, action: 'document.download', entityType: 'document', entityId: record.id, requestId });
      response.statusCode = 200;
      response.setHeader('Content-Type', record.contentType);
      response.setHeader('Content-Length', record.byteSize);
      const disposition = record.contentType.startsWith('image/') ? 'inline' : 'attachment';
      response.setHeader('Content-Disposition', `${disposition}; filename="${safeName(record.fileName)}"`);
      response.setHeader('Cache-Control', 'private, no-store');
      Readable.fromWeb(result.stream as never).pipe(response);
      return;
    }

    return send(response, 405, { error: 'Method not allowed' });
  } catch (error) {
    console.error('documents_error', error);
    return send(response, Number((error as { status?: number }).status ?? 500), { error: (error as Error).message });
  }
}

