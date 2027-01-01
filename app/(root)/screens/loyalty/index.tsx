import { LevelPath, levelName } from "@/components/loyalty/LevelPath";
import { SignInState } from "@/components/orders/SignInState";
import {
  BottomBar,
  Button,
  Card,
  Chip,
  confirm,
  duration,
  ErrorState,
  formatMoney,
  formatPrice,
  haptic,
  Icon,
  Notice,
  RowSkeleton,
  ScreenHeader,
  SectionHeader,
  Sheet,
  Skeleton,
  TextField,
  Txt,
  type IconName,
} from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useLoyalty, type LoyaltyAccount } from "@/hooks/useLoyalty";
import { useResponsive } from "@/styles/responsive";
import { rewriteMoneyText } from "@/utils/moneyText";
import { onDayAt } from "@/utils/orderDates";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Points are only taken a cedi's worth at a time. */
const POINTS_PER_CEDI = 100;
const points = (value: number) => value.toLocaleString("en-GH");

/** What the level gives, leaving out what it doesn't give yet. */
function perksOf({ benefits }: LoyaltyAccount) {
  const perks: { icon: IconName; title: string; line: string }[] = [];
  if (benefits.discount_percent > 0) perks.push({ icon: "percent", title: `${benefits.discount_percent}% off`, line: "Your level’s discount" });
  perks.push({
    icon: "award",
    title: benefits.points_multiplier > 1 ? `${benefits.points_multiplier} times the points` : "Points on every order",
    line: `${points(POINTS_PER_CEDI)} points are worth ${formatPrice(1)}`,
  });
  if (benefits.free_shipping_threshold) perks.push({ icon: "truck", title: "Free delivery", line: `On orders over ${formatPrice(benefits.free_shipping_threshold)}` });
  if (benefits.birthday_bonus > 0) perks.push({ icon: "gift", title: `${points(benefits.birthday_bonus)} points`, line: "On your birthday" });
  return perks;
}

