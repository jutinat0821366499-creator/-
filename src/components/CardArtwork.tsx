import React from 'react';
import type { CardType } from '../game/types.ts';

const AVATAR_COLORS = [
  { bg: '#FDE8D7', ear: '#E88C54', fur: '#F7A96D', nose: '#D95B5B' },
  { bg: '#E6ECF8', ear: '#3E455B', fur: '#535C78', nose: '#F29BB2' },
  { bg: '#FCE8F1', ear: '#E598B2', fur: '#FFFFFF', nose: '#F07195' },
  { bg: '#E6F4EC', ear: '#D99B43', fur: '#F3C776', nose: '#D95B5B' },
  { bg: '#F2EBF9', ear: '#7D68A8', fur: '#B8A7D9', nose: '#E87A9A' },
  { bg: '#FDF3D7', ear: '#B47B38', fur: '#DFAC64', nose: '#5C3D2E' },
  { bg: '#E5F5F7', ear: '#3A7CA5', fur: '#8ECAE6', nose: '#E07A5F' },
  { bg: '#FBEAE7', ear: '#C95D4E', fur: '#E88473', nose: '#4A2B26' },
  { bg: '#EFF5E4', ear: '#6D8C4D', fur: '#A7C485', nose: '#E07A5F' },
  { bg: '#F3EFEA', ear: '#5C5552', fur: '#9A918A', nose: '#E58A9B' },
];

export const CatAvatar: React.FC<{
  avatarId: number;
  size?: number;
  eliminated?: boolean;
}> = ({ avatarId, size = 40, eliminated = false }) => {
  const palette = AVATAR_COLORS[Math.abs(avatarId) % AVATAR_COLORS.length];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0 rounded-full"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="23" fill={palette.bg} stroke="#2B3245" strokeOpacity="0.14" strokeWidth="1.5" />
      {/* Ears */}
      <path d="M11 21 L13 9 L21 16 Z" fill={palette.ear} stroke="#2B3245" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M37 21 L35 9 L27 16 Z" fill={palette.ear} stroke="#2B3245" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Head */}
      <ellipse cx="24" cy="27" rx="14" ry="12" fill={palette.fur} stroke="#2B3245" strokeWidth="1.5" />
      {/* Eyes */}
      {eliminated ? (
        <g stroke="#2B3245" strokeWidth="2" strokeLinecap="round">
          <path d="M16 23 L20 27 M20 23 L16 27" />
          <path d="M28 23 L32 27 M32 23 L28 27" />
        </g>
      ) : (
        <g>
          <circle cx="18.5" cy="25.5" r="2.2" fill="#2B3245" />
          <circle cx="29.5" cy="25.5" r="2.2" fill="#2B3245" />
          <circle cx="19.1" cy="24.8" r="0.7" fill="#FFFFFF" />
          <circle cx="30.1" cy="24.8" r="0.7" fill="#FFFFFF" />
        </g>
      )}
      {/* Nose & Mouth */}
      <polygon points="24,29.5 22,27.5 26,27.5" fill={palette.nose} />
      <path d="M21 31.5 Q24 34 27 31.5" fill="none" stroke="#2B3245" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
};

export const PawIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <circle cx="7" cy="8.5" r="2.1" />
    <circle cx="12" cy="6.5" r="2.1" />
    <circle cx="17" cy="8.5" r="2.1" />
    <path d="M12 11.2c-3.1 0-5.4 2.2-5.4 4.8 0 1.8 1.5 3 3.2 3 .9 0 1.5-.3 2.2-.3s1.3.3 2.2.3c1.7 0 3.2-1.2 3.2-3 0-2.6-2.3-4.8-5.4-4.8z" />
  </svg>
);

