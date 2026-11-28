import type { Card, CardMeta, CardType } from './types.ts';

export const CARD_CATALOG: Record<CardType, CardMeta> = {
  exploding_kitten: {
    type: 'exploding_kitten',
    nameTh: 'เหมียวระเบิด',
    nameEn: 'Exploding Kitten',
    descriptionTh: 'เมื่อจั่วเจอต้องโชว์ทันที! หากไม่มีปลดระเบิดก็ตายและออกจากเกม',
    category: 'bomb',
    accentHex: '#D94336',
    bgTintHex: '#FFF0EE',
    borderHex: '#F5B8B2',
    pawCount: 0,
    nonPawCount: 9,
  },
  defuse: {
    type: 'defuse',
    nameTh: 'ปลดระเบิด',
    nameEn: 'Defuse',
    descriptionTh: 'รอดตายจากเหมียวระเบิด แล้วแอบสอดกลับเข้ากองจั่วในตำแหน่งใดก็ได้',
    category: 'defuse',
    accentHex: '#15803D',
    bgTintHex: '#ECFDF3',
    borderHex: '#A7E3C0',
    pawCount: 3,
    nonPawCount: 7,
  },
  attack: {
    type: 'attack',
    nameTh: 'โจมตี (2X)',
    nameEn: 'Attack 2X',
    descriptionTh: 'จบตาโดยไม่ต้องจั่ว และบังคับผู้เล่นคนถัดไปเล่น 2 ตาติด (ทบได้)',
    category: 'action',
    accentHex: '#C2410C',
    bgTintHex: '#FFF4ED',
    borderHex: '#F9C9AC',
    pawCount: 2,
    nonPawCount: 3,
  },
  targeted_attack: {
    type: 'targeted_attack',
    nameTh: 'ล็อกเป้าโจมตี (2X)',
    nameEn: 'Targeted Attack',
    descriptionTh: 'เลือกผู้เล่นคนใดก็ได้ให้เล่น 2 ตาติดทันที และเล่นวนต่อจากคนนั้น',
    category: 'action',
    accentHex: '#B45309',
    bgTintHex: '#FEF7EC',
    borderHex: '#F5D59B',
    pawCount: 2,
    nonPawCount: 3,
    requiresTarget: true,
  },
  skip: {
    type: 'skip',
    nameTh: 'ข้าม',
    nameEn: 'Skip',
    descriptionTh: 'จบตาเล่นทันทีโดยไม่ต้องจั่วการ์ด (ลดตาโจมตีได้ 1 ตา)',
    category: 'action',
    accentHex: '#0369A1',
    bgTintHex: '#EEF8FF',
    borderHex: '#B0D9F5',
    pawCount: 4,
    nonPawCount: 6,
  },
  see_future: {
    type: 'see_future',
    nameTh: 'ดูอนาคต (3X)',
    nameEn: 'See the Future',
    descriptionTh: 'แอบดูการ์ด 3 ใบบนสุดของกองจั่ว โดยไม่เปลี่ยนลำดับการ์ด',
    category: 'action',
    accentHex: '#7E22CE',
    bgTintHex: '#F7F1FF',
    borderHex: '#D8BFEF',
    pawCount: 3,
    nonPawCount: 3,
  },
  alter_future: {
    type: 'alter_future',
    nameTh: 'เปลี่ยนอนาคต (3X)',
    nameEn: 'Alter the Future',
    descriptionTh: 'แอบดูการ์ด 3 ใบบนสุดของกองจั่ว และจัดเรียงลำดับใหม่ได้ตามใจชอบ',
    category: 'action',
    accentHex: '#6D28D9',
    bgTintHex: '#F4F0FF',
    borderHex: '#CCC0F5',
    pawCount: 2,
    nonPawCount: 4,
  },
  shuffle: {
    type: 'shuffle',
    nameTh: 'สับกอง',
    nameEn: 'Shuffle',
    descriptionTh: 'สับกองจั่วให้ละเอียด (เหมาะตอนรู้ว่ากำลังจะจั่วเจอระเบิด!)',
    category: 'action',
    accentHex: '#475569',
    bgTintHex: '#F4F6F9',
    borderHex: '#CBD4E1',
    pawCount: 2,
    nonPawCount: 4,
  },
  draw_bottom: {
    type: 'draw_bottom',
    nameTh: 'จั่วจากใต้กอง',
    nameEn: 'Draw from Bottom',
    descriptionTh: 'จบตาเล่นด้วยการจั่วการ์ดจากใต้สุดของกองจั่วแทนใบบนสุด',
    category: 'action',
    accentHex: '#0F766E',
    bgTintHex: '#EDFBF8',
    borderHex: '#A4E4D8',
    pawCount: 3,
    nonPawCount: 4,
  },
  favor: {
    type: 'favor',
    nameTh: 'ช่วยหน่อย',
    nameEn: 'Favor',
    descriptionTh: 'บังคับผู้เล่นอื่น 1 คนส่งการ์ดบนมือให้คุณ 1 ใบ (เจ้าตัวเลือกให้เอง)',
    category: 'action',
    accentHex: '#BE185D',
    bgTintHex: '#FFF0F6',
    borderHex: '#F5BFD6',
    pawCount: 2,
    nonPawCount: 4,
    requiresTarget: true,
  },
  nope: {
    type: 'nope',
    nameTh: 'ม่าย!',
    nameEn: 'Nope',
    descriptionTh: 'แทรกได้ตลอดเวลา! หยุดผลของการ์ดแอคชันหรือคอมโบ (ยกเว้นระเบิด/ปลดระเบิด)',
    category: 'nope',
    accentHex: '#DC2626',
    bgTintHex: '#FEF1F1',
    borderHex: '#F5B7B7',
    pawCount: 4,
    nonPawCount: 5,
  },
  feral_cat: {
    type: 'feral_cat',
    nameTh: 'แมวป่า',
    nameEn: 'Feral Cat',
    descriptionTh: 'ใช้แทนการ์ดแมวอะไรก็ได้ในคอมโบคู่หรือตอง (แทนการ์ดแอคชันไม่ได้)',
    category: 'cat',
    accentHex: '#92400E',
    bgTintHex: '#FBF5EC',
    borderHex: '#E5CFAF',
    pawCount: 2,
    nonPawCount: 4,
  },
  cat_tacocat: {
    type: 'cat_tacocat',
    nameTh: 'แมวทาโก้',
    nameEn: 'Tacocat',
    descriptionTh: 'การ์ดแมว: เล่นคู่ (2 ใบ) สุ่มขโมย หรือเล่นตอง (3 ใบ) ระบุขอการ์ด',
    category: 'cat',
    accentHex: '#D97706',
    bgTintHex: '#FFF9EC',
    borderHex: '#F3D999',
    pawCount: 3,
    nonPawCount: 4,
  },
  cat_catermelon: {
    type: 'cat_catermelon',
    nameTh: 'แมวแตงโม',
    nameEn: 'Catermelon',
    descriptionTh: 'การ์ดแมว: เล่นคู่ (2 ใบ) สุ่มขโมย หรือเล่นตอง (3 ใบ) ระบุขอการ์ด',
    category: 'cat',
    accentHex: '#16A34A',
    bgTintHex: '#F1FDF5',
    borderHex: '#ADE7BF',
    pawCount: 3,
    nonPawCount: 4,
  },
  cat_potato: {
    type: 'cat_potato',
    nameTh: 'แมวมันฝรั่ง',
    nameEn: 'Hairy Potato Cat',
    descriptionTh: 'การ์ดแมว: เล่นคู่ (2 ใบ) สุ่มขโมย หรือเล่นตอง (3 ใบ) ระบุขอการ์ด',
    category: 'cat',
    accentHex: '#A16207',
    bgTintHex: '#FCF7EC',
    borderHex: '#E8D39E',
    pawCount: 3,
    nonPawCount: 4,
  },
  cat_beard: {
    type: 'cat_beard',
    nameTh: 'แมวเครา',
    nameEn: 'Beard Cat',
    descriptionTh: 'การ์ดแมว: เล่นคู่ (2 ใบ) สุ่มขโมย หรือเล่นตอง (3 ใบ) ระบุขอการ์ด',
    category: 'cat',
    accentHex: '#4338CA',
    bgTintHex: '#F2F3FF',
    borderHex: '#C2C7F7',
    pawCount: 3,
    nonPawCount: 4,
  },
  cat_rainbow: {
    type: 'cat_rainbow',
    nameTh: 'แมวอ้วกสายรุ้ง',
    nameEn: 'Rainbow Cat',
    descriptionTh: 'การ์ดแมว: เล่นคู่ (2 ใบ) สุ่มขโมย หรือเล่นตอง (3 ใบ) ระบุขอการ์ด',
    category: 'cat',
    accentHex: '#DB2777',
    bgTintHex: '#FDF2F8',
    borderHex: '#F3BFE0',
    pawCount: 3,
    nonPawCount: 4,
  },
};

