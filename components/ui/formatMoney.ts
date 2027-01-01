const SYMBOL = "GH₵";

/** Every three digits, without Intl, which Android's engine formats differently. */
function group(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** "GH₵1,240.00", for totals, receipts and wallets. */
export function formatMoney(value: number) {
  const amount = Number.isFinite(value) ? value : 0;
  const [whole, pesewas] = Math.abs(amount).toFixed(2).split(".");
  return `${amount < 0 ? "-" : ""}${SYMBOL}${group(whole)}.${pesewas}`;
}

/** "GH₵40", or "GH₵40.50" when there are pesewas. For prices on cards and pages. */
export function formatPrice(value: number) {
  const text = formatMoney(value);
  return text.endsWith(".00") ? text.slice(0, -3) : text;
}

/** The most a badge will claim. Beyond it a reduction reads as a mistake, so none is shown. */
const MAX_DISCOUNT = 90;

export function discountPercent(price: number, compareAt?: number | null) {
  if (!compareAt || compareAt <= price) return 0;
  const off = Math.round(((compareAt - price) / compareAt) * 100);
  return off > MAX_DISCOUNT ? 0 : off;
}
