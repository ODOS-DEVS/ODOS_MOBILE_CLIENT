import { SignInState } from "@/components/orders/SignInState";
import {
  Badge,
  Button,
  Card,
  Chip,
  ChipRow,
  EmptyState,
  ErrorState,
  formatPrice,
  haptic,
  Icon,
  Press,
  RowSkeleton,
  ScreenHeader,
  SectionHeader,
  TextField,
  Txt,
} from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVouchers, type VoucherStatus, type VoucherWalletItem } from "@/hooks/useVouchers";
import { useResponsive } from "@/styles/responsive";
import { onShortDay } from "@/utils/orderDates";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FILTERS: { id: VoucherStatus; label: string; none: string }[] = [
  { id: "active", label: "Ready to use", none: "Vouchers you save from a store, or redeem with a code, will show up here." },
  { id: "used", label: "Used", none: "Vouchers you've used on an order show here." },
  { id: "expired", label: "Expired", none: "Vouchers that ran out before they were used show here." },
];

export default function VouchersScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { vouchers, isLoadingVouchers, vouchersError, refreshVouchers, redeemCode } = useVouchers();
  const [filter, setFilter] = useState<VoucherStatus>("active");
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
      <ScreenHeader title="Vouchers" />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshVouchers()} tintColor={colors.muted} />}
      >
        <View style={{ paddingHorizontal: horizontalPadding }}>
          <RedeemCode
            onRedeem={async (code) => {
              const found = await redeemCode(code);
              if (found) setFilter("active");
              return found;
            }}
          />
        </View>
        <View style={styles.list}>
          <View style={{ paddingHorizontal: horizontalPadding }}>
            <SectionHeader title="Saved vouchers" />
          </View>
          <ChipRow inset={horizontalPadding}>
            {FILTERS.map(({ id, label }) => (
              <Chip key={id} label={label} selected={filter === id} count={vouchers.filter((voucher) => voucher.status === id).length || undefined} onPress={() => setFilter(id)} />
            ))}
          </ChipRow>
          <View style={[styles.cards, { paddingHorizontal: horizontalPadding }]}>
            {shown.length > 0 ? (
              shown.map((voucher) => <SavedVoucher key={voucher.id} voucher={voucher} />)
            ) : isLoadingVouchers || isHydrating ? (
              <View accessibilityLabel="Loading your vouchers" style={styles.cards}>
                <RowSkeleton />
                <RowSkeleton />
              </View>
            ) : vouchersError ? (
              <ErrorState compact title="We couldn't load your vouchers" error={vouchersError} onRetry={() => void refreshVouchers()} />
            ) : (
              <EmptyState compact icon="ticket" title={filter === "active" ? "No vouchers yet" : "Nothing here"} message={none} />
            )}
          </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

function RedeemCode({ onRedeem }: { onRedeem: (code: string) => Promise<boolean> }) {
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
        showSuccessToast("Voucher added to your wallet");
        setCode("");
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
    <View style={styles.redeem}>
      <SectionHeader title="Redeem a code" description="Got a code from a store or a promotion? Add it here and it's saved for checkout." />
      <TextField
        label="Voucher code"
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
      <Button full size="lg" label="Redeem" loading={isRedeeming} disabled={!code.trim()} onPress={() => void redeem()} />
    </View>
  );
}

function SavedVoucher({ voucher }: { voucher: VoucherWalletItem }) {
  const { colors } = useTheme();
  const { showInfoToast } = useToast();
  const { setCheckoutVoucherCode } = useProfile();
  const { cartItemCount } = useCart();
  const active = voucher.status === "active";
  // The wallet also calls a voucher its shop has paused "expired"; only a past date is.
  const expired = Boolean(voucher.expiresAt && new Date(voucher.expiresAt) < new Date());
  const from = voucher.storeName ?? voucher.issuerName;

  const use = () => {
    setCheckoutVoucherCode(voucher.code);
    showInfoToast(`${voucher.code} will be tried at checkout`);
    if (cartItemCount > 0) router.navigate("/(root)/(tabs)/cart");
    else if (voucher.storeId) router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: voucher.storeId } });
    else router.push("/(root)/screens/products");
  };

  return (
    <Card style={active ? styles.card : styles.spent}>
      <View style={styles.head}>
        <Txt variant="heading" color={active ? "accentInk" : "muted"} style={styles.grow}>
          {voucher.rewardText}
        </Txt>
        {from ? <Badge label={from} /> : null}
      </View>
      <Txt variant="label">{voucher.title}</Txt>
      <Txt variant="small" color="muted">
        {voucher.minSubtotal > 0 ? `Spend ${formatPrice(voucher.minSubtotal)} or more. ` : "No minimum spend. "}
        {voucher.expiresAt ? `${expired ? "Expired" : "Expires"} ${onShortDay(voucher.expiresAt)}.` : "No end date."}
      </Txt>
      {active ? (
        <View style={styles.foot}>
          <Press
            accessibilityLabel={`Copy code ${voucher.code}`}
            onPress={() => {
              haptic.tap();
              void Clipboard.setStringAsync(voucher.code).then(() => showInfoToast("Code copied"));
            }}
            style={[styles.code, { borderColor: colors.line }]}
          >
            <Txt variant="small" weight="semibold" numberOfLines={1} style={styles.shrink}>
              {voucher.code}
            </Txt>
            <Icon name="copy" size={14} color={colors.muted} />
          </Press>
          <Button size="sm" label="Use it" accessibilityLabel={`Use ${voucher.title}`} onPress={use} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 28, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  redeem: { gap: 12 },
  field: { marginBottom: 0 },
  list: { gap: 12 },
  cards: { gap: 12 },
  card: { gap: 6 },
  spent: { gap: 6, opacity: 0.75 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  grow: { flex: 1 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 8 },
  code: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderWidth: 1, borderStyle: "dashed", borderRadius: radius.md, paddingHorizontal: 12 },
  shrink: { flexShrink: 1 },
});
