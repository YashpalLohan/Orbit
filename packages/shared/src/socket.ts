export type RealtimeTask = { id: string; workspaceId: string; projectId: string; title: string; status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'; priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; position: string; assigneeId: string | null; dueDate: string | null; updatedAt: string };
export type ProjectPresence = { projectId: string; viewers: Array<{ userId: string; name: string }> };
export type ClientToServerEvents = {
  'project:join': (payload: { workspaceId: string; projectId: string }, callback?: (result: { ok: boolean; message?: string; presence?: ProjectPresence }) => void) => void;
  'project:leave': (payload: { workspaceId: string; projectId: string }) => void;
  'task:sync': (payload: { workspaceId: string; projectId: string; taskId: string }, callback?: (result: { ok: boolean; message?: string }) => void) => void;
  'task:deleted': (payload: { workspaceId: string; projectId: string; taskId: string }) => void;
};
export type ServerToClientEvents = {
  'task:updated': (task: RealtimeTask) => void;
  'task:removed': (payload: { projectId: string; taskId: string }) => void;
  'presence:changed': (presence: ProjectPresence) => void;
  'presence:left': (payload: { projectId: string; userId: string }) => void;
};
export type InterServerEvents = Record<string, never>;
export type SocketData = { userId: string; userName: string; workspaceId?: string; projectId?: string; tokenExpiresAt?: number };
