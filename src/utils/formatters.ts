import { BudgetStatus } from '../types/finance';

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** Format angka ke format Rupiah Indonesia tanpa desimal, contoh: Rp 2.925.000 */
export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const absFormatted = Math.abs(Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}Rp ${absFormatted}`;
}

/** Format ISO date (YYYY-MM-DD) ke format tanggal Indonesia, contoh: 25 April 2026 */
export function formatDateID(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  const day = parsed.getDate();
  const month = ID_MONTHS[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${month} ${year}`;
}

/** Tentukan status budget kategori: Still Safe (<80%), Near Limit (80-100%), Over Budget (>100%) */
export function getBudgetStatus(spent: number, limit: number): BudgetStatus {
  if (limit <= 0) {
    return spent > 0 ? 'over_budget' : 'still_safe';
  }
  const ratio = spent / limit;
  if (ratio > 1) {
    return 'over_budget';
  }
  if (ratio >= 0.8) {
    return 'near_limit';
  }
  return 'still_safe';
}

/** Format string angka mentah menjadi pemisah ribuan titik, contoh: "1000000" -> "1.000.000" */
export function formatThousandsInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) {
    return '';
  }
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Konversi teks nominal terformat menjadi angka murni */
export function parseCurrencyInput(formatted: string): number {
  const digits = formatted.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}
