import { prisma } from '@teamflow/db';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: 'ok', service: 'teamflow-web', database: 'ok' });
  } catch {
    return Response.json({ status: 'unavailable', service: 'teamflow-web' }, { status: 503 });
  }
}
