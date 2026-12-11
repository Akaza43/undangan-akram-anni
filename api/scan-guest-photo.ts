// Vercel serverless function: POST /api/scan-guest-photo
import { verifyAdminRequest } from './_lib/adminToken.js';
import { scanGuestPhoto } from './_lib/guestAi.js';

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  const adminCheck = await verifyAdminRequest(request.headers.get('authorization'));
  if (!adminCheck.ok) return Response.json(adminCheck.body, { status: adminCheck.status });

  let payload: unknown = null;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }
  const { status, body } = await scanGuestPhoto(payload);
  return Response.json(body, { status });
}
