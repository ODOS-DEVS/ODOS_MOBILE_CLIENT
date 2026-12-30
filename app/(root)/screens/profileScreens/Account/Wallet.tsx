import { Reveal } from "@/components/brand/Reveal";
import { SignInState } from "@/components/orders/SignInState";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import { Button, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { SavedMethods } from "@/components/wallet/SavedMethods";
import { TopUpSheet } from "@/components/wallet/TopUpSheet";
import { WalletActivity } from "@/components/wallet/WalletActivity";
import { WalletPocket } from "@/components/wallet/WalletPocket";
import { radius } from "@/constants/theme";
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
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={refresh} tintColor={colors.muted} />}
      >
        <View style={[styles.top, { paddingHorizontal: horizontalPadding }]}>
          <PendingPaymentBanner />
          {loading ? (
            <Skeleton height={270} round={radius.xl} />
          ) : customerWallet ? (
            <Reveal>
              <WalletPocket>
                <Button size="lg" variant="accent" icon="plus" label="Add money" onPress={() => setIsAdding(true)} style={styles.add} />
              </WalletPocket>
            </Reveal>
          ) : (
            <ErrorState title="We couldn't load your wallet" onRetry={refresh} retrying={isPulling} />
          )}
        </View>
        {loading ? null : <SavedMethods inset={horizontalPadding} />}
        {customerWallet && !loading ? (
          <View style={{ paddingHorizontal: horizontalPadding }}>
            <WalletActivity transactions={customerWallet.recent_transactions} />
          </View>
        ) : null}
      </ScrollView>
      <TopUpSheet open={isAdding} onClose={() => setIsAdding(false)} methods={paymentMethods} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 32, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  top: { gap: 16 },
  add: { marginTop: 18 },
});
