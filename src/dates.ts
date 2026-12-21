// Sana yordamchilari (tashqi kutubxonasiz)

const DAY = 86_400_000;

export const addDays = (d: Date, n: number): Date => new Date(d.getTime() + n * DAY);

/** Mahalliy vaqt bo'yicha YYYY-MM-DD */
export const isoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Ikki sana orasidagi to'liq kunlar soni */
export const daysBetween = (from: Date, to: Date): number => Math.floor((to.getTime() - from.getTime()) / DAY);

/** "2026-12" ko'rinishidagi oy kaliti */
export const monthKey = (d: Date): string => isoDate(d).slice(0, 7);

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];

/** "2026-12" -> "Dekabr" */
export const monthName = (key: string): string => MONTHS[Number(key.slice(5, 7)) - 1];

/** Berilgan sanadan boshlab ketma-ket n ta oy kaliti */
export function nextMonths(from: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => monthKey(new Date(from.getFullYear(), from.getMonth() + i, 1)));
}

/** "2026-12-25" -> "25-dek" (kartalar uchun qisqa ko'rinish) */
export const shortDate = (iso: string): string =>
  `${Number(iso.slice(8, 10))}-${monthName(iso.slice(0, 7)).slice(0, 3).toLowerCase()}`;
