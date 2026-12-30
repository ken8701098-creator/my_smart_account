import { Category, FavoriteItem, RecurringFrequency, RecurringTransaction, Transaction, TransactionType } from '../types';
import { toDateKey } from './date';
import { isYearlyRule, newId } from './recurring';

const HEADER = ['數據類型', '日期或頻率', '特定月', '特定日', '收支', '分類', '金額', '備註'];

const quote = (text: string) => (text ? `"${text.replace(/"/g, '""')}"` : '');
const typeLabel = (type: TransactionType) => (type === TransactionType.INCOME ? '收入' : '支出');

export const buildCSV = (transactions: Transaction[], rules: RecurringTransaction[], items: FavoriteItem[]): string => {
  const rows = [
    ...transactions.map(t => ['交易', toDateKey(t.date).replace(/-/g, '/'), '', '', typeLabel(t.type), t.category, t.amount, quote(t.note)]),
    ...rules.map(r => ['規則', isYearlyRule(r) ? '每年' : '每月', r.monthOfYear || '', r.dayOfMonth, typeLabel(r.type), r.category, r.amount, quote(r.note)]),
    ...items.map(i => ['項目', '', '', '', '', i.category, '', quote(i.name)])
  ];
  return '\uFEFF' + [HEADER, ...rows].map(r => r.join(',')).join('\n') + '\n';
};

// 逐字解析，保留空白欄位，並支援引號內的逗號、換行與 "" 跳脫
const parseRows = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const endField = () => { row.push(field.trim()); field = ''; };
  const endRow = () => { endField(); if (row.some(Boolean)) rows.push(row); row = []; };

  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (src[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') endField();
    else if (c === '\n') endRow();
    else if (c !== '\r') field += c;
  }
  endRow();
  return rows;
};

const parseDate = (text: string): string | null => {
  const m = text.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d.toISOString() : null;
};

export interface ParsedCSV {
  transactions: Transaction[];
  rules: RecurringTransaction[];
  items: FavoriteItem[];
  invalid: number;
}

export const parseCSV = (text: string): ParsedCSV => {
  const [header = [], ...rows] = parseRows(text);
  const result: ParsedCSV = { transactions: [], rules: [], items: [], invalid: 0 };
  // 舊格式沒有「數據類型」欄，順序固定為：日期、收支、分類、金額、備註
  const legacy = !header.includes('數據類型');

  for (const row of rows) {
    const get = (name: string, legacyIndex = -1) => row[legacy ? legacyIndex : header.indexOf(name)] ?? '';
    const kind = legacy ? '交易' : get('數據類型');
    const when = get('日期或頻率', 0);
    const typeText = get('收支', 1);
    const amount = Math.abs(Number(get('金額', 3).replace(/[$,]/g, '')));
    const base = {
      amount,
      type: typeText === '收入' ? TransactionType.INCOME : TransactionType.EXPENSE,
      category: Object.values(Category).find(c => c === get('分類', 2)) || Category.OTHER,
      note: get('備註', 4)
    };
    const validBase = amount > 0 && Number.isFinite(amount) && (typeText === '收入' || typeText === '支出');
    const date = parseDate(when);
    const day = Number(get('特定日'));
    const month = Number(get('特定月'));
    const yearly = when === '每年';

    if (kind === '項目') {
      if (base.note && get('分類') === base.category) result.items.push({ category: base.category, name: base.note });
      else result.invalid++;
    } else if (validBase && kind === '交易' && date) {
      result.transactions.push({ id: `imp-t-${newId()}`, ...base, date });
    } else if (validBase && kind === '規則' && (yearly || when === '每月') && day >= 1 && day <= 31 && (!yearly || (month >= 1 && month <= 12))) {
      result.rules.push({
        id: `imp-r-${newId()}`, ...base, dayOfMonth: day, lastProcessedDate: null,
        frequency: yearly ? RecurringFrequency.YEARLY : RecurringFrequency.MONTHLY,
        monthOfYear: yearly ? month : undefined
      });
    } else {
      result.invalid++;
    }
  }
  return result;
};

const txKey = (t: Transaction) => [toDateKey(t.date), t.type, t.category, t.amount, t.note].join('|');
const ruleKey = (r: RecurringTransaction) =>
  [isYearlyRule(r) ? `Y${r.monthOfYear}` : 'M', r.dayOfMonth, r.type, r.category, r.amount, r.note].join('|');

// 依筆數比對：檔案有兩筆相同、手機已有一筆時，只補一筆
const missingFrom = <T,>(existing: T[], incoming: T[], key: (item: T) => string): T[] => {
  const counts = new Map<string, number>();
  existing.forEach(i => counts.set(key(i), (counts.get(key(i)) || 0) + 1));
  return incoming.filter(i => {
    const left = counts.get(key(i)) || 0;
    if (left > 0) counts.set(key(i), left - 1);
    return left === 0;
  });
};

export const newTransactions = (existing: Transaction[], incoming: Transaction[]) => missingFrom(existing, incoming, txKey);
export const newRules = (existing: RecurringTransaction[], incoming: RecurringTransaction[]) => missingFrom(existing, incoming, ruleKey);