export const CardIllustration: React.FC<{ type: CardType; title: string }> = ({
  type,
  title,
}) => {
  if (type === 'exploding_kitten') {
    return (
      <img
        src="/src/assets/images/art_exploding_kitten_1795782608055.jpg"
        alt={title}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    );
  }
  if (type === 'defuse') {
    return (
      <img
        src="/src/assets/images/art_defuse_1795782608939.jpg"
        alt={title}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    );
  }
  if (type === 'feral_cat') {
    return (
      <img
        src="/src/assets/images/art_royal_cat_1795782609819.jpg"
        alt={title}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <svg viewBox="0 0 120 96" className="w-full h-full" aria-hidden="true">
      {type === 'attack' && (
        <g>
          <rect width="120" height="96" fill="#FFF3E9" />
          <circle cx="60" cy="48" r="34" fill="#FDE0C8" />
          <path d="M34 68 L78 24 L84 30 L40 74 Z" fill="#C2410C" stroke="#2B3245" strokeWidth="2" strokeLinejoin="round" />
          <path d="M86 68 L42 24 L36 30 L80 74 Z" fill="#EA580C" stroke="#2B3245" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="60" cy="48" r="15" fill="#2B3245" />
          <text x="60" y="54" textAnchor="middle" fill="#FEF3C7" fontSize="15" fontWeight="800">2X</text>
        </g>
      )}
      {type === 'targeted_attack' && (
        <g>
          <rect width="120" height="96" fill="#FEF6E7" />
          <circle cx="60" cy="48" r="30" fill="#FDE8C8" stroke="#B45309" strokeWidth="3" />
          <circle cx="60" cy="48" r="18" fill="none" stroke="#D97706" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="60" cy="48" r="6" fill="#B45309" />
          <path d="M60 11 V25 M60 71 V85 M23 48 H37 M83 48 H97" stroke="#2B3245" strokeWidth="2.5" strokeLinecap="round" />
          <text x="89" y="24" fill="#B45309" fontSize="12" fontWeight="800">2X</text>
        </g>
      )}
      {type === 'skip' && (
        <g>
          <rect width="120" height="96" fill="#ECF7FF" />
          <circle cx="60" cy="48" r="32" fill="#D5EEFF" />
          <polygon points="35,30 61,48 35,66" fill="#0369A1" stroke="#2B3245" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="61,30 87,48 61,66" fill="#38BDF8" stroke="#2B3245" strokeWidth="2" strokeLinejoin="round" />
          <path d="M88 30 V66" stroke="#2B3245" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {type === 'see_future' && (
        <g>
          <rect width="120" height="96" fill="#F6EEFF" />
          <circle cx="24" cy="24" r="3" fill="#C084FC" />
          <circle cx="96" cy="22" r="2.5" fill="#C084FC" />
          <circle cx="92" cy="74" r="3" fill="#C084FC" />
          <path d="M18 48 Q60 14 102 48 Q60 82 18 48 Z" fill="#FFFFFF" stroke="#2B3245" strokeWidth="2.5" />
          <circle cx="60" cy="48" r="16" fill="#7E22CE" />
          <ellipse cx="60" cy="48" rx="4.5" ry="10" fill="#2B3245" />
          <circle cx="65" cy="43" r="3.5" fill="#FFFFFF" />
        </g>
      )}
      {type === 'alter_future' && (
        <g>
          <rect width="120" height="96" fill="#F3EEFF" />
          <rect x="22" y="28" width="24" height="42" rx="5" fill="#DDD6FE" stroke="#2B3245" strokeWidth="2" />
          <rect x="48" y="21" width="24" height="42" rx="5" fill="#A78BFA" stroke="#2B3245" strokeWidth="2" />
          <rect x="74" y="28" width="24" height="42" rx="5" fill="#6D28D9" stroke="#2B3245" strokeWidth="2" />
          <path d="M32 16 Q60 5 88 16" fill="none" stroke="#2B3245" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="86,11 93,17 84,20" fill="#2B3245" />
          <circle cx="86" cy="49" r="5" fill="#FDE68A" />
        </g>
      )}
      {type === 'shuffle' && (
        <g>
          <rect width="120" height="96" fill="#F2F5F8" />
          <circle cx="60" cy="48" r="33" fill="#E2E8F0" />
          <path d="M24 34 H50 L72 62 H92" fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 62 H50 L72 34 H92" fill="none" stroke="#2B3245" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="89,27 100,34 89,41" fill="#2B3245" />
          <polygon points="89,55 100,62 89,69" fill="#475569" />
        </g>
      )}
      {type === 'draw_bottom' && (
        <g>
          <rect width="120" height="96" fill="#ECFAF6" />
          <rect x="34" y="16" width="52" height="10" rx="3" fill="#CBD5E1" stroke="#2B3245" strokeWidth="1.8" />
          <rect x="34" y="30" width="52" height="10" rx="3" fill="#CBD5E1" stroke="#2B3245" strokeWidth="1.8" />
          <rect x="34" y="44" width="52" height="10" rx="3" fill="#CBD5E1" stroke="#2B3245" strokeWidth="1.8" />
          <rect x="28" y="63" width="64" height="16" rx="5" fill="#0F766E" stroke="#2B3245" strokeWidth="2" />
          <path d="M60 54 V70 M54 65 L60 72 L66 65" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {type === 'favor' && (
        <g>
          <rect width="120" height="96" fill="#FFF0F6" />
          <path d="M60 76 C35 59 22 44 22 30 C22 20 30 14 40 14 C47 14 55 18 60 25 C65 18 73 14 80 14 C90 14 98 20 98 30 C98 44 85 59 60 76 Z" fill="#F472B6" stroke="#2B3245" strokeWidth="2.2" />
          <rect x="48" y="34" width="24" height="30" rx="4" fill="#FFFFFF" stroke="#2B3245" strokeWidth="2" />
          <circle cx="60" cy="49" r="5" fill="#F472B6" />
        </g>
      )}
      {type === 'nope' && (
        <g>
          <rect width="120" height="96" fill="#FEEEEE" />
          <circle cx="60" cy="48" r="32" fill="#DC2626" stroke="#2B3245" strokeWidth="2.5" />
          <path d="M44 32 L76 64 M76 32 L44 64" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
        </g>
      )}
      {type === 'cat_tacocat' && (
        <g>
          <rect width="120" height="96" fill="#FFF8E6" />
          <path d="M22 68 A38 34 0 0 1 98 68 Z" fill="#FBBF24" stroke="#2B3245" strokeWidth="2.2" />
          <path d="M30 66 Q45 55 60 66 Q75 55 90 66" fill="none" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="43" r="15" fill="#FFFFFF" stroke="#2B3245" strokeWidth="2" />
          <path d="M47 34 L49 22 L56 30 Z M73 34 L71 22 L64 30 Z" fill="#F59E0B" stroke="#2B3245" strokeWidth="1.8" />
          <circle cx="54" cy="42" r="2.2" fill="#2B3245" />
          <circle cx="66" cy="42" r="2.2" fill="#2B3245" />
          <path d="M57 47 Q60 50 63 47" fill="none" stroke="#2B3245" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M42 44 H49 M42 48 H49 M71 44 H78 M71 48 H78" stroke="#2B3245" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {type === 'cat_catermelon' && (
        <g>
          <rect width="120" height="96" fill="#EFFDF3" />
          <path d="M22 36 A38 38 0 0 0 98 36 Z" fill="#16A34A" stroke="#2B3245" strokeWidth="2.2" />
          <path d="M29 36 A31 31 0 0 0 91 36 Z" fill="#FB7185" />
          <path d="M38 36 L41 25 L49 36 Z M82 36 L79 25 L71 36 Z" fill="#16A34A" stroke="#2B3245" strokeWidth="1.8" />
          <circle cx="50" cy="46" r="2.4" fill="#2B3245" />
          <circle cx="70" cy="46" r="2.4" fill="#2B3245" />
          <ellipse cx="44" cy="50" rx="3" ry="1.8" fill="#F43F5E" opacity="0.45" />
          <ellipse cx="76" cy="50" rx="3" ry="1.8" fill="#F43F5E" opacity="0.45" />
          <path d="M55 52 Q60 56 65 52" fill="none" stroke="#2B3245" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {type === 'cat_potato' && (
        <g>
          <rect width="120" height="96" fill="#FCF6E8" />
          <ellipse cx="60" cy="52" rx="28" ry="24" fill="#D9A05B" stroke="#2B3245" strokeWidth="2.2" />
          <path d="M39 34 L42 21 L50 30 Z M81 34 L78 21 L70 30 Z" fill="#B87D3B" stroke="#2B3245" strokeWidth="2" />
          <circle cx="50" cy="48" r="2.5" fill="#2B3245" />
          <circle cx="70" cy="48" r="2.5" fill="#2B3245" />
          <polygon points="60,53 57.5,50 62.5,50" fill="#78350F" />
          <path d="M55 56 Q60 60 65 56" fill="none" stroke="#2B3245" strokeWidth="2" strokeLinecap="round" />
          <path d="M38 50 H45 M38 54 H45 M75 50 H82 M75 54 H82" stroke="#2B3245" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {type === 'cat_beard' && (
        <g>
          <rect width="120" height="96" fill="#F0F2FF" />
          <path d="M40 28 L42 15 L51 23 Z M80 28 L78 15 L69 23 Z" fill="#94A3B8" stroke="#2B3245" strokeWidth="1.8" />
          <circle cx="60" cy="40" r="20" fill="#FFFFFF" stroke="#2B3245" strokeWidth="2" />
          <path d="M35 45 Q60 88 85 45 Q70 54 60 50 Q50 54 35 45 Z" fill="#4338CA" stroke="#2B3245" strokeWidth="2" />
          <circle cx="52" cy="37" r="2.4" fill="#2B3245" />
          <circle cx="68" cy="37" r="2.4" fill="#2B3245" />
          <path d="M48 44 Q54 41 60 44 Q66 41 72 44" fill="none" stroke="#2B3245" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {type === 'cat_rainbow' && (
        <g>
          <rect width="120" height="96" fill="#FDF1F8" />
          <path d="M34 52 Q60 76 86 52" fill="none" stroke="#EC4899" strokeWidth="7" strokeLinecap="round" />
          <path d="M39 58 Q60 79 81 58" fill="none" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
          <path d="M44 64 Q60 82 76 64" fill="none" stroke="#3B82F6" strokeWidth="4" strokeLinecap="round" />
          <path d="M44 26 L46 14 L54 22 Z M76 26 L74 14 L66 22 Z" fill="#F9A8D4" stroke="#2B3245" strokeWidth="1.8" />
          <circle cx="60" cy="36" r="16" fill="#FFFFFF" stroke="#2B3245" strokeWidth="2" />
          <circle cx="54" cy="34" r="2.2" fill="#2B3245" />
          <circle cx="66" cy="34" r="2.2" fill="#2B3245" />
          <ellipse cx="60" cy="42" rx="5" ry="4" fill="#EC4899" />
        </g>
      )}
    </svg>
  );
};
