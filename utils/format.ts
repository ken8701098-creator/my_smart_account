export const formatMoney = (value: number, showPlus = false): string => {
  const sign = value < 0 ? '-' : showPlus ? '+' : '';
  return `${sign}$${Math.abs(value).toLocaleString()}`;
};
