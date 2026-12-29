import { DotFlightProvider } from "@/components/brand/DotFlight";
import FloatingHub from "@/components/chat/FloatingHub";
import RootErrorBoundary from "@/components/RootErrorBoundary";
import { installWorkletCrashGuard } from "@/utils/workletCrashGuard";
import { CartProvider } from "@/context/CartContext";
import { ChatProvider } from "@/context/ChatContext";
import { AuthProvider } from "@/context/AuthContext";
import { ActivityFeedProvider } from "@/context/ActivityFeedContext";
import { PushNotificationsProvider } from "@/context/PushNotificationsProvider";
import { ProfileProvider } from "@/context/ProfileContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { VendorOrderAlertProvider } from "@/context/VendorOrderAlertProvider";
import { WishlistProvider } from "@/context/WishlistContext";
import { BehaviorTrackingProvider } from "@/context/BehaviorTrackingContext";
import { PlaceKeeper } from "@/components/navigation/PlaceKeeper";
import { SellerSync } from "@/components/workspace/SellerSync";
import WorkspaceModeHydrator from "@/components/workspace/WorkspaceModeHydrator";
import { useFonts } from "expo-font";
import { SplashScreen as ExpoSplashScreen, Stack } from "expo-router";
import { View } from "react-native";
import type { ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { enableFreeze } from "react-native-screens";
import "./global.css";

// Installed before anything can animate. Reanimated runs every animation step
// inside a UI-runtime requestAnimationFrame callback that worklets invokes from
// C++ with no try/catch, so an error in one aborts the process outright -- the
// TestFlight crash, 1.66s after launch, with no message anywhere.
installWorkletCrashGuard();

ExpoSplashScreen.preventAutoHideAsync();
// Freeze + Reanimated + Fabric stack pops caused TestFlight SIGSEGV/SIGBUS
// (RNSScreen snapshot vs Reanimated commit). Keep freeze off in production builds.
enableFreeze(false);

function ThemedAppShell({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      {children}
      {/* Mounted here rather than in the tabs layout so it survives a push:
          `(tabs)` is one route in the root Stack, so anything rendered inside
          it is covered the moment a screen is pushed on top — which is most
          of the app, and exactly where a reply tends to arrive. */}
      <FloatingHub />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "Montserrat-Black": require("@/assets/fonts/Montserrat-Black.ttf"),
    "Montserrat-Bold": require("@/assets/fonts/Montserrat-Bold.ttf"),
    "Montserrat-ExtraBold": require("@/assets/fonts/Montserrat-ExtraBold.ttf"),
    "Montserrat-Light": require("@/assets/fonts/Montserrat-Light.ttf"),
    "Montserrat-Medium": require("@/assets/fonts/Montserrat-Medium.ttf"),
    "Montserrat-Regular": require("@/assets/fonts/Montserrat-Regular.ttf"),
    "Montserrat-SemiBold": require("@/assets/fonts/Montserrat-SemiBold.ttf"),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RootErrorBoundary>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <PlaceKeeper />
              <WorkspaceModeHydrator />
              <RealtimeProvider>
                <ActivityFeedProvider>
                  <PushNotificationsProvider>
                    <VendorOrderAlertProvider>
                      <SellerSync />
                      <ChatProvider>
                        <ProfileProvider>
                          <BehaviorTrackingProvider>
                            <CartProvider>
                              <WishlistProvider>
                                <DotFlightProvider>
                                <ThemedAppShell>
                                  <Stack
                                    screenOptions={{
                                      headerShown: false,
                                      freezeOnBlur: false,
                                      // Avoid snapshot/detach races with Reanimated during stack pop.
                                      fullScreenGestureEnabled: false,
                                    }}
                                  />
                                </ThemedAppShell>
                                </DotFlightProvider>
                              </WishlistProvider>
                            </CartProvider>
                          </BehaviorTrackingProvider>
                        </ProfileProvider>
                      </ChatProvider>
                    </VendorOrderAlertProvider>
                  </PushNotificationsProvider>
                </ActivityFeedProvider>
              </RealtimeProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </RootErrorBoundary>
    </GestureHandlerRootView>
  );
}
