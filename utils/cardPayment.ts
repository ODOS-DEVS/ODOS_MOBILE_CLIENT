/** A saved card is only a reminder of which one to use: its last four digits and when it runs out. */
export function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);

  if (digits.length <= 2) {
    const month = Number(digits);
    if (digits.length === 2 && month > 12) {
      return `0${digits[0]}/${digits[1]}`;
    }
    return digits;
  }

  const month = digits.slice(0, 2);
  const year = digits.slice(2, 4);
  const monthValue = Number(month);

  if (monthValue < 1) {
    return `01/${year}`;
  }

  if (monthValue > 12) {
    return `12/${year}`;
  }

  return `${month}/${year}`;
}

export function isCardExpiryValid(expiry: string): boolean {
  if (!/^\d{2}\/\d{2}$/.test(expiry)) {
    return false;
  }

  const [monthText, yearText] = expiry.split("/");
  const month = Number(monthText);
  const year = Number(yearText);

  if (month < 1 || month > 12) {
    return false;
  }

  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear) {
    return false;
  }

  if (year === currentYear && month < currentMonth) {
    return false;
  }

  return true;
}

/** "expiring" means this month or next, in time to add the replacement. */
export function cardExpiryState(expiry?: string | null, now = new Date()): "expired" | "expiring" | "ok" | "unknown" {
  if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) return "unknown";
  const [month, year] = expiry.split("/").map(Number);
  if (month < 1 || month > 12) return "unknown";
  const left = (2000 + year) * 12 + month - (now.getFullYear() * 12 + now.getMonth() + 1);
  return left < 0 ? "expired" : left <= 1 ? "expiring" : "ok";
}
