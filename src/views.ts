// =============================================================
// views.ts — HTML shablonlar. Har bir funksiya ma'lumot oladi va
// satr qaytaradi (DOM'ga tegmaydi), shuning uchun ular oson testlanadi.
// Foydalanuvchi kiritgan har bir matn esc() orqali o'tadi (XSS himoyasi).
// =============================================================
import { STAGES, STAGE_META, isOpen, type Deal, type Manager } from './types';
import {
  daysInStage, isOverdue, isStale, probabilityOf, stageTotals,
  type ManagerStats, type MonthForecast,
} from './forecast';
import { monthName, shortDate } from './dates';
import { esc, initials, money, short } from './utils';

export interface ViewCtx {
  managers: Manager[];
  today: Date;
  todayIso: string;
}

const avatar = (m: Manager | undefined, size = 26): string =>
  m
    ? `<span class="avatar" style="--a:${m.color};--s:${size}px" title="${esc(m.name)}">${initials(m.name)}</span>`
    : '';

/** Bitim kartasi: ehtimollik chizig'i, muddat, "qotib qolgan" ogohlantirishi */
export function cardHtml(d: Deal, ctx: ViewCtx): string {
  const owner = ctx.managers.find((m) => m.id === d.ownerId);
  const p = probabilityOf(d);
  const days = daysInStage(d, ctx.today);
  const stale = isStale(d, ctx.today);
  const overdue = isOverdue(d, ctx.todayIso);
  const open = isOpen(d.stage);

  return `
    <article class="deal${stale ? ' is-stale' : ''}" draggable="true" tabindex="0" data-id="${esc(d.id)}"
      aria-label="${esc(d.title)}, ${esc(d.client)}, ${short(d.amount)} so'm">
      <div class="deal-top">
        <span class="deal-title">${esc(d.title)}</span>
        ${avatar(owner, 24)}
      </div>
      <div class="deal-client">${esc(d.client)}</div>
      <div class="deal-amount">${short(d.amount)} so'm</div>
      ${open ? `<div class="prob" title="Yopilish ehtimoli ${p}%"><i style="width:${p}%"></i></div>` : ''}
      <div class="deal-meta">
        ${open ? `<span class="chip ${overdue ? 'chip-red' : ''}" title="Kutilayotgan yopilish">📅 ${shortDate(d.expectedClose)}</span>` : `<span class="chip">${d.stage === 'won' ? '✓ yopildi' : '✕ yopildi'}</span>`}
        ${open ? `<span class="chip ${stale ? 'chip-amber' : ''}" title="Shu bosqichda">⏱ ${days} kun</span>` : ''}
        ${open ? `<span class="chip chip-p">${p}%</span>` : ''}
      </div>
    </article>`;
}

/** Ustunlar: har birida soni, summasi va vaznli summasi */
export function boardHtml(deals: Deal[], ctx: ViewCtx): string {
  const totals = stageTotals(deals);
  return STAGES.map((stage) => {
    const items = deals.filter((d) => d.stage === stage).sort((a, b) => a.expectedClose.localeCompare(b.expectedClose));
    const { label, color, probability } = STAGE_META[stage];
    const t = totals[stage];
    return `
      <section class="column" data-stage="${stage}" style="--c:${color}" aria-label="${label}">
        <header>
          <div class="col-title"><i></i>${label}<em>${t.count}</em></div>
          <div class="col-sum">${short(t.amount)}${isOpen(stage) ? ` <small>· ${probability}%</small>` : ''}</div>
        </header>
        <div class="dropzone">${items.map((d) => cardHtml(d, ctx)).join('') || '<p class="empty">Bu yerga sudrang</p>'}</div>
      </section>`;
  }).join('');
}

