export type TransactionType = 'income' | 'expense';

export interface TransactionRecord {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  occurredAt: string; // YYYY-MM-DDTHH:mm
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  occurredAt: string;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  monthlyBudget: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  MAX_AMOUNT: 1000000000,
  MAX_CATEGORY_LENGTH: 60,
  MAX_NOTE_LENGTH: 300,
  MAX_DISPLAY_NAME_LENGTH: 100,
  OCCURRED_AT_PATTERN: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/,
} as const;

export const INCOME_CATEGORIES: readonly string[] = [
  'เงินเดือน',
  'โบนัส',
  'ธุรกิจ / ขายของ',
  'งานอิสระ / ฟรีแลนซ์',
  'ดอกเบี้ย / เงินปันผล',
  'ของขวัญ / เงินช่วย',
  'อื่น ๆ',
];

export const EXPENSE_CATEGORIES: readonly string[] = [
  'อาหาร',
  'เดินทาง',
  'ช้อปปิ้ง',
  'ค่าน้ำ',
  'ค่าไฟ',
  'อินเทอร์เน็ต / โทรศัพท์',
  'ที่อยู่อาศัย',
  'สุขภาพ',
  'บันเทิง',
  'การศึกษา',
  'อื่น ๆ',
];

export type ActiveTab = 'dashboard' | 'history' | 'reports' | 'backup';
export type ReportPeriod = 'daily' | 'weekly' | 'monthly';
