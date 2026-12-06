import type { IncomingMessage, ServerResponse } from 'node:http';
import { toNodeHandler } from 'better-auth/node';
import { auth } from '../src/server/auth.js';

const handler = toNodeHandler(auth);

export default async function authHandler(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/api/auth', 'http://internal');
  const authPath = url.searchParams.get('authPath');
  if (authPath) {
    url.searchParams.delete('authPath');
    request.url = `/api/auth/${authPath}${url.search}`;
  }
  return handler(request, response);
}


