import type { IncomingMessage, ServerResponse } from 'node:http';
import v1Handler from './v1/[...path].js';

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/api/v1', 'http://internal');
  const v1Path = url.searchParams.get('v1Path');
  if (v1Path) {
    url.searchParams.delete('v1Path');
    request.url = `/api/v1/${v1Path}${url.search}`;
  }
  return v1Handler(request, response);
}
