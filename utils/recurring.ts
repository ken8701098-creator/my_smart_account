import { RecurringFrequency, RecurringTransaction, Transaction, TransactionType } from '../types';
import { toMonthKey } from './date';

export const isYearlyRule = (rule: Pick<RecurringTransaction, 'frequency'>) =>
  rule.frequency === RecurringFrequency.YEARLY;

// 該月沒有 29～31 日時，改在當月最後一天執行
export const dueDay = (dayOfMonth: number, today: Date): number =>
  Math.min(dayOfMonth, new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate());

export const occursInMonth = (rule: RecurringTransaction, month: number): boolean =>
  !isYearlyRule(rule) || rule.monthOfYear === month;

const ranThisPeriod = (rule: RecurringTransaction, today: Date): boolean => {
  if (!rule.lastProcessedDate) return false;
  const last = new Date(rule.lastProcessedDate);
  return isYearlyRule(rule)
    ? last.getFullYear() === today.getFullYear()
    : toMonthKey(last) === toMonthKey(today);
};

const autoNote = (rule: RecurringTransaction) => `(自動) ${rule.note || rule.category}`;

export const newId = () => Date.now().toString() + Math.random().toString(36).slice(2, 11);

export const applyDueRules = (transactions: Transaction[], rules: RecurringTransaction[], today = new Date()) => {
  const created: Transaction[] = [];
  const updatedRules = rules.map(rule => {
    const isDue = occursInMonth(rule, today.getMonth() + 1)
      && today.getDate() >= dueDay(rule.dayOfMonth, today)
      && !ranThisPeriod(rule, today);
    if (!isDue) return rule;
    created.push({
      id: newId(), amount: rule.amount, type: rule.type, category: rule.category,
      note: autoNote(rule), date: today.toISOString()
    });
    return { ...rule, lastProcessedDate: today.toISOString() };
  });
  return { transactions: created.length ? [...created, ...transactions] : transactions, rules: updatedRules };
};

// 匯入的規則若本期已有自動入帳紀錄，標記為已執行，避免重複記帳
export const markProcessedRules = (rules: RecurringTransaction[], transactions: Transaction[], today = new Date()) =>
  rules.map(rule => {
    const match = transactions.find(t =>
      t.note === autoNote(rule) && t.amount === rule.amount && t.type === rule.type && t.category === rule.category
      && ranThisPeriod({ ...rule, lastProcessedDate: t.date }, today));
    return match ? { ...rule, lastProcessedDate: match.date } : rule;
  });

// 當月可運用金額 = 已入帳收入 + 本月尚未入帳的固定收入 - 當月固定支出
export const getDisposable = (transactions: Transaction[], rules: RecurringTransaction[], today = new Date()) => {
  const monthKey = toMonthKey(today);
  const sum = (items: { amount: number }[]) => items.reduce((total, i) => total + i.amount, 0);
  const monthRules = rules.filter(r => occursInMonth(r, today.getMonth() + 1));

  const actualIncome = sum(transactions.filter(t => t.type === TransactionType.INCOME && toMonthKey(t.date) === monthKey));
  const pendingIncome = sum(monthRules.filter(r => r.type === TransactionType.INCOME && !ranThisPeriod(r, today)));
  const fixedExpense = sum(monthRules.filter(r => r.type === TransactionType.EXPENSE));
  return { actualIncome, pendingIncome, fixedExpense, disposable: actualIncome + pendingIncome - fixedExpense };
};
