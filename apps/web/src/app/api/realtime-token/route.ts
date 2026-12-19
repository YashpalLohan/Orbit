import { encode } from '@auth/core/jwt';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireSignedInUser } from '@/lib/workspace-access';

const realtimeSalt = 'teamflow-realtime-v1';
export async function GET(request: Request) {
  const user = await requireSignedInUser(); if (!user.ok) return user.response;
  if (isRateLimited(`realtime-ticket:${user.userId}:${requestIp(request)}`, 60, 60_000)) return apiError(429, 'RATE_LIMITED', 'Please wait before reconnecting.');
  const secret = process.env.AUTH_SECRET;
  if (!secret) return apiError(503, 'REALTIME_UNAVAILABLE', 'Live updates are not configured yet.');
  const token = await encode({ token: { sub: user.userId, uid: user.userId, name: user.email ?? 'Teammate' }, secret, salt: realtimeSalt, maxAge: 300 });
  return Response.json({ token }, { headers: { 'Cache-Control': 'no-store, private' } });
}
