import { z } from 'zod';
import { workspaceRoles } from './permissions.js';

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
export const updateTeamSchema = createTeamSchema.extend({
  projectIds: z.array(z.string().min(1)).max(500).refine((items) => new Set(items).size === items.length, 'Choose each project once.').default([]),
});
export const projectInputSchema = z.object({ name: z.string().trim().min(2).max(80), key: z.string().trim().min(2).max(8).regex(/^[A-Za-z0-9]+$/).optional(), description: z.string().trim().max(2000).optional(), teamId: z.string().min(1).nullable().optional() });
export const taskStatusSchema = z.enum(['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']);
export type Status = z.infer<typeof taskStatusSchema>;
export const prioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const taskInputSchema = z.object({ title: z.string().trim().min(2).max(160), status: taskStatusSchema.optional(), priority: prioritySchema.optional(), assigneeId: z.string().min(1).nullable().optional(), dueDate: z.string().datetime().nullable().optional(), parentId: z.string().min(1).nullable().optional(), position: z.string().min(2).max(100).optional() });
export const taskUpdateSchema = taskInputSchema.partial();
export const realtimeTicketSchema = z.object({ token: z.string().min(16).max(8192) });
export const projectJoinSchema = z.object({ workspaceId: z.string().min(1), projectId: z.string().min(1) });
export const taskSyncSchema = z.object({ workspaceId: z.string().min(1), projectId: z.string().min(1), taskId: z.string().min(1) });
export const commentInputSchema = z.object({ body: z.string().trim().min(1).max(5000), parentId: z.string().min(1).nullable().optional() });
export const commentUpdateSchema = z.object({ body: z.string().trim().min(1).max(5000) });
export const directMessageInputSchema = z.object({ workspaceId: z.string().min(1), recipientId: z.string().min(1), body: z.string().trim().min(1).max(4000) });
export const apiErrorSchema = z.object({ error: z.object({ code: z.string(), message: z.string(), details: z.record(z.string(), z.array(z.string())).optional() }) });

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;

export function validationError(error: z.ZodError): ApiError {
  const details = Object.fromEntries(Object.entries(error.flatten().fieldErrors).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])));
  return { error: { code: 'VALIDATION_ERROR', message: 'Please check the information and try again.', details } };
}
