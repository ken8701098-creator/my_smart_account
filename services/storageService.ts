import { Transaction, MonthlyBudget, ThemeColor, RecurringTransaction } from '../types';

const STORAGE_KEY = 'smartpocket_transactions';
const BUDGET_KEY = 'smartpocket_monthly_budget'; // Key changed to reflect single value
const RECURRING_KEY = 'smartpocket_recurring';
const THEME_COLOR_KEY = 'smartpocket_theme_color';

export const saveTransactions = (transactions: Transaction[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Failed to save to localStorage", error);
  }
};

export const loadTransactions = (): Transaction[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load from localStorage", error);
    return [];
  }
};

export const saveBudget = (budget: MonthlyBudget): void => {
  try {
    localStorage.setItem(BUDGET_KEY, budget.toString());
  } catch (error) {
    console.error("Failed to save budget", error);
  }
};

export const loadBudget = (): MonthlyBudget => {
  try {
    const data = localStorage.getItem(BUDGET_KEY);
    return data ? Number(data) : 0;
  } catch (error) {
    console.error("Failed to load budget", error);
    return 0;
  }
};

export const saveRecurringTransactions = (rules: RecurringTransaction[]): void => {
  try {
    localStorage.setItem(RECURRING_KEY, JSON.stringify(rules));
  } catch (error) {
    console.error("Failed to save recurring transactions", error);
  }
};

export const loadRecurringTransactions = (): RecurringTransaction[] => {
  try {
    const data = localStorage.getItem(RECURRING_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load recurring transactions", error);
    return [];
  }
};

export const saveThemeColor = (color: ThemeColor): void => {
  try {
    localStorage.setItem(THEME_COLOR_KEY, color);
  } catch (error) {
    console.error("Failed to save theme color", error);
  }
};

export const loadThemeColor = (): ThemeColor => {
  try {
    const color = localStorage.getItem(THEME_COLOR_KEY);
    // Default to 'sakura' if no preference
    return (color as ThemeColor) || 'sakura'; 
  } catch (error) {
    return 'sakura';
  }
};