import { SignInState } from "@/components/orders/SignInState";
import { BottomBar, Button, Chip, ChipRow, EmptyState, ErrorState, haptic, ScreenHeader, Sheet, Skeleton, TextField, Txt } from "@/components/ui";
import { VoucherTicket } from "@/components/wallet/VoucherTicket";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVouchers, type VoucherStatus, type VoucherWalletItem } from "@/hooks/useVouchers";
import { useResponsive } from "@/styles/responsive";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

const FILTERS: { id: VoucherStatus; label: string; none: string }[] = [
  { id: "active", label: "Ready to use", none: "Save one from a shop or from Deals, or type in a code someone gave you." },
  { id: "used", label: "Used", none: "Vouchers you've used on an order show here." },
  { id: "expired", label: "Expired", none: "Vouchers that ran out before they were used show here." },
];

export default function VouchersScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { vouchers, isLoadingVouchers, vouchersError, refreshVouchers, redeemCode } = useVouchers();
  const use = useVoucherAtCheckout();
  const { showInfoToast } = useToast();
  const [filter, setFilter] = useState<VoucherStatus>("active");
  const [isAdding, setIsAdding] = useState(false);
  const shown = vouchers.filter((voucher) => voucher.status === filter);
  const none = FILTERS.find((entry) => entry.id === filter)?.none;

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Vouchers" />
        <SignInState icon="ticket" title="Log in to see your vouchers" message="Vouchers you save are kept with your account, ready at checkout." />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      <ScrollView
        style={styles.screen}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshVouchers()} tintColor={colors.muted} />}
      >
        <Txt variant="title" style={{ paddingHorizontal: horizontalPadding }}>
          Vouchers
        </Txt>
        {vouchers.length ? (
          <ChipRow inset={horizontalPadding}>
            {FILTERS.map(({ id, label }) => (
              <Chip key={id} label={label} selected={filter === id} count={vouchers.filter((voucher) => voucher.status === id).length || undefined} onPress={() => setFilter(id)} />
            ))}
          </ChipRow>
        ) : null}
        <View style={[styles.tickets, { paddingHorizontal: horizontalPadding }]}>
          {shown.length > 0 ? (
            shown.map((voucher, index) => (
              <VoucherTicket
                key={voucher.id}
                voucher={voucher}
                index={index}
                onUse={() => use(voucher)}
                onCopy={() => {
                  haptic.tap();
                  void Clipboard.setStringAsync(voucher.code).then(() => showInfoToast("Code copied"));
                }}
              />
            ))
          ) : isLoadingVouchers || isHydrating ? (
            <View accessibilityLabel="Loading your vouchers" style={styles.tickets}>
              <Skeleton height={186} round={radius.lg} />
              <Skeleton height={186} round={radius.lg} />
            </View>
          ) : vouchersError ? (
            <ErrorState title="We couldn't load your vouchers" error={vouchersError} onRetry={() => void refreshVouchers()} />
          ) : (
            <EmptyState
              icon="ticket"
              title={filter === "active" ? "No vouchers yet" : "Nothing here"}
              message={none}
              action={filter === "active" ? { label: "See today’s deals", variant: "outline", onPress: () => router.push("/(root)/screens/deals") } : undefined}
            />
          )}
        </View>
      </ScrollView>
      <BottomBar>
        <Button size="lg" icon="plus" label="Add a code" onPress={() => setIsAdding(true)} style={styles.screen} />
      </BottomBar>
      <CodeSheet
        open={isAdding}
        onClose={() => setIsAdding(false)}
        onRedeem={async (code) => {
          const found = await redeemCode(code);
          if (found) setFilter("active");
          return found;
        }}
      />
    </View>
  );
}

/** Keeps a voucher for checkout and goes where it can be spent. */
function useVoucherAtCheckout() {
  const { showInfoToast } = useToast();
  const { setCheckoutVoucherCode } = useProfile();
  const { cartItemCount } = useCart();
  return (voucher: VoucherWalletItem) => {
    setCheckoutVoucherCode(voucher.code);
    showInfoToast(`${voucher.code} will be tried at checkout`);
    if (cartItemCount > 0) router.navigate("/(root)/(tabs)/cart");
    else if (voucher.storeId) router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: voucher.storeId } });
    else router.push("/(root)/screens/products");
  };
}

function CodeSheet({ open, onClose, onRedeem }: { open: boolean; onClose: () => void; onRedeem: (code: string) => Promise<boolean> }) {
  const { showSuccessToast } = useToast();
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string>();
  const [isRedeeming, setIsRedeeming] = useState(false);

  const redeem = async () => {
    if (!code.trim()) return;
    setProblem(undefined);
    setIsRedeeming(true);
    try {
      if (await onRedeem(code)) {
        haptic.success();
        showSuccessToast("Voucher added");
        setCode("");
        onClose();
      } else {
        haptic.error();
        setProblem("That code isn't valid or has expired. A shop's own vouchers are saved from its page.");
      }
    } catch (error) {
      haptic.error();
      setProblem(error instanceof Error && error.name !== "TypeError" ? error.message : "We couldn't redeem that code. Check your connection and try again.");
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a code"
      description="From a shop, a flyer or a friend."
      footer={<Button full size="lg" variant="accent" label="Add voucher" loading={isRedeeming} disabled={!code.trim()} onPress={() => void redeem()} />}
    >
      <TextField
        label="Voucher code"
        autoFocus
        value={code}
        onChangeText={(next) => {
          setCode(next.toUpperCase());
          setProblem(undefined);
        }}
        errorMessage={problem}
        placeholder="Enter voucher code"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        onSubmitEditing={() => void redeem()}
        containerStyle={styles.field}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 18, paddingTop: 4, paddingBottom: 28, width: "100%", maxWidth: 720, alignSelf: "center" },
  field: { marginBottom: 0 },
  tickets: { gap: 14 },
});
