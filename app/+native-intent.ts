import type { NativeIntent } from "expo-router";

/**
 * Android brings people back from Google to com.paul.odos:/oauthredirect. The
 * sign-in itself reads that address, and no page lives there, so the router
 * leaves it alone. When it is what started the app, the app opens as usual.
 */
export const redirectSystemPath: NativeIntent["redirectSystemPath"] = ({ path, initial }) =>
  /^[a-z][\w.+-]*:\/+oauthredirect\b/i.test(path) ? (initial ? "/" : null) : path;
