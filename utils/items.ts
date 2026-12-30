import { Category, FavoriteItem, Transaction } from '../types';

export const SPLIT_NOTE = '卡費拆出';

const same = (a: FavoriteItem, b: FavoriteItem) => a.category === b.category && a.name === b.name;

export const hasItem = (items: FavoriteItem[], category: Category, name: string) =>
  items.some(i => same(i, { category, name }));

export const mergeItems = (items: FavoriteItem[], incoming: FavoriteItem[]): FavoriteItem[] =>
  incoming.reduce((list, item) => (hasItem(list, item.category, item.name) ? list : [...list, item]), items);

// 第一次使用時，用以前寫過的備註建立選單
export const itemsFromHistory = (transactions: Transaction[]): FavoriteItem[] =>
  mergeItems([], transactions
    .map(t => ({ category: t.category, name: t.note.trim() }))
    .filter(i => i.name && i.name !== SPLIT_NOTE && !i.name.startsWith('(自動)')));

// 用得越多排越前面，次數相同時最近用過的在前
export const rankItems = (items: FavoriteItem[], category: Category, transactions: Transaction[]): string[] => {
  const usage = new Map<string, { count: number; last: string }>();
  transactions.filter(t => t.category === category).forEach(t => {
    const u = usage.get(t.note) || { count: 0, last: '' };
    usage.set(t.note, { count: u.count + 1, last: t.date > u.last ? t.date : u.last });
  });
  const of = (name: string) => usage.get(name) || { count: 0, last: '' };
  return items.filter(i => i.category === category).map(i => i.name)
    .sort((a, b) => of(b).count - of(a).count || of(b).last.localeCompare(of(a).last));
};
