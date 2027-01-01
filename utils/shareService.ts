import { APP_LINK_SCHEME, SHARE_WEB_BASE_URL } from "@/constants/share";
import * as Linking from "expo-linking";
import { Platform, Share } from "react-native";

/** Opens the phone's share sheet with the service's page on the website, or a link into the app. */
export async function shareService({ id, title, provider }: { id: string; title: string; provider: string }) {
  const link = SHARE_WEB_BASE_URL
    ? `${SHARE_WEB_BASE_URL}/services/${encodeURIComponent(id)}`
    : Linking.createURL(`/screens/services/${id}`, { scheme: APP_LINK_SCHEME });
  const words = `${title} by ${provider} on ODOS`;
  await Share.share(Platform.OS === "android" ? { title, message: `${words}\n${link}` } : { title, message: words, url: link });
}
