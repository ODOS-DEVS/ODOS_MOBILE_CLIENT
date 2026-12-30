import type { Href } from "expo-router";

import { HOME_TAB_HREF, VENDOR_HOME_TAB_HREF, type RouterLike } from "@/utils/navigation";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import {
  canAccessVendorDashboard,
  type AppRole,
  type VendorStatus,
} from "@/types/vendor";
import {
  clearPasswordResetSession,
  setPasswordResetSession,
} from "@/utils/passwordResetSession";

// Kept minimal (rather than importing AuthUser from AuthContext) to avoid a
// circular import — AuthContext itself imports navigation helpers from this file.
type HomeRedirectUser = { roles: AppRole[]; vendorStatus: VendorStatus } | null | undefined;

function resolveHomeHref(user: HomeRedirectUser): Href {
  if (!user) {
    return HOME_TAB_HREF;
  }

  const workspace = useWorkspaceModeStore.getState();
  const isSellOnlyVendorHome =
    workspace.hydrated &&
    workspace.mode === "sell_only" &&
    canAccessVendorDashboard(user.roles, user.vendorStatus);

  return isSellOnlyVendorHome ? VENDOR_HOME_TAB_HREF : HOME_TAB_HREF;
}

export const AUTH_SIGN_IN_HREF = "/(root)/(auth)/signin" as Href;
export const AUTH_SIGN_UP_HREF = "/(root)/(auth)/signup" as Href;
export const AUTH_FORGOT_PASSWORD_HREF = "/(root)/(auth)/forgotpassword" as Href;
export const AUTH_VERIFICATION_HREF = "/(root)/(auth)/verification" as Href;
export const AUTH_CREATE_PASSWORD_HREF = "/(root)/(auth)/createpassword" as Href;
export const AUTH_ONBOARDING_HREF = "/(root)/(auth)/onboarding" as Href;

type AuthRouteParams = {
  email?: string;
  mode?: "password-reset" | "sign-up";
};

function replaceWithParams(
  router: RouterLike,
  pathname: Href,
  params?: AuthRouteParams,
) {
  if (params && Object.keys(params).length > 0) {
    router.replace({ pathname, params } as Href);
    return;
  }

  router.replace(pathname);
}

/** Where the person is, and where they were when they went to log in. */
let here: { href: Href; inAuth: boolean } | null = null;
let cameFrom: Href | null = null;
/** What they were about to open when they were asked to log in. */
let onward: Href | null = null;

/** Told by the root layout on every move. */
export function notePlace(href: Href, inAuth: boolean) {
  // Out of the log-in screens, by any way: the next visit starts from wherever that is.
  if (here?.inAuth && !inAuth) {
    cameFrom = null;
    onward = null;
  }
  here = { href, inAuth };
}

/** True when a page of the app is waiting under the log-in screens, so going back is safe. */
export const openedFromApp = () => cameFrom !== null;

/** Opens on top of the page they were on, which is still there when they are done. */
function openAuthFromApp(router: RouterLike, href: Href, next: Href | null = null) {
  onward = next;
  if (!here || here.inAuth) {
    router.replace(href);
    return;
  }
  cameFrom = here.href;
  if (typeof router.push === "function") router.push(href);
  else router.replace(href);
}

/** Log in from a product, the cart, a prompt. They come back to it afterwards, and go on to `next` if there is one. */
export function openSignInFromApp(router: RouterLike, next?: Href) {
  openAuthFromApp(router, AUTH_SIGN_IN_HREF, next);
}

export function openSignUpFromApp(router: RouterLike, next?: Href) {
  openAuthFromApp(router, AUTH_SIGN_UP_HREF, next);
}

/**
 * Leaves the log-in screens for the page they were opened from. Without one, for
 * the home tab, or the Seller Center for a seller who was working there last.
 */
export function exitAuthToHome(router: RouterLike, user?: HomeRedirectUser) {
  if (cameFrom && typeof router.dismissTo === "function") {
    router.dismissTo(cameFrom);
    // Leaving without logging in only goes back.
    if (user && onward) router.push?.(onward);
    onward = null;
    return;
  }
  router.replace(resolveHomeHref(user));
}

/** To the log-in screen, once a password has been changed. */
export function resetAuthStackToSignIn(router: RouterLike) {
  openAuthFromApp(router, AUTH_SIGN_IN_HREF);
}

export function goToSignIn(router: RouterLike) {
  router.replace(AUTH_SIGN_IN_HREF);
}

export function goToSignUp(router: RouterLike) {
  router.replace(AUTH_SIGN_UP_HREF);
}

export function openForgotPassword(
  router: RouterLike,
  email?: string,
  options?: { replace?: boolean },
) {
  clearPasswordResetSession();
  const params = email ? { email } : undefined;
  const useReplace = options?.replace ?? false;

  if (useReplace) {
    replaceWithParams(router, AUTH_FORGOT_PASSWORD_HREF, params);
    return;
  }

  if (typeof router.push === "function") {
    router.push(
      params
        ? ({ pathname: AUTH_FORGOT_PASSWORD_HREF, params } as Href)
        : AUTH_FORGOT_PASSWORD_HREF,
    );
    return;
  }

  replaceWithParams(router, AUTH_FORGOT_PASSWORD_HREF, params);
}

/** `mode` says where a wrong address is put right: an account just made has nothing to log in to. */
export function goToEmailVerification(router: RouterLike, email: string, mode?: "sign-up") {
  replaceWithParams(router, AUTH_VERIFICATION_HREF, mode ? { email, mode } : { email });
}

export function goToPasswordResetVerification(router: RouterLike, email: string) {
  replaceWithParams(router, AUTH_VERIFICATION_HREF, {
    email,
    mode: "password-reset",
  });
}

export function goToCreatePassword(
  router: RouterLike,
  email: string,
  resetToken: string,
) {
  setPasswordResetSession(email, resetToken);
  // Never put the JWT in route params — Expo Router URL-encodes and can mangle it.
  replaceWithParams(router, AUTH_CREATE_PASSWORD_HREF, { email });
}