export default function RewardsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { account, transactions, loading, error, fetchAccount, fetchTransactionHistory, redeemPoints } = useLoyalty({ withHistory: true });
  const [isPulling, setIsPulling] = useState(false);
  const [cashing, setCashing] = useState(false);

  const reload = () => Promise.all([fetchAccount({ force: true }), fetchTransactionHistory()]);
  const refresh = () => {
    setIsPulling(true);
    void reload().finally(() => setIsPulling(false));
  };

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Rewards" />
        <SignInState icon="award" title="Log in to see your points" message="You earn points on every order, and can turn them into money in your wallet." />
      </View>
    );
  }

  const enough = Boolean(account && account.total_points >= POINTS_PER_CEDI);
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Rewards" />
      <ScrollView
        style={styles.screen}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: enough ? 28 : insets.bottom + 40 }]}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={refresh} tintColor={colors.muted} />}
      >
        {account ? (
          <>
            <Card outline style={styles.card}>
              <View>
                <Txt variant="label" weight="regular" color="muted">
                  {levelName(account.tier_level)} level
                </Txt>
                <Txt variant="display" accessibilityRole="text" tabular>
                  {points(account.total_points)} points
                </Txt>
                <Txt variant="label" weight="regular">
                  {enough
                    ? `Worth ${formatMoney(account.points_value_ghs)} in your wallet`
                    : `At ${POINTS_PER_CEDI} you can turn them into money`}
                </Txt>
              </View>
              <LevelPath tier={account.tier_level} percent={account.tier_progress_percent} toSpend={account.spend_to_next_level} />
            </Card>

            <View>
              <SectionHeader title="What you get" />
              <View style={styles.perks}>
                {perksOf(account).map((perk) => (
                  <View key={perk.line} style={styles.row}>
                    <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
                      <Icon name={perk.icon} size={18} color={colors.foreground} />
                    </View>
                    <View style={styles.grow}>
                      <Txt variant="label">{perk.title}</Txt>
                      <Txt variant="small" color="muted">
                        {perk.line}
                      </Txt>
                    </View>
                  </View>
                ))}
              </View>
              <Txt variant="small" color="muted" style={styles.spent}>
                You’ve spent {formatMoney(account.lifetime_spend)} on ODOS. That is what moves you up.
              </Txt>
            </View>

            {transactions.length ? (
              <View>
                <SectionHeader title="Points history" />
                <View style={styles.perks}>
                  {transactions.map((entry) => (
                    <View key={entry.id} style={styles.row}>
                      <View style={styles.grow}>
                        <Txt variant="label">{rewriteMoneyText(entry.reason)}</Txt>
                        <Txt variant="small" color="muted">
                          {onDayAt(entry.created_at)}
                        </Txt>
                      </View>
                      <Txt variant="label" weight="bold" tabular color={entry.points >= 0 ? "success" : "muted"}>
                        {entry.points >= 0 ? "+" : "−"}
                        {points(Math.abs(entry.points))}
                      </Txt>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : loading || isHydrating ? (
          <View accessibilityLabel="Loading your rewards" style={styles.perks}>
            <Skeleton height={176} />
            <RowSkeleton />
            <RowSkeleton />
          </View>
        ) : (
          <ErrorState title="We couldn't load your rewards" message={error ?? undefined} onRetry={refresh} retrying={isPulling} />
        )}
      </ScrollView>
      {enough && account ? (
        <>
          <BottomBar>
            <Button size="lg" variant="accent" label="Turn points into money" onPress={() => setCashing(true)} style={styles.grow} />
          </BottomBar>
          <CashInSheet open={cashing} onClose={() => setCashing(false)} held={account.total_points} onRedeem={redeemPoints} onDone={() => void reload()} />
        </>
      ) : null}
    </View>
  );
}

/** Points out, cedis in. */
function CashInSheet({
  open,
  onClose,
  held,
  onRedeem,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  held: number;
  onRedeem: ReturnType<typeof useLoyalty>["redeemPoints"];
  onDone: () => void;
}) {
  const { showSuccessToast } = useToast();
  const { refreshProfileData } = useProfile();
  const most = Math.floor(held / POINTS_PER_CEDI) * POINTS_PER_CEDI;
  const [text, setText] = useState(String(most));
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const amount = Number(text) || 0;
  const wrong =
    amount > held
      ? `You only have ${points(held)} points.`
      : text !== "" && (amount < POINTS_PER_CEDI || amount % POINTS_PER_CEDI !== 0)
        ? `Points are redeemed in hundreds, from ${POINTS_PER_CEDI}.`
        : null;
  const worth = formatMoney(amount / POINTS_PER_CEDI);
  const half = Math.floor(most / 2 / POINTS_PER_CEDI) * POINTS_PER_CEDI;

  const redeem = async () => {
    const sure = await confirm({
      title: `Turn ${points(amount)} points into ${worth}?`,
      message: "The money goes to your ODOS wallet. It can't be turned back into points.",
      confirmLabel: "Yes, do it",
    });
    if (!sure) return;
    setProblem(null);
    setIsRedeeming(true);
    const result = await onRedeem(amount);
    setIsRedeeming(false);
    if (result.success) {
      haptic.success();
      showSuccessToast(`${formatMoney(result.cashValue ?? amount / POINTS_PER_CEDI)} added to your wallet`);
      onClose();
      void refreshProfileData();
      // The sheet belongs to the page being refreshed, so it slides away first.
      setTimeout(onDone, duration.sheet);
    } else {
      haptic.error();
      setProblem(result.error ?? "We couldn't redeem those points.");
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Turn points into money"
      description={`You have ${points(held)} points`}
      footer={
        <>
          {problem ? <Notice tone="danger" message={problem} /> : null}
          <Button full size="lg" variant="accent" label={wrong || !amount ? "Add to my wallet" : `Add ${worth} to my wallet`} loading={isRedeeming} disabled={Boolean(wrong) || !amount} onPress={() => void redeem()} />
        </>
      }
    >
      <TextField
        label="Points"
        value={text}
        onChangeText={(next) => setText(next.replace(/\D/g, ""))}
        keyboardType="number-pad"
        errorMessage={wrong ?? undefined}
        helperText={`They go in hundreds. ${POINTS_PER_CEDI} points make ${formatPrice(1)}.`}
        containerStyle={styles.field}
      />
      <View style={styles.amounts}>
        <Chip label="All of them" selected={amount === most} onPress={() => setText(String(most))} />
        {half ? <Chip label="Half" selected={amount === half} onPress={() => setText(String(half))} /> : null}
        {most > POINTS_PER_CEDI ? <Chip label={points(POINTS_PER_CEDI)} selected={amount === POINTS_PER_CEDI} onPress={() => setText(String(POINTS_PER_CEDI))} /> : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 26, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  card: { gap: 16 },
  perks: { gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  mark: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1, minWidth: 0 },
  spent: { marginTop: 14 },
  field: { marginBottom: 0 },
  amounts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
