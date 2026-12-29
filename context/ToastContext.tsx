import { Icon, type IconName } from "@/components/ui/Icon";
import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ToastVariant = "success" | "error" | "warning" | "info";

export type ToastInput = {
  message: string;
  title?: string;
  variant?: ToastVariant;
  duration?: number;
};

type ToastContextType = {
  showToast: (input: string | ToastInput, variant?: ToastVariant) => void;
  showSuccessToast: (message: string, title?: string) => void;
  showErrorToast: (message: string, title?: string) => void;
  showWarningToast: (message: string, title?: string) => void;
  showInfoToast: (message: string, title?: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/** A title only where the message alone might be missed. */
const LOOK: Record<ToastVariant, { title: string; icon: IconName; ink: "success" | "danger" | "warning" | "foreground" }> = {
  success: { title: "", icon: "circle-check", ink: "success" },
  error: { title: "", icon: "circle-alert", ink: "danger" },
  warning: { title: "", icon: "triangle-alert", ink: "warning" },
  info: { title: "", icon: "info", ink: "foreground" },
};
const HIDDEN = -24;

function inferToastVariant(message: string): ToastVariant {
  const text = message.toLowerCase();

  if (
    /(couldn't|could not|failed|failure|unable to|invalid|error|denied|rejected|not found|wrong password|incorrect|expired|unavailable)/.test(
      text,
    )
  ) {
    return "error";
  }

  if (
    /(warning|caution|attention|required|complete the|fill in|allow photo|sign in|pending review)/.test(
      text,
    )
  ) {
    return "warning";
  }

  if (
    /(saved|success|added|updated|applied|sent|submitted|live|complete|removed|archived|copied)/.test(
      text,
    )
  ) {
    return "success";
  }

  return "info";
}

function normalizeToastInput(
  input: string | ToastInput,
  variantOverride?: ToastVariant,
): Required<ToastInput> & { variant: ToastVariant } {
  if (typeof input === "string") {
    const variant = variantOverride ?? inferToastVariant(input);
    return {
      message: input,
      title: LOOK[variant].title,
      variant,
      duration: 2600,
    };
  }

  const variant = variantOverride ?? input.variant ?? inferToastVariant(input.message);
  return {
    message: input.message,
    title: input.title ?? LOOK[variant].title,
    variant,
    duration: input.duration ?? 2600,
  };
}

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [toast, setToast] = useState<(Required<ToastInput> & { variant: ToastVariant }) | null>(
    null,
  );
  const [visible, setVisible] = useState(false);
  const translateY = useAnimatedValue(HIDDEN);
  const opacity = useAnimatedValue(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearHideTimer();
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: reduced ? 0 : HIDDEN,
        duration: duration.press,
        easing: ease.snap,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: duration.press,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setToast(null);
    });
  }, [clearHideTimer, opacity, reduced, translateY]);

  const presentToast = useCallback(
    (input: string | ToastInput, variantOverride?: ToastVariant) => {
      const nextToast = normalizeToastInput(input, variantOverride);
      clearHideTimer();
      setToast(nextToast);
      setVisible(true);

      translateY.stopAnimation();
      opacity.stopAnimation();
      translateY.setValue(reduced ? 0 : HIDDEN);
      opacity.setValue(0);

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: duration.sheet,
          easing: ease.snap,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: duration.change,
          useNativeDriver: true,
        }),
      ]).start();

      hideTimerRef.current = setTimeout(() => {
        hideToast();
      }, nextToast.duration);
    },
    [clearHideTimer, hideToast, opacity, reduced, translateY],
  );

  const showSuccessToast = useCallback(
    (message: string, title?: string) => {
      presentToast({ message, title, variant: "success" });
    },
    [presentToast],
  );

  const showErrorToast = useCallback(
    (message: string, title?: string) => {
      presentToast({ message, title, variant: "error", duration: 3200 });
    },
    [presentToast],
  );

  const showWarningToast = useCallback(
    (message: string, title?: string) => {
      presentToast({ message, title, variant: "warning", duration: 2800 });
    },
    [presentToast],
  );

  const showInfoToast = useCallback(
    (message: string, title?: string) => {
      presentToast({ message, title, variant: "info" });
    },
    [presentToast],
  );

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  const look = LOOK[toast?.variant ?? "success"];

  return (
    <ToastContext.Provider
      value={{
        showToast: presentToast,
        showSuccessToast,
        showErrorToast,
        showWarningToast,
        showInfoToast,
      }}
    >
      {children}

      {visible && toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.overlay,
            {
              paddingTop: insets.top + 8,
              opacity,
              transform: [{ translateY }],
            },
          ]}
        >
          <Pressable
            onPress={hideToast}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            accessibilityHint="Tap to close"
            style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.line }]}
          >
            <Icon name={look.icon} size={20} color={colors[look.ink]} style={styles.icon} />
            <View style={styles.words}>
              {toast.title ? (
                <Txt variant="label" weight="semibold">
                  {toast.title}
                </Txt>
              ) : null}
              <Txt variant="label" weight={toast.title ? "regular" : "medium"}>
                {toast.message}
              </Txt>
            </View>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
};

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 9999, alignItems: "center", paddingHorizontal: 12 },
  banner: {
    width: "100%",
    maxWidth: 440,
    minHeight: 52,
    flexDirection: "row",
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 14,
    boxShadow: "0 8px 28px rgba(22,20,15,0.16)",
  },
  icon: { marginTop: 1 },
  words: { flex: 1, gap: 2, justifyContent: "center" },
});
