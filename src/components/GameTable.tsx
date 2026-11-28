import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Flame,
  Hand,
  Layers,
  Pause,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CARD_CATALOG } from '../game/deck.ts';
import { classifyPlay } from '../game/rules.ts';
import { soundFX } from '../game/sound.ts';
import type { CardType, ClientGameView, GameAction } from '../game/types.ts';
import {
  AlterFutureModal,
  DefuseInsertModal,
  FavorGiveModal,
  FiveDiscardPickModal,
  GameOverModal,
  PauseModal,
  PrivateRevealModal,
  TargetSelectModal,
} from './ActionModals.tsx';
import { CatAvatar } from './CardArtwork.tsx';
import { PlayingCard } from './PlayingCard.tsx';

interface GameTableProps {
  roomCode: string;
  hostId: string;
  game: ClientGameView;
  muted: boolean;
  errorMsg: string | null;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onSendAction: (action: Omit<GameAction, 'playerId'>) => void;
  onRematch: () => void;
  onLeaveRoom: () => void;
  onPauseChange: (paused: boolean) => void;
}

export const GameTable: React.FC<GameTableProps> = ({
  roomCode,
  hostId,
  game,
  muted,
  errorMsg,
  onToggleMute,
  onOpenRules,
  onSendAction,
  onRematch,
  onLeaveRoom,
  onPauseChange,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const me = game.players.find((p) => p.id === game.myPlayerId);
  const currentPlayer = game.players.find((p) => p.id === game.currentPlayerId);
  const isMyTurn =
    game.phase === 'PLAYING' &&
    game.currentPlayerId === game.myPlayerId &&
    Boolean(me?.alive) &&
    !game.pendingNope &&
    !game.pendingStep;

  const opponents = game.players.filter((p) => p.id !== game.myPlayerId);
  const aliveOpponents = opponents.filter((p) => p.alive);

  // Sync Nope countdown clock smoothly while pendingNope is open
  useEffect(() => {
    if (!game.pendingNope) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [game.pendingNope]);

  // Clear invalid selections when hand changes
  useEffect(() => {
    const handIds = new Set(game.myHand.map((c) => c.id));
    setSelectedIds((prev) => prev.filter((id) => handIds.has(id)));
  }, [game.myHand]);

  // Sound cues on key state transitions
  useEffect(() => {
    if (game.phase === 'GAME_OVER') {
      if (game.winnerId === game.myPlayerId) {
        soundFX.playVictory();
      } else {
        soundFX.playExplosion();
      }
    }
  }, [game.phase, game.winnerId, game.myPlayerId]);

  useEffect(() => {
    if (game.pendingNope) {
      if (game.pendingNope.nopeCount > 0) {
        soundFX.playNope();
      } else if (
        game.pendingNope.actionType === 'attack' ||
        game.pendingNope.actionType === 'targeted_attack'
      ) {
        soundFX.playAttack();
      } else {
        soundFX.playCardAction();
      }
    }
  }, [game.pendingNope?.id, game.pendingNope?.nopeCount]);

  useEffect(() => {
    if (game.privateReveal?.type === 'SEE_FUTURE') {
      soundFX.playSeeFuture();
    }
  }, [game.privateReveal?.type, game.privateReveal?.cards.length]);

  useEffect(() => {
    if (game.pendingStep?.type === 'DEFUSE_INSERT') {
      soundFX.playDefuse();
    }
  }, [game.pendingStep?.type]);

  // Escape key toggles Pause modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && game.phase === 'PLAYING') {
        setPaused((prev) => {
          const next = !prev;
          onPauseChange(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game.phase, onPauseChange]);

  const selectedCards = useMemo(
    () =>
      selectedIds
        .map((id) => game.myHand.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [selectedIds, game.myHand],
  );

  const classified = useMemo(() => classifyPlay(selectedCards), [selectedCards]);

  const toggleCardSelection = (id: string) => {
    soundFX.playCardSelect();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handlePlaySelected = () => {
    if (!isMyTurn || !classified.valid) return;
    if (classified.requiresTarget) {
      if (aliveOpponents.length === 0) return;
      setTargetModalOpen(true);
      return;
    }
    onSendAction({ type: 'PLAY_CARDS', cardIds: selectedIds } as Omit<GameAction, 'playerId'>);
    setSelectedIds([]);
  };

  const handleDrawCard = () => {
    if (!isMyTurn) return;
    soundFX.playCardDraw();
    setSelectedIds([]);
    onSendAction({ type: 'DRAW_CARD' } as Omit<GameAction, 'playerId'>);
  };

  const myNopeCard = game.myHand.find((c) => c.type === 'nope');
  const canPlayNope =
    Boolean(game.pendingNope) &&
    Boolean(me?.alive) &&
    Boolean(myNopeCard) &&
    game.pendingNope?.lastNopePlayerId !== game.myPlayerId &&
    !(
      game.pendingNope?.nopeCount === 0 &&
      game.pendingNope?.actorId === game.myPlayerId
    );

  const nopeTotalMs = 4000;
  const nopeRemainingMs = game.pendingNope
    ? Math.max(0, game.pendingNope.expiresAt - nowMs)
    : 0;
  const nopePct = Math.min(100, Math.round((nopeRemainingMs / nopeTotalMs) * 100));

  const bombOddsPct =
    game.drawPileCount > 0
      ? Math.round((game.explodingKittensInDeck / game.drawPileCount) * 100)
      : 0;

  const topDiscard =
    game.discardPile.length > 0
      ? game.discardPile[game.discardPile.length - 1]
      : null;

  const latestLogs = game.logs.slice(-3).reverse();

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#FAF6F1] text-[#2B3245] flex flex-col justify-between select-none">
      {/* Sunlit Cherry Blossom Tabletop Surface */}
      <img
        src="/src/assets/images/table_bg_1795782606902.jpg"
        alt="พื้นโต๊ะเกมเหมียวระเบิด"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Top Unified Perimeter HUD Dock */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-white/92 border-b border-[#2B3245]/10 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-bold text-base sm:text-lg text-[#2B3245] whitespace-nowrap">
            เหมียวระเบิด
          </span>
          <span className="text-xs text-[#6C7286] hidden sm:inline">·</span>
          <span className="text-xs font-mono-num font-bold text-[#3E455B] hidden sm:inline whitespace-nowrap">
            ห้อง {roomCode}
          </span>
          <span className="text-xs text-[#6C7286] hidden md:inline">·</span>
          <span className="text-xs text-[#3E455B] tabular-nums hidden md:inline whitespace-nowrap">
            ตาที่ {game.turnCount}
          </span>
        </div>

        {/* Center Active Turn Status */}
        <div
          data-testid="turn-banner"
          className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            game.currentPlayerId === game.myPlayerId
              ? 'bg-[#F3E4D4] text-[#2B3245] border border-[#E8A838]'
              : 'bg-[#FAF6F1] text-[#3E455B] border border-[#2B3245]/10'
          }`}
        >
          {game.isUnderAttack && (
            <Zap className="w-4 h-4 text-[#C2410C] shrink-0" />
          )}
          <span>
            {game.currentPlayerId === game.myPlayerId
              ? 'ตาของคุณ!'
              : `ตาของ ${currentPlayer?.name ?? '...'}`}
          </span>
          {game.turnsRemaining > 1 && (
            <span className="tabular-nums text-[#D94336]">
              (เหลือ {game.turnsRemaining} ตา)
            </span>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="เปิดคู่มือกติกา"
            className="w-10 h-10 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 text-[#2B3245] flex items-center justify-center hover:bg-[#F3E4D4] transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            tabIndex={-1}
            aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
            className="w-10 h-10 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 text-[#2B3245] flex items-center justify-center hover:bg-[#F3E4D4] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(true);
              onPauseChange(true);
            }}
            aria-label="พักเกม"
            className="w-10 h-10 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/12 text-[#2B3245] flex items-center justify-center hover:bg-[#F3E4D4] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Opponents Ring Strip */}
      <section
        aria-label="รายชื่อผู้เล่นคนอื่น"
        className="relative z-10 px-4 pt-2.5 flex items-center justify-center gap-2 sm:gap-3 flex-wrap"
      >
        {opponents.map((opp) => {
          const isTurn = opp.id === game.currentPlayerId && opp.alive;
          return (
            <div
              key={opp.id}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-transform duration-150 ${
                !opp.alive
                  ? 'bg-white/55 border-[#2B3245]/10 opacity-55'
                  : isTurn
                    ? 'bg-white border-2 border-[#E8A838] shadow-md scale-[1.03]'
                    : 'bg-white/88 border-[#2B3245]/12 shadow-sm'
              }`}
            >
              <CatAvatar avatarId={opp.avatarId} size={34} eliminated={!opp.alive} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#2B3245] flex items-center gap-1 max-w-[115px] truncate">
                  {opp.isBot && <Bot className="w-3 h-3 text-[#6C7286] shrink-0" />}
                  <span className="truncate">{opp.name}</span>
                </div>
                <div className="text-[11px] text-[#6C7286] tabular-nums">
                  {opp.alive ? `ไพ่ ${opp.handCount} ใบ` : 'ระเบิดแล้ว'}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Center Playfield Arena (Draw Pile + Discard Pile + Nope Window) */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2 gap-3 min-h-0">
        {errorMsg && (
          <div
            role="alert"
            className="px-4 py-2 rounded-xl bg-[#FFF0EE] border border-[#F5B8B2] text-[#D94336] text-xs font-bold shadow-sm"
          >
            {errorMsg}
          </div>
        )}

        {/* Nope Reaction Banner */}
        {game.pendingNope && (
          <div
            data-testid="nope-banner"
            className="w-full max-w-lg bg-white border-2 border-[#D94336] rounded-2xl px-4 py-3 shadow-xl space-y-2 animate-card-pop"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#2B3245] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#D94336] shrink-0" />
                  <span className="truncate">
                    {game.players.find((p) => p.id === game.pendingNope?.actorId)?.name} เล่น{' '}
                    {game.pendingNope.actionType === 'combo_pair'
                      ? 'คอมโบคู่'
                      : game.pendingNope.actionType === 'combo_triple'
                        ? 'คอมโบตอง'
                        : game.pendingNope.actionType === 'combo_five'
                          ? 'คอมโบ 5 ใบไม่ซ้ำ'
                          : CARD_CATALOG[game.pendingNope.playedCards[0]?.type ?? 'skip'].nameTh}
                  </span>
                </div>
                <div className="text-xs text-[#6C7286]">
                  {game.pendingNope.nopeCount % 2 === 1
                    ? `โดน “ม่าย!” แล้ว (${game.pendingNope.nopeCount} ชั้น) — กำลังจะถูกยกเลิก!`
                    : game.pendingNope.nopeCount > 0
                      ? `มี “ม่าย!” ซ้อน ${game.pendingNope.nopeCount} ชั้น — ผลกลับเป็น “ได้!”`
                      : 'เปิดโอกาสให้ผู้เล่นอื่นตบการ์ด “ม่าย!” เพื่อหยุดแอคชันนี้'}
                </div>
              </div>

              {canPlayNope && myNopeCard && (
                <button
                  type="button"
                  onClick={() =>
                    onSendAction({
                      type: 'PLAY_NOPE',
                      cardId: myNopeCard.id,
                    } as Omit<GameAction, 'playerId'>)
                  }
                  className="h-10 px-4 rounded-xl bg-[#D94336] text-white text-sm font-bold hover:bg-[#b93226] shrink-0 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  ตบการ์ด ม่าย!
                </button>
              )}
            </div>

            <div className="w-full h-1.5 bg-[#FAF6F1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D94336] transition-all duration-75"
                style={{ width: `${nopePct}%` }}
              />
            </div>
          </div>
        )}

        {/* Draw Pile + Discard Pile */}
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              data-testid="draw-pile-button"
              disabled={!isMyTurn}
              onClick={handleDrawCard}
              aria-label={`จั่วการ์ดจากกอง (เหลือ ${game.drawPileCount} ใบ)`}
              className={`relative w-32 sm:w-36 h-44 sm:h-48 rounded-2xl border-2 border-[#2B3245]/25 bg-[#3E455B] text-white shadow-xl flex flex-col items-center justify-center gap-2 transition-transform duration-150 ${
                isMyTurn
                  ? 'ring-4 ring-[#E8A838]/75 hover:-translate-y-1.5 cursor-pointer'
                  : 'opacity-85 cursor-default'
              }`}
            >
              {/* Stacked deck illusion edges */}
              <div className="absolute -bottom-1.5 -right-1.5 inset-0 rounded-2xl bg-[#2B3245]/30 -z-10" />
              <img
                src="/src/assets/images/art_royal_cat_1795782609819.jpg"
                alt="หลังไพ่กองจั่ว"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-[#E8A838]"
              />
              <div className="text-sm font-bold font-display">กองจั่ว</div>
              <div className="text-xs text-[#F3E4D4] font-mono-num tabular-nums">
                เหลือ {game.drawPileCount} ใบ
              </div>
              {isMyTurn && (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#E8A838] text-[#2B3245] text-[11px] font-bold">
                  แตะเพื่อจั่วจบตา
                </span>
              )}
            </button>
            <div className="text-xs font-semibold text-[#2B3245] bg-white/85 px-3 py-1 rounded-lg border border-[#2B3245]/10 tabular-nums flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#D94336]" />
              <span>
                ระเบิด {game.explodingKittensInDeck} ใบ ({bombOddsPct}%)
              </span>
            </div>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            {topDiscard ? (
              <div className="animate-card-pop">
                <PlayingCard card={topDiscard} />
              </div>
            ) : (
              <div className="w-[126px] sm:w-[138px] h-44 sm:h-48 rounded-2xl border-2 border-dashed border-[#2B3245]/20 bg-white/65 flex flex-col items-center justify-center gap-1.5 text-xs text-[#6C7286]">
                <Layers className="w-5 h-5" />
                <span>กองทิ้งว่าง</span>
              </div>
            )}
            <div className="text-xs font-semibold text-[#3E455B] bg-white/88 px-3 py-1 rounded-lg border border-[#2B3245]/10 tabular-nums">
              กองทิ้ง {game.discardPile.length} ใบ
            </div>
          </div>
        </div>

        {/* Compact Live Action Feed */}
        <div className="w-full max-w-xl bg-white/88 border border-[#2B3245]/10 rounded-xl px-4 py-2 space-y-0.5 text-xs">
          {latestLogs.map((entry, idx) => (
            <div
              key={entry.id}
              className={`truncate ${
                idx === 0 ? 'font-bold text-[#2B3245]' : 'text-[#6C7286]'
              }`}
            >
              {entry.text}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Player Hand & Action Dock */}
      <footer className="relative z-20 bg-white/95 border-t border-[#2B3245]/12 px-4 pt-2.5 pb-3 shadow-[0_-8px_24px_rgba(43,50,69,0.06)]">
        {/* Action Bar */}
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2.5">
            <CatAvatar
              avatarId={me?.avatarId ?? 0}
              size={34}
              eliminated={!me?.alive}
            />
            <div>
              <div className="text-xs font-bold text-[#2B3245]">
                {me?.name ?? 'คุณ'} · ไพ่บนมือ <span className="tabular-nums">{game.myHand.length}</span> ใบ
              </div>
              <div className="text-[11px] text-[#6C7286]">
                {!me?.alive
                  ? 'คุณโดนเหมียวระเบิดไปแล้ว — กำลังชมผู้รอดชีวิตเล่นต่อ'
                  : selectedIds.length === 0
                    ? isMyTurn
                      ? 'เลือกการ์ดเพื่อเล่นแอคชัน/คอมโบ หรือแตะกองจั่วเพื่อจบตา'
                      : 'รอผู้เล่นอื่นจบตา (เตรียมการ์ดม่ายไว้แทรกได้)'
                    : classified.valid
                      ? 'พร้อมเล่นชุดการ์ดที่เลือก'
                      : classified.reason}
              </div>
            </div>
          </div>

          {me?.alive && (
            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="h-10 px-3.5 rounded-xl bg-[#FAF6F1] border border-[#2B3245]/15 text-xs font-semibold text-[#3E455B] cursor-pointer"
                  >
                    ล้างที่เลือก
                  </button>
                  <button
                    type="button"
                    data-testid="play-selected-button"
                    disabled={!isMyTurn || !classified.valid}
                    onClick={handlePlaySelected}
                    className="h-10 px-4 rounded-xl bg-[#3E455B] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-[#2B3245] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {selectedIds.length === 1
                        ? 'เล่นการ์ดนี้'
                        : `เล่นคอมโบ (${selectedIds.length} ใบ)`}
                    </span>
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={!isMyTurn}
                onClick={handleDrawCard}
                className="h-10 px-4 rounded-xl bg-[#E8A838] text-[#2B3245] text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#d99a2c] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Hand className="w-4 h-4" />
                <span>ผ่าน & จั่วการ์ด</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Hand Row */}
        <div
          data-testid="my-hand"
          className="max-w-[1320px] mx-auto flex items-end justify-start xl:justify-center gap-2.5 overflow-x-auto table-scroll pt-4 pb-1 px-1"
        >
          {game.myHand.map((card) => (
            <PlayingCard
              key={card.id}
              card={card}
              selected={selectedIds.includes(card.id)}
              disabled={!me?.alive}
              onClick={() => {
                if (me?.alive) toggleCardSelection(card.id);
              }}
            />
          ))}
        </div>
      </footer>

      {/* Interactive Modals */}
      <TargetSelectModal
        open={targetModalOpen}
        title={
          classified.actionType === 'targeted_attack'
            ? 'เลือกผู้เล่นที่จะล็อกเป้าโจมตี (2X)'
            : classified.actionType === 'favor'
              ? 'เลือกผู้เล่นที่จะขอการ์ด 1 ใบ'
              : classified.actionType === 'combo_triple'
                ? 'คอมโบตอง (3 ใบ) — เลือกผู้เล่น & ชื่อการ์ด'
                : 'คอมโบคู่ (2 ใบ) — เลือกผู้เล่นที่จะสุ่มขโมยการ์ด'
        }
        subtitle="เลือกเป้าหมายที่ยังมีชีวิตอยู่"
        opponents={aliveOpponents}
        requireNamedCard={Boolean(classified.requiresNamedCard)}
        onCancel={() => setTargetModalOpen(false)}
        onConfirm={(targetId, namedCardType) => {
          setTargetModalOpen(false);
          onSendAction({
            type: 'PLAY_CARDS',
            cardIds: selectedIds,
            targetId,
            namedCardType: namedCardType as CardType | undefined,
          } as Omit<GameAction, 'playerId'>);
          setSelectedIds([]);
        }}
      />

      {game.pendingStep?.type === 'ALTER_FUTURE' &&
        game.pendingStep.playerId === game.myPlayerId &&
        game.pendingStep.cards && (
          <AlterFutureModal
            cards={game.pendingStep.cards}
            onSubmit={(orderedCardIds) =>
              onSendAction({
                type: 'SUBMIT_ALTER_FUTURE',
                orderedCardIds,
              } as Omit<GameAction, 'playerId'>)
            }
          />
        )}

      {game.pendingStep?.type === 'DEFUSE_INSERT' &&
        game.pendingStep.playerId === game.myPlayerId && (
          <DefuseInsertModal
            deckCount={game.pendingStep.deckCount}
            onSubmit={(insertIndex) =>
              onSendAction({
                type: 'SUBMIT_DEFUSE_INSERT',
                insertIndex,
              } as Omit<GameAction, 'playerId'>)
            }
          />
        )}

      {game.pendingStep?.type === 'FAVOR_GIVE' &&
        game.pendingStep.fromPlayerId === game.myPlayerId && (() => {
          const toId = game.pendingStep.toPlayerId;
          return (
            <FavorGiveModal
              requesterName={
                game.players.find((p) => p.id === toId)?.name ?? 'ผู้เล่นอื่น'
              }
              hand={game.myHand}
              onSubmit={(cardId) =>
                onSendAction({
                  type: 'SUBMIT_FAVOR_CARD',
                  cardId,
                } as Omit<GameAction, 'playerId'>)
              }
            />
          );
        })()}

      {game.pendingStep?.type === 'FIVE_PICK' &&
        game.pendingStep.playerId === game.myPlayerId && (
          <FiveDiscardPickModal
            discardPile={game.discardPile}
            onSubmit={(cardId) =>
              onSendAction({
                type: 'SUBMIT_FIVE_PICK',
                cardId,
              } as Omit<GameAction, 'playerId'>)
            }
          />
        )}

      {game.privateReveal && (
        <PrivateRevealModal
          title={game.privateReveal.title}
          subtitle={game.privateReveal.subtitle}
          cards={game.privateReveal.cards}
          onClose={() =>
            onSendAction({ type: 'DISMISS_REVEAL' } as Omit<GameAction, 'playerId'>)
          }
        />
      )}

      <PauseModal
        open={paused && game.phase === 'PLAYING'}
        onResume={() => {
          setPaused(false);
          onPauseChange(false);
        }}
        onLeave={onLeaveRoom}
      />

      {game.phase === 'GAME_OVER' && (
        <GameOverModal
          game={game}
          isHost={game.myPlayerId === hostId}
          onRematch={onRematch}
          onLeave={onLeaveRoom}
        />
      )}
    </main>
  );
};
