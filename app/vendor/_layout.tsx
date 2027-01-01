import { Stack } from "expo-router";

/** The phone's own page turn and swipe back, as in the rest of the app. */
export default function VendorLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
