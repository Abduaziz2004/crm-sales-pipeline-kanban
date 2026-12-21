// =============================================================
// forecast.ts — savdo prognozi va jamoa analitikasi.
// Barcha funksiyalar toza (pure): faqat kirish ma'lumotiga bog'liq,
// shuning uchun ular to'liq unit-testlar bilan qoplangan.
//
// Prognoz kategoriyalari (sotuvda qabul qilingan standart):
//   Yutilgan  (won)      — shu oyda yopilgan bitimlar, aniq pul
//   Commit               — "Muzokara" bosqichidagi, shu oyda yopilishi kutilayotganlar
//   Weighted (vaznli)    — har bir ochiq bitim summasi × yopilish ehtimoli
//   Best case            — barcha ochiq bitimlar to'liq yutilsa
// =============================================================
import { isOpen, STAGE_META, type Deal, type Manager, type Stage } from './types';
import { daysBetween, monthKey, nextMonths } from './dates';

/** Bitimning amaldagi ehtimolligi (%) */
export const probabilityOf = (d: Deal): number => d.probability ?? STAGE_META[d.stage].probability;

/** Vaznli summa: amount × ehtimollik */
export const weighted = (d: Deal): number => (d.amount * probabilityOf(d)) / 100;

/** Bitim oxirgi marta qachon shu bosqichga o'tgan */
export const stageEnteredAt = (d: Deal): Date => new Date(d.history.at(-1)?.at ?? d.createdAt);

/** Bitim joriy bosqichda necha kundan beri turibdi */
export const daysInStage = (d: Deal, today: Date): number => daysBetween(stageEnteredAt(d), today);

/** "Qotib qolgan" bitim: ochiq va bosqichda 14 kundan ortiq — menejer e'tibori kerak */
export const STALE_DAYS = 14;
export const isStale = (d: Deal, today: Date): boolean => isOpen(d.stage) && daysInStage(d, today) > STALE_DAYS;

/** Yopilish sanasi o'tib ketgan, lekin hali ochiq bitim */
export const isOverdue = (d: Deal, todayIso: string): boolean => isOpen(d.stage) && d.expectedClose < todayIso;

/** Bitim yutilgan oy (yutilmagan bo'lsa null) */
const wonMonth = (d: Deal): string | null => (d.stage === 'won' ? monthKey(stageEnteredAt(d)) : null);

export interface MonthForecast {
  month: string; // "2026-12"
  won: number;
  commit: number;
  weighted: number;
  bestCase: number;
  quota: number;
  /** won + weighted — oy oxiriga kutilayotgan natija */
  expected: number;
  /** expected / quota, foizda */
  attainment: number;
}

/**
 * Keyingi `months` oy uchun prognoz.
 * Yopilish sanasi o'tib ketgan ochiq bitimlar joriy oyga qo'shiladi
 * (ular hali ham shu oyda yopilishi mumkin).
 */
export function forecastByMonth(deals: Deal[], managers: Manager[], today: Date, months = 3): MonthForecast[] {
  const keys = nextMonths(today, months);
  const current = keys[0];
  const quota = managers.reduce((s, m) => s + m.quota, 0);

  return keys.map((month) => {
    const open = deals.filter((d) => isOpen(d.stage) && (d.expectedClose.slice(0, 7) === month || (month === current && d.expectedClose.slice(0, 7) < current)));
    const won = deals.filter((d) => wonMonth(d) === month).reduce((s, d) => s + d.amount, 0);
    const commit = open.filter((d) => d.stage === 'negotiation').reduce((s, d) => s + d.amount, 0);
    const w = open.reduce((s, d) => s + weighted(d), 0);
    const best = open.reduce((s, d) => s + d.amount, 0);
    const expected = won + w;
    return {
      month,
      won,
      commit,
      weighted: Math.round(w),
      bestCase: won + best,
      quota,
      expected: Math.round(expected),
      attainment: quota ? Math.round((expected / quota) * 100) : 0,
    };
  });
}

export interface ManagerStats {
  manager: Manager;
  wonThisMonth: number;
  openDeals: number;
  pipeline: number;
  weighted: number;
  stale: number;
  /** Shu oydagi reja bajarilishi, foizda */
  attainment: number;
  winRate: number;
}

/** Jamoa reytingi: har bir menejer bo'yicha ko'rsatkichlar, reja bajarilishi bo'yicha saralangan */
export function managerStats(deals: Deal[], managers: Manager[], today: Date): ManagerStats[] {
  const month = monthKey(today);
  return managers
    .map((manager) => {
      const own = deals.filter((d) => d.ownerId === manager.id);
      const open = own.filter((d) => isOpen(d.stage));
      const wonThisMonth = own.filter((d) => wonMonth(d) === month).reduce((s, d) => s + d.amount, 0);
      const won = own.filter((d) => d.stage === 'won').length;
      const lost = own.filter((d) => d.stage === 'lost').length;
      return {
        manager,
        wonThisMonth,
        openDeals: open.length,
        pipeline: open.reduce((s, d) => s + d.amount, 0),
        weighted: Math.round(open.reduce((s, d) => s + weighted(d), 0)),
        stale: open.filter((d) => isStale(d, today)).length,
        attainment: manager.quota ? Math.round((wonThisMonth / manager.quota) * 100) : 0,
        winRate: won + lost ? Math.round((won / (won + lost)) * 100) : 0,
      };
    })
    .sort((a, b) => b.attainment - a.attainment || b.weighted - a.weighted);
}

/** Har bir bosqichdagi bitimlar soni, summasi va vaznli summasi */
export function stageTotals(deals: Deal[]): Record<Stage, { count: number; amount: number; weighted: number }> {
  const out = {} as Record<Stage, { count: number; amount: number; weighted: number }>;
  for (const s of Object.keys(STAGE_META) as Stage[]) out[s] = { count: 0, amount: 0, weighted: 0 };
  for (const d of deals) {
    out[d.stage].count++;
    out[d.stage].amount += d.amount;
    out[d.stage].weighted += weighted(d);
  }
  return out;
}

/** O'rtacha savdo sikli: bitim yaratilganidan yutilguncha o'tgan kunlar */
export function avgSalesCycle(deals: Deal[]): number {
  const won = deals.filter((d) => d.stage === 'won');
  if (!won.length) return 0;
  const total = won.reduce((s, d) => s + daysBetween(new Date(d.createdAt), stageEnteredAt(d)), 0);
  return Math.round(total / won.length);
}
