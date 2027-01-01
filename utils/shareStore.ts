import { APP_LINK_SCHEME, SHARE_WEB_BASE_URL } from "@/constants/share";
import * as Linking from "expo-linking";
import { Platform, Share } from "react-native";

export type StoreSharePayload = { id: string; name: string; slug?: string; category?: string; city?: string };

export function buildStoreWebLink({ id, slug }: Pick<StoreSharePayload, "id" | "slug">) {
  if (SHARE_WEB_BASE_URL) return `${SHARE_WEB_BASE_URL}/stores/${slug?.trim() || id}`;
  return Linking.createURL(`/screens/stores/${id}`, { scheme: APP_LINK_SCHEME });
}

/** Says what the shop is, then where to find it. The page itself does the selling. */
export async function shareStore(store: StoreSharePayload) {
  const link = buildStoreWebLink(store);
  const about = [store.category, store.city ? `in ${store.city}` : null].filter(Boolean).join(" ");
  const words = `${store.name}${about ? `, ${about}` : ""} on ODOS`;
  // iPhone apps add the link themselves when it is passed on its own.
  await Share.share(Platform.OS === "ios" ? { message: words, url: link } : { title: store.name, message: `${words}\n${link}` });
}
