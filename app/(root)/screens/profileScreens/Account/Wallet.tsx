import { SignInState } from "@/components/orders/SignInState";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import { ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { SavedMethods } from "@/components/wallet/SavedMethods";
import { TopUpSheet } from "@/components/wallet/TopUpSheet";
import { WalletActivity } from "@/components/wallet/WalletActivity";
import { WalletBalance } from "@/components/wallet/WalletBalance";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The money, the ways to pay beside it, and what has come and gone. */
export default function WalletScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { paymentMethods, customerWallet, isLoadingProfileData, refreshProfileData } = useProfile();
  const [isAdding, setIsAdding] = useState(false);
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 40 }]}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={refresh} tintColor={colors.muted} />}
      >
        <View style={styles.top}>
          <PendingPaymentBanner />
          {loading ? (
            <Skeleton height={138} />
          ) : customerWallet ? (
            <WalletBalance balance={customerWallet.available_balance} onAdd={() => setIsAdding(true)} />
          ) : (
            <ErrorState title="We couldn't load your wallet" message="Check your connection and try again." onRetry={refresh} retrying={isPulling} />
          )}
        </View>
        {loading ? null : <SavedMethods />}
        {customerWallet && !loading ? <WalletActivity transactions={customerWallet.recent_transactions} /> : null}
      </ScrollView>
      <TopUpSheet open={isAdding} onClose={() => setIsAdding(false)} methods={paymentMethods} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 26, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  top: { gap: 14 },
});
