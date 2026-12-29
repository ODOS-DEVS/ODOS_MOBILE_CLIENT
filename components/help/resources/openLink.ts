import { screenForWebPath } from "@/utils/webRoutes";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";

/** Whether a link has somewhere to go on a phone. */
export const canOpenLink = (href: string) => !href.startsWith("/") || screenForWebPath(href) !== null;

/** A page of ODOS opens its screen. Anything else opens over the app, so coming back is one tap. */
export function openLink(href: string) {
  const screen = screenForWebPath(href);
  if (screen) router.push(screen);
  else if (!href.startsWith("/")) void WebBrowser.openBrowserAsync(href).catch(() => undefined);
}