export const REGULAR_CAT_TYPES: CardType[] = [
  'cat_tacocat',
  'cat_catermelon',
  'cat_potato',
  'cat_beard',
  'cat_rainbow',
];

export const ALL_DEMANDABLE_CARD_TYPES: CardType[] = (
  Object.keys(CARD_CATALOG) as CardType[]
).filter((t) => t !== 'exploding_kitten');

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds the exact 120-card Party Pack pool.
 */
export function buildFullPartyPackDeck(): Card[] {
  const cards: Card[] = [];
  let seq = 1;

  for (const meta of Object.values(CARD_CATALOG)) {
    for (let i = 0; i < meta.pawCount; i++) {
      cards.push({
        id: `c_${seq++}_${meta.type}_p`,
        type: meta.type,
        hasPaw: true,
      });
    }
    for (let i = 0; i < meta.nonPawCount; i++) {
      cards.push({
        id: `c_${seq++}_${meta.type}_n`,
        type: meta.type,
        hasPaw: false,
      });
    }
  }

  return cards;
}

/**
 * Selects the deck subset matching Thai Party Pack rules:
 * - 2-3 players: ONLY cards WITH paw symbol (+ Exploding Kittens)
 * - 4-7 players: ONLY cards WITHOUT paw symbol (+ Exploding Kittens)
 * - 8-10 players: ALL cards
 */
export function selectDeckForPlayerCount(playerCount: number): {
  explodingKittens: Card[];
  defuses: Card[];
  mainCards: Card[];
} {
  const full = buildFullPartyPackDeck();
  const explodingKittens = full.filter((c) => c.type === 'exploding_kitten');

  const nonBombPool = full.filter((c) => {
    if (c.type === 'exploding_kitten') return false;
    if (playerCount <= 3) return c.hasPaw;
    if (playerCount <= 7) return !c.hasPaw;
    return true;
  });

  const defuses = nonBombPool.filter((c) => c.type === 'defuse');
  const mainCards = nonBombPool.filter((c) => c.type !== 'defuse');

  return { explodingKittens, defuses, mainCards };
}
