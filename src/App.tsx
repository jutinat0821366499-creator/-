import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameTable } from './components/GameTable.tsx';
import { RoomLobby } from './components/RoomLobby.tsx';
import { RulesModal } from './components/RulesModal.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import {
  auth,
  ensureUserProfile,
  recordMatchOutcome,
  sanitizeDisplayName,
  signInWithGoogle,
  signOutUser,
  subscribeUserProfile,
  updateUserProfileIdentity,
  type UserProfile,
} from './firebase.ts';
import { soundFX } from './game/sound.ts';
import type {
  ClientGameView,
  GameAction,
  LobbyPlayer,
  PublicRoomSummary,
  RoomPreviewSummary,
} from './game/types.ts';

interface RoomSessionState {
  roomCode: string;
  isPublic: boolean;
  hostId: string;
  myPlayerId: string;
  lobbyPlayers: LobbyPlayer[];
  game: ClientGameView | null;
}

const GUEST_ID_KEY = 'ek_guest_id';
const GUEST_NAME_KEY = 'ek_guest_name';
const GUEST_AVATAR_KEY = 'ek_avatar_id';
const ROOM_SESSION_KEY = 'ek_room_session';

function readOrCreateGuestId(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY);
    if (existing && existing.length >= 6 && existing.length <= 64) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `gst_${crypto.randomUUID()}`
        : `gst_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    window.localStorage.setItem(GUEST_ID_KEY, generated);
    return generated;
  } catch {
    return `gst_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
  }
}

function readGuestName(): string {
  try {
    const saved = window.localStorage.getItem(GUEST_NAME_KEY);
    if (saved && saved.trim().length > 0) {
      return sanitizeDisplayName(saved);
    }
  } catch {
    // Ignore storage access errors
  }
  const num = Math.floor(10 + Math.random() * 89);
  return `เหมียว_${num}`;
}

function readGuestAvatar(): number {
  try {
    const saved = window.localStorage.getItem(GUEST_AVATAR_KEY);
    const parsed = saved ? Number(saved) : NaN;
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 9) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return Math.floor(Math.random() * 10);
}

