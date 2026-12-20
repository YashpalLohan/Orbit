export type RealtimeTask = { id: string; workspaceId: string; projectId: string; title: string; status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'; priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; position: string; assigneeId: string | null; dueDate: string | null; updatedAt: string };
export type ProjectPresence = { projectId: string; viewers: Array<{ userId: string; name: string }> };
export type RealtimeComment = { id: string; workspaceId: string; projectId: string; taskId: string | null; parentId: string | null; body: string; mentions: string[]; createdAt: string; updatedAt: string; author: { id: string; name: string | null; image: string | null } };
export type RealtimeNotification = { id: string; type: 'ASSIGNMENT' | 'MENTION' | 'REPLY' | 'DUE_SOON' | 'INVITE'; createdAt: string; payload: Record<string, unknown> };
export type RealtimeDirectMessage = { id: string; workspaceId: string; senderId: string; recipientId: string; body: string; readAt: string | null; createdAt: string; sender: { id: string; name: string | null; image: string | null } };
export type ClientToServerEvents = {
  'project:join': (payload: { workspaceId: string; projectId: string }, callback?: (result: { ok: boolean; message?: string; presence?: ProjectPresence }) => void) => void;
  'project:leave': (payload: { workspaceId: string; projectId: string }) => void;
  'task:sync': (payload: { workspaceId: string; projectId: string; taskId: string }, callback?: (result: { ok: boolean; message?: string }) => void) => void;
  'task:deleted': (payload: { workspaceId: string; projectId: string; taskId: string }) => void;
  'comments:sync': (payload: { workspaceId: string; projectId: string; commentId: string }) => void;
  'notification:sync': (payload: { workspaceId: string; notificationId: string }) => void;
  'direct-message:sync': (payload: { messageId: string }) => void;
  'notifications:join': (callback?: (result: { ok: boolean }) => void) => void;
};
export type ServerToClientEvents = {
  'task:updated': (task: RealtimeTask) => void;
  'task:removed': (payload: { projectId: string; taskId: string }) => void;
  'comment:created': (comment: RealtimeComment) => void;
  'notification:new': (notification: RealtimeNotification) => void;
  'direct-message:new': (message: RealtimeDirectMessage) => void;
  'presence:changed': (presence: ProjectPresence) => void;
  'presence:left': (payload: { projectId: string; userId: string }) => void;
};
export type InterServerEvents = Record<string, never>;
export type SocketData = { userId: string; userName: string; workspaceId?: string; projectId?: string; tokenExpiresAt?: number };
