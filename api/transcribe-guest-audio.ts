// Vercel serverless function: POST /api/transcribe-guest-audio
import { verifyAdminRequest } from './_lib/adminToken.js';
import { transcribeGuestAudio } from './_lib/guestAi.js';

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
  const { status, body } = await transcribeGuestAudio(payload);
  return Response.json(body, { status });
}
