import { randomUUID } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { decideBotAction } from './src/game/bot.ts';
import {
  applyGameAction,
  buildClientGameView,
  createInitialGameState,
} from './src/game/rules.ts';
import type {
  CardType,
  GameAction,
  GameState,
  LobbyPlayer,
  PublicRoomSummary,
} from './src/game/types.ts';

interface RoomPlayerRecord extends LobbyPlayer {
  token: string;
  guestId?: string;
}

interface GameRoom {
  code: string;
  hostId: string;
  isPublic: boolean;
  players: RoomPlayerRecord[];
  game: GameState | null;
  nopeTimer: ReturnType<typeof setTimeout> | null;
  botTimer: ReturnType<typeof setTimeout> | null;
  updatedAt: number;
}

interface ClientSession {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

const PORT = Number(process.env.PORT ?? 3000);
const BOT_NAMES = [
  'เหมียวส้ม',
  'คุณชายทักซิโด้',
  'ท่านหญิงซากุระ',
  'พ่อมดขนปุย',
  'เสือโคร่ง',
  'โมจิ',
  'ชาไทย',
  'ไข่ตุ๋น',
  'ข้าวเหนียว',
];

const rooms = new Map<string, GameRoom>();
const clients = new Set<ClientSession>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sanitizeName(raw: unknown, fallback = 'นักผจญภัยเหมียว'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned.length > 0 ? cleaned : fallback;
}

function safeSend(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getPublicRooms(): PublicRoomSummary[] {
  const list: PublicRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (!room.isPublic) continue;
    const host = room.players.find((p) => p.id === room.hostId);
    list.push({
      code: room.code,
      hostName: host?.name ?? 'ผู้สร้างห้อง',
      playerCount: room.players.length,
      maxPlayers: 10,
      inProgress: room.game !== null && room.game.phase === 'PLAYING',
    });
  }
  return list.slice(0, 20);
}

function broadcastRoomList(): void {
  const list = getPublicRooms();
  for (const client of clients) {
    if (!client.roomCode) {
      safeSend(client.ws, { type: 'ROOM_LIST', rooms: list });
    }
  }
}

function broadcastRoomState(room: GameRoom): void {
  const lobbyPlayers: LobbyPlayer[] = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    isBot: p.isBot,
    connected: p.connected,
    isHost: p.id === room.hostId,
    isGuest: p.isGuest,
  }));

  for (const client of clients) {
    if (client.roomCode === room.code && client.playerId) {
      safeSend(client.ws, {
        type: 'ROOM_STATE',
        roomCode: room.code,
        isPublic: room.isPublic,
        hostId: room.hostId,
        myPlayerId: client.playerId,
        lobbyPlayers,
        game: room.game ? buildClientGameView(room.game, client.playerId) : null,
      });
    }
  }
}

