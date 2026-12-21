// Yordamchi funksiyalar
import type { Deal } from './types';
import { STAGE_META } from './types';

/** 32000000 -> "32 mln" */
export const short = (n: number): string =>
  n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)} mln` : new Intl.NumberFormat('uz-UZ').format(n);

/** XSS'dan himoya: foydalanuvchi matnini HTML'ga qo'yishdan oldin tozalash */
export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * Prognoz (weighted pipeline): har bir ochiq bitim summasi x ehtimollik.
 * Rahbariyat kelgusi oy daromadini taxmin qilishda shu ko'rsatkichdan foydalanadi.
 */
export const forecast = (deals: Deal[]): number =>
  deals
    .filter((d) => d.stage !== 'won' && d.stage !== 'lost')
    .reduce((s, d) => s + (d.amount * d.probability) / 100, 0);

/** Bitimlarni CSV fayl qilib yuklab olish (Excel'da ochiladi) */
export function exportCsv(deals: Deal[]): void {
  const head = ['Bitim', 'Mijoz', 'Summa', 'Ehtimollik', 'Menejer', 'Bosqich'];
  const rows = deals.map((d) => [d.title, d.client, d.amount, d.probability, d.owner, STAGE_META[d.stage].label]);
  const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  // \uFEFF — Excel kirill/o'zbek harflarini to'g'ri ko'rsatishi uchun BOM
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'bitimlar.csv' });
  a.click();
  URL.revokeObjectURL(a.href);
}
