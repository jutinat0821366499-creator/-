import type { User } from 'firebase/auth';
import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Globe,
  Link2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UserProfile } from '../firebase.ts';
import type { PublicRoomSummary, RoomPreviewSummary } from '../game/types.ts';
import { CatAvatar } from './CardArtwork.tsx';

interface TitleScreenProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  onSaveProfileName: () => Promise<void>;
  avatarId: number;
  onAvatarChange: (id: number) => void;
  isPublicRoom: boolean;
  onPublicRoomChange: (isPublic: boolean) => void;
  linkedRoomPreview: RoomPreviewSummary | null;
  authUser: User | null;
  authReady: boolean;
  authBusy: boolean;
  userProfile: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  publicRooms: PublicRoomSummary[];
  connected: boolean;
  errorMsg: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartSoloPractice: () => void;
  onRefreshRooms: () => void;
  initialRoomCode?: string;
}

const GoogleLogoIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  onPlayerNameChange,
  onSaveProfileName,
  avatarId,
  onAvatarChange,
  isPublicRoom,
  onPublicRoomChange,
  linkedRoomPreview,
  authUser,
  authReady,
  authBusy,
  userProfile,
  onGoogleSignIn,
  onSignOut,
  publicRooms,
  connected,
  errorMsg,
  muted,
  onToggleMute,
  onOpenRules,
  onCreateRoom,
  onJoinRoom,
  onStartSoloPractice,
  onRefreshRooms,
  initialRoomCode = '',
}) => {
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom(joinCode.trim().toUpperCase());
  };

  const isNameDirty =
    Boolean(authUser && userProfile) &&
    playerName.trim() !== '' &&
    playerName.trim() !== userProfile?.displayName;

  const handleSaveName = async () => {
    await onSaveProfileName();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#FAF6F1] text-[#2B3245] flex flex-col justify-between">
      {/* Full-bleed Illustrated Key Art Backdrop */}
      <img
        src="/src/assets/images/title_bg_1795782606711.jpg"
        alt="ฉากโต๊ะเกมแฟนตาซีซากุระยามเช้า"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
      />
      {/* Soft warm left veil ensuring 4.5:1 contrast over the calm 40% negative space */}
      <div
        className="absolute inset-0 pointer-events-none sm:hidden"
        style={{
          background: 'rgba(250,246,241,0.82)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none hidden sm:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(250,246,241,0.96) 0%, rgba(250,246,241,0.88) 44%, rgba(250,246,241,0.18) 76%, rgba(250,246,241,0.05) 100%)',
        }}
      />

      {/* Compact Top-Right Utility Controls */}
      <div className="relative z-10 flex items-center justify-end gap-2 px-4 sm:px-6 pt-4 flex-wrap">
        {!authUser ? (
          <button
            type="button"
            disabled={!authReady || authBusy}
            onClick={() => void onGoogleSignIn()}
            className="h-10 px-3.5 rounded-xl bg-white/90 border border-[#2B3245]/12 text-[#2B3245] text-xs sm:text-sm font-semibold flex items-center gap-2 hover:bg-white disabled:opacity-50 shadow-sm transition-colors cursor-pointer"
          >
            <GoogleLogoIcon />
            <span>{authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบเก็บสถิติ'}</span>
          </button>
        ) : (
          <div className="h-10 pl-3 pr-1.5 rounded-xl bg-white/90 border border-[#2B3245]/12 text-[#2B3245] text-xs font-semibold flex items-center gap-2.5 shadow-sm">
            <ShieldCheck className="w-4 h-4 text-[#2C8C5E] shrink-0" />
            <span className="tabular-nums hidden sm:inline">
              ชนะ {userProfile?.wins ?? 0} · เล่น {userProfile?.gamesPlayed ?? 0} · ปลดระเบิด {userProfile?.defusesUsed ?? 0}
            </span>
            <span className="tabular-nums sm:hidden">
              ชนะ {userProfile?.wins ?? 0}/{userProfile?.gamesPlayed ?? 0}
            </span>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignOut()}
              title="ออกจากระบบ"
              aria-label="ออกจากระบบ"
              className="h-7 px-2.5 rounded-lg bg-[#FAF6F1] hover:bg-[#F3E4D4] text-[#3E455B] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ออก</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenRules}
          className="h-10 px-3.5 sm:px-4 rounded-xl bg-white/90 border border-[#2B3245]/12 text-[#2B3245] text-xs sm:text-sm font-semibold flex items-center gap-2 hover:bg-white shadow-sm transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>คู่มือกติกา</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          tabIndex={-1}
          aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          className="w-10 h-10 rounded-xl bg-white/90 border border-[#2B3245]/12 text-[#2B3245] flex items-center justify-center hover:bg-white shadow-sm transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Content Anchored in Left Calm Negative Space */}
      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-16 overflow-y-auto">
        <div className="w-full max-w-xl space-y-5 py-2">
          {/* Bespoke Inline SVG Title Lockup */}
          <div>
            <svg
              viewBox="0 0 420 92"
              className="w-full max-w-[390px] h-auto"
              role="img"
              aria-label="เหมียวระเบิด ปาร์ตี้แพ็ค"
            >
              {/* Crown & Bomb Cat Emblem */}
              <g transform="translate(4, 6)">
                <circle cx="38" cy="44" r="34" fill="#F3E4D4" stroke="#2B3245" strokeWidth="2.5" />
                <path d="M22 25 L26 11 L35 20 L38 10 L41 20 L50 11 L54 25 Z" fill="#E8A838" stroke="#2B3245" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="38" cy="48" r="19" fill="#3E455B" stroke="#2B3245" strokeWidth="2.2" />
                <path d="M26 36 L27 28 L34 33 Z M50 36 L49 28 L42 33 Z" fill="#E88C54" stroke="#2B3245" strokeWidth="1.8" />
                <circle cx="32" cy="46" r="2.6" fill="#FAF6F1" />
                <circle cx="44" cy="46" r="2.6" fill="#FAF6F1" />
                <path d="M35 52 Q38 55 41 52" fill="none" stroke="#FAF6F1" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M52 28 Q62 18 67 24" fill="none" stroke="#D94336" strokeWidth="2.8" strokeLinecap="round" />
                <circle cx="68" cy="24" r="3.5" fill="#E8A838" />
              </g>
              {/* Display Wordmark */}
              <text
                x="92"
                y="50"
                fill="#2B3245"
                fontSize="40"
                fontWeight="800"
                style={{ fontFamily: "'Noto Sans Thai', 'Playfair Display', sans-serif" }}
              >
                เหมียวระเบิด
              </text>
              <text
                x="94"
                y="75"
                fill="#6C7286"
                fontSize="14"
                fontWeight="600"
                letterSpacing="0.04em"
              >
                ปาร์ตี้แพ็คออนไลน์ · กดเข้าเล่นได้ทันทีไม่ต้องลงทะเบียน
              </text>
            </svg>
          </div>

          {/* Identity & Main Actions Panel */}
          <div className="bg-white/95 border border-[#2B3245]/12 rounded-2xl p-5 shadow-lg space-y-4">
            {/* Avatar & Name Row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onAvatarChange((avatarId + 1) % 10)}
                  title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์แมว"
                  aria-label="เปลี่ยนรูปโปรไฟล์แมว"
                  className="rounded-full p-0.5 border-2 border-[#E8A838] hover:scale-105 transition-transform cursor-pointer"
                >
                  <CatAvatar avatarId={avatarId} size={48} />
                </button>
                <div className="text-xs text-[#6C7286]">
                  <div className="font-semibold text-[#2B3245]">รูปแมวของคุณ</div>
                  <div>แตะเพื่อสุ่มลาย</div>
                </div>
              </div>

              <div className="flex-1">
                <label htmlFor="player-name-input" className="block text-xs font-semibold text-[#3E455B] mb-1">
                  {authUser ? 'ชื่อโปรไฟล์ในเกม' : 'ชื่อเล่นในเกม (เล่นได้ทันทีไม่ต้องลงทะเบียน)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={20}
                    value={playerName}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    onBlur={() => {
                      if (authUser && isNameDirty) {
                        void handleSaveName();
                      } else if (!authUser) {
                        void onSaveProfileName();
                      }
                    }}
                    placeholder="ใส่ชื่อเล่นของคุณ..."
                    className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/15 text-sm font-medium text-[#2B3245] focus:outline-none focus:ring-2 focus:ring-[#3E455B]"
                  />
                  {authUser && (isNameDirty || savedNotice) && (
                    <button
                      type="button"
                      onClick={() => void handleSaveName()}
                      className="h-11 px-3 rounded-xl bg-[#2C8C5E] text-white text-xs font-semibold flex items-center gap-1 hover:bg-[#23704b] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savedNotice ? 'บันทึกแล้ว' : 'บันทึก'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {linkedRoomPreview && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF6F1] border border-[#E8A838]/60 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Link2 className="w-4 h-4 text-[#E8A838] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#2B3245] truncate">
                      ลิงก์ห้อง {linkedRoomPreview.code}
                      {linkedRoomPreview.exists && linkedRoomPreview.hostName
                        ? ` · โดย ${linkedRoomPreview.hostName}`
                        : ''}
                    </div>
                    <div className="text-[#6C7286]">
                      {!linkedRoomPreview.exists
                        ? 'ไม่พบห้องนี้แล้ว หรือห้องถูกปิดไปแล้ว'
                        : linkedRoomPreview.inProgress
                          ? `กำลังเล่นอยู่ (${linkedRoomPreview.playerCount ?? 0}/${linkedRoomPreview.maxPlayers ?? 10} คน) — รอจบตาแล้วกดเข้าอีกครั้งได้`
                          : `พร้อมเข้าเล่น (${linkedRoomPreview.playerCount ?? 0}/${linkedRoomPreview.maxPlayers ?? 10} คน)`}
                    </div>
                  </div>
                </div>
                {linkedRoomPreview.exists && (
                  <button
                    type="button"
                    onClick={() => onJoinRoom(linkedRoomPreview.code)}
                    className="h-8 px-3 rounded-lg bg-[#3E455B] text-white font-semibold hover:bg-[#2B3245] shrink-0 cursor-pointer"
                  >
                    ลองเข้าห้อง
                  </button>
                )}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-[#FFF0EE] border border-[#F5B8B2] text-[#D94336] text-xs font-semibold"
              >
                {errorMsg}
              </div>
            )}

            {/* Room Visibility Selector (Public vs Link-Only Guest Room) */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#3E455B]">การเข้าถึงห้องที่จะสร้าง</span>
              <div className="inline-flex rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 p-0.5">
                <button
                  type="button"
                  onClick={() => onPublicRoomChange(true)}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isPublicRoom
                      ? 'bg-white text-[#2B3245] shadow-xs'
                      : 'text-[#6C7286] hover:text-[#2B3245]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>สาธารณะ</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPublicRoomChange(false)}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    !isPublicRoom
                      ? 'bg-white text-[#2B3245] shadow-xs'
                      : 'text-[#6C7286] hover:text-[#2B3245]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>เฉพาะลิงก์</span>
                </button>
              </div>
            </div>

            {/* Primary Start CTA + Solo Bot Practice */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onCreateRoom}
                className="h-11 px-5 rounded-xl bg-[#3E455B] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#2B3245] transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>สร้างห้อง &amp; รับลิงก์เชิญ</span>
              </button>

              <button
                type="button"
                onClick={onStartSoloPractice}
                className="h-11 px-5 rounded-xl bg-[#F3E4D4] text-[#2B3245] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#ebd4bd] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bot className="w-4 h-4" />
                <span>เล่นฝึกซ้อมกับบอท</span>
              </button>
            </div>

            {/* Join Room by Code */}
            <form onSubmit={handleJoinSubmit} className="flex items-center gap-2 pt-0.5 min-w-0">
              <label htmlFor="room-code-input" className="sr-only">
                รหัสห้อง 5 หลัก
              </label>
              <input
                id="room-code-input"
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="กรอกรหัสห้อง (เช่น A7K9P)"
                className="flex-1 min-w-0 h-10 px-3 sm:px-3.5 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/15 text-sm font-mono-num uppercase tracking-wider text-[#2B3245] focus:outline-none focus:ring-2 focus:ring-[#3E455B]"
              />
              <button
                type="submit"
                disabled={!joinCode.trim()}
                className="h-10 px-3.5 sm:px-5 rounded-xl bg-white border border-[#2B3245]/20 text-[#2B3245] text-sm font-semibold hover:bg-[#FAF6F1] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                เข้าร่วมห้อง
              </button>
            </form>

            {/* Open Public Rooms */}
            <div className="pt-2 border-t border-[#2B3245]/10">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-[#3E455B] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  ห้องออนไลน์ที่เปิดรับผู้เล่น ({publicRooms.length})
                </span>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  aria-label="รีเฟรชรายการห้อง"
                  className="text-xs text-[#6C7286] hover:text-[#2B3245] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>รีเฟรช</span>
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <p className="text-xs text-[#6C7286] py-0.5">
                  ยังไม่มีห้องที่รอผู้เล่น — กด “สร้างห้องเล่นออนไลน์” เพื่อชวนเพื่อนได้เลย
                </p>
              ) : (
                <div className="space-y-1.5 max-h-24 overflow-y-auto table-scroll">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/10 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num font-bold text-[#2B3245]">
                          {r.code}
                        </span>
                        <span className="text-[#6C7286] truncate">
                          โดย {r.hostName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="tabular-nums text-[#3E455B]">
                          {r.playerCount}/{r.maxPlayers} คน
                        </span>
                        <button
                          type="button"
                          disabled={r.inProgress || r.playerCount >= r.maxPlayers}
                          onClick={() => onJoinRoom(r.code)}
                          className="px-3 py-1 rounded-lg bg-[#3E455B] text-white font-semibold hover:bg-[#2B3245] disabled:opacity-45 cursor-pointer"
                        >
                          {r.inProgress ? 'กำลังเล่น' : 'เข้าห้อง'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Single Flat Borderless Control Hint Line */}
      <div className="relative z-10 px-6 pb-3.5 text-xs text-[#6C7286]">
        <span>Enter สร้างห้องด่วน · M เปิด/ปิดเสียง · รองรับการเล่นข้ามอุปกรณ์แบบเรียลไทม์ 2–10 คน</span>
      </div>
    </main>
  );
};
