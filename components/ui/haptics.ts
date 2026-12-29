import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

function play(run: () => Promise<void>) {
  if (Platform.OS === "web") return;
  // A phone without a motor must not turn a tap into an error.
  run().catch(() => undefined);
}

export const haptic = {
  /** Choosing something: a tab, a chip, a step up or down. */
  tap: () => play(() => Haptics.selectionAsync()),
  /** Pressing a main button. */
  press: () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
