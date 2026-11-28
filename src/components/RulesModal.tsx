import React from 'react';
import { X } from 'lucide-react';
import { CARD_CATALOG } from '../game/deck.ts';
import type { CardType } from '../game/types.ts';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const RULE_CARD_ORDER: CardType[] = [
  'exploding_kitten',
  'defuse',
  'attack',
  'targeted_attack',
  'skip',
  'see_future',
  'alter_future',
  'shuffle',
  'draw_bottom',
  'favor',
  'nope',
  'feral_cat',
];

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3245]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#FAF6F1] border border-[#2B3245]/15 rounded-2xl shadow-2xl overflow-hidden text-[#2B3245]">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#2B3245]/10">
          <div>
            <h2 id="rules-modal-title" className="text-xl font-bold font-display">
              คู่มือกติกาเหมียวระเบิด — ปาร์ตี้แพ็ค (2–10 คน)
            </h2>
            <p className="text-xs text-[#6C7286] mt-0.5">
              อุปกรณ์ทั้งหมด 120 ใบ · แยกชุดการ์ดตามจำนวนผู้เล่นอัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคู่มือกติกา"
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#F3E4D4] text-[#2B3245] hover:bg-[#ebd4bd] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto table-scroll p-6 space-y-6 text-sm leading-relaxed">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl p-4 border border-[#2B3245]/10">
              <div className="font-bold text-[#2B3245] mb-1">1. เซ็ตอัปปาร์ตี้แพ็ค</div>
              <p className="text-xs text-[#3E455B]">
                2–3 คน ใช้เฉพาะการ์ดที่มีสัญลักษณ์อุ้งเท้าแมว · 4–7 คน ใช้เฉพาะการ์ดที่ไม่มีอุ้งเท้า · 8–10 คน ใช้ครบทั้ง 120 ใบ ทุกคนเริ่มด้วย ปลดระเบิด 1 ใบ + การ์ดสุ่ม 7 ใบ (รวม 8 ใบ) และใส่เหมียวระเบิด (จำนวนผู้เล่น - 1) ใบลงกอง
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#2B3245]/10">
              <div className="font-bold text-[#2B3245] mb-1">2. การเข้าตาเล่น</div>
              <p className="text-xs text-[#3E455B]">
                เลือก “ผ่าน” หรือ “เล่นการ์ด” จากมือลงกองทิ้งกี่ใบก็ได้ จนกว่าจะพอใจ แล้วจบตาด้วยการจั่วการ์ด 1 ใบจากบนกองจั่ว (ยกเว้นใช้ ข้าม / โจมตี / จั่วใต้กอง)
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-[#2B3245]/10">
              <div className="font-bold text-[#2B3245] mb-1">3. การจบเกม</div>
              <p className="text-xs text-[#3E455B]">
                หากจั่วเจอ “เหมียวระเบิด” แล้วไม่มี “ปลดระเบิด” จะระเบิดออกจากเกมทันที ผู้รอดชีวิตคนสุดท้ายคือผู้ชนะ!
              </p>
            </div>
          </section>

          <section>
            <h3 className="text-base font-bold mb-3">ความสามารถการ์ดแต่ละใบ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RULE_CARD_ORDER.map((type) => {
                const meta = CARD_CATALOG[type];
                return (
                  <div
                    key={type}
                    className="bg-white rounded-xl p-3 border border-[#2B3245]/10 flex items-start gap-3"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: meta.accentHex }}
                    />
                    <div>
                      <div className="font-bold text-[#2B3245] text-sm">
                        {meta.nameTh}{' '}
                        <span className="text-xs font-normal text-[#6C7286]">
                          ({meta.nameEn})
                        </span>
                      </div>
                      <p className="text-xs text-[#3E455B] mt-0.5">
                        {meta.descriptionTh}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-xl p-4 border border-[#2B3245]/10 space-y-2">
            <h3 className="text-base font-bold">คอมโบพิเศษ (ไม่สนใจความสามารถเดิมของการ์ด)</h3>
            <ul className="space-y-1.5 text-xs text-[#3E455B]">
              <li>
                <strong className="text-[#2B3245]">คู่ (2 ใบเหมือน):</strong> ใช้การ์ดชื่อเดียวกัน 2 ใบ (หรือการ์ดแมว + แมวป่า) เพื่อสุ่มขโมยการ์ดจากมือผู้เล่นอื่น 1 ใบ
              </li>
              <li>
                <strong className="text-[#2B3245]">ตอง (3 ใบเหมือน):</strong> ใช้การ์ดชื่อเดียวกัน 3 ใบ เพื่อระบุชื่อการ์ดที่ต้องการจากผู้เล่น 1 คน (ถ้าเขามีต้องให้ ถ้าไม่มีจะไม่ได้อะไร)
              </li>
              <li>
                <strong className="text-[#2B3245]">5 ใบไม่ซ้ำ:</strong> ใช้การ์ด 5 ใบที่ชื่อไม่ซ้ำกันเลย เพื่อค้นกองทิ้งและหยิบการ์ด 1 ใบที่ต้องการขึ้นมือ
              </li>
            </ul>
          </section>
        </div>

        <div className="px-6 py-3 bg-white border-t border-[#2B3245]/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] transition-colors cursor-pointer"
          >
            เข้าใจแล้ว กลับสู่โต๊ะเกม
          </button>
        </div>
      </div>
    </div>
  );
};
