// =============================================================
// types.ts — ma'lumot modeli. TypeScript butun ilova bo'ylab
// noto'g'ri maydon yoki bosqich nomi ishlatilishining oldini oladi.
// =============================================================

/** Voronka bosqichlari tartib bilan */
export const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const;
export type Stage = (typeof STAGES)[number];

/** Ochiq (hali yopilmagan) bosqichmi */
export const isOpen = (s: Stage): boolean => s !== 'won' && s !== 'lost';

export interface StageMeta {
  label: string;
  color: string;
  /** Bosqich bo'yicha standart yopilish ehtimoli (%) — prognoz shu asosda hisoblanadi */
  probability: number;
}

export const STAGE_META: Record<Stage, StageMeta> = {
  new: { label: 'Yangi', color: '#6366f1', probability: 10 },
  qualified: { label: 'Malakali', color: '#0ea5e9', probability: 25 },
  proposal: { label: 'Taklif', color: '#f59e0b', probability: 50 },
  negotiation: { label: 'Muzokara', color: '#ec4899', probability: 75 },
  won: { label: 'Yutildi', color: '#22c55e', probability: 100 },
  lost: { label: "Yo'qotildi", color: '#94a3b8', probability: 0 },
};

/** Savdo menejeri va uning oylik rejasi (kvota) */
export interface Manager {
  id: string;
  name: string;
  color: string;
  /** Oylik savdo rejasi, so'mda */
  quota: number;
}

/** Bitim bosqichlari tarixi — "qancha vaqt qaysi bosqichda turdi" tahlili uchun */
export interface StageChange {
  stage: Stage;
  at: string; // ISO sana
}

export interface Deal {
  id: string;
  title: string;
  client: string;
  amount: number;
  /** Menejer qo'lda o'zgartirgan ehtimollik; bo'lmasa bosqichniki olinadi */
  probability?: number;
  ownerId: string;
  stage: Stage;
  /** Kutilayotgan yopilish sanasi (YYYY-MM-DD) */
  expectedClose: string;
  createdAt: string;
  history: StageChange[];
}

export interface BoardState {
  managers: Manager[];
  deals: Deal[];
}
