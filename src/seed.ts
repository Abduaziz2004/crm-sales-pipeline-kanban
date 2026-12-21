// =============================================================
// seed.ts — demo ma'lumotlar. Sanalar "bugun"ga nisbatan hisoblanadi,
// shuning uchun demo qachon ochilmasin, prognoz doim dolzarb ko'rinadi.
// =============================================================
import type { BoardState, Deal, Manager, Stage } from './types';
import { addDays, isoDate } from './dates';

export const MANAGERS: Manager[] = [
  { id: 'm1', name: 'Dilnoza Karimova', color: '#6366f1', quota: 120_000_000 },
  { id: 'm2', name: 'Jasur Abdullayev', color: '#0ea5e9', quota: 100_000_000 },
  { id: 'm3', name: 'Kamola Ismoilova', color: '#ec4899', quota: 90_000_000 },
  { id: 'm4', name: 'Otabek Mirzayev', color: '#f59e0b', quota: 80_000_000 },
];

// [nomi, mijoz, summa (mln), menejer, bosqich, yopilishgacha kun, bosqichda necha kundan beri]
type Row = [string, string, number, string, Stage, number, number];

const ROWS: Row[] = [
  ['CRM joriy qilish', 'Korzinka', 32, 'm1', 'negotiation', 6, 4],
  ['Telegram bot', 'Uzum Market', 7.5, 'm2', 'qualified', 20, 3],
  ['Korporativ sayt', 'Artel', 25, 'm3', 'won', -3, 3],
  ['Kassa integratsiyasi', 'Texnomart', 18, 'm4', 'proposal', 12, 19],
  ['Mobil ilova', 'Click', 60, 'm1', 'new', 45, 2],
  ['SMS tarqatma', 'Beeline', 4, 'm2', 'new', 30, 1],
  ['Ombor hisobi', 'Makro', 22, 'm3', 'proposal', 18, 6],
  ['1C integratsiya', 'Payme', 15, 'm4', 'negotiation', 9, 2],
  ['Onlayn do\'kon', 'Mediapark', 38, 'm1', 'proposal', 25, 11],
  ['Call-markaz CRM', 'Ucell', 54, 'm2', 'negotiation', 14, 7],
  ['HR portal', 'Hamkorbank', 29, 'm3', 'qualified', 40, 16],
  ['Yetkazib berish ilovasi', 'Express24', 47, 'm4', 'qualified', 33, 5],
  ['Loyallik dasturi', 'Safia', 12, 'm1', 'won', -8, 8],
  ['BI hisobotlar', 'Akfa', 41, 'm2', 'won', -12, 12],
  ['Chatbot (AI)', 'Kapitalbank', 36, 'm3', 'lost', -5, 5],
  ['Server migratsiyasi', 'UzAuto', 70, 'm1', 'qualified', 60, 9],
  ['Elektron navbat', 'Davlat xizmatlari', 19, 'm4', 'won', -1, 1],
  ['Marketing avtomatika', 'Pepsi UZ', 23, 'm2', 'proposal', 21, 22],
];

export function seedState(today = new Date()): BoardState {
  const deals: Deal[] = ROWS.map(([title, client, mln, ownerId, stage, closeIn, inStage], i) => {
    const created = addDays(today, -(inStage + 10 + (i % 7)));
    const changed = addDays(today, -inStage);
    return {
      id: `d${i + 1}`,
      title,
      client,
      amount: mln * 1_000_000,
      ownerId,
      stage,
      expectedClose: isoDate(addDays(today, closeIn)),
      createdAt: created.toISOString(),
      history: [
        { stage: 'new', at: created.toISOString() },
        ...(stage === 'new' ? [] : [{ stage, at: changed.toISOString() }]),
      ],
    };
  });
  return { managers: MANAGERS, deals };
}
