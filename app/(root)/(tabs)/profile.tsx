import { AccountExit } from "@/components/account/AccountExit";
import { AccountIdentity, GuestIdentity } from "@/components/account/AccountIdentity";
import { AccountMenu } from "@/components/account/AccountMenu";
import { AccountMoney } from "@/components/account/AccountMoney";
import { AccountOrders } from "@/components/account/AccountOrders";
import { AppReviewPrompt } from "@/components/app-review/AppReviewPrompt";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { Skeleton } from "@/components/ui";
import { SellerMenu } from "@/components/vendor/SellerMenu";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useAppReview } from "@/hooks/useAppReview";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorStore } from "@/stores/vendorStore";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { useResponsive } from "@/styles/responsive";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The Account tab. For someone working as a seller it is their shop's menu instead. */
export default function AccountScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarContentInsetFromContext();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating, refreshCurrentUser } = useAuth();
  const { refreshProfileData } = useProfile();
  const { session } = useVendorSession();
  const { isApprovedVendor } = useVendorQuickAccess();
  const refreshVendorState = useVendorStore((state) => state.refreshVendorState);
  const mode = useWorkspaceModeStore((state) => state.mode);
  const review = useAppReview();
  const [pulling, setPulling] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const selling = isApprovedVendor && mode === "sell_only";
  const loggedIn = Boolean(user);

  // An application to sell can be decided while the app is open.
  useFocusEffect(
    useCallback(() => {
      if (!loggedIn) return;
      if (isApprovedVendor) void refreshVendorState(session);
      else void refreshCurrentUser();
    }, [isApprovedVendor, loggedIn, refreshCurrentUser, refreshVendorState, session]),
  );

  const refresh = () => {
    setPulling(true);
    setRefreshKey((key) => key + 1);
    void Promise.allSettled([refreshCurrentUser(), refreshProfileData()]).then(() => setPulling(false));
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottom, paddingHorizontal: horizontalPadding }}
        refreshControl={
          user ? <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.muted} colors={[colors.accent]} /> : undefined
        }
      >
        <View style={styles.column}>
          {user ? (
            <>
              <AccountIdentity />
              {selling ? (
                <SellerMenu />
              ) : (
                <>
                  <AccountOrders refreshKey={refreshKey} />
                  <AccountMoney />
                </>
              )}
              <AccountMenu only={selling ? ["Settings", "Help"] : undefined} />
              <AccountExit />
            </>
          ) : isHydrating ? (
            <View accessibilityLabel="Loading your account" style={styles.loading}>
              <Skeleton height={64} />
              <Skeleton height={150} />
              <Skeleton height={104} />
            </View>
          ) : (
            <>
              <GuestIdentity />
              <AccountMenu />
            </>
          )}
        </View>
      </ScrollView>
      <AppReviewPrompt visible={review.visible} onRate={review.handleRate} onDismiss={review.handleDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  column: { gap: 24, width: "100%", maxWidth: 640, alignSelf: "center" },
  loading: { gap: 16 },
});
