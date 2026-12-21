// Prognoz va jamoa analitikasi — sof funksiyalar uchun unit-testlar
import { describe, expect, it } from 'vitest';
import {
  avgSalesCycle, daysInStage, forecastByMonth, isOverdue, isStale, managerStats, probabilityOf, stageTotals, weighted,
} from '../src/forecast';
import type { Deal, Manager } from '../src/types';
import { seedState } from '../src/seed';

const TODAY = new Date(2026, 11, 21, 12); // 21-dekabr 2026
const M: Manager[] = [
  { id: 'a', name: 'Ali Valiyev', color: '#000', quota: 100 },
  { id: 'b', name: 'Bona Karimova', color: '#111', quota: 100 },
];

const deal = (p: Partial<Deal>): Deal => ({
  id: Math.random().toString(36), title: 'T', client: 'C', amount: 100, ownerId: 'a', stage: 'new',
  expectedClose: '2026-12-28', createdAt: '2026-12-01T10:00:00.000Z',
  history: [{ stage: p.stage ?? 'new', at: '2026-12-10T10:00:00.000Z' }], ...p,
});

describe('ehtimollik va vaznli summa', () => {
  it('bosqichning standart ehtimolligi ishlatiladi', () => {
    expect(probabilityOf(deal({ stage: 'proposal' }))).toBe(50);
    expect(weighted(deal({ stage: 'negotiation', amount: 200 }))).toBe(150);
  });
  it("qo'lda berilgan ehtimollik ustun turadi", () => {
    expect(weighted(deal({ stage: 'new', probability: 90, amount: 100 }))).toBe(90);
  });
  it('yo\'qotilgan bitim prognozga 0 qo\'shadi', () => {
    expect(weighted(deal({ stage: 'lost', amount: 999 }))).toBe(0);
  });
});

describe('qotib qolgan va muddati o\'tgan bitimlar', () => {
  it('bosqichdagi kunlar oxirgi o\'tishdan hisoblanadi', () => {
    expect(daysInStage(deal({ history: [{ stage: 'new', at: '2026-12-01T12:00:00' }] }), TODAY)).toBe(20);
  });
  it('14 kundan ortiq turgan ochiq bitim — stale', () => {
    const old = deal({ history: [{ stage: 'proposal', at: '2026-12-01T12:00:00' }], stage: 'proposal' });
    expect(isStale(old, TODAY)).toBe(true);
    expect(isStale({ ...old, stage: 'won' }, TODAY)).toBe(false); // yopilgan bitim stale bo'lmaydi
  });
  it('yopilish sanasi o\'tgan ochiq bitim — overdue', () => {
    expect(isOverdue(deal({ expectedClose: '2026-12-20' }), '2026-12-21')).toBe(true);
    expect(isOverdue(deal({ expectedClose: '2026-12-21' }), '2026-12-21')).toBe(false);
    expect(isOverdue(deal({ expectedClose: '2026-12-01', stage: 'lost' }), '2026-12-21')).toBe(false);
  });
});

describe('oylik prognoz', () => {
  const deals = [
    deal({ stage: 'won', amount: 40, history: [{ stage: 'won', at: '2026-12-05T10:00:00' }] }),
    deal({ stage: 'won', amount: 999, history: [{ stage: 'won', at: '2026-11-20T10:00:00' }] }), // o'tgan oy
    deal({ stage: 'negotiation', amount: 100, expectedClose: '2026-12-30' }), // commit, 75
    deal({ stage: 'proposal', amount: 100, expectedClose: '2026-12-10' }), // muddati o'tgan -> joriy oyga, 50
    deal({ stage: 'new', amount: 100, expectedClose: '2027-01-15' }), // keyingi oy, 10
    deal({ stage: 'lost', amount: 500, expectedClose: '2026-12-15' }),
  ];
  const [dec, jan, feb] = forecastByMonth(deals, M, TODAY, 3);

  it('joriy oy: won, commit, weighted, best case', () => {
    expect(dec.month).toBe('2026-12');
    expect(dec.won).toBe(40);
    expect(dec.commit).toBe(100);
    expect(dec.weighted).toBe(125);
    expect(dec.bestCase).toBe(240);
    expect(dec.expected).toBe(165);
  });
  it('reja bajarilishi jamoa kvotalari yig\'indisidan hisoblanadi', () => {
    expect(dec.quota).toBe(200);
    expect(dec.attainment).toBe(83);
  });
  it('keyingi oylarga faqat o\'sha oyda yopiladiganlar tushadi', () => {
    expect(jan.month).toBe('2027-01');
    expect(jan.weighted).toBe(10);
    expect(jan.won).toBe(0);
    expect(feb.bestCase).toBe(0);
  });
});

describe('jamoa reytingi', () => {
  const deals = [
    deal({ ownerId: 'a', stage: 'won', amount: 30, history: [{ stage: 'won', at: '2026-12-15T10:00:00' }] }),
    deal({ ownerId: 'a', stage: 'lost', amount: 10 }),
    deal({ ownerId: 'b', stage: 'won', amount: 80, history: [{ stage: 'won', at: '2026-12-18T10:00:00' }] }),
    deal({ ownerId: 'b', stage: 'proposal', amount: 50, history: [{ stage: 'proposal', at: '2026-11-01T10:00:00' }] }),
  ];
  const stats = managerStats(deals, M, TODAY);

  it('reja bajarilishi bo\'yicha saralanadi', () => {
    expect(stats.map((s) => s.manager.id)).toEqual(['b', 'a']);
    expect(stats[0].attainment).toBe(80);
  });
  it('win rate, ochiq bitimlar va stale soni', () => {
    const a = stats.find((s) => s.manager.id === 'a')!;
    const b = stats.find((s) => s.manager.id === 'b')!;
    expect(a.winRate).toBe(50);
    expect(b.openDeals).toBe(1);
    expect(b.weighted).toBe(25);
    expect(b.stale).toBe(1);
  });
});

describe('agregatlar', () => {
  it('bosqichlar bo\'yicha jami', () => {
    const t = stageTotals([deal({ stage: 'proposal', amount: 10 }), deal({ stage: 'proposal', amount: 30 })]);
    expect(t.proposal).toEqual({ count: 2, amount: 40, weighted: 20 });
    expect(t.won.count).toBe(0);
  });
  it('o\'rtacha savdo sikli (yaratilgandan yutilguncha)', () => {
    const d = deal({ stage: 'won', createdAt: '2026-12-01T10:00:00', history: [{ stage: 'won', at: '2026-12-11T10:00:00' }] });
    expect(avgSalesCycle([d])).toBe(10);
    expect(avgSalesCycle([])).toBe(0);
  });
  it('demo ma\'lumotlar har doim "bugun"ga nisbatan dolzarb', () => {
    const s = seedState(TODAY);
    const [cur] = forecastByMonth(s.deals, s.managers, TODAY);
    expect(cur.won).toBeGreaterThan(0);
    expect(cur.weighted).toBeGreaterThan(0);
    expect(s.deals.some((d) => isStale(d, TODAY))).toBe(true);
  });
});
