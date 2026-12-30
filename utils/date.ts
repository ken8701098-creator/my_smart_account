// 日期一律以手機所在時區計算。直接截取 ISO 字串會是 UTC，台灣早上 8 點前會差一天。
const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date | string): string => {
  const date = new Date(d);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const toMonthKey = (d: Date | string): string => toDateKey(d).slice(0, 7);

// 固定回到 1 日再加減，避免 1/31 按下個月時跳過 2 月
export const addMonths = (d: Date, delta: number): Date =>
  new Date(d.getFullYear(), d.getMonth() + delta, 1);
