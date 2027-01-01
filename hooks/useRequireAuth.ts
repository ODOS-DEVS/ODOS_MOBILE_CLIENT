import { confirm } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { openSignInFromApp, openSignUpFromApp } from "@/utils/authNavigation";
import { useRouter, type Href } from "expo-router";
import { useCallback } from "react";
import { Alert, Platform } from "react-native";

type RequireAuthOptions = {
  title?: string;
  message?: string;
  cancelLabel?: string;
  onCancel?: () => void;
  /** Opened once they have logged in, so they need not ask for it twice. */
  next?: Href;
};

export function useRequireAuth() {
  const { user, isHydrating, isUnreached, refreshCurrentUser } = useAuth();
  const { showInfoToast } = useToast();
  const router = useRouter();

  const requireAuth = useCallback(
    (options?: RequireAuthOptions) => {
      if (user) {
        return true;
      }

      if (isHydrating) {
        showInfoToast("Still opening your account. Try again in a moment.");
        return false;
      }

      if (isUnreached) {
        void confirm({
          title: "Can’t reach ODOS",
          message: "You’re still logged in. Check your connection and try again.",
          confirmLabel: "Try again",
          cancelLabel: "Not now",
        }).then((again) => (again ? refreshCurrentUser() : null));
        return false;
      }

      // The browser build has no dialog with three answers.
      if (Platform.OS === "web") {
        openSignInFromApp(router, options?.next);
        return false;
      }

      Alert.alert(
        options?.title || "Log in to continue",
        options?.message ||
          "Create an account or log in to save favourites, manage orders, and check out.",
        [
          {
            text: options?.cancelLabel || "Maybe later",
            style: "cancel",
            onPress: options?.onCancel,
          },
          {
            text: "Sign up",
            onPress: () => openSignUpFromApp(router, options?.next),
          },
          {
            text: "Log in",
            onPress: () => openSignInFromApp(router, options?.next),
          },
        ],
      );

      return false;
    },
    [isHydrating, isUnreached, refreshCurrentUser, router, showInfoToast, user],
  );

  return { requireAuth, user, isHydrating };
}
