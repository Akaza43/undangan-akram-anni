// Vercel serverless function: /api/media
//   GET    → is the free photo/video storage (Vercel Blob) switched on?
//   POST   → upload permission for the logged-in admin
//   DELETE → remove an old photo/video the admin replaced
import { createMediaUploadPermission, deleteMediaFile, getMediaStoreStatus } from './_lib/mediaStore.js';

export const maxDuration = 30;

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function GET(): Response {
  const { status, body } = getMediaStoreStatus();
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request);
  const { status, body: result } = await createMediaUploadPermission(
    request.headers.get('authorization'),
    body,
    request
  );
  return Response.json(result, { status });
}

export async function DELETE(request: Request): Promise<Response> {
  const body = await readJson(request);
  const { status, body: result } = await deleteMediaFile(request.headers.get('authorization'), body);
  return Response.json(result, { status });
}
