import type { Server as HttpServer } from 'node:http';
import type { Duplex } from 'node:stream';
import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from 'y-protocols/awareness';
import * as syncProtocol from 'y-protocols/sync';
import * as Y from 'yjs';
import { WebSocket, WebSocketServer, type RawData } from 'ws';
import { decode } from '@auth/core/jwt';
import { prisma, type Prisma } from '@teamflow/db';
import { can } from '@teamflow/shared';

const authSecret = process.env.AUTH_SECRET;
const ticketSalt = 'teamflow-realtime-v1';
const websocketServer = new WebSocketServer({ noServer: true, maxPayload: 1_000_000, perMessageDeflate: false });
const documentRooms = new Map<string, DocumentRoom>();
const messageSync = 0;
const messageAwareness = 1;
const messageQueryAwareness = 3;
const documentLoads = new Map<string, Promise<DocumentRoom>>();

type DocumentRoom = {
  name: string;
  taskId: string;
  workspaceId: string;
  projectId: string;
  doc: Y.Doc;
  awareness: Awareness;
  clients: Set<WebSocket>;
  awarenessClientIds: Map<WebSocket, Set<number>>;
  persistTimer?: ReturnType<typeof setTimeout>;
  disposeTimer?: ReturnType<typeof setTimeout>;
  persistQueue: Promise<void>;
};

export function attachYjsServer(server: HttpServer) {
  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (!pathname.startsWith('/yjs/')) return;
    void acceptDocumentSocket(request, socket, head, pathname).catch(() => rejectUpgrade(socket, 403));
  });

  return async function closeYjsServer() {
    for (const room of documentRooms.values()) for (const client of room.clients) client.terminate();
    for (const room of documentRooms.values()) await persistDocument(room);
    await new Promise<void>((resolve) => websocketServer.close(() => resolve()));
  };
}

export async function removeYjsDocument(taskId: string) {
  const name = `task:${taskId}`;
  const room = documentRooms.get(name);
  if (room) {
    if (room.persistTimer) clearTimeout(room.persistTimer);
    if (room.disposeTimer) clearTimeout(room.disposeTimer);
    for (const client of room.clients) client.close(4404, 'Task deleted');
    room.doc.destroy();
    room.awareness.destroy();
    documentRooms.delete(name);
  }
  await prisma.yDocument.deleteMany({ where: { name } });
}

async function acceptDocumentSocket(request: import('node:http').IncomingMessage, socket: Duplex, head: Buffer, pathname: string) {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const taskId = decodeURIComponent(pathname.slice('/yjs/'.length));
  const workspaceId = url.searchParams.get('workspaceId');
  const projectId = url.searchParams.get('projectId');
  const ticket = url.searchParams.get('token');
  if (!taskId || !workspaceId || !projectId || !ticket || !authSecret) return rejectUpgrade(socket, 401);
  const payload = await decode({ token: ticket, secret: authSecret, salt: ticketSalt });
  const userId = payload?.uid;
  if (typeof userId !== 'string' || !userId) return rejectUpgrade(socket, 401);
  const [membership, task] = await Promise.all([
    prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId } }, select: { role: true } }),
    prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId, project: { status: 'ACTIVE' } }, select: { id: true, descriptionYDoc: true } }),
  ]);
  if (!membership || !task) return rejectUpgrade(socket, 403);
  const origin = request.headers.origin;
  const allowedOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((value) => value.trim());
  if (origin && !allowedOrigins.includes(origin)) return rejectUpgrade(socket, 403);
  const room = await getOrCreateRoom(taskId, workspaceId, projectId, task.descriptionYDoc);
  websocketServer.handleUpgrade(request, socket, head, (connection) => {
    attachClient(connection, room, !can(membership.role, 'task:write'));
    const expiry = payload.exp;
    if (typeof expiry === 'number') setTimeout(() => connection.close(4001, 'Realtime ticket expired'), Math.max(0, expiry * 1000 - Date.now())).unref();
  });
}

