// =============================================================
// main.ts — ilova "yelimi": store'ga obuna bo'lib, ko'rinishlarni chizadi
// va foydalanuvchi hodisalarini (drag & drop, klaviatura, forma) store'ga uzatadi.
// =============================================================
import './style.css';
import { PipelineStore } from './store';
import { STAGE_META, type BoardState, type Deal, type Stage } from './types';
import { forecastByMonth, managerStats, avgSalesCycle } from './forecast';
import { isoDate, addDays } from './dates';
import { download, toCsv } from './utils';
import { attentionHtml, boardHtml, forecastHtml, monthsHtml, teamHtml, type ViewCtx } from './views';

const store = new PipelineStore();
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const board = $('#board');
const search = $<HTMLInputElement>('#search');
const dialog = $<HTMLDialogElement>('#dealDialog');
const form = $<HTMLFormElement>('#dealForm');
const toast = $('#toast');

/** Tanlangan menejer filtri (null — butun jamoa) */
let ownerFilter: string | null = null;
let editingId: string | null = null;

function ctx(state: BoardState): ViewCtx {
  const today = new Date();
  return { managers: state.managers, today, todayIso: isoDate(today) };
}

// ---------- Chizish ----------
function render(state: BoardState): void {
  const c = ctx(state);
  const q = search.value.trim().toLowerCase();
  const scoped = ownerFilter ? state.deals.filter((d) => d.ownerId === ownerFilter) : state.deals;
  const visible = scoped.filter((d) => `${d.title} ${d.client}`.toLowerCase().includes(q));

  // Prognoz filtrlangan menejer bo'yicha hisoblanadi (rejasi ham faqat uniki)
  const scopeManagers = ownerFilter ? state.managers.filter((m) => m.id === ownerFilter) : state.managers;
  const months = forecastByMonth(scoped, scopeManagers, c.today, 3);

  board.innerHTML = boardHtml(visible, c);
  $('#forecast').innerHTML = forecastHtml(months[0]);
  $('#months').innerHTML = monthsHtml(months);
  $('#team').innerHTML = teamHtml(managerStats(state.deals, state.managers, c.today), ownerFilter);
  $('#attention').innerHTML = attentionHtml(scoped, c);

  const owner = state.managers.find((m) => m.id === ownerFilter);
  $('#scope').textContent = owner ? `${owner.name} bitimlari` : 'Butun jamoa';
  $('#clearFilter').hidden = !owner;
  $('#cycle').textContent = `${scoped.length} bitim · o'rtacha savdo sikli ${avgSalesCycle(scoped)} kun`;
}

// ---------- Bildirishnoma (bekor qilish tugmasi bilan) ----------
let toastTimer: number | undefined;
function notify(text: string, undoable = true): void {
  toast.innerHTML = `<span>${text}</span>${undoable ? '<button id="undoBtn">Bekor qilish</button>' : ''}`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 5000);
}

toast.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).id !== 'undoBtn') return;
  store.undo();
  toast.classList.remove('show');
});

function moveDeal(id: string, stage: Stage): void {
  const deal = store.deal(id);
  if (deal && store.move(id, stage)) {
    notify(`«${deal.title}» → ${STAGE_META[stage].label}${stage === 'won' ? ' 🎉' : ''}`);
  }
}

// ---------- Drag & Drop (event delegation: bitta tinglovchi butun doska uchun) ----------
board.addEventListener('dragstart', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.deal');
  if (!card) return;
  e.dataTransfer!.setData('text/plain', card.dataset.id!);
  e.dataTransfer!.effectAllowed = 'move';
  card.classList.add('dragging');
});

board.addEventListener('dragend', () => {
  board.querySelectorAll('.dragging, .over').forEach((el) => el.classList.remove('dragging', 'over'));
});

board.addEventListener('dragover', (e) => {
  const col = (e.target as HTMLElement).closest<HTMLElement>('.column');
  if (!col) return;
  e.preventDefault(); // drop'ga ruxsat berish uchun shart
  board.querySelectorAll('.over').forEach((c) => c !== col && c.classList.remove('over'));
  col.classList.add('over');
});

board.addEventListener('drop', (e) => {
  e.preventDefault();
  const col = (e.target as HTMLElement).closest<HTMLElement>('.column');
  col?.classList.remove('over');
  const id = e.dataTransfer!.getData('text/plain');
  if (col && id) moveDeal(id, col.dataset.stage as Stage);
});

