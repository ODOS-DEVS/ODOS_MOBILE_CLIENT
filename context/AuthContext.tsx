import { ACCESS_TOKEN_STORAGE_KEY } from "@/constants/auth";
import { useToast } from "@/context/ToastContext";
import { installApiGuard, onSellerRefused, onSessionRefused } from "@/services/apiGuard";
import { authApi, type Session } from "@/services/authApi";
import { endSession, recallEndedSessions, sendEndedSessions } from "@/services/endedSessions";
import { currentKey, holdKey, isRetired, retireKey } from "@/services/sessionKeys";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import type { AuthResult, AuthUser, LoginPayload, ProfileUpdatePayload, SignupPayload } from "@/types/auth";
import { authProblem, type AuthStep } from "@/utils/authErrors";
import { openSignInFromApp } from "@/utils/authNavigation";
import { clearFetchCache } from "@/utils/fetchCache";
import { clearLoyaltyCache } from "@/utils/loyaltyCache";
import { handPhoneTo } from "@/utils/phoneOwner";
import type { PickedFile } from "@/utils/sellerFiles";
import { readKnownUser, rememberUser } from "@/utils/knownUser";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState } from "react-native";

export type { AuthResult, AuthUser } from "@/types/auth";

// Before any screen can ask the API for anything.
installApiGuard();

const REFRESH_EVERY_MS = 3 * 60_000;
/** Sooner while it isn’t known who is logged in, because every account page is waiting for it. */
const ASK_AGAIN_MS = 15_000;
/** A slow answer still counts when it comes. The screens stop waiting for it here. */
const HYDRATE_WITHIN_MS = 10_000;
const OFFLINE = "We couldn’t reach ODOS just then. Check your connection and try again.";

type Job =
  | "refresh"
  | "logIn"
  | "google"
  | "apple"
  | "signUp"
  | "logOut"
  | "profile"
  | "photo"
  | "verifyEmail"
  | "resendEmail"
  | "forgot"
  | "checkReset"
  | "reset"
  | "sendPhone"
  | "verifyPhone";

type PhoneOptions = { linkToProfile?: boolean };