function clearRoomTimers(room: GameRoom): void {
  if (room.nopeTimer) {
    clearTimeout(room.nopeTimer);
    room.nopeTimer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function syncRoomTimersAndBots(room: GameRoom): void {
  clearRoomTimers(room);
  const game = room.game;
  if (!game || game.phase !== 'PLAYING') return;

  // 1. If Nope window is open, schedule resolution & check if any bot wants to Nope
  if (game.pendingNope) {
    const delay = Math.max(80, game.pendingNope.expiresAt - Date.now());
    room.nopeTimer = setTimeout(() => {
      if (!room.game || !room.game.pendingNope) return;
      const res = applyGameAction(room.game, { type: 'RESOLVE_NOPE_WINDOW' });
      room.game = res.state;
      room.updatedAt = Date.now();
      broadcastRoomState(room);
      syncRoomTimersAndBots(room);
    }, delay);

    // Check bots for Nope reaction after a natural 700ms beat
    const bots = game.players.filter((p) => p.isBot && p.alive);
    for (const bot of bots) {
      const botNope = decideBotAction(game, bot.id);
      if (botNope) {
        room.botTimer = setTimeout(() => {
          if (!room.game || !room.game.pendingNope) return;
          const res = applyGameAction(room.game, botNope);
          if (!res.error) {
            room.game = res.state;
            room.updatedAt = Date.now();
            broadcastRoomState(room);
            syncRoomTimersAndBots(room);
          }
        }, 750);
        break;
      }
    }
    return;
  }

  // 2. If pendingStep targets a bot, execute after brief delay
  if (game.pendingStep) {
    const step = game.pendingStep;
    const actorId =
      step.type === 'FAVOR_GIVE' ? step.fromPlayerId : step.playerId;
    const actor = game.players.find((p) => p.id === actorId);
    if (actor?.isBot) {
      room.botTimer = setTimeout(() => {
        if (!room.game) return;
        const botAction = decideBotAction(room.game, actor.id);
        if (botAction) {
          const res = applyGameAction(room.game, botAction);
          if (!res.error) {
            room.game = res.state;
            room.updatedAt = Date.now();
            broadcastRoomState(room);
            syncRoomTimersAndBots(room);
          }
        }
      }, 650);
    }
    return;
  }

  // 3. If current turn belongs to a bot, schedule its turn move
  const current = game.players[game.currentPlayerIndex];
  if (current?.isBot && current.alive) {
    room.botTimer = setTimeout(() => {
      if (!room.game || room.game.phase !== 'PLAYING') return;
      const botAction = decideBotAction(room.game, current.id);
      if (botAction) {
        const res = applyGameAction(room.game, botAction);
        if (!res.error) {
          room.game = res.state;
          room.updatedAt = Date.now();
          broadcastRoomState(room);
          syncRoomTimersAndBots(room);
        }
      }
    }, 900);
  }
}

function handleClientLeave(session: ClientSession): void {
  if (!session.roomCode || !session.playerId) return;
  const room = rooms.get(session.roomCode);
  if (!room) {
    session.roomCode = null;
    session.playerId = null;
    return;
  }

  const player = room.players.find((p) => p.id === session.playerId);
  if (player) {
    player.connected = false;
    if (room.game) {
      const gp = room.game.players.find((p) => p.id === session.playerId);
      if (gp) gp.connected = false;
    }
  }

  // If in lobby (game hasn't started), remove disconnected human
  if (!room.game) {
    room.players = room.players.filter((p) => p.id !== session.playerId);
    const remainingHumans = room.players.filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      clearRoomTimers(room);
      rooms.delete(room.code);
    } else {
      if (room.hostId === session.playerId) {
        room.hostId = remainingHumans[0].id;
      }
      broadcastRoomState(room);
    }
    broadcastRoomList();
  } else {
    // Mid-game: keep player seat so they can reconnect, unless all humans left
    const anyHumanConnected = room.players.some((p) => !p.isBot && p.connected);
    if (!anyHumanConnected) {
      // Schedule cleanup after 10 minutes if nobody reconnects
      setTimeout(() => {
        const latest = rooms.get(room.code);
        if (latest && !latest.players.some((p) => !p.isBot && p.connected)) {
          clearRoomTimers(latest);
          rooms.delete(latest.code);
          broadcastRoomList();
        }
      }, 10 * 60 * 1000);
    } else {
      broadcastRoomState(room);
    }
  }

  session.roomCode = null;
  session.playerId = null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicRooms() });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.json({ exists: false, code });
      return;
    }
    const host = room.players.find((p) => p.id === room.hostId);
    res.json({
      exists: true,
      code: room.code,
      hostName: host?.name ?? 'ผู้สร้างห้อง',
      playerCount: room.players.length,
      maxPlayers: 10,
      inProgress: room.game !== null && room.game.phase === 'PLAYING',
      isPublic: room.isPublic,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    const session: ClientSession = {
      ws,
      roomCode: null,
      playerId: null,
    };
    clients.add(session);

    safeSend(ws, { type: 'ROOM_LIST', rooms: getPublicRooms() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        const str = raw.toString();
        if (str.length > 16384) return;
        msg = JSON.parse(str) as Record<string, unknown>;
      } catch {
        safeSend(ws, { type: 'ERROR', message: 'รูปแบบข้อมูลไม่ถูกต้อง' });
        return;
      }

      const type = msg.type;

      if (type === 'LIST_ROOMS') {
        safeSend(ws, { type: 'ROOM_LIST', rooms: getPublicRooms() });
        return;
      }

      if (type === 'CREATE_ROOM' || type === 'CREATE_SOLO_PRACTICE') {
        handleClientLeave(session);
        const code = generateRoomCode();
        const playerId = randomUUID();
        const token = randomUUID();
        const name = sanitizeName(msg.playerName, 'ผู้เล่น 1');
        const avatarId =
          typeof msg.avatarId === 'number'
            ? Math.max(0, Math.min(9, Math.floor(msg.avatarId)))
            : 0;
        const isSolo = type === 'CREATE_SOLO_PRACTICE';
        const isPublic = !isSolo && msg.isPublic !== false;
        const guestId =
          typeof msg.guestId === 'string' &&
          msg.guestId.length >= 6 &&
          msg.guestId.length <= 64
            ? msg.guestId
            : undefined;
        const isGuest = msg.isGuest !== false;

        const hostPlayer: RoomPlayerRecord = {
          id: playerId,
          name,
          avatarId,
          isBot: false,
          connected: true,
          isHost: true,
          isGuest,
          token,
          guestId,
        };

        const players: RoomPlayerRecord[] = [hostPlayer];
        if (isSolo) {
          const botCount =
            typeof msg.botCount === 'number'
              ? Math.max(1, Math.min(5, Math.floor(msg.botCount)))
              : 3;
          for (let i = 0; i < botCount; i++) {
            players.push({
              id: `bot_${randomUUID().slice(0, 8)}`,
              name: `${BOT_NAMES[i % BOT_NAMES.length]} (บอท)`,
              avatarId: (avatarId + i + 1) % 10,
              isBot: true,
              connected: true,
              isHost: false,
              token: '',
            });
          }
        }

        const room: GameRoom = {
          code,
          hostId: playerId,
          isPublic,
          players,
          game: isSolo ? createInitialGameState(players) : null,
          nopeTimer: null,
          botTimer: null,
          updatedAt: Date.now(),
        };
        rooms.set(code, room);

        session.roomCode = code;
        session.playerId = playerId;

        safeSend(ws, {
          type: 'SESSION_JOINED',
          roomCode: code,
          playerId,
          token,
        });
        broadcastRoomState(room);
        broadcastRoomList();
        if (isSolo) {
          syncRoomTimersAndBots(room);
        }
        return;
      }

      if (type === 'JOIN_ROOM') {
        const rawCode =
          typeof msg.roomCode === 'string'
            ? msg.roomCode.trim().toUpperCase()
            : '';
        const room = rooms.get(rawCode);
        if (!room) {
          safeSend(ws, {
            type: 'ERROR',
            message: `ไม่พบห้องรหัส "${rawCode}"`,
          });
          return;
        }

        const guestId =
          typeof msg.guestId === 'string' &&
          msg.guestId.length >= 6 &&
          msg.guestId.length <= 64
            ? msg.guestId
            : undefined;
        const reconnectToken =
          typeof msg.token === 'string' ? msg.token : undefined;

        // Check reconnect token first, then persistent Guest ID so link clicks reclaim seat cleanly
        const existing = room.players.find(
          (p) =>
            !p.isBot &&
            ((reconnectToken && p.token === reconnectToken) ||
              (guestId && p.guestId === guestId)),
        );
        if (existing) {
          handleClientLeave(session);
          existing.connected = true;
          if (!room.game && typeof msg.playerName === 'string') {
            existing.name = sanitizeName(msg.playerName, existing.name);
          }
          if (!room.game && typeof msg.avatarId === 'number') {
            existing.avatarId = Math.max(0, Math.min(9, Math.floor(msg.avatarId)));
          }
          if (typeof msg.isGuest === 'boolean') {
            existing.isGuest = msg.isGuest;
          }
          if (room.game) {
            const gp = room.game.players.find((p) => p.id === existing.id);
            if (gp) gp.connected = true;
          }
          session.roomCode = room.code;
          session.playerId = existing.id;
          safeSend(ws, {
            type: 'SESSION_JOINED',
            roomCode: room.code,
            playerId: existing.id,
            token: existing.token,
          });
          broadcastRoomState(room);
          return;
        }

        if (room.game && room.game.phase === 'PLAYING') {
          safeSend(ws, {
            type: 'ERROR',
            message: 'ห้องนี้เริ่มเกมไปแล้ว กรุณารอตาถัดไปหรือสร้างห้องใหม่',
          });
          return;
        }

        if (room.players.length >= 10) {
          safeSend(ws, {
            type: 'ERROR',
            message: 'ห้องเต็มแล้ว (สูงสุด 10 คน)',
          });
          return;
        }

        handleClientLeave(session);
        const playerId = randomUUID();
        const token = randomUUID();
        const name = sanitizeName(
          msg.playerName,
          `ผู้เล่น ${room.players.length + 1}`,
        );
        const avatarId =
          typeof msg.avatarId === 'number'
            ? Math.max(0, Math.min(9, Math.floor(msg.avatarId)))
            : room.players.length % 10;
        const isGuest = msg.isGuest !== false;

        room.players.push({
          id: playerId,
          name,
          avatarId,
          isBot: false,
          connected: true,
          isHost: false,
          isGuest,
          token,
          guestId,
        });
        room.updatedAt = Date.now();

        session.roomCode = room.code;
        session.playerId = playerId;

        safeSend(ws, {
          type: 'SESSION_JOINED',
          roomCode: room.code,
          playerId,
          token,
        });
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'LEAVE_ROOM') {
        handleClientLeave(session);
        safeSend(ws, { type: 'LEFT_ROOM' });
        safeSend(ws, { type: 'ROOM_LIST', rooms: getPublicRooms() });
        return;
      }

      // All following actions require being in a room
      if (!session.roomCode || !session.playerId) {
        safeSend(ws, { type: 'ERROR', message: 'คุณยังไม่ได้อยู่ในห้องเกม' });
        return;
      }

      const room = rooms.get(session.roomCode);
      if (!room) {
        safeSend(ws, { type: 'ERROR', message: 'ห้องเกมถูกปิดแล้ว' });
        return;
      }

      if (type === 'ADD_BOT') {
        if (room.hostId !== session.playerId || room.game) return;
        if (room.players.length >= 10) {
          safeSend(ws, { type: 'ERROR', message: 'ผู้เล่นครบ 10 คนแล้ว' });
          return;
        }
        const botCount = room.players.filter((p) => p.isBot).length;
        room.players.push({
          id: `bot_${randomUUID().slice(0, 8)}`,
          name: `${BOT_NAMES[botCount % BOT_NAMES.length]} (บอท)`,
          avatarId: (room.players.length + 2) % 10,
          isBot: true,
          connected: true,
          isHost: false,
          token: '',
        });
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'REMOVE_BOT') {
        if (room.hostId !== session.playerId || room.game) return;
        const botId = typeof msg.botId === 'string' ? msg.botId : '';
        room.players = room.players.filter(
          (p) => !(p.isBot && p.id === botId),
        );
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'UPDATE_PROFILE') {
        if (room.game) return;
        const player = room.players.find(
          (p) => !p.isBot && p.id === session.playerId,
        );
        if (!player) return;
        player.name = sanitizeName(msg.playerName, player.name);
        if (typeof msg.avatarId === 'number' && Number.isFinite(msg.avatarId)) {
          player.avatarId = Math.max(0, Math.min(9, Math.floor(msg.avatarId)));
        }
        if (typeof msg.isGuest === 'boolean') {
          player.isGuest = msg.isGuest;
        }
        room.updatedAt = Date.now();
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'SET_ROOM_VISIBILITY') {
        if (room.hostId !== session.playerId) return;
        room.isPublic = Boolean(msg.isPublic);
        room.updatedAt = Date.now();
        broadcastRoomState(room);
        broadcastRoomList();
        return;
      }

      if (type === 'START_GAME' || type === 'REMATCH') {
        if (room.hostId !== session.playerId) {
          safeSend(ws, {
            type: 'ERROR',
            message: 'เฉพาะหัวหน้าห้องเท่านั้นที่เริ่มเกมได้',
          });
          return;
        }
        if (room.players.length < 2) {
          safeSend(ws, {
            type: 'ERROR',
            message: 'ต้องมีผู้เล่นอย่างน้อย 2 คน (เชิญเพื่อนหรือเพิ่มบอท)',
          });
          return;
        }
        clearRoomTimers(room);
        room.game = createInitialGameState(room.players);
        room.updatedAt = Date.now();
        broadcastRoomState(room);
        broadcastRoomList();
        syncRoomTimersAndBots(room);
        return;
      }

      if (type === 'GAME_ACTION') {
        if (!room.game) {
          safeSend(ws, { type: 'ERROR', message: 'เกมยังไม่เริ่มต้น' });
          return;
        }
        const rawAction = msg.action as Record<string, unknown> | undefined;
        if (!rawAction || typeof rawAction.type !== 'string') return;

        // Bind playerId strictly to authenticated session.playerId
        const pid = session.playerId;
        let gameAction: GameAction | null = null;

        switch (rawAction.type) {
          case 'PLAY_CARDS':
            if (Array.isArray(rawAction.cardIds)) {
              gameAction = {
                type: 'PLAY_CARDS',
                playerId: pid,
                cardIds: rawAction.cardIds.filter(
                  (id): id is string => typeof id === 'string',
                ),
                targetId:
                  typeof rawAction.targetId === 'string'
                    ? rawAction.targetId
                    : undefined,
                namedCardType:
                  typeof rawAction.namedCardType === 'string'
                    ? (rawAction.namedCardType as CardType)
                    : undefined,
              };
            }
            break;
          case 'PLAY_NOPE':
            if (typeof rawAction.cardId === 'string') {
              gameAction = {
                type: 'PLAY_NOPE',
                playerId: pid,
                cardId: rawAction.cardId,
              };
            }
            break;
          case 'DRAW_CARD':
            gameAction = { type: 'DRAW_CARD', playerId: pid };
            break;
          case 'SUBMIT_ALTER_FUTURE':
            if (Array.isArray(rawAction.orderedCardIds)) {
              gameAction = {
                type: 'SUBMIT_ALTER_FUTURE',
                playerId: pid,
                orderedCardIds: rawAction.orderedCardIds.filter(
                  (id): id is string => typeof id === 'string',
                ),
              };
            }
            break;
          case 'SUBMIT_FAVOR_CARD':
            if (typeof rawAction.cardId === 'string') {
              gameAction = {
                type: 'SUBMIT_FAVOR_CARD',
                playerId: pid,
                cardId: rawAction.cardId,
              };
            }
            break;
          case 'SUBMIT_DEFUSE_INSERT':
            if (typeof rawAction.insertIndex === 'number') {
              gameAction = {
                type: 'SUBMIT_DEFUSE_INSERT',
                playerId: pid,
                insertIndex: rawAction.insertIndex,
              };
            }
            break;
          case 'SUBMIT_FIVE_PICK':
            if (typeof rawAction.cardId === 'string') {
              gameAction = {
                type: 'SUBMIT_FIVE_PICK',
                playerId: pid,
                cardId: rawAction.cardId,
              };
            }
            break;
          case 'DISMISS_REVEAL':
            gameAction = { type: 'DISMISS_REVEAL', playerId: pid };
            break;
        }

        if (!gameAction) {
          safeSend(ws, { type: 'ERROR', message: 'คำสั่งเกมไม่ถูกต้อง' });
          return;
        }

        const res = applyGameAction(room.game, gameAction);
        if (res.error) {
          safeSend(ws, { type: 'ERROR', message: res.error });
          return;
        }
        room.game = res.state;
        room.updatedAt = Date.now();
        broadcastRoomState(room);
        syncRoomTimersAndBots(room);
      }
    });

    ws.on('close', () => {
      clients.delete(session);
      handleClientLeave(session);
    });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Exploding Kittens server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