async function getOrCreateRoom(taskId: string, workspaceId: string, projectId: string, taskState: Uint8Array | null): Promise<DocumentRoom> {
  const name = `task:${taskId}`;
  const existing = documentRooms.get(name);
  if (existing) {
    if (existing.workspaceId !== workspaceId || existing.projectId !== projectId) throw new Error('Document scope mismatch.');
    if (existing.disposeTimer) clearTimeout(existing.disposeTimer);
    delete existing.disposeTimer;
    return existing;
  }
  const loading = documentLoads.get(name);
  if (loading) return loading;
  const creation = createDocumentRoom(taskId, workspaceId, projectId, taskState);
  documentLoads.set(name, creation);
  try { return await creation; }
  finally { documentLoads.delete(name); }
}

async function createDocumentRoom(taskId: string, workspaceId: string, projectId: string, taskState: Uint8Array | null): Promise<DocumentRoom> {
  const name = `task:${taskId}`;
  const doc = new Y.Doc();
  const persisted = await prisma.yDocument.findUnique({ where: { name }, select: { state: true } });
  const initialState = persisted?.state ?? taskState;
  if (initialState?.length) Y.applyUpdate(doc, new Uint8Array(initialState));
  const room: DocumentRoom = { name, taskId, workspaceId, projectId, doc, awareness: new Awareness(doc), clients: new Set(), awarenessClientIds: new Map(), persistQueue: Promise.resolve() };
  doc.on('update', (_update, origin) => {
    const connection = origin instanceof WebSocket ? origin : null;
    if (connection) broadcastDocumentUpdate(room, connection, _update);
    schedulePersistence(room);
  });
  room.awareness.on('update', ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => {
    const changed = [...added, ...updated, ...removed];
    if (changed.length === 0) return;
    const update = encodeAwarenessUpdate(room.awareness, changed);
    const message = encoding.createEncoder();
    encoding.writeVarUint(message, messageAwareness);
    encoding.writeVarUint8Array(message, update);
    const bytes = encoding.toUint8Array(message);
    for (const client of room.clients) if (client !== origin && client.readyState === WebSocket.OPEN) client.send(bytes);
  });
  documentRooms.set(name, room);
  return room;
}

function attachClient(connection: WebSocket, room: DocumentRoom, readOnly: boolean) {
  room.clients.add(connection);
  room.awarenessClientIds.set(connection, new Set());
  let messageWindowStart = Date.now();
  let messageCount = 0;
  const initialSync = encoding.createEncoder();
  encoding.writeVarUint(initialSync, messageSync);
  syncProtocol.writeSyncStep1(initialSync, room.doc);
  connection.send(encoding.toUint8Array(initialSync));
  sendAwareness(room, connection);
  connection.on('message', (raw) => {
    if (Date.now() - messageWindowStart >= 10_000) { messageWindowStart = Date.now(); messageCount = 0; }
    messageCount += 1;
    if (messageCount > 600) { connection.close(4429, 'Too many updates'); return; }
    try {
      const bytes = toUint8Array(raw);
      const peek = decoding.createDecoder(bytes);
      const messageType = decoding.readVarUint(peek);
      if (messageType === messageSync) {
        const nestedType = decoding.readVarUint(peek);
        if (readOnly && nestedType === syncProtocol.messageYjsSyncStep2) return;
        if (readOnly && nestedType !== syncProtocol.messageYjsSyncStep1) { connection.close(4003, 'Read only'); return; }
        const decoder = decoding.createDecoder(bytes);
        decoding.readVarUint(decoder);
        const response = encoding.createEncoder();
        encoding.writeVarUint(response, messageSync);
        syncProtocol.readSyncMessage(decoder, response, room.doc, connection);
        if (encoding.length(response) > 1 && connection.readyState === WebSocket.OPEN) connection.send(encoding.toUint8Array(response));
      } else if (messageType === messageAwareness) {
        const update = decoding.readVarUint8Array(peek);
        const clients = readAwarenessClientIds(update);
        const owned = room.awarenessClientIds.get(connection);
        clients.forEach((clientId) => owned?.add(clientId));
        applyAwarenessUpdate(room.awareness, update, connection);
      } else if (messageType === messageQueryAwareness) {
        sendAwareness(room, connection);
      }
    } catch {
      connection.close(4002, 'Invalid collaboration update');
    }
  });
  connection.on('close', () => {
    room.clients.delete(connection);
    const ownedIds = room.awarenessClientIds.get(connection);
    room.awarenessClientIds.delete(connection);
    if (ownedIds?.size) removeAwarenessStates(room.awareness, [...ownedIds], connection);
    if (room.clients.size === 0) {
      schedulePersistence(room);
      room.disposeTimer = setTimeout(() => { void disposeRoom(room); }, 30_000);
      room.disposeTimer.unref();
    }
  });
}

