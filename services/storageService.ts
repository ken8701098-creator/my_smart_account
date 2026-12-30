import { FavoriteItem, Transaction, ThemeColor, RecurringTransaction } from '../types';

const STORAGE_KEY = 'smartpocket_transactions';
const RECURRING_KEY = 'smartpocket_recurring';
const ITEMS_KEY = 'smartpocket_items';
const BACKUP_KEY = 'smartpocket_last_backup';
const THEME_COLOR_KEY = 'smartpocket_theme_color';

// 回傳是否儲存成功，讓畫面能提醒使用者
const save = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to save ${key}`, error);
    return false;
  }
};

let damagedOnLoad = false;

const loadList = <T,>(key: string): T[] => {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) return data;
  } catch (error) {
    console.error(`Failed to parse ${key}`, error);
  }
  // 內容損壞時先另存一份，避免之後的儲存把原始資料蓋掉
  damagedOnLoad = true;
  save(`${key}_damaged`, raw);
  return [];
};

export const loadTransactions = () => loadList<Transaction>(STORAGE_KEY);
export const saveTransactions = (transactions: Transaction[]) => save(STORAGE_KEY, JSON.stringify(transactions));

export const loadRecurringTransactions = () => loadList<RecurringTransaction>(RECURRING_KEY);
export const saveRecurringTransactions = (rules: RecurringTransaction[]) => save(RECURRING_KEY, JSON.stringify(rules));

// 還沒建立過常用項目時回傳 null
export const loadItems = () => (localStorage.getItem(ITEMS_KEY) === null ? null : loadList<FavoriteItem>(ITEMS_KEY));
export const saveItems = (items: FavoriteItem[]) => save(ITEMS_KEY, JSON.stringify(items));

export const loadLastBackup = () => localStorage.getItem(BACKUP_KEY);
export const saveLastBackup = (date: string) => save(BACKUP_KEY, date);

export const hasDamagedData = () => damagedOnLoad;

export const saveThemeColor = (color: ThemeColor) => save(THEME_COLOR_KEY, color);
export const loadThemeColor = (): ThemeColor =>
  (localStorage.getItem(THEME_COLOR_KEY) as ThemeColor) || 'sakura';
