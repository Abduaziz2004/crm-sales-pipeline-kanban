// Formatlash, xavfsizlik va eksport yordamchilari
import type { Deal, Manager } from './types';
import { STAGE_META } from './types';
import { probabilityOf, weighted } from './forecast';

/** 32 000 000 -> "32 mln", 1 250 000 000 -> "1.3 mlrd" */
export const short = (n: number): string =>
  n >= 1e9 ? `${+(n / 1e9).toFixed(1)} mlrd` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} mln` : new Intl.NumberFormat('ru-RU').format(n);

/** To'liq summa bo'shliqlar bilan: 32 000 000 so'm */
export const money = (n: number): string => `${new Intl.NumberFormat('ru-RU').format(Math.round(n))} so'm`;

/** XSS'dan himoya: foydalanuvchi matnini HTML'ga qo'yishdan oldin ekranlash */
export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** "Dilnoza Karimova" -> "DK" */
export const initials = (name: string): string =>
  name.split(/\s+/).map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();

/** Bitimlarni CSV ga aylantirish (Excel o'zbek harflarini to'g'ri ko'rishi uchun BOM bilan) */
export function toCsv(deals: Deal[], managers: Manager[]): string {
  const owner = (id: string) => managers.find((m) => m.id === id)?.name ?? '';
  const head = ['Bitim', 'Mijoz', 'Summa', 'Bosqich', 'Ehtimollik %', 'Vaznli summa', 'Menejer', 'Yopilish sanasi'];
  const rows = deals.map((d) => [
    d.title, d.client, d.amount, STAGE_META[d.stage].label, probabilityOf(d), Math.round(weighted(d)), owner(d.ownerId), d.expectedClose,
  ]);
  return '\uFEFF' + [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
}

export function download(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);
}
