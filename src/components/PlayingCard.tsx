import React from 'react';
import { CARD_CATALOG } from '../game/deck.ts';
import type { Card } from '../game/types.ts';
import { CardIllustration, PawIcon } from './CardArtwork.tsx';

interface PlayingCardProps {
  card: Card;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick?: () => void;
  titleOverride?: string;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  selected = false,
  disabled = false,
  compact = false,
  onClick,
  titleOverride,
}) => {
  const meta = CARD_CATALOG[card.type];

  const baseClass = compact
    ? 'w-28 h-40 rounded-xl p-1.5'
    : 'w-[126px] sm:w-[138px] h-44 sm:h-48 rounded-2xl p-2';

  const interactiveClass = onClick
    ? `cursor-pointer transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B3245] ${
        selected
          ? '-translate-y-4 ring-3 ring-[#E8A838] shadow-xl'
          : disabled
            ? 'opacity-70 hover:-translate-y-1'
            : 'hover:-translate-y-2.5 hover:shadow-lg'
      }`
    : '';

  const content = (
    <div
      className={`relative flex flex-col justify-between bg-white border-2 select-none text-left shadow-md ${baseClass} ${interactiveClass}`}
      style={{
        borderColor: selected ? '#E8A838' : meta.borderHex,
      }}
    >
      {/* Top Bar: Name + Paw indicator */}
      <div className="flex items-start justify-between gap-1 px-0.5">
        <span
          className="text-xs sm:text-[13px] font-bold leading-tight line-clamp-1"
          style={{ color: meta.accentHex }}
        >
          {titleOverride ?? meta.nameTh}
        </span>
        {card.hasPaw && (
          <span
            title="การ์ดมีสัญลักษณ์อุ้งเท้าแมว (ชุด 2-3 คน)"
            className="shrink-0 text-[#2B3245]/60"
          >
            <PawIcon className="w-3.5 h-3.5" />
          </span>
        )}
      </div>

      {/* Illustration Frame */}
      <div
        className="w-full flex-1 my-1 rounded-lg overflow-hidden border border-[#2B3245]/10"
        style={{ backgroundColor: meta.bgTintHex }}
      >
        <CardIllustration type={card.type} title={meta.nameTh} />
      </div>

      {/* Footer Description */}
      <p
        className={`text-[10px] sm:text-[11px] leading-snug text-[#3E455B] font-medium ${
          compact ? 'line-clamp-2' : 'line-clamp-3'
        }`}
      >
        {meta.descriptionTh}
      </p>

      {selected && (
        <span className="absolute -top-2.5 right-2 bg-[#E8A838] text-[#2B3245] text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-sm">
          เลือกแล้ว
        </span>
      )}
    </div>
  );

  if (!onClick) {
    return content;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`${meta.nameTh} — ${meta.descriptionTh}`}
      className="bg-transparent border-0 p-0 text-left shrink-0 focus:outline-none"
    >
      {content}
    </button>
  );
};
