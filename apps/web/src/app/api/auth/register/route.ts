import bcrypt from 'bcryptjs';
import { signUpSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const ip = requestIp(request);
  if (isRateLimited(`register:${ip}`, 5, 60 * 60 * 1000)) return apiError(429, 'RATE_LIMITED', 'Too many sign-up attempts. Try again in a little while.');

  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return apiError(409, 'EMAIL_IN_USE', 'An account with that email already exists. Try signing in instead.');

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.user.create({ data: { name, email, passwordHash }, select: { id: true, name: true, email: true } });
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') return apiError(409, 'EMAIL_IN_USE', 'An account with that email already exists. Try signing in instead.');
    throw error;
  }
}