function readSavedRoomSession(
  autostartParam: boolean,
  roomQueryParam: string,
): { roomCode: string; token: string } | null {
  if (autostartParam) return null;
  try {
    const raw = window.sessionStorage.getItem(ROOM_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { roomCode?: unknown; token?: unknown };
    if (
      typeof parsed.roomCode === 'string' &&
      typeof parsed.token === 'string' &&
      (!roomQueryParam || parsed.roomCode === roomQueryParam)
    ) {
      return { roomCode: parsed.roomCode, token: parsed.token };
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export default function App() {
  const searchParams = new URLSearchParams(window.location.search);
  const autostartParam = searchParams.get('autostart') === '1';
  const queryRoom = (searchParams.get('room') ?? '').trim().toUpperCase();
  const pathRoomMatch = window.location.pathname.match(
    /^\/room\/([A-Za-z0-9]{4,8})\/?$/,
  );
  const roomQueryParam =
    queryRoom || (pathRoomMatch ? pathRoomMatch[1].toUpperCase() : '');

  const [guestId] = useState<string>(readOrCreateGuestId);
  const [playerName, setPlayerName] = useState<string>(readGuestName);
  const [avatarId, setAvatarId] = useState<number>(readGuestAvatar);
  const [createRoomPublic, setCreateRoomPublic] = useState<boolean>(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [connected, setConnected] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [roomState, setRoomState] = useState<RoomSessionState | null>(null);
  const [linkedRoomPreview, setLinkedRoomPreview] =
    useState<RoomPreviewSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const sessionTokenRef = useRef<{ roomCode: string; token: string } | null>(
    readSavedRoomSession(autostartParam, roomQueryParam),
  );
  const didAutostartRef = useRef(false);
  const pendingQueueRef = useRef<string[]>([]);
  const playerNameRef = useRef(playerName);
  const avatarIdRef = useRef(avatarId);
  const isGuestRef = useRef(!authUser);
  const syncedUidRef = useRef<string | null>(null);
  const lastRecordedMatchKeyRef = useRef<string | null>(null);
  const roomStateRef = useRef(roomState);

  playerNameRef.current = playerName;
  avatarIdRef.current = avatarId;
  isGuestRef.current = !authUser;
  roomStateRef.current = roomState;

  // Firebase Auth & Firestore UserProfile subscription
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        syncedUidRef.current = null;
        setUserProfile(null);
        return;
      }

      void ensureUserProfile(user, avatarIdRef.current)
        .then(() => {
          unsubProfile = subscribeUserProfile(
            user.uid,
            (profile) => {
              setUserProfile(profile);
              if (profile && syncedUidRef.current !== profile.uid) {
                syncedUidRef.current = profile.uid;
                setPlayerName(profile.displayName);
                setAvatarId(profile.avatarId);
                const active = roomStateRef.current;
                if (active && !active.game && wsRef.current?.readyState === WebSocket.OPEN) {
                  wsRef.current.send(
                    JSON.stringify({
                      type: 'UPDATE_PROFILE',
                      playerName: profile.displayName,
                      avatarId: profile.avatarId,
                      isGuest: false,
                    }),
                  );
                }
              }
            },
            () => {
              setErrorMsg('ไม่สามารถโหลดโปรไฟล์ผู้เล่นได้ในขณะนี้');
            },
          );
        })
        .catch(() => {
          setErrorMsg('ไม่สามารถสร้างหรือโหลดบัญชีผู้เล่นได้ กรุณาลองใหม่อีกครั้ง');
        });
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, []);

  const sendWs = useCallback((payload: unknown) => {
    const serialized = JSON.stringify(payload);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    } else {
      pendingQueueRef.current.push(serialized);
    }
  }, []);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        setConnected(true);
        setErrorMsg(null);

        while (pendingQueueRef.current.length > 0) {
          const queued = pendingQueueRef.current.shift();
          if (queued) ws.send(queued);
        }

        // Reconnect into active room if socket dropped
        if (sessionTokenRef.current) {
          ws.send(
            JSON.stringify({
              type: 'JOIN_ROOM',
              roomCode: sessionTokenRef.current.roomCode,
              token: sessionTokenRef.current.token,
              guestId,
              isGuest: isGuestRef.current,
              playerName: playerNameRef.current,
              avatarId: avatarIdRef.current,
            }),
          );
          return;
        }

        if (!didAutostartRef.current) {
          didAutostartRef.current = true;
          if (autostartParam) {
            ws.send(
              JSON.stringify({
                type: 'CREATE_SOLO_PRACTICE',
                guestId,
                isGuest: isGuestRef.current,
                playerName: playerNameRef.current,
                avatarId: avatarIdRef.current,
                botCount: 3,
              }),
            );
          } else if (roomQueryParam) {
            ws.send(
              JSON.stringify({
                type: 'JOIN_ROOM',
                roomCode: roomQueryParam,
                guestId,
                isGuest: isGuestRef.current,
                playerName: playerNameRef.current,
                avatarId: avatarIdRef.current,
              }),
            );
          }
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as Record<
            string,
            unknown
          >;
          if (msg.type === 'ROOM_LIST' && Array.isArray(msg.rooms)) {
            setPublicRooms(msg.rooms as PublicRoomSummary[]);
          } else if (msg.type === 'SESSION_JOINED') {
            const nextSession = {
              roomCode: msg.roomCode as string,
              token: msg.token as string,
            };
            sessionTokenRef.current = nextSession;
            try {
              window.sessionStorage.setItem(
                ROOM_SESSION_KEY,
                JSON.stringify(nextSession),
              );
            } catch {
              // Ignore storage errors
            }
            setLinkedRoomPreview(null);
            setErrorMsg(null);
          } else if (msg.type === 'ROOM_STATE') {
            setRoomState({
              roomCode: msg.roomCode as string,
              isPublic: msg.isPublic !== false,
              hostId: msg.hostId as string,
              myPlayerId: msg.myPlayerId as string,
              lobbyPlayers: msg.lobbyPlayers as LobbyPlayer[],
              game: (msg.game as ClientGameView | null) ?? null,
            });
            setLinkedRoomPreview(null);
            setErrorMsg(null);
          } else if (msg.type === 'LEFT_ROOM') {
            sessionTokenRef.current = null;
            try {
              window.sessionStorage.removeItem(ROOM_SESSION_KEY);
            } catch {
              // Ignore storage errors
            }
            setRoomState(null);
            setPaused(false);
          } else if (msg.type === 'ERROR' && typeof msg.message === 'string') {
            // If reconnect token failed (room expired/closed), clear stored session
            if (!roomStateRef.current) {
              sessionTokenRef.current = null;
              try {
                window.sessionStorage.removeItem(ROOM_SESSION_KEY);
              } catch {
                // Ignore storage errors
              }
              if (roomQueryParam) {
                void fetch(`/api/rooms/${encodeURIComponent(roomQueryParam)}`)
                  .then((r) => (r.ok ? r.json() : null))
                  .then((preview: RoomPreviewSummary | null) => {
                    if (preview) setLinkedRoomPreview(preview);
                  })
                  .catch(() => {
                    // Ignore preview fetch errors
                  });
              }
            }
            setErrorMsg(msg.message);
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(connect, 1200);
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  // Record match outcome to Firestore once per finished game when signed in
  useEffect(() => {
    const game = roomState?.game;
    if (!game || game.phase !== 'GAME_OVER') {
      lastRecordedMatchKeyRef.current = null;
      return;
    }
    if (!authUser || !userProfile) return;

    const matchKey = `${roomState.roomCode}:${game.turnCount}:${game.winnerId ?? ''}`;
    if (lastRecordedMatchKeyRef.current === matchKey) return;
    lastRecordedMatchKeyRef.current = matchKey;

    const me = game.players.find((p) => p.id === game.myPlayerId);
    void recordMatchOutcome(authUser.uid, userProfile, {
      won: game.winnerId === game.myPlayerId,
      defusesUsed: me?.defusesUsed ?? 0,
    }).catch(() => {
      // Errors are already logged by handleFirestoreError; avoid disrupting post-game UI
    });
  }, [roomState, authUser, userProfile]);

  // Sync document.body.dataset.state for predictable Game Shell state tracking
  useEffect(() => {
    if (!roomState) {
      document.body.dataset.state = 'title';
    } else if (!roomState.game) {
      document.body.dataset.state = 'lobby';
    } else if (roomState.game.phase === 'GAME_OVER') {
      document.body.dataset.state = 'gameover';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [roomState, paused]);

  const handleToggleMute = useCallback(() => {
    const next = soundFX.toggleMute();
    setMuted(next);
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        setErrorMsg(
          'เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาอนุญาตป๊อปอัปหรือลองใหม่อีกครั้ง',
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    try {
      await signOutUser();
      const num = Math.floor(10 + Math.random() * 89);
      setPlayerName(`เหมียว_${num}`);
    } catch {
      setErrorMsg('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handlePlayerNameChange = useCallback(
    (nextName: string) => {
      setPlayerName(nextName);
      if (!authUser && nextName.trim().length > 0) {
        try {
          window.localStorage.setItem(GUEST_NAME_KEY, nextName);
        } catch {
          // Ignore storage errors
        }
      }
    },
    [authUser],
  );

  const handleAvatarChange = useCallback(
    (nextId: number) => {
      setAvatarId(nextId);
      if (!authUser) {
        try {
          window.localStorage.setItem(GUEST_AVATAR_KEY, String(nextId));
        } catch {
          // Ignore storage errors
        }
      } else {
        void updateUserProfileIdentity(
          authUser.uid,
          playerNameRef.current,
          nextId,
        ).catch(() => {
          setErrorMsg('บันทึกรูปโปรไฟล์ไม่สำเร็จ');
        });
      }
    },
    [authUser],
  );

  const handleSaveProfileName = useCallback(async () => {
    const cleaned = sanitizeDisplayName(playerNameRef.current);
    setPlayerName(cleaned);
    if (!authUser) {
      try {
        window.localStorage.setItem(GUEST_NAME_KEY, cleaned);
      } catch {
        // Ignore storage errors
      }
    } else {
      try {
        await updateUserProfileIdentity(
          authUser.uid,
          cleaned,
          avatarIdRef.current,
        );
      } catch {
        setErrorMsg('บันทึกชื่อผู้เล่นไม่สำเร็จ');
      }
    }
  }, [authUser]);

  const handleUpdateLobbyProfile = useCallback(
    (nextName: string, nextAvatarId: number) => {
      const cleaned = sanitizeDisplayName(nextName);
      setPlayerName(cleaned);
      setAvatarId(nextAvatarId);
      sendWs({
        type: 'UPDATE_PROFILE',
        playerName: cleaned,
        avatarId: nextAvatarId,
        isGuest: !authUser,
      });
      if (!authUser) {
        try {
          window.localStorage.setItem(GUEST_NAME_KEY, cleaned);
          window.localStorage.setItem(GUEST_AVATAR_KEY, String(nextAvatarId));
        } catch {
          // Ignore storage errors
        }
      } else {
        void updateUserProfileIdentity(authUser.uid, cleaned, nextAvatarId).catch(
          () => {
            setErrorMsg('บันทึกโปรไฟล์ไม่สำเร็จ');
          },
        );
      }
    },
    [authUser, sendWs],
  );

  const handleCreateRoom = useCallback(() => {
    setErrorMsg(null);
    sendWs({
      type: 'CREATE_ROOM',
      guestId,
      isGuest: !authUser,
      playerName: sanitizeDisplayName(playerName),
      avatarId,
      isPublic: createRoomPublic,
    });
  }, [sendWs, guestId, authUser, playerName, avatarId, createRoomPublic]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      setErrorMsg(null);
      sendWs({
        type: 'JOIN_ROOM',
        roomCode: code,
        guestId,
        isGuest: !authUser,
        playerName: sanitizeDisplayName(playerName),
        avatarId,
      });
    },
    [sendWs, guestId, authUser, playerName, avatarId],
  );

  const handleStartSoloPractice = useCallback(() => {
    setErrorMsg(null);
    sendWs({
      type: 'CREATE_SOLO_PRACTICE',
      guestId,
      isGuest: !authUser,
      playerName: sanitizeDisplayName(playerName),
      avatarId,
      botCount: 3,
    });
  }, [sendWs, guestId, authUser, playerName, avatarId]);

  // Global keyboard shortcuts: M = mute, Enter/Space on title = create room
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInteractive =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'BUTTON' ||
        target?.tagName === 'A';
      if (inInteractive) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (
        !roomState &&
        !rulesOpen &&
        connected &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        handleCreateRoom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roomState, rulesOpen, connected, handleToggleMute, handleCreateRoom]);

  const handleSendAction = useCallback(
    (action: Omit<GameAction, 'playerId'>) => {
      setErrorMsg(null);
      sendWs({ type: 'GAME_ACTION', action });
    },
    [sendWs],
  );

  const handleLeaveRoom = useCallback(() => {
    sessionTokenRef.current = null;
    try {
      window.sessionStorage.removeItem(ROOM_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (
      window.location.search.includes('room=') ||
      window.location.pathname.startsWith('/room/')
    ) {
      window.history.replaceState(null, '', '/');
    }
    setLinkedRoomPreview(null);
    sendWs({ type: 'LEAVE_ROOM' });
    setRoomState(null);
    setPaused(false);
    setErrorMsg(null);
  }, [sendWs]);

  return (
    <>
      {!roomState && (
        <TitleScreen
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          onSaveProfileName={handleSaveProfileName}
          avatarId={avatarId}
          onAvatarChange={handleAvatarChange}
          isPublicRoom={createRoomPublic}
          onPublicRoomChange={setCreateRoomPublic}
          linkedRoomPreview={linkedRoomPreview}
          authUser={authUser}
          authReady={authReady}
          authBusy={authBusy}
          userProfile={userProfile}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          publicRooms={publicRooms}
          connected={connected}
          errorMsg={errorMsg}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onStartSoloPractice={handleStartSoloPractice}
          onRefreshRooms={() => sendWs({ type: 'LIST_ROOMS' })}
          initialRoomCode={roomQueryParam}
        />
      )}

      {roomState && !roomState.game && (
        <RoomLobby
          roomCode={roomState.roomCode}
          isPublic={roomState.isPublic}
          myPlayerId={roomState.myPlayerId}
          hostId={roomState.hostId}
          players={roomState.lobbyPlayers}
          playerName={playerName}
          avatarId={avatarId}
          errorMsg={errorMsg}
          onUpdateProfile={handleUpdateLobbyProfile}
          onToggleVisibility={(nextPublic) =>
            sendWs({ type: 'SET_ROOM_VISIBILITY', isPublic: nextPublic })
          }
          onAddBot={() => sendWs({ type: 'ADD_BOT' })}
          onRemoveBot={(botId) => sendWs({ type: 'REMOVE_BOT', botId })}
          onStartGame={() => sendWs({ type: 'START_GAME' })}
          onLeaveRoom={handleLeaveRoom}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {roomState && roomState.game && (
        <GameTable
          roomCode={roomState.roomCode}
          hostId={roomState.hostId}
          game={roomState.game}
          muted={muted}
          errorMsg={errorMsg}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onSendAction={handleSendAction}
          onRematch={() => sendWs({ type: 'REMATCH' })}
          onLeaveRoom={handleLeaveRoom}
          onPauseChange={setPaused}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}
