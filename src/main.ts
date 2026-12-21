// =============================================================
// main.ts — Kanban doskani chizish va HTML5 Drag & Drop hodisalari
// =============================================================
import './style.css';
import { store } from './store';
import { STAGES, STAGE_META, type Deal, type Stage } from './types';
import { esc, exportCsv, forecast, short } from './utils';

const board = document.querySelector<HTMLElement>('#board')!;
const summary = document.querySelector<HTMLElement>('#summary')!;
const search = document.querySelector<HTMLInputElement>('#search')!;
const dialog = document.querySelector<HTMLDialogElement>('#dealDialog')!;
const form = document.querySelector<HTMLFormElement>('#dealForm')!;
const deleteBtn = document.querySelector<HTMLButtonElement>('#deleteBtn')!;

let editingId: string | null = null;

/** Bitta bitim kartasining HTML'i */
function cardHtml(d: Deal): string {
  return `
    <article class="deal" draggable="true" data-id="${d.id}">
      <div class="deal-title">${esc(d.title)}</div>
      <div class="deal-client">🏢 ${esc(d.client)}</div>
      <div class="deal-foot">
        <strong>${short(d.amount)} so'm</strong>
        <span class="owner" title="Mas'ul">${esc(d.owner[0])}</span>
      </div>
      <div class="prob"><i style="width:${d.probability}%"></i></div>
    </article>`;
}

/** Butun doskani qayta chizish (bitimlar soni kichik bo'lgani uchun yetarlicha tez) */
function render(deals: Deal[]): void {
  const q = search.value.trim().toLowerCase();
  const visible = deals.filter((d) => `${d.title} ${d.client}`.toLowerCase().includes(q));

  board.innerHTML = STAGES.map((stage) => {
    const items = visible.filter((d) => d.stage === stage);
    const total = items.reduce((s, d) => s + d.amount, 0);
    const { label, color } = STAGE_META[stage];
    return `
      <section class="column" data-stage="${stage}" style="--c:${color}">
        <header>
          <span>${label} <em>${items.length}</em></span>
          <small>${short(total)}</small>
        </header>
        <div class="dropzone">${items.map(cardHtml).join('') || '<p class="empty">Bitim yo\'q</p>'}</div>
      </section>`;
  }).join('');

  const won = deals.filter((d) => d.stage === 'won').reduce((s, d) => s + d.amount, 0);
  summary.textContent = `Jami ${deals.length} bitim · Yutilgan: ${short(won)} so'm · Prognoz: ${short(forecast(deals))} so'm`;
}

// ---------- Drag & Drop ----------
// Hodisalarni har bir kartaga emas, doskaning o'ziga ulaymiz (event delegation)
board.addEventListener('dragstart', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.deal');
  if (!card) return;
  e.dataTransfer!.setData('text/plain', card.dataset.id!);
  card.classList.add('dragging');
});

board.addEventListener('dragend', (e) => (e.target as HTMLElement).classList.remove('dragging'));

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
  if (col && id) store.move(id, col.dataset.stage as Stage);
});

// ---------- Tahrirlash oynasi ----------
function openDialog(deal?: Deal): void {
  editingId = deal?.id ?? null;
  form.reset();
  document.querySelector('#dialogTitle')!.textContent = deal ? 'Bitimni tahrirlash' : 'Yangi bitim';
  deleteBtn.hidden = !deal;
  if (deal) {
    for (const [k, v] of Object.entries(deal)) {
      const input = form.elements.namedItem(k) as HTMLInputElement | null;
      if (input) input.value = String(v);
    }
  }
  dialog.showModal();
}

board.addEventListener('dblclick', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.deal');
  if (card) openDialog(store.get(card.dataset.id!));
});

dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'save') return;
  const f = new FormData(form);
  store.upsert({
    id: editingId ?? undefined,
    title: String(f.get('title')),
    client: String(f.get('client')),
    amount: Number(f.get('amount')),
    probability: Number(f.get('probability')),
    owner: String(f.get('owner')),
  });
});

deleteBtn.addEventListener('click', () => {
  if (editingId && confirm('Bitimni o\'chirasizmi?')) store.remove(editingId);
  dialog.close();
});

document.querySelector('#addBtn')!.addEventListener('click', () => openDialog());
document.querySelector('#exportBtn')!.addEventListener('click', () => exportCsv(store.all()));
search.addEventListener('input', () => render(store.all()));

store.subscribe(render);
