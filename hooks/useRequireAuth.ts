import { useAuth } from "@/context/AuthContext";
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
  const { user, isHydrating } = useAuth();
  const router = useRouter();

  const requireAuth = useCallback(
    (options?: RequireAuthOptions) => {
      if (isHydrating) {
        return false;
      }

      if (user) {
        return true;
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
    [isHydrating, router, user],
  );

  return { requireAuth, user, isHydrating };
}
