// PipelineStore: holat o'zgarishlari, tarix, undo va saqlash
import { beforeEach, describe, expect, it } from 'vitest';
import { PipelineStore, STORAGE_KEY } from '../src/store';

class MemoryStorage {
  data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
}

const NOW = new Date(2026, 11, 21, 12);
let storage: MemoryStorage;
let store: PipelineStore;

beforeEach(() => {
  storage = new MemoryStorage();
  store = new PipelineStore(storage, () => NOW);
});

describe('PipelineStore', () => {
  it('bo\'sh omborda demo ma\'lumot yuklanadi', () => {
    expect(store.snapshot.deals.length).toBe(18);
    expect(store.snapshot.managers.length).toBe(4);
  });

  it('bosqich o\'zgarishi tarixga yoziladi va qo\'lda ehtimollik tozalanadi', () => {
    store.upsert({ id: 'd2', title: 'Telegram bot', client: 'Uzum', amount: 1, ownerId: 'm2', expectedClose: '2027-01-10', probability: 90 });
    expect(store.move('d2', 'proposal')).toBe(true);
    const d = store.deal('d2')!;
    expect(d.stage).toBe('proposal');
    expect(d.probability).toBeUndefined();
    expect(d.history.at(-1)).toEqual({ stage: 'proposal', at: NOW.toISOString() });
  });

  it('bir xil bosqichga ko\'chirish hech narsa qilmaydi', () => {
    const len = store.deal('d1')!.history.length;
    expect(store.move('d1', store.deal('d1')!.stage)).toBe(false);
    expect(store.deal('d1')!.history.length).toBe(len);
  });

  it('shift: klaviatura bilan qo\'shni bosqichga, chegaradan chiqmaydi', () => {
    store.move('d5', 'new');
    expect(store.shift('d5', -1)).toBe(false);
    expect(store.shift('d5', 1)).toBe(true);
    expect(store.deal('d5')!.stage).toBe('qualified');
  });

  it('undo oxirgi ko\'chirishni va o\'chirishni qaytaradi', () => {
    const before = store.deal('d1')!.stage;
    store.move('d1', 'won');
    store.undo();
    expect(store.deal('d1')!.stage).toBe(before);
    expect(store.canUndo).toBe(false);

    store.remove('d3');
    expect(store.deal('d3')).toBeUndefined();
    store.undo();
    expect(store.deal('d3')).toBeDefined();
  });

  it('yangi bitim "Yangi" bosqichida, tarix bilan yaratiladi', () => {
    const d = store.upsert({ title: 'Yangi loyiha', client: 'Artel', amount: 5e6, ownerId: 'm1', expectedClose: '2027-02-01' });
    expect(d.stage).toBe('new');
    expect(d.history).toEqual([{ stage: 'new', at: NOW.toISOString() }]);
    expect(store.snapshot.deals).toHaveLength(19);
  });

  it('har bir o\'zgarish saqlanadi va qayta yuklanadi', () => {
    store.move('d1', 'won');
    const reloaded = new PipelineStore(storage, () => NOW);
    expect(reloaded.deal('d1')!.stage).toBe('won');
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).deals).toHaveLength(18);
  });

  it('obunachilar har bir o\'zgarishda xabar oladi', () => {
    let calls = 0;
    const off = store.subscribe(() => calls++);
    store.move('d1', 'won');
    off();
    store.move('d1', 'lost');
    expect(calls).toBe(2); // obuna paytida 1 + ko'chirish 1
  });
});
