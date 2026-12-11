import { createServer } from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type { RawData } from 'ws';
import { normalizeFrequency } from './src/utils/frequency.ts';
import {
  appendChatMessage,
  isIdentityComplete,
  sanitizeAvatarDataUrl,
  sanitizeChatText,
  sanitizeDepartment,
  sanitizeIdentityName,
  sanitizeImageDataUrl,
  upsertDialogueEntry,
  type ActiveChannelSummary,
  type ChatMessage,
  type DialogueEntry,
  type Participant,
} from './src/utils/roomState.ts';
import { AUDIO_FRAME_TYPE_PCM } from './src/utils/audioCodec.ts';

interface ClientSession {
  id: string;
  defaultGuestName: string;
  name: string;
  department: string;
  avatarDataUrl: string;
  isProfileComplete: boolean;
  frequency: string | null;
  isTransmitting: boolean;
  joinedAt: number;
  lastSpokeAt?: number;
  ws: WebSocket;
  isAlive: boolean;
}

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(rootDir, 'dist');
const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start';

const app = express();
app.use(express.json());

const rooms = new Map<string, Map<string, ClientSession>>();
const roomChats = new Map<string, ChatMessage[]>();
const roomDialogues = new Map<string, DialogueEntry[]>();
const clients = new Map<WebSocket, ClientSession>();

function toPublicParticipant(c: ClientSession): Participant {
  return {
    id: c.id,
    name: c.name,
    department: c.department,
    avatarDataUrl: c.avatarDataUrl || undefined,
    isProfileComplete: c.isProfileComplete,
    isTransmitting: c.isTransmitting,
    joinedAt: c.joinedAt,
    lastSpokeAt: c.lastSpokeAt,
  };
}

function getActiveChannels(): ActiveChannelSummary[] {
  const list: ActiveChannelSummary[] = [];
  for (const [frequency, members] of rooms.entries()) {
    if (members.size === 0) continue;
    let transmittingCount = 0;
    for (const member of members.values()) {
      if (member.isTransmitting) transmittingCount++;
    }
    list.push({
      frequency,
      listenerCount: members.size,
      transmittingCount,
    });
  }
  return list.sort((a, b) => Number.parseFloat(a.frequency) - Number.parseFloat(b.frequency));
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(
  frequency: string,
  payload: unknown,
  excludeClientId?: string,
): void {
  const room = rooms.get(frequency);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const member of room.values()) {
    if (excludeClientId && member.id === excludeClientId) continue;
    if (!member.isProfileComplete) continue;
    if (member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(serialized);
    }
  }
}

