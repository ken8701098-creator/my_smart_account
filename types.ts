
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export enum Category {
  FOOD = '餐飲',
  TRANSPORT = '交通',
  SHOPPING = '購物',
  ENTERTAINMENT = '娛樂',
  HOUSING = '居住',
  UTILITIES = '帳單',
  INSURANCE = '保險費',
  TAX = '政府稅',
  SALARY = '薪水',
  INVESTMENT = '投資',
  CREDIT_CARD = '信用卡',
  OTHER = '其他'
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: Category;
  note: string;
  date: string; // ISO string
}

export enum RecurringFrequency {
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY'
}

export interface RecurringTransaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: Category;
  note: string;
  frequency: RecurringFrequency; // New: Monthly or Yearly
  monthOfYear?: number; // New: 1-12 (Only for Yearly)
  dayOfMonth: number; // 1-31
  lastProcessedDate: string | null; // ISO string of the last time this ran
}

// 每個類別底下的常用項目，存進交易時寫在備註
export interface FavoriteItem {
  category: Category;
  name: string;
}

export type TransactionDraft = Omit<Transaction, 'id'>;

export type ViewState = 'HOME' | 'STATS' | 'RECURRING' | 'SETTINGS';

export interface DailySummary {
  date: string;
  totalIncome: number;
  totalExpense: number;
  transactions: Transaction[];
}

// New: Supported Japanese Color Themes
export type ThemeColor = 'sakura' | 'matcha' | 'sora' | 'akane' | 'fuji' | 'kuro';

export interface ThemeOption {
  id: ThemeColor;
  name: string;
  color: string;
  description: string;
}
