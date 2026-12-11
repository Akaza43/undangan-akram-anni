// Vercel serverless function: GET /api/ai-status
import { getAiStatus } from './_lib/guestAi.js';

export function GET(): Response {
  const { status, body } = getAiStatus();
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
