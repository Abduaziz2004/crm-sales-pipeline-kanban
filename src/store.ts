// =============================================================
// store.ts — Holat (state) boshqaruvi
// Oddiy "observer" pattern: o'zgarish bo'lsa obunachilar xabardor qilinadi.
// Ma'lumotlar localStorage'da saqlanadi — sahifa yangilansa ham yo'qolmaydi.
// =============================================================
import type { Deal, Stage } from './types';

const KEY = 'crm-kanban-deals';
type Listener = (deals: Deal[]) => void;

const seed: Deal[] = [
  { id: 'd1', title: 'CRM joriy qilish', client: 'Korzinka', amount: 32_000_000, probability: 60, owner: 'Dilnoza', stage: 'negotiation', updatedAt: Date.now() },
  { id: 'd2', title: 'Telegram bot', client: 'Uzum Market', amount: 7_500_000, probability: 30, owner: 'Jasur', stage: 'qualified', updatedAt: Date.now() },
  { id: 'd3', title: 'Korporativ sayt', client: 'Artel', amount: 25_000_000, probability: 100, owner: 'Kamola', stage: 'won', updatedAt: Date.now() },
  { id: 'd4', title: 'Kassa integratsiyasi', client: 'Texnomart', amount: 18_000_000, probability: 45, owner: 'Otabek', stage: 'proposal', updatedAt: Date.now() },
  { id: 'd5', title: 'Mobil ilova', client: 'Click', amount: 60_000_000, probability: 10, owner: 'Dilnoza', stage: 'new', updatedAt: Date.now() },
  { id: 'd6', title: 'SMS tarqatma', client: 'Beeline', amount: 4_000_000, probability: 20, owner: 'Jasur', stage: 'new', updatedAt: Date.now() },
];

class DealStore {
  private deals: Deal[];
  private listeners = new Set<Listener>();

  constructor() {
    const saved = localStorage.getItem(KEY);
    this.deals = saved ? (JSON.parse(saved) as Deal[]) : seed;
  }

  all(): Deal[] {
    return this.deals;
  }

  get(id: string): Deal | undefined {
    return this.deals.find((d) => d.id === id);
  }

  /** Yangi bitim qo'shish yoki mavjudini yangilash */
  upsert(data: Omit<Deal, 'id' | 'updatedAt' | 'stage'> & { id?: string; stage?: Stage }): void {
    if (data.id && this.get(data.id)) {
      this.deals = this.deals.map((d) => (d.id === data.id ? { ...d, ...data, updatedAt: Date.now() } as Deal : d));
    } else {
      this.deals.push({ ...data, id: crypto.randomUUID(), stage: data.stage ?? 'new', updatedAt: Date.now() });
    }
    this.commit();
  }

  /** Drag & drop natijasida bitimni boshqa bosqichga ko'chirish */
  move(id: string, stage: Stage): void {
    const deal = this.get(id);
    if (!deal || deal.stage === stage) return;
    deal.stage = stage;
    // Yutilgan bitim ehtimoli 100%, yo'qotilgani 0%
    if (stage === 'won') deal.probability = 100;
    if (stage === 'lost') deal.probability = 0;
    deal.updatedAt = Date.now();
    this.commit();
  }

  remove(id: string): void {
    this.deals = this.deals.filter((d) => d.id !== id);
    this.commit();
  }

  subscribe(fn: Listener): void {
    this.listeners.add(fn);
    fn(this.deals);
  }

  private commit(): void {
    localStorage.setItem(KEY, JSON.stringify(this.deals));
    this.listeners.forEach((fn) => fn(this.deals));
  }
}

export const store = new DealStore();
