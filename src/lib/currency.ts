// SlotzDollarz currency system — 1 S$ = $1 USD
export const CURRENCY_SYMBOL = 'S$';
export const CURRENCY_NAME = 'SlotzDollarz';

export function formatSD(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount.toFixed(2)}`;
}

export function formatSDShort(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount}`;
}
