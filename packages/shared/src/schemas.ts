import { z } from 'zod';
import { workspaceRoles } from './permissions';

export const roleSchema = z.enum(workspaceRoles);
export const signUpSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});
export const signInSchema = z.object({ email: z.string().trim().email().transform((value) => value.toLowerCase()), password: z.string().min(1).max(128) });
export const createWorkspaceSchema = z.object({ name: z.string().trim().min(2).max(80) });
export const createInviteSchema = z.object({ email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(), role: roleSchema.exclude(['OWNER']) });
export const acceptInviteSchema = z.object({ token: z.string().min(32).max(128) });
export const updateMemberRoleSchema = z.object({ role: roleSchema.exclude(['OWNER']) });
export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(60),
  userIds: z.array(z.string().min(1)).max(100).refine((items) => new Set(items).size === items.length, 'Choose each teammate once.').default([]),
});
export const apiErrorSchema = z.object({ error: z.object({ code: z.string(), message: z.string(), details: z.record(z.string(), z.array(z.string())).optional() }) });

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;

export function validationError(error: z.ZodError): ApiError {
  const details = Object.fromEntries(Object.entries(error.flatten().fieldErrors).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])));
  return { error: { code: 'VALIDATION_ERROR', message: 'Please check the information and try again.', details } };
}
