import { formatPrice } from "@/components/ui/formatMoney";
import { APP_LINK_SCHEME, SHARE_WEB_BASE_URL } from "@/constants/share";
import * as Linking from "expo-linking";
import { Platform, Share } from "react-native";

export type ProductSharePayload = { id: string; title: string; price: number; storeName?: string };

/** The product's page on the website, or a link into the app when no website address is set. */
export function productLink(productId: string) {
  return SHARE_WEB_BASE_URL
    ? `${SHARE_WEB_BASE_URL}/products/${encodeURIComponent(productId)}`
    : Linking.createURL(`/screens/${productId}`, { scheme: APP_LINK_SCHEME });
}

/** Opens the phone's own share sheet, which also holds Copy. */
export async function shareProduct({ id, title, price, storeName }: ProductSharePayload) {
  const link = productLink(id);
  const words = `${title}, ${formatPrice(price)}${storeName ? ` from ${storeName}` : ""} on ODOS`;
  // iPhones show the link as a card of its own; Android only takes the message.
  await Share.share(Platform.OS === "android" ? { title, message: `${words}\n${link}` } : { title, message: words, url: link });
}
