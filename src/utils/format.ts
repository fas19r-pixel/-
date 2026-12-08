import { TransactionInput, VALIDATION_LIMITS } from '../types';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(safe) >= 1_000) {
    return `${(safe / 1_000).toFixed(1)}k`;
  }
  return safe.toFixed(0);
}

export function getLocalNowInputString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function extractDateKey(occurredAt: string): string {
  return occurredAt.slice(0, 10);
}

export function extractMonthKey(occurredAt: string): string {
  return occurredAt.slice(0, 7);
}

export function extractTimeText(occurredAt: string): string {
  return occurredAt.slice(11, 16);
}

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_FULL_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function formatThaiDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const [year, month, day] = parts;
  const buddhistYear = year + 543;
  const monthLabel = THAI_SHORT_MONTHS[month - 1] ?? '';
  return `${day} ${monthLabel} ${buddhistYear}`;
}

export function formatThaiMonth(monthKey: string): string {
  const parts = monthKey.split('-').map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return monthKey;
  const [year, month] = parts;
  const buddhistYear = year + 543;
  const monthLabel = THAI_FULL_MONTHS[month - 1] ?? '';
  return `${monthLabel} ${buddhistYear}`;
}

export function formatThaiShortDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const [, month, day] = parts;
  const monthLabel = THAI_SHORT_MONTHS[month - 1] ?? '';
  return `${day} ${monthLabel}`;
}

export function getStartOfWeekDateKey(referenceDateKey: string): string {
  const [y, m, d] = referenceDateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  dt.setDate(dt.getDate() + diff);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function sanitizeAndValidateTransaction(input: TransactionInput): {
  valid: boolean;
  error?: string;
  sanitized?: TransactionInput;
} {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > VALIDATION_LIMITS.MAX_AMOUNT) {
    return { valid: false, error: 'กรุณาระบุจำนวนเงินที่ถูกต้อง (มากกว่า 0 บาท)' };
  }

  const category = input.category.trim().slice(0, VALIDATION_LIMITS.MAX_CATEGORY_LENGTH);
  if (!category) {
    return { valid: false, error: 'กรุณาเลือกหมวดหมู่' };
  }

  const note = input.note.trim().slice(0, VALIDATION_LIMITS.MAX_NOTE_LENGTH);
  const occurredAt = input.occurredAt.trim().slice(0, 16);
  if (!VALIDATION_LIMITS.OCCURRED_AT_PATTERN.test(occurredAt)) {
    return { valid: false, error: 'รูปแบบวันที่และเวลาไม่ถูกต้อง' };
  }

  if (input.type !== 'income' && input.type !== 'expense') {
    return { valid: false, error: 'ประเภทรายการไม่ถูกต้อง' };
  }

  return {
    valid: true,
    sanitized: {
      type: input.type,
      amount: Math.round(amount * 100) / 100,
      category,
      note,
      occurredAt,
    },
  };
}
