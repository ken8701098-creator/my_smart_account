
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
  OTHER = '其他'
}

export type Budgets = Partial<Record<Category, number>>;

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

export type ViewState = 'HOME' | 'STATS' | 'AI_ADVISOR' | 'ADD';

export interface DailySummary {
  date: string;
  totalIncome: number;
  totalExpense: number;
  transactions: Transaction[];
}

export type MonthlyBudget = number;

// New: Supported Japanese Color Themes
export type ThemeColor = 'sakura' | 'matcha' | 'sora' | 'akane' | 'fuji' | 'kuro';

export interface ThemeOption {
  id: ThemeColor;
  name: string;
  color: string;
  description: string;
}
