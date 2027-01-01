import { Alert, Platform } from "react-native";

/**
 * Asks before something that is hard to undo, with the phone's own dialog.
 *
 *   if (await confirm({ title: "Delete address?", confirmLabel: "Delete", destructive: true })) ...
 */
export function confirm({
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
}: {
  title: string;
  message?: string;
  /** The action itself, "Delete", never "Yes" or "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(globalThis.confirm?.([title, message].filter(Boolean).join("\n\n")) ?? false);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: "cancel", onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
