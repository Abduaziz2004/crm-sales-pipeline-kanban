// =============================================================
// store.ts — holat boshqaruvi (Observer pattern)
//  * har bir o'zgarish obunachilarga xabar qilinadi va saqlanadi
//  * bosqich o'zgarishi tarixga yoziladi (tahlil uchun)
//  * oxirgi ko'chirishni bekor qilish (undo) imkoniyati
// Storage tashqaridan beriladi — testlarda xotiradagi ombor ishlatiladi.
// =============================================================
import { STAGES, type BoardState, type Deal, type Stage } from './types';
import { seedState } from './seed';

type Listener = (state: BoardState) => void;
export type DealInput = Pick<Deal, 'title' | 'client' | 'amount' | 'ownerId' | 'expectedClose'> &
  Partial<Pick<Deal, 'id' | 'probability' | 'stage'>>;

export const STORAGE_KEY = 'crm-pipeline-v2';

export class PipelineStore {
  private state: BoardState;
  private listeners = new Set<Listener>();
  /** Bekor qilish uchun oxirgi holat nusxasi */
  private undoSnapshot: BoardState | null = null;

  constructor(
    private storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
    private now: () => Date = () => new Date()
  ) {
    const saved = storage.getItem(STORAGE_KEY);
    this.state = saved ? (JSON.parse(saved) as BoardState) : seedState(now());
  }

  get snapshot(): BoardState {
    return this.state;
  }

  deal(id: string): Deal | undefined {
    return this.state.deals.find((d) => d.id === id);
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  /** Yangi bitim yaratish yoki mavjudini yangilash */
  upsert(input: DealInput): Deal {
    const at = this.now().toISOString();
    const existing = input.id ? this.deal(input.id) : undefined;
    let saved: Deal;

    if (existing) {
      saved = { ...existing, ...input, id: existing.id };
      this.state = { ...this.state, deals: this.state.deals.map((d) => (d.id === existing.id ? saved : d)) };
    } else {
      const stage = input.stage ?? 'new';
      saved = { ...input, id: crypto.randomUUID(), stage, createdAt: at, history: [{ stage, at }] };
      this.state = { ...this.state, deals: [...this.state.deals, saved] };
    }
    this.commit();
    return saved;
  }

  /**
   * Bitimni boshqa bosqichga o'tkazish.
   * Qo'lda berilgan ehtimollik bosqich o'zgarganda tozalanadi — yangi bosqichniki ishlaydi.
   */
  move(id: string, stage: Stage): boolean {
    const deal = this.deal(id);
    if (!deal || deal.stage === stage) return false;

    this.undoSnapshot = structuredClone(this.state);
    const updated: Deal = {
      ...deal,
      stage,
      probability: undefined,
      history: [...deal.history, { stage, at: this.now().toISOString() }],
    };
    this.state = { ...this.state, deals: this.state.deals.map((d) => (d.id === id ? updated : d)) };
    this.commit();
    return true;
  }

  /** Klaviatura uchun: bitimni chapga (-1) yoki o'ngga (+1) siljitish */
  shift(id: string, dir: -1 | 1): boolean {
    const deal = this.deal(id);
    if (!deal) return false;
    const next = STAGES[STAGES.indexOf(deal.stage) + dir];
    return next ? this.move(id, next) : false;
  }

  remove(id: string): void {
    this.undoSnapshot = structuredClone(this.state);
    this.state = { ...this.state, deals: this.state.deals.filter((d) => d.id !== id) };
    this.commit();
  }

  get canUndo(): boolean {
    return this.undoSnapshot !== null;
  }

  undo(): void {
    if (!this.undoSnapshot) return;
    this.state = this.undoSnapshot;
    this.undoSnapshot = null;
    this.commit();
  }

  /** Demo ma'lumotlarga qaytish */
  reset(): void {
    this.state = seedState(this.now());
    this.undoSnapshot = null;
    this.commit();
  }

  private commit(): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    this.listeners.forEach((fn) => fn(this.state));
  }
}
