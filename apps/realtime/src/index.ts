import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import { decode } from '@auth/core/jwt';
import { Server, type Socket } from 'socket.io';
import { prisma } from '@teamflow/db';
import { can, projectJoinSchema, taskSyncSchema, type ClientToServerEvents, type InterServerEvents, type ProjectPresence, type ServerToClientEvents, type SocketData } from '@teamflow/shared';
import { attachYjsServer, removeYjsDocument } from './yjs-server.js';

const app = express();
const httpServer = createServer(app);
const port = Number(process.env.PORT ?? 4001);
const authSecret = process.env.AUTH_SECRET;
const allowedOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
const realtimeSalt = 'teamflow-realtime-v1';
const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
  cors: { origin: allowedOrigin.split(',').map((origin) => origin.trim()), methods: ['GET', 'POST'] },
  connectionStateRecovery: { maxDisconnectionDuration: 2 * 60_000, skipMiddlewares: false },
});

app.get(['/health', '/api/health'], (_request, response) => response.json({ status: 'ok', service: 'teamflow-realtime' }));
const closeYjsServer = attachYjsServer(httpServer);

io.use(async (socket, next) => {
  if (!authSecret) return next(new Error('Authentication is not configured.'));
  const token = socket.handshake.auth.token;
  if (typeof token !== 'string' || token.length > 8192) return next(new Error('Sign in to connect.'));
  try {
    const payload = await decode({ token, secret: authSecret, salt: realtimeSalt });
    const userId = payload?.uid;
    if (typeof userId !== 'string' || !userId) return next(new Error('This session is no longer valid.'));
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
    if (!user) return next(new Error('This account is no longer available.'));
    socket.data.userId = user.id;
    socket.data.userName = user.name ?? user.email ?? 'Teammate';
    if (typeof payload.exp === 'number') socket.data.tokenExpiresAt = payload.exp;
    next();
  } catch {
    next(new Error('This session is no longer valid.'));
  }
});