type AuthContextType = {
  accessToken: string | null;
  user: AuthUser | null;
  isHydrating: boolean;
  /** Logged in, but ODOS can’t be asked who they are and this phone doesn’t remember. Never offer them a login. */
  isUnreached: boolean;
  isRefreshingSession: boolean;
  isSigningIn: boolean;
  isSigningInWithGoogle: boolean;
  isSigningInWithApple: boolean;
  isSigningUp: boolean;
  /** Only while every device is being logged out. Logging out this phone is instant. */
  isSigningOut: boolean;
  isUpdatingProfile: boolean;
  isVerifyingEmail: boolean;
  isResendingVerificationCode: boolean;
  isRequestingPasswordReset: boolean;
  isVerifyingResetCode: boolean;
  isResettingPassword: boolean;
  isSendingPhoneVerificationCode: boolean;
  isVerifyingPhoneNumber: boolean;
  verifiedPhones: string[];
  fetchVerifiedPhones: () => Promise<void>;
  /** `code === "email_unverified"` means the password was right and a code has been emailed. */
  signIn: (payload: LoginPayload) => Promise<AuthResult>;
  signInWithGoogle: (idToken: string, pictureUrl?: string | null) => Promise<AuthResult>;
  signInWithApple: (identityToken: string, fullName?: string | null) => Promise<AuthResult>;
  /** Makes the account. It is not logged in until `confirmEmail`. */
  signUp: (payload: SignupPayload) => Promise<AuthResult>;
  /** Confirms an email before there is a session, and logs in. */
  confirmEmail: (email: string, code: string) => Promise<AuthResult>;
  resendEmailCode: (email: string) => Promise<AuthResult>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<AuthResult>;
  /** Null takes the photo off. */
  setPhoto: (photo: PickedFile | null) => Promise<AuthResult>;
  sendPhoneVerificationCode: (phoneNumber: string, options?: PhoneOptions) => Promise<AuthResult>;
  verifyPhoneNumber: (phoneNumber: string, code: string, options?: PhoneOptions) => Promise<AuthResult>;
  verifyEmail: (code: string) => Promise<AuthResult>;
  resendVerificationCode: () => Promise<AuthResult>;
  requestPasswordResetCode: (email: string) => Promise<AuthResult>;
  verifyPasswordResetCode: (email: string, code: string) => Promise<AuthResult>;
  resetPassword: (email: string, resetToken: string, newPassword: string) => Promise<AuthResult>;
  refreshCurrentUser: () => Promise<AuthUser | null>;
  /** Logs this phone out now, with or without a connection. The server ends its key as soon as it can be reached. */
  signOut: () => Promise<void>;
  /** Ends every sign-in on the account. Needs the server, so it can fail. */
  signOutEverywhere: () => Promise<AuthResult>;
  /** For good. A wrong password or something still to settle comes back as a failure. */
  deleteAccount: (password: string | null) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clean = (email: string) => email.trim().toLowerCase();
const loggedOut = (message: string): AuthResult => ({ success: false, fieldErrors: { general: message } });

/** The same person with nothing changed keeps the same object, so screens don't redraw every three minutes. */
const same = (a: AuthUser | null, b: AuthUser) => JSON.stringify(a) === JSON.stringify(b);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showErrorToast, showSuccessToast } = useToast();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const [busy, setBusy] = useState<Partial<Record<Job, boolean>>>({});
  const [verifiedPhones, setVerifiedPhones] = useState<string[]>([]);
  const launching = useRef(true);
  /** Set while the person is ending every session themselves, which needs no explaining to them. */
  const leaving = useRef(false);
  /** Set after a try at deleting the account got no answer. It may still have gone through. */
  const deletionUnanswered = useRef(false);

  /** Runs one step of an account form. It never throws: what went wrong is in the answer. */
  const attempt = useCallback(
    async (job: Job, step: AuthStep, work: () => Promise<Omit<AuthResult, "success">>): Promise<AuthResult> => {
      setBusy((all) => ({ ...all, [job]: true }));
      try {
        return { success: true, ...(await work()) };
      } catch (error) {
        return authProblem(error, step, OFFLINE);
      } finally {
        setBusy((all) => ({ ...all, [job]: false }));
      }
    },
    [],
  );

  const show = useCallback((next: AuthUser) => {
    handPhoneTo(next.id);
    setUser((before) => (same(before, next) ? before : next));
    void rememberUser(next);
  }, []);

  /** Empties this phone of the session. State goes first, so the screen changes at once. */
  const clear = useCallback(async () => {
    holdKey(null);
    setAccessToken(null);
    setUser(null);
    setVerifiedPhones([]);
    // Both are kept by address and not by person, so the next one to log in
    // would be shown this one's data.
    clearFetchCache();
    clearLoyaltyCache();
    await Promise.allSettled([SecureStore.deleteItemAsync(ACCESS_TOKEN_STORAGE_KEY), rememberUser(null)]);
  }, []);

  const leave = useCallback(async (forGood = false) => {
    handPhoneTo(null, { keepCart: !forGood });
    // The next person starts in the shop, whoever sold on this phone before.
    void useWorkspaceModeStore.getState().setMode("shop_and_sell");
    await clear();
  }, [clear]);

  const accept = useCallback(
    async (session: Session) => {
      const before = currentKey();
      deletionUnanswered.current = false;
      holdKey(session.token);
      if (before && before !== session.token) void endSession(before);
      clearFetchCache();
      setAccessToken(session.token);
      show(session.user);
      setIsHydrating(false);
      await SecureStore.setItemAsync(ACCESS_TOKEN_STORAGE_KEY, session.token, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        // Not being able to save it costs a log-in next time, not this one.
      }).catch(() => undefined);
      return { requiresVerification: !session.user.is_verified, user: session.user };
    },
    [show],
  );

  /** Asks who this is. A refusal is dealt with by `onSessionRefused`. */
  const sync = useCallback(
    async (token: string) => {
      const me = await authApi.me(token);
      if (currentKey() === token) show(me);
      return me;
    },
    [show],
  );

  useEffect(() => {
    onSessionRefused((why) => {
      // The server turns a deleted account away as a blocked one.
      if (why === "blocked" && deletionUnanswered.current) {
        void leave(true);
        if (!leaving.current) showSuccessToast("Your account has been deleted");
        return;
      }
      void clear();
      if (leaving.current) return;
      if (why === "blocked") {
        Alert.alert("Account blocked", "Your ODOS account has been blocked. Please contact support to restore access.");
        return;
      }
      showErrorToast("You’ve been logged out. Log in again to carry on.");
      if (!launching.current) openSignInFromApp(router);
    });
    return () => onSessionRefused(null);
  }, [clear, leave, showErrorToast, showSuccessToast]);

  useEffect(() => {
    const open = async () => {
      const [stored, known] = await Promise.all([
        SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY).catch(() => null),
        readKnownUser(),
        recallEndedSessions(),
      ]);
      // Logged out just before the app was closed, or signed in while this was reading.
      if (!stored || currentKey()) return;
      if (isRetired(stored)) return clear();
      holdKey(stored);
      setAccessToken(stored);
      // Shown at once, also without a connection, and put right by the answer below.
      if (known) {
        handPhoneTo(known.id);
        setUser(known);
        setIsHydrating(false);
      }
      await sync(stored).catch(() => undefined);
    };
    const enough = setTimeout(() => setIsHydrating(false), HYDRATE_WITHIN_MS);
    void open().finally(() => {
      clearTimeout(enough);
      launching.current = false;
      setIsHydrating(false);
      // One the server hasn't heard about yet, from before the app was closed.
      void sendEndedSessions();
    });
  }, [clear, sync]);

  const isKnown = Boolean(user);
  useEffect(() => {
    if (!accessToken) return;
    const refresh = () => {
      if (AppState.currentState === "active") void sync(accessToken).catch(() => undefined);
    };
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const timer = setInterval(refresh, isKnown ? REFRESH_EVERY_MS : ASK_AGAIN_MS);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, [accessToken, isKnown, sync]);

  const signIn = useCallback(
    ({ email, password }: LoginPayload) =>
      attempt("logIn", "logIn", async () => accept(await authApi.logIn(clean(email), password))),
    [accept, attempt],
  );

  const signInWithGoogle = useCallback(
    (idToken: string, pictureUrl?: string | null) =>
      attempt("google", "social", async () => accept(await authApi.google(idToken, pictureUrl))),
    [accept, attempt],
  );

  const signInWithApple = useCallback(
    (identityToken: string, fullName?: string | null) =>
      attempt("apple", "social", async () => accept(await authApi.apple(identityToken, fullName))),
    [accept, attempt],
  );

  const signUp = useCallback(
    ({ fullName, email, password, phoneNumber }: SignupPayload) =>
      attempt("signUp", "signUp", async () => {
        await authApi.signUp({ fullName: fullName.trim(), email: clean(email), password, phoneNumber: phoneNumber?.trim() });
        return { requiresVerification: true };
      }),
    [attempt],
  );

  const confirmEmail = useCallback(
    (email: string, code: string) =>
      attempt("verifyEmail", "other", async () => accept(await authApi.confirmEmail(clean(email), code))),
    [accept, attempt],
  );

  const resendEmailCode = useCallback(
    (email: string) => attempt("resendEmail", "other", () => authApi.resendEmailCode(clean(email))),
    [attempt],
  );

  const signOut = useCallback(async () => {
    const token = currentKey() ?? accessToken;
    // The key is retired as this is called, so nothing the screens do on their way out can use it.
    const saved = token ? endSession(token) : null;
    const left = leave();
    await Promise.all([saved, left]);
  }, [accessToken, leave]);

  /** For what ends the sessions on the server itself, so there is no key left to give back. */
  const endAll = useCallback(
    async (work: (token: string) => Promise<object | void>, forGood = false): Promise<AuthResult> => {
      if (!accessToken) return loggedOut("You’re already logged out.");
      leaving.current = true;
      const result = await attempt("logOut", "other", async () => {
        await work(accessToken);
        return {};
      });
      if (result.success) {
        retireKey(accessToken);
        await leave(forGood);
      }
      leaving.current = false;
      return result;
    },
    [accessToken, attempt, leave],
  );

  const signOutEverywhere = useCallback(() => endAll(authApi.endEverySession), [endAll]);
  const deleteAccount = useCallback(
    async (password: string | null) => {
      const result = await endAll((token) => authApi.deleteAccount(token, password), true);
      // Refused as blocked after a try that got no answer: that try had deleted it.
      if (result.code === "ACCOUNT_BLOCKED" && deletionUnanswered.current) return { success: true };
      deletionUnanswered.current = result.code === "no_answer";
      return result;
    },
    [endAll],
  );

  const refreshCurrentUser = useCallback(async () => {
    // The server closes the live connection as it ends the sessions. Asking then would only be refused.
    if (!accessToken || leaving.current) return null;
    setBusy((all) => ({ ...all, refresh: true }));
    try {
      return await sync(accessToken);
    } catch {
      return null;
    } finally {
      setBusy((all) => ({ ...all, refresh: false }));
    }
  }, [accessToken, sync]);

  useEffect(() => {
    onSellerRefused(() => void refreshCurrentUser());
    return () => onSellerRefused(null);
  }, [refreshCurrentUser]);

  const fetchVerifiedPhones = useCallback(async () => {
    if (!accessToken) return;
    // Without the list a number is simply asked to be verified again.
    const phones = await authApi.verifiedPhones(accessToken).catch(() => null);
    if (phones && currentKey() === accessToken) setVerifiedPhones(phones);
  }, [accessToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the numbers as loading before asking
    void fetchVerifiedPhones();
  }, [fetchVerifiedPhones]);

  const sendPhoneVerificationCode = useCallback(
    async (phoneNumber: string, options?: PhoneOptions) => {
      if (!accessToken) return loggedOut("Log in again to verify your phone number.");
      const result = await attempt("sendPhone", "other", () =>
        authApi.sendPhoneCode(accessToken, phoneNumber, options?.linkToProfile ?? true),
      );
      if (result.success) return result;
      const about = result.fieldErrors?.phoneNumber ?? result.fieldErrors?.general;
      return { ...result, fieldErrors: { phoneNumber: about, general: about } };
    },
    [accessToken, attempt],
  );

  const verifyPhoneNumber = useCallback(
    async (phoneNumber: string, code: string, options?: PhoneOptions) => {
      if (!accessToken) return loggedOut("Log in again to verify your phone number.");
      const linkToProfile = options?.linkToProfile ?? true;
      return attempt("verifyPhone", "other", async () => {
        const next = await authApi.verifyPhone(accessToken, phoneNumber, code, linkToProfile);
        if (linkToProfile) show(next);
        await fetchVerifiedPhones();
        return { user: next };
      });
    },
    [accessToken, attempt, fetchVerifiedPhones, show],
  );

  const updateProfile = useCallback(
    async (change: ProfileUpdatePayload) => {
      if (!accessToken) return loggedOut("Log in again to update your profile.");
      return attempt("profile", "profile", async () => {
        // Left out means leave it alone. Empty means clear it.
        const text = (value: string | null | undefined) => (value === undefined ? undefined : value?.trim() || null);
        const next = await authApi.updateMe(accessToken, {
          ...change,
          fullName: change.fullName?.trim(),
          phoneNumber: change.phoneNumber?.trim(),
          gender: text(change.gender),
          city: text(change.city),
          region: text(change.region),
        });
        show(next);
        return { user: next };
      });
    },
    [accessToken, attempt, show],
  );

  const setPhoto = useCallback(
    async (photo: PickedFile | null) => {
      if (!accessToken) return loggedOut("Log in again to change your photo.");
      return attempt("photo", "profile", async () => {
        const next = await authApi.setPhoto(accessToken, photo);
        show(next);
        return { user: next };
      });
    },
    [accessToken, attempt, show],
  );

  const verifyEmail = useCallback(
    async (code: string) => {
      if (!accessToken) return loggedOut("Log in again to confirm your email address.");
      return attempt("verifyEmail", "other", async () => {
        const next = await authApi.verifyEmail(accessToken, code);
        show(next);
        return { user: next };
      });
    },
    [accessToken, attempt, show],
  );

  const resendVerificationCode = useCallback(async () => {
    if (!accessToken) return loggedOut("Log in again to get a new code.");
    return attempt("resendEmail", "other", () => authApi.resendVerification(accessToken));
  }, [accessToken, attempt]);

  const requestPasswordResetCode = useCallback(
    (email: string) => attempt("forgot", "other", () => authApi.forgotPassword(clean(email))),
    [attempt],
  );

  const verifyPasswordResetCode = useCallback(
    (email: string, code: string) =>
      attempt("checkReset", "other", async () => {
        const answer = await authApi.checkResetCode(clean(email), code);
        return { message: answer.message, resetToken: answer.reset_token };
      }),
    [attempt],
  );

  const resetPassword = useCallback(
    (email: string, resetToken: string, newPassword: string) =>
      attempt("reset", "other", async () => {
        const answer = await authApi.resetPassword(clean(email), resetToken.trim(), newPassword);
        // A new password ends every session, this phone's too.
        const token = currentKey();
        if (token) {
          retireKey(token);
          await leave();
        }
        return answer;
      }),
    [attempt, leave],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      accessToken,
      user,
      isHydrating,
      isUnreached: Boolean(accessToken) && !user && !isHydrating,
      isRefreshingSession: Boolean(busy.refresh),
      isSigningIn: Boolean(busy.logIn),
      isSigningInWithGoogle: Boolean(busy.google),
      isSigningInWithApple: Boolean(busy.apple),
      isSigningUp: Boolean(busy.signUp),
      isSigningOut: Boolean(busy.logOut),
      isUpdatingProfile: Boolean(busy.profile),
      isVerifyingEmail: Boolean(busy.verifyEmail),
      isResendingVerificationCode: Boolean(busy.resendEmail),
      isRequestingPasswordReset: Boolean(busy.forgot),
      isVerifyingResetCode: Boolean(busy.checkReset),
      isResettingPassword: Boolean(busy.reset),
      isSendingPhoneVerificationCode: Boolean(busy.sendPhone),
      isVerifyingPhoneNumber: Boolean(busy.verifyPhone),
      verifiedPhones,
      fetchVerifiedPhones,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      confirmEmail,
      resendEmailCode,
      updateProfile,
      setPhoto,
      sendPhoneVerificationCode,
      verifyPhoneNumber,
      verifyEmail,
      resendVerificationCode,
      requestPasswordResetCode,
      verifyPasswordResetCode,
      resetPassword,
      refreshCurrentUser,
      signOut,
      signOutEverywhere,
      deleteAccount,
    }),
    [
      accessToken,
      user,
      isHydrating,
      busy,
      verifiedPhones,
      fetchVerifiedPhones,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      confirmEmail,
      resendEmailCode,
      updateProfile,
      setPhoto,
      sendPhoneVerificationCode,
      verifyPhoneNumber,
      verifyEmail,
      resendVerificationCode,
      requestPasswordResetCode,
      verifyPasswordResetCode,
      resetPassword,
      refreshCurrentUser,
      signOut,
      signOutEverywhere,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
