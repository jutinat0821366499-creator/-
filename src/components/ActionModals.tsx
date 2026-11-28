import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Crown, Flame, RotateCcw, ShieldCheck, Trophy } from 'lucide-react';
import { ALL_DEMANDABLE_CARD_TYPES, CARD_CATALOG } from '../game/deck.ts';
import type { Card, CardType, ClientGameView, PublicPlayer } from '../game/types.ts';
import { CatAvatar } from './CardArtwork.tsx';
import { PlayingCard } from './PlayingCard.tsx';

/* 1. Target Selection / Triple Card Name Modal */
interface TargetModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  opponents: PublicPlayer[];
  requireNamedCard: boolean;
  onConfirm: (targetId: string, namedCardType?: CardType) => void;
  onCancel: () => void;
}

export const TargetSelectModal: React.FC<TargetModalProps> = ({
  open,
  title,
  subtitle,
  opponents,
  requireNamedCard,
  onConfirm,
  onCancel,
}) => {
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [namedType, setNamedType] = useState<CardType>('defuse');

  useEffect(() => {
    if (open) {
      setSelectedTarget(opponents[0]?.id ?? '');
    }
  }, [open, opponents]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/55 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-4 text-[#2B3245]">
        <div>
          <h2 className="text-xl font-bold font-display">{title}</h2>
          <p className="text-xs text-[#6C7286] mt-0.5">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto table-scroll">
          {opponents.map((opp) => {
            const active = selectedTarget === opp.id;
            return (
              <button
                key={opp.id}
                type="button"
                onClick={() => setSelectedTarget(opp.id)}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F3E4D4] border-[#E8A838] ring-2 ring-[#E8A838]'
                    : 'bg-white border-[#2B3245]/12 hover:bg-[#FAF6F1]'
                }`}
              >
                <CatAvatar avatarId={opp.avatarId} size={38} />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{opp.name}</div>
                  <div className="text-xs text-[#6C7286] tabular-nums">
                    การ์ดบนมือ {opp.handCount} ใบ
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {requireNamedCard && (
          <div className="space-y-1.5">
            <label htmlFor="triple-card-select" className="block text-xs font-bold text-[#3E455B]">
              ระบุชื่อการ์ดที่ต้องการขอจากผู้เล่นนี้:
            </label>
            <select
              id="triple-card-select"
              value={namedType}
              onChange={(e) => setNamedType(e.target.value as CardType)}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#2B3245]/15 text-sm font-semibold text-[#2B3245]"
            >
              {ALL_DEMANDABLE_CARD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {CARD_CATALOG[t].nameTh} ({CARD_CATALOG[t].nameEn})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-4 rounded-xl bg-white border border-[#2B3245]/15 text-sm font-semibold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={!selectedTarget}
            onClick={() =>
              onConfirm(selectedTarget, requireNamedCard ? namedType : undefined)
            }
            className="h-10 px-5 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] disabled:opacity-45 cursor-pointer"
          >
            ยืนยันเล่นการ์ด
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Alter the Future (3X) Reorder Modal */
export const AlterFutureModal: React.FC<{
  cards: Card[];
  onSubmit: (orderedIds: string[]) => void;
}> = ({ cards, onSubmit }) => {
  const [ordered, setOrdered] = useState<Card[]>(cards);

  useEffect(() => {
    setOrdered(cards);
  }, [cards]);

  const moveCard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrdered(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-5 text-[#2B3245]">
        <div>
          <h2 className="text-xl font-bold font-display">เปลี่ยนอนาคต (จัดเรียง 3 ใบบนสุด)</h2>
          <p className="text-xs text-[#6C7286] mt-0.5">
            ใบซ้ายสุดคือ “ใบบนสุด” ที่จะถูกจั่วคนต่อไป — กดลูกศรเพื่อสลับตำแหน่งได้ตามใจชอบ
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {ordered.map((card, idx) => (
            <div key={card.id} className="flex flex-col items-center gap-2">
              <span className="text-xs font-bold text-[#3E455B]">
                {idx === 0 ? 'ใบบนสุด (#1)' : `ใบที่ ${idx + 1}`}
              </span>
              <PlayingCard card={card} compact />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCard(idx, -1)}
                  aria-label="เลื่อนขึ้นด้านบน"
                  className="w-9 h-9 rounded-lg bg-white border border-[#2B3245]/15 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 -rotate-90" />
                </button>
                <button
                  type="button"
                  disabled={idx === ordered.length - 1}
                  onClick={() => moveCard(idx, 1)}
                  aria-label="เลื่อนลงด้านล่าง"
                  className="w-9 h-9 rounded-lg bg-white border border-[#2B3245]/15 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4 -rotate-90" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSubmit(ordered.map((c) => c.id))}
            className="h-11 px-6 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] cursor-pointer"
          >
            บันทึกการเรียงไพ่
          </button>
        </div>
      </div>
    </div>
  );
};

/* 3. Defuse Insert Exploding Kitten Modal */
export const DefuseInsertModal: React.FC<{
  deckCount: number;
  onSubmit: (insertIndex: number) => void;
}> = ({ deckCount, onSubmit }) => {
  const [index, setIndex] = useState(0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/65 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-[#FAF6F1] border-2 border-[#15803D]/40 rounded-2xl shadow-2xl p-6 space-y-5 text-[#2B3245]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display">ปลดระเบิดสำเร็จ!</h2>
            <p className="text-xs text-[#6C7286]">
              เลือกตำแหน่งแอบสอดเหมียวระเบิดกลับเข้ากองจั่ว (เหลือ {deckCount} ใบในกอง)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-[#2B3245]/10 space-y-3">
          <div className="flex justify-between text-xs font-bold">
            <span>บนสุดของกอง (ใบถัดไป)</span>
            <span className="font-mono-num text-[#D94336]">
              ตำแหน่งที่ {index + 1} / {deckCount + 1}
            </span>
            <span>ใต้สุดของกอง</span>
          </div>
          <input
            type="range"
            min={0}
            max={deckCount}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            aria-label="ตำแหน่งสอดเหมียวระเบิด"
            className="w-full accent-[#3E455B] cursor-pointer"
          />
          <div className="grid grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIndex(0)}
              className="py-2 rounded-lg bg-[#FFF0EE] text-[#D94336] text-xs font-bold cursor-pointer"
            >
              บนสุด!
            </button>
            <button
              type="button"
              onClick={() => setIndex(Math.min(deckCount, 1))}
              className="py-2 rounded-lg bg-[#FAF6F1] text-[#2B3245] text-xs font-semibold cursor-pointer"
            >
              ใบที่ 2
            </button>
            <button
              type="button"
              onClick={() => setIndex(Math.floor(Math.random() * (deckCount + 1)))}
              className="py-2 rounded-lg bg-[#FAF6F1] text-[#2B3245] text-xs font-semibold cursor-pointer"
            >
              สุ่มตำแหน่ง
            </button>
            <button
              type="button"
              onClick={() => setIndex(deckCount)}
              className="py-2 rounded-lg bg-[#ECFDF3] text-[#15803D] text-xs font-bold cursor-pointer"
            >
              ใต้สุด
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSubmit(index)}
            className="h-11 px-6 rounded-xl bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] cursor-pointer"
          >
            แอบสอดกลับเข้ากองจั่ว
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Favor Give Card Modal */
export const FavorGiveModal: React.FC<{
  requesterName: string;
  hand: Card[];
  onSubmit: (cardId: string) => void;
}> = ({ requesterName, hand, onSubmit }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-4 text-[#2B3245]">
        <div>
          <h2 className="text-xl font-bold font-display">
            {requesterName} ใช้การ์ด “ช่วยหน่อย” ใส่คุณ!
          </h2>
          <p className="text-xs text-[#6C7286] mt-0.5">
            คลิกเลือกการ์ดบนมือคุณ 1 ใบเพื่อส่งมอบให้ {requesterName}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 max-h-[55vh] overflow-y-auto table-scroll p-2">
          {hand.map((c) => (
            <PlayingCard
              key={c.id}
              card={c}
              compact
              onClick={() => onSubmit(c.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* 5. Five-Different Cards Discard Picker */
export const FiveDiscardPickModal: React.FC<{
  discardPile: Card[];
  onSubmit: (cardId: string) => void;
}> = ({ discardPile, onSubmit }) => {
  const options = discardPile.filter((c) => c.type !== 'exploding_kitten');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-3xl bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-4 text-[#2B3245]">
        <div>
          <h2 className="text-xl font-bold font-display">
            คอมโบ 5 ใบไม่ซ้ำ — ค้นกองทิ้ง
          </h2>
          <p className="text-xs text-[#6C7286] mt-0.5">
            เลือกการ์ดจากกองทิ้ง 1 ใบเพื่อนำขึ้นมือของคุณ
          </p>
        </div>
        <div className="flex flex-wrap gap-3 max-h-[55vh] overflow-y-auto table-scroll p-2">
          {options.map((c) => (
            <PlayingCard
              key={c.id}
              card={c}
              compact
              onClick={() => onSubmit(c.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* 6. Private Reveal Modal (See the Future / Steal Result) */
export const PrivateRevealModal: React.FC<{
  title: string;
  subtitle: string;
  cards: Card[];
  onClose: () => void;
}> = ({ title, subtitle, cards, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/55 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-5 text-[#2B3245]">
        <div>
          <h2 className="text-xl font-bold font-display">{title}</h2>
          <p className="text-xs text-[#6C7286] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          {cards.map((c, idx) => (
            <div key={c.id} className="flex flex-col items-center gap-1.5">
              {cards.length > 1 && (
                <span className="text-xs font-bold text-[#3E455B]">
                  {idx === 0 ? 'ใบบนสุด (#1)' : `ใบที่ ${idx + 1}`}
                </span>
              )}
              <PlayingCard card={c} compact />
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-6 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] cursor-pointer"
          >
            ปิดหน้าต่าง (ความลับส่วนตัว)
          </button>
        </div>
      </div>
    </div>
  );
};

/* 7. Pause Modal */
export const PauseModal: React.FC<{
  open: boolean;
  onResume: () => void;
  onLeave: () => void;
}> = ({ open, onResume, onLeave }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl p-6 space-y-5 text-[#2B3245] text-center">
        <h2 className="text-xl font-bold font-display">พักเกมชั่วคราว</h2>
        <p className="text-xs text-[#6C7286]">
          เกมออนไลน์ยังคงดำเนินต่อแบบเรียลไทม์ คุณสามารถกลับเข้าโต๊ะได้ทันที
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="h-11 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] cursor-pointer"
          >
            กลับเข้าสู่โต๊ะเกม
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="h-11 rounded-xl bg-white border border-[#2B3245]/15 text-[#D94336] text-sm font-semibold hover:bg-[#FFF0EE] cursor-pointer"
          >
            ออกจากห้องกลับหน้าหลัก
          </button>
        </div>
      </div>
    </div>
  );
};

/* 8. Victory / Game Over Modal */
export const GameOverModal: React.FC<{
  game: ClientGameView;
  isHost: boolean;
  onRematch: () => void;
  onLeave: () => void;
}> = ({ game, isHost, onRematch, onLeave }) => {
  const winner = game.players.find((p) => p.id === game.winnerId);
  const iWon = game.winnerId === game.myPlayerId;
  const me = game.players.find((p) => p.id === game.myPlayerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/65 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-[#FAF6F1] border-2 border-[#E8A838] rounded-2xl shadow-2xl p-6 space-y-5 text-[#2B3245] text-center">
        <div className="flex flex-col items-center gap-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              iWon ? 'bg-[#FEF7EC] text-[#E8A838]' : 'bg-[#FFF0EE] text-[#D94336]'
            }`}
          >
            {iWon ? <Trophy className="w-8 h-8" /> : <Flame className="w-8 h-8" />}
          </div>
          <h2 className="text-2xl font-bold font-display">
            {iWon ? 'ยินดีด้วย! คุณคือผู้รอดชีวิตคนสุดท้าย' : 'จบเกมเหมียวระเบิด!'}
          </h2>
          {winner && (
            <div className="flex items-center gap-2 text-sm font-semibold text-[#3E455B]">
              <Crown className="w-4 h-4 text-[#E8A838]" />
              <span>ผู้ชนะ: {winner.name}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white rounded-xl p-3 border border-[#2B3245]/10">
            <div className="text-[11px] text-[#6C7286]">จำนวนตา</div>
            <div className="text-lg font-bold tabular-nums">{game.turnCount}</div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-[#2B3245]/10">
            <div className="text-[11px] text-[#6C7286]">การ์ดที่ใช้</div>
            <div className="text-lg font-bold tabular-nums">{me?.cardsPlayed ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-[#2B3245]/10">
            <div className="text-[11px] text-[#6C7286]">ปลดระเบิด</div>
            <div className="text-lg font-bold tabular-nums">{me?.defusesUsed ?? 0}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          {isHost ? (
            <button
              type="button"
              data-start="true"
              onClick={onRematch}
              className="flex-1 h-11 rounded-xl bg-[#3E455B] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#2B3245] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>เล่นอีกครั้ง</span>
            </button>
          ) : (
            <div className="flex-1 h-11 rounded-xl bg-[#F3E4D4] text-[#3E455B] text-xs font-semibold flex items-center justify-center px-3">
              รอหัวหน้าห้องกดเล่นอีกครั้ง...
            </div>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="h-11 px-5 rounded-xl bg-white border border-[#2B3245]/15 text-[#2B3245] text-sm font-semibold hover:bg-[#FAF6F1] cursor-pointer"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    </div>
  );
};
