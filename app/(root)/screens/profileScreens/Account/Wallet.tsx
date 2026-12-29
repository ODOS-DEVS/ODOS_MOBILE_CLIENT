import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { SignInState } from "@/components/orders/SignInState";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import { ErrorState, Money, Rule, ScreenHeader, Segmented, Skeleton, Txt } from "@/components/ui";
import { SavedMethods } from "@/components/wallet/SavedMethods";
import { TopUpForm } from "@/components/wallet/TopUpForm";
import { WalletActivity } from "@/components/wallet/WalletActivity";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Tab = "wallet" | "methods";

export default function WalletScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { paymentMethods, customerWallet, isLoadingProfileData, refreshProfileData } = useProfile();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === "methods" ? "methods" : "wallet");
  const [isPulling, setIsPulling] = useState(false);

  // A payment or a refund may have moved the balance since this was last read.
  useFocusEffect(
    useCallback(() => {
      void refreshProfileData();
    }, [refreshProfileData]),
  );

  const refresh = () => {
    setIsPulling(true);
    void refreshProfileData().finally(() => setIsPulling(false));
  };

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Wallet" />
        <SignInState icon="wallet" title="Log in to see your wallet" message="Your balance and saved ways to pay are kept with your account." />
      </View>
    );
  }

  const loading = isHydrating || isLoadingProfileData;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Wallet" />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 96 }]}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={refresh} tintColor={colors.muted} />}
      >
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "wallet", label: "Wallet" },
            { value: "methods", label: width < 360 ? "Methods" : "Payment methods" },
          ]}
        />
        <PendingPaymentBanner />
        {loading ? (
          <View accessibilityLabel="Loading your wallet" style={styles.loading}>
            <Skeleton height={80} />
            <Skeleton height={220} />
          </View>
        ) : tab === "methods" ? (
          <SavedMethods />
        ) : customerWallet ? (
          <>
            <View style={styles.balance}>
              <Txt variant="label" color="muted">
                Available balance
              </Txt>
              <Money variant="display" value={customerWallet.available_balance} numberOfLines={1} adjustsFontSizeToFit />
            </View>
            <Rule />
            <TopUpForm methods={paymentMethods} />
            <Rule />
            <WalletActivity transactions={customerWallet.recent_transactions} />
          </>
        ) : (
          <ErrorState title="We couldn't load your wallet" onRetry={refresh} retrying={isPulling} />
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 22, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  loading: { gap: 16 },
  balance: { gap: 4 },
});