function sendAwareness(room: DocumentRoom, connection: WebSocket) {
  const ids = [...room.awareness.getStates().keys()];
  if (ids.length === 0) return;
  const message = encoding.createEncoder();
  encoding.writeVarUint(message, messageAwareness);
  encoding.writeVarUint8Array(message, encodeAwarenessUpdate(room.awareness, ids));
  connection.send(encoding.toUint8Array(message));
}

function broadcastDocumentUpdate(room: DocumentRoom, origin: WebSocket, update: Uint8Array) {
  const message = encoding.createEncoder();
  encoding.writeVarUint(message, messageSync);
  syncProtocol.writeUpdate(message, update);
  const bytes = encoding.toUint8Array(message);
  for (const client of room.clients) if (client !== origin && client.readyState === WebSocket.OPEN) client.send(bytes);
}

function schedulePersistence(room: DocumentRoom) {
  if (room.persistTimer) clearTimeout(room.persistTimer);
  room.persistTimer = setTimeout(() => { void persistDocument(room); }, 250);
  room.persistTimer.unref();
}

async function persistDocument(room: DocumentRoom) {
  if (room.persistTimer) clearTimeout(room.persistTimer);
  delete room.persistTimer;
  const state = Buffer.from(Y.encodeStateAsUpdate(room.doc));
  room.persistQueue = room.persistQueue.catch(() => undefined).then(async () => {
    await prisma.$transaction(async (transaction: Prisma.TransactionClient) => {
      const updated = await transaction.task.updateMany({ where: { id: room.taskId, workspaceId: room.workspaceId, projectId: room.projectId }, data: { descriptionYDoc: state } });
      if (updated.count > 0) await transaction.yDocument.upsert({ where: { name: room.name }, update: { state }, create: { name: room.name, state } });
    });
  });
  try { await room.persistQueue; }
  catch (error) { console.error('Could not persist collaboration document.', { taskId: room.taskId, error }); }
}

async function disposeRoom(room: DocumentRoom) {
  if (room.clients.size > 0 || documentRooms.get(room.name) !== room) return;
  await persistDocument(room);
  room.doc.destroy();
  room.awareness.destroy();
  documentRooms.delete(room.name);
}

function readAwarenessClientIds(update: Uint8Array): number[] {
  const decoder = decoding.createDecoder(update);
  const count = decoding.readVarUint(decoder);
  const ids: number[] = [];
  for (let index = 0; index < count; index += 1) {
    ids.push(decoding.readVarUint(decoder));
    decoding.readVarUint(decoder);
    decoding.readVarString(decoder);
  }
  return ids;
}

function toUint8Array(data: RawData): Uint8Array {
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (Array.isArray(data)) return new Uint8Array(Buffer.concat(data));
  return new Uint8Array(data);
}

function rejectUpgrade(socket: Duplex, status: number) {
  const message = status === 401 ? 'Unauthorized' : 'Forbidden';
  socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}
