import { Stack } from "expo-router";

/**
 * Log in and Create an account sit side by side and swap in place, so neither
 * can be swiped away. Only Forgot password is opened on top of another screen,
 * and it is the only one a swipe goes back from. The rest are steps with their
 * own way back.
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
        gestureEnabled: false,
        freezeOnBlur: false,
        fullScreenGestureEnabled: false,
      }}
    >
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="signin" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgotpassword" options={{ animation: "slide_from_right", gestureEnabled: true }} />
      <Stack.Screen name="verification" />
      <Stack.Screen name="createpassword" />
      <Stack.Screen name="verifyphone" />
    </Stack>
  );
}
