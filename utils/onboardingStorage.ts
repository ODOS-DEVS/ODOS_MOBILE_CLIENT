import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const ONBOARDING_COMPLETE_KEY = "odos_onboarding_complete";

/** On a phone running the local preview the tour plays at every start, so it can be tried again. Never in a released app. */
const ALWAYS_PLAY = __DEV__ && Platform.OS !== "web";

export async function hasCompletedOnboarding() {
  if (ALWAYS_PLAY) return false;
  try {
    const value = await SecureStore.getItemAsync(ONBOARDING_COMPLETE_KEY);
    return value === "1";
  } catch {
    return false;
  }
}

export async function markOnboardingComplete() {
  await SecureStore.setItemAsync(ONBOARDING_COMPLETE_KEY, "1");
}
