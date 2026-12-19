import type { ApiError } from '@teamflow/shared';

export function apiError(status: number, code: string, message: string, details?: Record<string, string[]>): Response {
  const error: ApiError['error'] = { code, message, ...(details ? { details } : {}) };
  return Response.json({ error }, { status });
}

export function validationResponse(details: Record<string, string[]>): Response {
  return apiError(400, 'VALIDATION_ERROR', 'Please check the information and try again.', details);
}
