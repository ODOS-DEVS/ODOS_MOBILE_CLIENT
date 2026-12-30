import { formatPrice } from "@/components/ui/formatMoney";

const SERVER_AMOUNT = /\b(?:GHS|GH¢|GHC|Ghc|GH₵)\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(?![\d.,]*\d)/g;

/**
 * Sentences the server wrote, such as "GHS 25 OFF" or "GHS 344.9 total", with
 * their amounts written the way the rest of the app writes them
 * (web_odos/libs/money-text.ts).
 */
export function rewriteMoneyText(text: string) {
  return text.replace(SERVER_AMOUNT, (_, whole: string, pesewas: string | undefined) =>
    formatPrice(Number(whole.replace(/,/g, "") + (pesewas ?? ""))),
  );
}

/** What a voucher gives: "BUY 2 GET 1 FREE" as "Buy 2 get 1 free". */
export function rewardWords(text: string) {
  const words = rewriteMoneyText(text).replace(/\b(BUY|GET|FREE|OFF|DELIVERY)\b/g, (word) => word.toLowerCase());
  return words.charAt(0).toUpperCase() + words.slice(1);
}
