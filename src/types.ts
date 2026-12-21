// =============================================================
// Turlar (types) — TypeScript ma'lumot modelini qat'iy belgilaydi
// =============================================================

/** Voronka bosqichlari tartib bilan */
export const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_META: Record<Stage, { label: string; color: string }> = {
  new: { label: 'Yangi', color: '#6366f1' },
  qualified: { label: 'Malakali', color: '#0ea5e9' },
  proposal: { label: 'Taklif yuborildi', color: '#f59e0b' },
  negotiation: { label: 'Muzokara', color: '#ec4899' },
  won: { label: 'Yutildi ✅', color: '#22c55e' },
  lost: { label: "Yo'qotildi", color: '#94a3b8' },
};

export interface Deal {
  id: string;
  title: string;
  client: string;
  amount: number;
  probability: number; // 0..100 — bitim yopilish ehtimoli
  owner: string;
  stage: Stage;
  updatedAt: number;
}