io.on('connection', (socket) => {
  const tokenExpiry = socket.data.tokenExpiresAt;
  const expiryTimer = tokenExpiry ? setTimeout(() => socket.disconnect(true), Math.max(0, tokenExpiry * 1000 - Date.now())) : undefined;
  socket.on('notifications:join', (callback) => { void Promise.resolve(socket.join(`user:${socket.data.userId}`)).then(() => callback?.({ ok: true })); });
  socket.on('notification:read', async ({ notificationId }) => {
    const notification = await prisma.notification.findFirst({ where: { id: notificationId, userId: socket.data.userId, readAt: { not: null } }, select: { id: true, readAt: true } });
    if (notification?.readAt) socket.to(`user:${socket.data.userId}`).emit('notification:read', { notificationId: notification.id, readAt: notification.readAt.toISOString() });
  });
  socket.on('notifications:read-all', async ({ updatedCount }) => {
    if (!Number.isSafeInteger(updatedCount) || updatedCount < 0) return;
    const unreadCount = await prisma.notification.count({ where: { userId: socket.data.userId, readAt: null } });
    if (unreadCount === 0) socket.to(`user:${socket.data.userId}`).emit('notifications:read-all', { readAt: new Date().toISOString(), updatedCount });
  });
  socket.on('direct-messages:read', async ({ messageIds }) => {
    if (!Array.isArray(messageIds) || messageIds.length > 100 || messageIds.some((id) => typeof id !== 'string' || id.length > 64)) return;
    const messages = await prisma.directMessage.findMany({ where: { id: { in: messageIds }, recipientId: socket.data.userId, readAt: { not: null } }, select: { id: true } });
    if (messages.length) socket.to(`user:${socket.data.userId}`).emit('direct-messages:read', { messageIds: messages.map((message: { id: string }) => message.id) });
  });
  socket.on('comments:sync', async ({ workspaceId, projectId, commentId }) => {
    const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: socket.data.userId } }, select: { role: true } });
    if (!membership || !can(membership.role, 'comment:read')) return;
    const comment = await prisma.comment.findFirst({ where: { id: commentId, workspaceId, projectId }, include: { author: { select: { id: true, name: true, image: true } } } });
    if (!comment) return;
    const { taskId, ...payload } = comment;
    io.to(`workspace:${workspaceId}`).to(`project:${projectId}`).emit('comment:created', { ...payload, taskId, createdAt: comment.createdAt.toISOString(), updatedAt: comment.updatedAt.toISOString() });
  });
  socket.on('notification:sync', async ({ workspaceId, notificationId }) => {
    const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: socket.data.userId } }, select: { id: true } });
    if (!membership) return;
    const notification = await prisma.notification.findFirst({ where: { id: notificationId, createdAt: { gte: new Date(Date.now() - 60_000) }, payload: { path: ['workspaceId'], equals: workspaceId } }, select: { id: true, userId: true, type: true, createdAt: true, payload: true } });
    if (notification) io.to(`user:${notification.userId}`).emit('notification:new', { ...notification, createdAt: notification.createdAt.toISOString(), payload: notification.payload as Record<string, unknown> });
  });
  socket.on('direct-message:sync', async ({ messageId }) => {
    if (typeof messageId !== 'string' || messageId.length > 64) return;
    const message = await prisma.directMessage.findFirst({ where: { id: messageId, senderId: socket.data.userId }, include: { sender: { select: { id: true, name: true, image: true } } } });
    if (!message) return;
    const activeMembers = await prisma.workspaceMember.count({ where: { workspaceId: message.workspaceId, userId: { in: [message.senderId, message.recipientId] } } });
    if (activeMembers !== 2) return;
    io.to(`user:${message.senderId}`).to(`user:${message.recipientId}`).emit('direct-message:new', { ...message, readAt: message.readAt?.toISOString() ?? null, createdAt: message.createdAt.toISOString() });
  });
  socket.on('project:join', async (payload, callback) => {
    const parsed = projectJoinSchema.safeParse(payload);
    if (!parsed.success) return callback?.({ ok: false, message: 'That project is not available.' });
    const { workspaceId, projectId } = parsed.data;
    const [membership, project] = await Promise.all([
      prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: socket.data.userId } }, select: { id: true } }),
      prisma.project.findFirst({ where: { id: projectId, workspaceId }, select: { id: true } }),
    ]);
    if (!membership || !project) return callback?.({ ok: false, message: 'That project is not available.' });
    await leaveCurrentProject(socket);
    socket.data.workspaceId = workspaceId;
    socket.data.projectId = projectId;
    await socket.join([`workspace:${workspaceId}`, `project:${projectId}`]);
    const presence = await getPresence(projectId);
    io.to(`project:${projectId}`).emit('presence:changed', presence);
    callback?.({ ok: true, presence });
  });

  socket.on('project:leave', async (payload) => {
    if (payload.workspaceId !== socket.data.workspaceId || payload.projectId !== socket.data.projectId) return;
    await leaveCurrentProject(socket);
  });

  socket.on('task:sync', async (payload, callback) => {
    const parsed = taskSyncSchema.safeParse(payload);
    if (!parsed.success) return callback?.({ ok: false, message: 'That task is not available.' });
    const { workspaceId, projectId, taskId } = parsed.data;
    const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: socket.data.userId } }, select: { role: true } });
    if (!membership || !can(membership.role, 'task:write')) return callback?.({ ok: false, message: 'Your role does not allow task updates.' });
    const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId, project: { status: 'ACTIVE' } }, select: { id: true, workspaceId: true, projectId: true, title: true, status: true, priority: true, position: true, assigneeId: true, dueDate: true, updatedAt: true } });
    if (!task) return callback?.({ ok: false, message: 'That task is not available.' });
    io.to(`workspace:${workspaceId}`).to(`project:${projectId}`).emit('task:updated', { ...task, dueDate: task.dueDate?.toISOString() ?? null, updatedAt: task.updatedAt.toISOString() });
    callback?.({ ok: true });
  });

  socket.on('task:deleted', async (payload) => {
    const parsed = taskSyncSchema.safeParse(payload);
    if (!parsed.success || socket.data.projectId !== parsed.data.projectId || socket.data.workspaceId !== parsed.data.workspaceId) return;
    const membership = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: parsed.data.workspaceId, userId: socket.data.userId } }, select: { role: true } });
    if (!membership || !can(membership.role, 'task:write')) return;
    const recentDelete = await prisma.activityLog.findFirst({ where: { workspaceId: parsed.data.workspaceId, actorId: socket.data.userId, entityType: 'task', entityId: parsed.data.taskId, action: 'deleted', createdAt: { gte: new Date(Date.now() - 60_000) } }, select: { id: true } });
    if (recentDelete) {
      await removeYjsDocument(parsed.data.taskId);
      io.to(`project:${parsed.data.projectId}`).emit('task:removed', { projectId: parsed.data.projectId, taskId: parsed.data.taskId });
    }
  });

  socket.on('disconnect', () => {
    if (expiryTimer) clearTimeout(expiryTimer);
    const projectId = socket.data.projectId;
    if (projectId) void getPresence(projectId).then((presence) => io.to(`project:${projectId}`).emit('presence:changed', presence));
  });
});

async function leaveCurrentProject(socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>) {
  const projectId = socket.data.projectId;
  const workspaceId = socket.data.workspaceId;
  if (projectId) {
    await socket.leave(`project:${projectId}`);
    io.to(`project:${projectId}`).emit('presence:changed', await getPresence(projectId));
  }
  if (workspaceId) await socket.leave(`workspace:${workspaceId}`);
  delete socket.data.projectId;
  delete socket.data.workspaceId;
}

async function getPresence(projectId: string): Promise<ProjectPresence> {
  const sockets = await io.in(`project:${projectId}`).fetchSockets();
  const viewers = new Map(sockets.map(({ data }) => [data.userId, { userId: data.userId, name: data.userName }]));
  return { projectId, viewers: [...viewers.values()] };
}

httpServer.listen(port, () => console.info(`TeamFlow realtime service listening on ${port}`));

process.once('SIGTERM', () => {
  void closeYjsServer().then(() => new Promise<void>((resolve) => io.close(() => resolve()))).then(() => prisma.$disconnect());
});
