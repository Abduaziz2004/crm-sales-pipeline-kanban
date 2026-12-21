// HTML shablonlar: XSS himoyasi va ogohlantirish belgilarining chiqishi
import { describe, expect, it } from 'vitest';
import { attentionHtml, boardHtml, cardHtml, forecastHtml } from '../src/views';
import { seedState } from '../src/seed';
import { forecastByMonth } from '../src/forecast';
import { toCsv } from '../src/utils';
import { isoDate } from '../src/dates';

const today = new Date(2026, 11, 21, 12);
const state = seedState(today);
const ctx = { managers: state.managers, today, todayIso: isoDate(today) };

describe('views', () => {
  it('foydalanuvchi matni ekranlanadi (XSS)', () => {
    const html = cardHtml({ ...state.deals[0], title: '<img src=x onerror=alert(1)>' }, ctx);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });

  it('doskada 6 ta ustun va barcha bitimlar bor', () => {
    const html = boardHtml(state.deals, ctx);
    expect(html.match(/class="column"/g)).toHaveLength(6);
    expect(html.match(/<article class="deal/g)).toHaveLength(state.deals.length);
  });

  it('qotib qolgan bitim belgilanadi', () => {
    const stale = state.deals.find((d) => d.title === 'Marketing avtomatika')!; // 22 kun
    expect(cardHtml(stale, ctx)).toContain('is-stale');
  });

  it('prognoz paneli reja holatini ko\'rsatadi', () => {
    const [f] = forecastByMonth(state.deals, state.managers, today);
    expect(forecastHtml(f)).toMatch(/Dekabr prognozi/);
    expect(forecastHtml({ ...f, attainment: 120 })).toContain('Reja bajariladi');
  });

  it('diqqat talab ro\'yxati 5 tadan oshmaydi', () => {
    expect((attentionHtml(state.deals, ctx).match(/<li /g) ?? []).length).toBeLessThanOrEqual(5);
  });

  it('CSV: BOM, sarlavha va qo\'shtirnoqlar ekranlanadi', () => {
    const csv = toCsv([{ ...state.deals[0], title: 'Say "salom"' }], state.managers);
    expect(csv.startsWith('\uFEFF"Bitim"')).toBe(true);
    expect(csv).toContain('"Say ""salom"""');
  });
});
