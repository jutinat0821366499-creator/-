import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Globe,
  Link2,
  Lock,
  Play,
  Share2,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { LobbyPlayer } from '../game/types.ts';
import { CatAvatar } from './CardArtwork.tsx';

interface RoomLobbyProps {
  roomCode: string;
  isPublic: boolean;
  myPlayerId: string;
  hostId: string;
  players: LobbyPlayer[];
  playerName: string;
  avatarId: number;
  errorMsg: string | null;
  onUpdateProfile: (name: string, avatarId: number) => void;
  onToggleVisibility: (isPublic: boolean) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
}

export const RoomLobby: React.FC<RoomLobbyProps> = ({
  roomCode,
  isPublic,
  myPlayerId,
  hostId,
  players,
  playerName,
  avatarId,
  errorMsg,
  onUpdateProfile,
  onToggleVisibility,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeaveRoom,
  onOpenRules,
}) => {
  const [copied, setCopied] = useState(false);
  const [draftName, setDraftName] = useState(playerName);
  const isHost = myPlayerId === hostId;
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${roomCode}`
      : `/?room=${roomCode}`;

  useEffect(() => {
    setDraftName(playerName);
  }, [playerName]);

  const deckTierLabel =
    players.length <= 3
      ? 'ชุด 2–3 คน (ใช้เฉพาะการ์ดอุ้งเท้าแมว)'
      : players.length <= 7
        ? 'ชุด 4–7 คน (ใช้เฉพาะการ์ดไม่มีอุ้งเท้า)'
        : 'ชุด 8–10 คน (ใช้การ์ดครบทั้ง 120 ใบ)';

  const handleCopyInvite = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = inviteUrl;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await handleCopyInvite();
      return;
    }
    try {
      await navigator.share({
        title: `ชวนเล่นเหมียวระเบิด · ห้อง ${roomCode}`,
        text: `กดเข้าลิงก์นี้เพื่อร่วมห้องเล่นเหมียวระเบิดได้เลย (ไม่ต้องลงทะเบียน)`,
        url: inviteUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleApplyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!trimmed) return;
    onUpdateProfile(trimmed, avatarId);
  };

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#FAF6F1] text-[#2B3245] flex flex-col">
      <img
        src="/src/assets/images/table_bg_1795782606902.jpg"
        alt="พื้นหลังโต๊ะเกมซากุระ"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
      />

      {/* Top Perimeter Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 bg-white/90 border-b border-[#2B3245]/10">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="h-10 px-3 sm:px-4 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 text-sm font-semibold flex items-center gap-2 hover:bg-[#F3E4D4] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">ออกจากห้อง</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="text-xs text-[#6C7286] hidden sm:inline">รหัสห้อง</span>
          <span
            data-testid="lobby-room-code"
            className="font-mono-num text-lg sm:text-xl font-bold tracking-widest text-[#2B3245]"
          >
            {roomCode}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="h-9 px-3 rounded-xl bg-[#F3E4D4] text-xs font-semibold text-[#2B3245] flex items-center gap-1.5 hover:bg-[#ebd4bd] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์ชวนเพื่อน'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenRules}
          className="h-10 px-3 sm:px-4 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 text-sm font-semibold flex items-center gap-2 hover:bg-[#F3E4D4] transition-colors cursor-pointer shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          <span className="hidden sm:inline">กติกา</span>
        </button>
      </header>

      {/* Center Lobby Area */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <div className="w-full max-w-4xl bg-white/95 border border-[#2B3245]/12 rounded-2xl shadow-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2B3245]/10 pb-4">
            <div>
              <h1 className="text-2xl font-bold font-display">
                ห้องเตรียมตัวเหมียวระเบิด
              </h1>
              <p className="text-xs text-[#6C7286] mt-1">
                ผู้เล่น <span className="tabular-nums font-bold text-[#2B3245]">{players.length}/10</span> คน · {deckTierLabel}
              </p>
            </div>

            {isHost && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={players.length >= 10}
                  onClick={onAddBot}
                  className="h-11 px-4 rounded-xl bg-[#F3E4D4] text-[#2B3245] text-sm font-semibold flex items-center gap-2 hover:bg-[#ebd4bd] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>เพิ่มบอท</span>
                </button>
                <button
                  type="button"
                  disabled={players.length < 2}
                  onClick={onStartGame}
                  className="h-11 px-6 rounded-xl bg-[#3E455B] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#2B3245] disabled:opacity-45 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>เริ่มเกมเลย!</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Invite Link & Instant Guest Name Customization */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 bg-[#FAF6F1] border border-[#2B3245]/10 rounded-xl p-3.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <Link2 className="w-4 h-4 text-[#3E455B] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#2B3245]">
                    Room Link (เพื่อนกดเข้าแบบ Guest ได้ทันที)
                  </span>
                  {isHost ? (
                    <button
                      type="button"
                      onClick={() => onToggleVisibility(!isPublic)}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white border border-[#2B3245]/12 text-[#3E455B] hover:bg-[#F3E4D4] flex items-center gap-1 cursor-pointer"
                    >
                      {isPublic ? (
                        <>
                          <Globe className="w-3 h-3" />
                          <span>สาธารณะ</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>เฉพาะลิงก์</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#6C7286] flex items-center gap-1">
                      {isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      <span>{isPublic ? 'ห้องสาธารณะ' : 'เฉพาะคนมีลิงก์'}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    onClick={(e) => e.currentTarget.select()}
                    aria-label="ลิงก์เชิญเข้าห้อง"
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white border border-[#2B3245]/12 text-[11px] font-mono-num text-[#3E455B] focus:outline-none"
                  />
                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      title="แชร์ลิงก์"
                      aria-label="แชร์ลิงก์ห้อง"
                      className="h-8 px-2.5 rounded-lg bg-[#3E455B] text-white text-[11px] font-semibold hover:bg-[#2B3245] flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>แชร์</span>
                    </button>
                  )}
                </div>
                {typeof window !== 'undefined' &&
                  window.location.hostname.startsWith('ais-dev-') && (
                    <p className="mt-1 text-[11px] text-[#6C7286]">
                      หากส่งให้เพื่อนเปิดจากเครื่องอื่น ให้เปิดผ่านปุ่ม Share สาธารณะของ AI Studio ก่อนสร้างห้อง เพื่อไม่ให้ติดหน้าล็อกอินผู้พัฒนา
                    </p>
                  )}
              </div>
            </div>

            <form onSubmit={handleApplyProfile} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onUpdateProfile(draftName.trim() || playerName, (avatarId + 1) % 10)}
                title="แตะเพื่อเปลี่ยนลายแมว"
                aria-label="เปลี่ยนลายแมวในห้อง"
                className="rounded-full p-0.5 border-2 border-[#E8A838] hover:scale-105 transition-transform cursor-pointer shrink-0"
              >
                <CatAvatar avatarId={avatarId} size={36} />
              </button>
              <div className="flex-1 min-w-0">
                <label htmlFor="lobby-name-input" className="block text-[11px] font-semibold text-[#6C7286]">
                  เปลี่ยนชื่อเล่นของคุณในห้องนี้
                </label>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <input
                    id="lobby-name-input"
                    type="text"
                    maxLength={20}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="ใส่ชื่อเล่น..."
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white border border-[#2B3245]/12 text-xs font-medium text-[#2B3245] focus:outline-none focus:ring-2 focus:ring-[#3E455B]"
                  />
                  <button
                    type="submit"
                    disabled={!draftName.trim() || draftName.trim() === playerName}
                    className="h-8 px-3 rounded-lg bg-[#3E455B] text-white text-xs font-semibold hover:bg-[#2B3245] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                  >
                    เปลี่ยนชื่อ
                  </button>
                </div>
              </div>
            </form>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-4 py-2.5 rounded-xl bg-[#FFF0EE] border border-[#F5B8B2] text-[#D94336] text-xs font-semibold"
            >
              {errorMsg}
            </div>
          )}

          {/* 10 Seats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }, (_, idx) => {
              const p = players[idx];
              if (!p) {
                return (
                  <div
                    key={`empty_${idx}`}
                    className="h-28 rounded-xl border border-dashed border-[#2B3245]/15 bg-[#FAF6F1]/70 flex flex-col items-center justify-center text-xs text-[#6C7286]"
                  >
                    <span>ที่นั่งว่าง #{idx + 1}</span>
                  </div>
                );
              }
              const isMe = p.id === myPlayerId;
              return (
                <div
                  key={p.id}
                  className={`relative h-28 rounded-xl border p-3 flex flex-col items-center justify-center gap-2 ${
                    isMe
                      ? 'bg-[#F3E4D4]/70 border-[#E8A838]'
                      : 'bg-[#FAF6F1] border-[#2B3245]/12'
                  }`}
                >
                  {p.isHost && (
                    <span
                      title="หัวหน้าห้อง"
                      className="absolute top-2 left-2 text-[#E8A838]"
                    >
                      <Crown className="w-4 h-4" />
                    </span>
                  )}
                  {isHost && p.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(p.id)}
                      aria-label={`ลบ ${p.name}`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg text-[#6C7286] hover:text-[#D94336] hover:bg-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <CatAvatar avatarId={p.avatarId} size={44} />
                  <div className="text-center min-w-0 w-full">
                    <div className="text-xs font-bold text-[#2B3245] truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-[#6C7286] flex items-center justify-center gap-1">
                      {p.isBot && <Bot className="w-3 h-3" />}
                      <span>
                        {isMe
                          ? p.isGuest === false
                            ? 'คุณ'
                            : 'คุณ (Guest)'
                          : p.isBot
                            ? 'บอท AI'
                            : p.isGuest === false
                              ? 'พร้อมเล่น'
                              : 'Guest พร้อมเล่น'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {!isHost && (
            <p className="text-center text-sm text-[#6C7286]">
              กำลังรอหัวหน้าห้องกด “เริ่มเกมเลย!” (เมื่อมีผู้เล่น 2–10 คน)
            </p>
          )}
        </div>
      </div>
    </main>
  );
};