// ---------- Klaviatura: ← → bosqichni o'zgartiradi, Enter tahrirlaydi ----------
board.addEventListener('keydown', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.deal');
  if (!card) return;
  const id = card.dataset.id!;
  if (e.key === 'Enter') openDialog(store.deal(id));
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const before = store.deal(id)?.stage;
    if (store.shift(id, e.key === 'ArrowRight' ? 1 : -1)) {
      const now = store.deal(id)!;
      notify(`«${now.title}»: ${STAGE_META[before!].label} → ${STAGE_META[now.stage].label}`);
      board.querySelector<HTMLElement>(`.deal[data-id="${CSS.escape(id)}"]`)?.focus();
    }
  }
});

board.addEventListener('dblclick', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.deal');
  if (card) openDialog(store.deal(card.dataset.id!));
});

// ---------- Jamoa filtri va "diqqat talab" ro'yxati ----------
$('#team').addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-owner]');
  if (!btn) return;
  ownerFilter = ownerFilter === btn.dataset.owner ? null : btn.dataset.owner!;
  render(store.snapshot);
});

$('#clearFilter').addEventListener('click', () => {
  ownerFilter = null;
  render(store.snapshot);
});

$('#attention').addEventListener('click', (e) => {
  const li = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
  if (li) openDialog(store.deal(li.dataset.id!));
});

// ---------- Bitim oynasi (yaratish / tahrirlash) ----------
const field = <T extends HTMLInputElement | HTMLSelectElement>(name: string) => form.elements.namedItem(name) as T;

function openDialog(deal?: Deal): void {
  editingId = deal?.id ?? null;
  form.reset();
  $('#dialogTitle').textContent = deal ? 'Bitimni tahrirlash' : 'Yangi bitim';
  $('#deleteBtn').hidden = !deal;
  field<HTMLSelectElement>('ownerId').innerHTML = store.snapshot.managers
    .map((m) => `<option value="${m.id}">${m.name}</option>`).join('');

  const d = deal ?? {
    title: '', client: '', amount: '', ownerId: ownerFilter ?? store.snapshot.managers[0].id,
    expectedClose: isoDate(addDays(new Date(), 30)), probability: undefined,
  };
  field('title').value = d.title;
  field('client').value = d.client;
  field('amount').value = String(d.amount);
  field('ownerId').value = d.ownerId;
  field('expectedClose').value = d.expectedClose;
  field('probability').value = d.probability === undefined ? '' : String(d.probability);
  field<HTMLInputElement>('probability').placeholder = `bosqich bo'yicha: ${STAGE_META[deal?.stage ?? 'new'].probability}%`;
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'save') return;
  const f = new FormData(form);
  const p = String(f.get('probability'));
  const saved = store.upsert({
    id: editingId ?? undefined,
    title: String(f.get('title')).trim(),
    client: String(f.get('client')).trim(),
    amount: Number(f.get('amount')),
    ownerId: String(f.get('ownerId')),
    expectedClose: String(f.get('expectedClose')),
    probability: p === '' ? undefined : Number(p),
  });
  notify(editingId ? `«${saved.title}» yangilandi` : `«${saved.title}» qo'shildi`, false);
});

$('#deleteBtn').addEventListener('click', () => {
  const deal = editingId ? store.deal(editingId) : undefined;
  dialog.close();
  if (!deal) return;
  store.remove(deal.id);
  notify(`«${deal.title}» o'chirildi`);
});

// ---------- Yuqori panel ----------
$('#addBtn').addEventListener('click', () => openDialog());
$('#exportBtn').addEventListener('click', () =>
  download(`bitimlar-${isoDate(new Date())}.csv`, toCsv(store.snapshot.deals, store.snapshot.managers))
);
$('#resetBtn').addEventListener('click', () => {
  if (confirm("Demo ma'lumotlar tiklansinmi? Barcha o'zgarishlar o'chadi.")) store.reset();
});
search.addEventListener('input', () => render(store.snapshot));

// "/" — qidiruvga o'tish, "n" — yangi bitim (dialog yopiq bo'lsa)
document.addEventListener('keydown', (e) => {
  if (dialog.open || (e.target as HTMLElement).matches('input, select, textarea')) return;
  if (e.key === '/') { e.preventDefault(); search.focus(); }
  if (e.key === 'n') { e.preventDefault(); openDialog(); }
});

store.subscribe(render);
