import { AccountIdentity, GuestIdentity, SellOnOdos, SideSwitch } from "@/components/account/AccountIdentity";
import { AccountMenu, LogOutRow, QuickTiles, SettingsSheet, ThemeChoice } from "@/components/account/AccountMenu";
import { AccountOrders } from "@/components/account/AccountOrders";
import { AppReviewPrompt } from "@/components/app-review/AppReviewPrompt";
import { Reveal } from "@/components/brand/Reveal";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { ListRow, RowGroup, Skeleton } from "@/components/ui";
import { SellerMenu } from "@/components/vendor/SellerMenu";
import { WalletPocket } from "@/components/wallet/WalletPocket";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useAppReview } from "@/hooks/useAppReview";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorStore } from "@/stores/vendorStore";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { useResponsive } from "@/styles/responsive";
import { router, useFocusEffect, type Href } from "expo-router";
import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HELP = "/(root)/screens/profileScreens/helpAndSupport" as const;
const open = (href: string) => () => router.push(href as Href);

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
  const [settings, setSettings] = useState(false);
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
              <AccountIdentity onSettings={() => setSettings(true)} />
              {selling ? (
                <>
                  <SideSwitch />
                  <SellerMenu />
                  <RowGroup soft>
                    <ListRow icon="life-buoy" title="Help" onPress={open(`${HELP}/GetHelp`)} />
                  </RowGroup>
                </>
              ) : (
                <>
                  <AccountOrders refreshKey={refreshKey} />
                  <SideSwitch />
                  <Reveal order={1}>
                    <WalletPocket onOpen={open("/(root)/screens/profileScreens/Account/Wallet")} />
                  </Reveal>
                  <QuickTiles />
                  <AccountMenu />
                  <SellOnOdos />
                </>
              )}
              <LogOutRow />
              <SettingsSheet open={settings} onClose={() => setSettings(false)} />
            </>
          ) : isHydrating ? (
            <View accessibilityLabel="Loading your account" style={styles.loading}>
              <Skeleton width={64} height={64} round={32} />
              <Skeleton width="80%" height={44} />
              <Skeleton height={210} />
              <Skeleton height={88} />
            </View>
          ) : (
            <>
              <GuestIdentity />
              <RowGroup soft>
                <ListRow divider icon="life-buoy" title="Help" onPress={open(`${HELP}/GetHelp`)} />
                <ListRow icon="file-text" title="Terms and policies" onPress={open(`${HELP}/LegalPolicy`)} />
              </RowGroup>
              <ThemeChoice />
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
  column: { gap: 16, width: "100%", maxWidth: 640, alignSelf: "center" },
  loading: { gap: 16 },
});
