import { RecurringFrequency, RecurringTransaction, Transaction } from '../types';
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

export type RuleInput = Omit<RecurringTransaction, 'id' | 'lastProcessedDate'>;

const isPastDue = (rule: RuleInput, today: Date): boolean => {
  const month = today.getMonth() + 1;
  const dayPassed = today.getDate() > dueDay(rule.dayOfMonth, today);
  return isYearlyRule(rule)
    ? (rule.monthOfYear || 0) < month || (rule.monthOfYear === month && dayPassed)
    : dayPassed;
};

// 本期日期已過的規則標記為已執行，從下個週期開始
export const createRule = (input: RuleInput, today = new Date()): RecurringTransaction => ({
  ...input, id: newId(), lastProcessedDate: isPastDue(input, today) ? today.toISOString() : null
});

export const editRule = (rule: RecurringTransaction, input: RuleInput, transactions: Transaction[], today = new Date()): RecurringTransaction => {
  const edited = { ...rule, ...input };
  const sameSchedule = isYearlyRule(rule) === isYearlyRule(input)
    && rule.dayOfMonth === input.dayOfMonth && rule.monthOfYear === input.monthOfYear;
  if (sameSchedule) return edited;

  // 改了日期時，以實際入帳紀錄判斷新週期是否已記過，避免重複或漏記
  const recorded = transactions.find(t =>
    t.note === autoNote(rule) && t.category === rule.category && ranThisPeriod({ ...edited, lastProcessedDate: t.date }, today)
    && (isYearlyRule(rule) || !isYearlyRule(input) || new Date(t.date).getMonth() + 1 === input.monthOfYear));
  if (recorded) return { ...edited, lastProcessedDate: recorded.date };
  return { ...edited, lastProcessedDate: isPastDue(input, today) ? today.toISOString() : null };
};