/** Joriy oy prognozi: 4 ta ko'rsatkich + reja bajarilish chizig'i */
export function forecastHtml(f: MonthForecast): string {
  const pct = (n: number) => Math.min(100, (n / f.quota) * 100).toFixed(1);
  const status = f.attainment >= 100 ? ['good', 'Reja bajariladi'] : f.attainment >= 80 ? ['warn', 'Rejaga yaqin'] : ['bad', 'Reja xavf ostida'];
  return `
    <div class="fc-head">
      <div>
        <h2>${monthName(f.month)} prognozi</h2>
        <p>Oy oxiriga kutilayotgan natija: <b>${short(f.expected)} so'm</b> · reja ${short(f.quota)}</p>
      </div>
      <span class="badge badge-${status[0]}">${f.attainment}% · ${status[1]}</span>
    </div>
    <div class="quota" role="img" aria-label="Reja bajarilishi ${f.attainment}%">
      <i class="q-won" style="width:${pct(f.won)}%"></i>
      <i class="q-weighted" style="width:${pct(f.weighted)}%"></i>
    </div>
    <div class="fc-grid">
      ${metric('Yutilgan', f.won, 'won', 'shu oyda yopilgan')}
      ${metric('Commit', f.commit, 'commit', 'muzokaradagi bitimlar')}
      ${metric('Vaznli prognoz', f.weighted, 'weighted', 'summa × ehtimollik')}
      ${metric('Best case', f.bestCase, 'best', 'hammasi yutilsa')}
    </div>`;
}

const metric = (label: string, value: number, cls: string, hint: string): string =>
  `<div class="metric m-${cls}" title="${money(value)}"><span>${label}</span><b>${short(value)}</b><small>${hint}</small></div>`;

/** Keyingi oylar bo'yicha kichik ustunli grafik (kutubxonasiz, sof HTML/CSS) */
export function monthsHtml(list: MonthForecast[]): string {
  const max = Math.max(...list.map((m) => Math.max(m.bestCase, m.quota)), 1);
  return `
    <h3>3 oylik ko'rinish</h3>
    <div class="months">
      ${list.map((m) => `
        <div class="mcol" title="Kutilmoqda: ${money(m.expected)}">
          <div class="mbar">
            <i class="mb-best" style="height:${(m.bestCase / max) * 100}%"></i>
            <i class="mb-exp" style="height:${(m.expected / max) * 100}%"></i>
            <i class="mb-quota" style="bottom:${(m.quota / max) * 100}%"></i>
          </div>
          <b>${short(m.expected)}</b>
          <span>${monthName(m.month).slice(0, 3)}</span>
        </div>`).join('')}
    </div>
    <div class="legend"><span><i class="lg-exp"></i>kutilmoqda</span><span><i class="lg-best"></i>best case</span><span><i class="lg-quota"></i>reja</span></div>`;
}

/** Jamoa reytingi: reja bajarilishi bo'yicha saralangan */
export function teamHtml(stats: ManagerStats[], active: string | null): string {
  return `
    <h3>Jamoa reytingi <small>shu oy</small></h3>
    <ol class="team">
      ${stats.map((s, i) => `
        <li>
          <button class="member${active === s.manager.id ? ' active' : ''}" data-owner="${s.manager.id}"
            aria-pressed="${active === s.manager.id}" title="Faqat ${esc(s.manager.name)} bitimlarini ko'rsatish">
            <span class="rank">${i + 1}</span>
            ${avatar(s.manager, 34)}
            <span class="m-body">
              <span class="m-name">${esc(s.manager.name)}${s.stale ? ` <em class="warn" title="Qotib qolgan bitimlar">⚠ ${s.stale}</em>` : ''}</span>
              <span class="m-bar"><i style="width:${Math.min(100, s.attainment)}%;--a:${s.manager.color}"></i></span>
              <span class="m-sub">${short(s.wonThisMonth)} / ${short(s.manager.quota)} · ${s.openDeals} ochiq</span>
            </span>
            <span class="m-pct">${s.attainment}%<small title="Yutilgan / yopilgan bitimlar">win ${s.winRate}%</small></span>
          </button>
        </li>`).join('')}
    </ol>`;
}

/** "Diqqat talab" ro'yxati: muddati o'tgan va qotib qolgan bitimlar */
export function attentionHtml(deals: Deal[], ctx: ViewCtx): string {
  const list = deals
    .filter((d) => isOverdue(d, ctx.todayIso) || isStale(d, ctx.today))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
  if (!list.length) return `<h3>Diqqat talab</h3><p class="ok">✓ Hamma bitimlar nazoratda</p>`;
  return `
    <h3>Diqqat talab <small>${list.length}</small></h3>
    <ul class="attention">
      ${list.map((d) => `
        <li data-id="${esc(d.id)}" tabindex="0">
          <b>${esc(d.title)}</b>
          <span>${isOverdue(d, ctx.todayIso) ? `muddat o'tgan (${shortDate(d.expectedClose)})` : `${daysInStage(d, ctx.today)} kundan beri "${STAGE_META[d.stage].label}"da`}</span>
          <em>${short(d.amount)}</em>
        </li>`).join('')}
    </ul>`;
}