function broadcastChannelsUpdate(): void {
  const serialized = JSON.stringify({
    type: 'channels:update',
    activeChannels: getActiveChannels(),
  });
  for (const client of clients.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function removeClientFromCurrentRoom(client: ClientSession): void {
  if (!client.frequency) return;
  const oldFreq = client.frequency;
  const room = rooms.get(oldFreq);
  if (room) {
    room.delete(client.id);
    if (room.size === 0) {
      rooms.delete(oldFreq);
    } else {
      broadcastToRoom(oldFreq, {
        type: 'room:participant_left',
        frequency: oldFreq,
        participantId: client.id,
      });
    }
  }
  client.frequency = null;
  client.isTransmitting = false;
}

function applyClientIdentity(
  client: ClientSession,
  rawName?: string,
  rawDepartment?: string,
  rawAvatar?: string,
): void {
  if (rawName !== undefined) {
    const cleanName = sanitizeIdentityName(rawName);
    client.name = cleanName || client.defaultGuestName;
  }
  if (rawDepartment !== undefined) {
    client.department = sanitizeDepartment(rawDepartment);
  }
  if (rawAvatar !== undefined) {
    client.avatarDataUrl = sanitizeAvatarDataUrl(rawAvatar) ?? '';
  }
  const hasRealName =
    client.name.trim().length > 0 && client.name !== client.defaultGuestName;
  client.isProfileComplete =
    hasRealName && isIdentityComplete(client.name, client.department);
  if (!client.isProfileComplete) {
    client.isTransmitting = false;
  }
}

function joinRoom(
  client: ClientSession,
  rawFrequency: string,
  rawName?: string,
  rawDepartment?: string,
  rawAvatar?: string,
): void {
  const freq = normalizeFrequency(rawFrequency);
  if (
    rawName !== undefined ||
    rawDepartment !== undefined ||
    rawAvatar !== undefined
  ) {
    applyClientIdentity(client, rawName, rawDepartment, rawAvatar);
  }

  if (!client.isProfileComplete) {
    removeClientFromCurrentRoom(client);
    sendJson(client.ws, {
      type: 'room:state',
      frequency: freq,
      participants: [],
      messages: [],
      dialogue: [],
      locked: true,
    });
    broadcastChannelsUpdate();
    return;
  }

  if (client.frequency === freq) {
    return;
  }

  removeClientFromCurrentRoom(client);

  let room = rooms.get(freq);
  if (!room) {
    room = new Map<string, ClientSession>();
    rooms.set(freq, room);
  }

  client.frequency = freq;
  client.joinedAt = Date.now();
  client.isTransmitting = false;
  room.set(client.id, client);

  const participants = Array.from(room.values())
    .filter((member) => member.isProfileComplete)
    .map(toPublicParticipant);
  const messages = roomChats.get(freq) ?? [];
  const dialogue = roomDialogues.get(freq) ?? [];

  sendJson(client.ws, {
    type: 'room:state',
    frequency: freq,
    participants,
    messages,
    dialogue,
    locked: false,
  });

  broadcastToRoom(
    freq,
    {
      type: 'room:participant_joined',
      frequency: freq,
      participant: toPublicParticipant(client),
    },
    client.id,
  );

  broadcastChannelsUpdate();
}

function buildServerAudioRelayFrame(senderId: string, pcmPayload: Uint8Array): Uint8Array {
  const idBytes = Buffer.from(senderId, 'utf8').subarray(0, 255);
  const frame = Buffer.allocUnsafe(2 + idBytes.length + pcmPayload.byteLength);
  frame[0] = AUDIO_FRAME_TYPE_PCM;
  frame[1] = idBytes.length;
  idBytes.copy(frame, 2);
  Buffer.from(pcmPayload.buffer, pcmPayload.byteOffset, pcmPayload.byteLength).copy(
    frame,
    2 + idBytes.length,
  );
  return frame;
}

app.get('/api/channels', (_req, res) => {
  res.json({ activeChannels: getActiveChannels() });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, connectedClients: clients.size });
});

