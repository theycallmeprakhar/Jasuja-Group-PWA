import type { IncomingMessage, ServerResponse } from 'node:http';

export default function health(_request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Content-Type', 'application/json');
  response.statusCode = 200;
  response.end(JSON.stringify({ ok: true, service: 'jasuja-group-api' }));
}

