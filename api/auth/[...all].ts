import type { IncomingMessage, ServerResponse } from 'node:http';
import { toNodeHandler } from 'better-auth/node';
import { auth } from '../../src/server/auth.js';

const handler = toNodeHandler(auth);

export default async function authHandler(request: IncomingMessage, response: ServerResponse) {
  return handler(request, response);
}