async function startServer(): Promise<void> {
  if (!isProduction && process.env.DISABLE_HMR === undefined) {
    process.env.DISABLE_HMR = 'true';
  }
  const hmrDisabled = process.env.DISABLE_HMR === 'true';

  const server = createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(
      request.url || '/',
      `http://${request.headers.host || 'localhost'}`,
    ).pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (hmrDisabled) {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    const shortTag = crypto.randomBytes(2).toString('hex').toUpperCase();
    const guestName = `Guest-${shortTag}`;
    const client: ClientSession = {
      id: crypto.randomUUID(),
      defaultGuestName: guestName,
      name: guestName,
      department: '',
      avatarDataUrl: '',
      isProfileComplete: false,
      frequency: null,
      isTransmitting: false,
      joinedAt: Date.now(),
      ws,
      isAlive: true,
    };
    clients.set(ws, client);

    sendJson(ws, {
      type: 'session:welcome',
      clientId: client.id,
      name: client.name,
      department: client.department,
      avatarDataUrl: client.avatarDataUrl || undefined,
      isProfileComplete: client.isProfileComplete,
      activeChannels: getActiveChannels(),
    });

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('message', (data: RawData, isBinary: boolean) => {
      client.isAlive = true;
      if (isBinary) {
        if (!client.frequency || !client.isProfileComplete) return;
        const buf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
            ? Buffer.concat(data)
            : Buffer.from(data as ArrayBuffer);

        // Client uplink binary format: [0x01, ...int16PcmBytes]
        if (buf.byteLength < 3 || buf[0] !== AUDIO_FRAME_TYPE_PCM) return;
        const pcmBytes = buf.subarray(1);
        const relayFrame = buildServerAudioRelayFrame(client.id, pcmBytes);

        const room = rooms.get(client.frequency);
        if (!room) return;
        for (const member of room.values()) {
          if (member.id === client.id || !member.isProfileComplete) continue;
          if (member.ws.readyState === WebSocket.OPEN) {
            member.ws.send(relayFrame, { binary: true });
          }
        }
        return;
      }

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      switch (type) {
        case 'room:join': {
          const freq = '98.5';
          const name = typeof msg.name === 'string' ? msg.name : undefined;
          const department =
            typeof msg.department === 'string' ? msg.department : undefined;
          const avatarDataUrl =
            typeof msg.avatarDataUrl === 'string' ? msg.avatarDataUrl : undefined;
          joinRoom(client, freq, name, department, avatarDataUrl);
          break;
        }
        case 'user:update': {
          const name = typeof msg.name === 'string' ? msg.name : undefined;
          const department =
            typeof msg.department === 'string' ? msg.department : undefined;
          const avatarDataUrl =
            typeof msg.avatarDataUrl === 'string' ? msg.avatarDataUrl : undefined;
          applyClientIdentity(client, name, department, avatarDataUrl);
          sendJson(ws, {
            type: 'user:profile_ack',
            name: client.isProfileComplete ? client.name : '',
            department: client.department,
            avatarDataUrl: client.avatarDataUrl || undefined,
            isProfileComplete: client.isProfileComplete,
          });
          if (!client.isProfileComplete) {
            removeClientFromCurrentRoom(client);
            sendJson(ws, {
              type: 'room:state',
              frequency: '98.5',
              participants: [],
              messages: [],
              dialogue: [],
              locked: true,
            });
            broadcastChannelsUpdate();
            break;
          }
          if (!client.frequency) {
            joinRoom(client, '98.5');
            break;
          }
          if (avatarDataUrl !== undefined) {
            const chats = roomChats.get(client.frequency);
            if (chats) {
              for (const item of chats) {
                if (item.senderId === client.id) {
                  item.senderAvatar = client.avatarDataUrl || undefined;
                }
              }
            }
            const dialogueList = roomDialogues.get(client.frequency);
            if (dialogueList) {
              for (const item of dialogueList) {
                if (item.senderId === client.id) {
                  item.senderAvatar = client.avatarDataUrl || undefined;
                }
              }
            }
          }
          broadcastToRoom(client.frequency, {
            type: 'room:participant_updated',
            frequency: client.frequency,
            participant: toPublicParticipant(client),
          });
          broadcastChannelsUpdate();
          break;
        }
        case 'tx:state': {
          const nextTx = Boolean(msg.isTransmitting);
          if (nextTx && !client.isProfileComplete) {
            sendJson(ws, { type: 'error:profile_required' });
            break;
          }
          if (client.isTransmitting !== nextTx) {
            client.isTransmitting = nextTx;
            if (nextTx) {
              client.lastSpokeAt = Date.now();
            }
            if (client.frequency) {
              broadcastToRoom(client.frequency, {
                type: 'room:participant_updated',
                frequency: client.frequency,
                participant: toPublicParticipant(client),
              });
              broadcastChannelsUpdate();
            }
          }
          break;
        }
        case 'chat:send': {
          if (!client.frequency || !client.isProfileComplete) {
            if (!client.isProfileComplete) {
              sendJson(ws, { type: 'error:profile_required' });
            }
            break;
          }
          if (typeof msg.text !== 'string') break;
          const cleanText = sanitizeChatText(msg.text);
          if (!cleanText) break;
          const now = Date.now();
          const entryId = crypto.randomUUID();
          const chatMessage: ChatMessage = {
            id: entryId,
            senderId: client.id,
            senderName: client.name,
            senderDepartment: client.department,
            senderAvatar: client.avatarDataUrl || undefined,
            frequency: client.frequency,
            text: cleanText,
            timestamp: now,
          };
          const existing = roomChats.get(client.frequency) ?? [];
          roomChats.set(client.frequency, appendChatMessage(existing, chatMessage, 40));

          const dialogueEntry: DialogueEntry = {
            id: entryId,
            kind: 'text',
            senderId: client.id,
            senderName: client.name,
            senderDepartment: client.department,
            senderAvatar: client.avatarDataUrl || undefined,
            frequency: client.frequency,
            text: cleanText,
            isFinal: true,
            timestamp: now,
          };
          const prevDialogue = roomDialogues.get(client.frequency) ?? [];
          roomDialogues.set(
            client.frequency,
            upsertDialogueEntry(prevDialogue, dialogueEntry, 120),
          );

          broadcastToRoom(client.frequency, {
            type: 'chat:message',
            frequency: client.frequency,
            message: chatMessage,
          });
          broadcastToRoom(client.frequency, {
            type: 'dialogue:upsert',
            frequency: client.frequency,
            entry: dialogueEntry,
          });
          break;
        }
        case 'dialogue:speech': {
          if (!client.frequency || !client.isProfileComplete) break;
          const rawTurnId = typeof msg.turnId === 'string' ? msg.turnId.trim().slice(0, 80) : '';
          const cleanText = typeof msg.text === 'string' ? sanitizeChatText(msg.text) : null;
          if (!rawTurnId || !cleanText) break;
          const existingList = roomDialogues.get(client.frequency) ?? [];
          const existingEntry = existingList.find((e) => e.id === rawTurnId);
          const entry: DialogueEntry = {
            id: rawTurnId,
            kind: 'speech',
            senderId: client.id,
            senderName: client.name,
            senderDepartment: client.department,
            senderAvatar: client.avatarDataUrl || undefined,
            frequency: client.frequency,
            text: cleanText,
            isFinal: Boolean(msg.isFinal),
            timestamp: existingEntry?.timestamp ?? Date.now(),
          };
          roomDialogues.set(
            client.frequency,
            upsertDialogueEntry(existingList, entry, 120),
          );
          broadcastToRoom(client.frequency, {
            type: 'dialogue:upsert',
            frequency: client.frequency,
            entry,
          });
          break;
        }
        case 'dialogue:voice_turn': {
          if (!client.frequency || !client.isProfileComplete) break;
          const rawTurnId =
            typeof msg.turnId === 'string' && msg.turnId.trim().length > 0
              ? msg.turnId.trim().slice(0, 80)
              : crypto.randomUUID();
          const durationSec = Math.max(
            1,
            Math.min(600, Math.round(Number(msg.durationSec) || 1)),
          );
          const existingList = roomDialogues.get(client.frequency) ?? [];
          // If a speech transcript was already captured for this turnId, keep it instead of overwriting with generic voice turn
          if (existingList.some((e) => e.id === rawTurnId && e.kind === 'speech')) {
            break;
          }
          const entry: DialogueEntry = {
            id: rawTurnId,
            kind: 'voice-turn',
            senderId: client.id,
            senderName: client.name,
            senderDepartment: client.department,
            senderAvatar: client.avatarDataUrl || undefined,
            frequency: client.frequency,
            durationSec,
            isFinal: true,
            timestamp: Date.now(),
          };
          roomDialogues.set(
            client.frequency,
            upsertDialogueEntry(existingList, entry, 120),
          );
          broadcastToRoom(client.frequency, {
            type: 'dialogue:upsert',
            frequency: client.frequency,
            entry,
          });
          break;
        }
        case 'dialogue:photo': {
          if (!client.frequency || !client.isProfileComplete) {
            if (!client.isProfileComplete) {
              sendJson(ws, { type: 'error:profile_required' });
            }
            break;
          }
          const cleanImage = sanitizeImageDataUrl(msg.imageDataUrl);
          if (!cleanImage) break;
          const caption =
            typeof msg.caption === 'string'
              ? sanitizeChatText(msg.caption) ?? undefined
              : undefined;
          const entry: DialogueEntry = {
            id: crypto.randomUUID(),
            kind: 'photo',
            senderId: client.id,
            senderName: client.name,
            senderDepartment: client.department,
            senderAvatar: client.avatarDataUrl || undefined,
            frequency: client.frequency,
            imageDataUrl: cleanImage,
            text: caption,
            isFinal: true,
            timestamp: Date.now(),
          };
          const existingList = roomDialogues.get(client.frequency) ?? [];
          roomDialogues.set(
            client.frequency,
            upsertDialogueEntry(existingList, entry, 120),
          );
          broadcastToRoom(client.frequency, {
            type: 'dialogue:upsert',
            frequency: client.frequency,
            entry,
          });
          break;
        }
        case 'ping': {
          sendJson(ws, { type: 'pong' });
          break;
        }
        default:
          break;
      }
    });

    ws.on('close', () => {
      removeClientFromCurrentRoom(client);
      clients.delete(ws);
      broadcastChannelsUpdate();
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const [ws, client] of clients.entries()) {
      if (!client.isAlive) {
        removeClientFromCurrentRoom(client);
        clients.delete(ws);
        ws.terminate();
        broadcastChannelsUpdate();
        continue;
      }
      client.isAlive = false;
      ws.ping();
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  if (!isProduction) {
    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const data = {};
  return {
    get data() { return data; },
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends (globalThis.HTMLElement || class {}) {
  constructor(err) {
    super();
    this.textContent = err?.message || String(err || "Error");
  }
}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server },
        ws: hmrDisabled ? false : { server },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn(
        `AirBand FM warning: production bundle not found at ${distDir}. Run "npm run build" first.`,
      );
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AirBand FM server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
