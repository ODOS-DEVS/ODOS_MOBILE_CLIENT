import { Figures } from "@/components/orders/Figures";
import { SignInState } from "@/components/orders/SignInState";
import {
  Badge,
  Button,
  confirm,
  duration,
  ease,
  EmptyState,
  ErrorState,
  formatMoney,
  haptic,
  Notice,
  RowSkeleton,
  Rule,
  ScreenHeader,
  SectionHeader,
  Skeleton,
  TextField,
  Txt,
  useReducedMotion,
} from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useLoyalty } from "@/hooks/useLoyalty";
import { useResponsive } from "@/styles/responsive";
import { onDayAt } from "@/utils/orderDates";
import React, { useEffect, useState } from "react";
import { Animated, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Points are only taken a cedi's worth at a time. */
const POINTS_PER_CEDI = 100;
const TIER: Record<string, string> = { bronze: "Bronze", silver: "Silver", gold: "Gold", platinum: "Platinum" };
const points = (value: number) => value.toLocaleString("en-GH");

export default function RewardsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { account, transactions, loading, error, fetchAccount, fetchTransactionHistory, redeemPoints } = useLoyalty({ withHistory: true });
  const [isPulling, setIsPulling] = useState(false);

  const refresh = () => {
    setIsPulling(true);
    void Promise.all([fetchAccount({ force: true }), fetchTransactionHistory()]).finally(() => setIsPulling(false));
  };

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Rewards" />
        <SignInState icon="award" title="Log in to see your points" message="You earn points on every order, and can turn them into money in your wallet." />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Rewards" />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 96 }]}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={refresh} tintColor={colors.muted} />}
      >
        {account ? (
          <>
            <View style={styles.balance}>
              <View style={styles.head}>
                <Txt variant="label" color="muted" style={styles.grow}>
                  Points balance
                </Txt>
                <Badge tone="accent" label={TIER[account.tier_level] ?? account.tier_level} />
              </View>
              <Txt variant="display" tabular>
                {points(account.total_points)}
              </Txt>
              <Txt color="muted">Worth {formatMoney(account.points_value_ghs)}</Txt>
            </View>
            <TierProgress percent={account.tier_progress_percent} />
            <Figures
              rows={[
                { label: "Lifetime spend", value: formatMoney(account.lifetime_spend) },
                { label: "Tier discount", value: `${account.benefits.discount_percent}% off` },
                { label: "Points on every order", value: `${account.benefits.points_multiplier}× points` },
                {
                  label: "Free delivery",
                  value: account.benefits.free_shipping_threshold ? `Over ${formatMoney(account.benefits.free_shipping_threshold)}` : "Not yet",
                },
              ]}
            />
            <Rule />
            <Redeem
              held={account.total_points}
              onRedeem={redeemPoints}
              onDone={() => void Promise.all([fetchAccount({ force: true }), fetchTransactionHistory()])}
            />
            <Rule />
            <View style={styles.section}>
              <SectionHeader title="Points history" />
              {transactions.length === 0 ? (
                <EmptyState compact icon="award" title="No points yet" message="You'll earn points on every order you place." />
              ) : (
                <View>
                  {transactions.map((entry, index) => (
                    <View key={entry.id} style={[styles.entry, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
                      <View style={styles.grow}>
                        <Txt variant="label">{entry.reason}</Txt>
                        <Txt variant="small" color="muted">
                          {onDayAt(entry.created_at)}
                        </Txt>
                      </View>
                      <Txt variant="label" tabular color={entry.points >= 0 ? "success" : "muted"}>
                        {entry.points >= 0 ? "+" : "−"}
                        {points(Math.abs(entry.points))}
                      </Txt>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        ) : loading || isHydrating ? (
          <View accessibilityLabel="Loading your rewards" style={styles.section}>
            <Skeleton height={110} />
            <Skeleton height={130} />
            <RowSkeleton />
          </View>
        ) : (
          <ErrorState title="We couldn't load your rewards" message={error ?? undefined} onRetry={refresh} retrying={isPulling} />
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

/** `percent` is already out of a hundred. */
function TierProgress({ percent }: { percent: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const share = Math.max(0, Math.min(100, percent));
  const fill = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(fill, { toValue: share, duration: reduced ? 0 : duration.travel * 2, easing: ease.snap, useNativeDriver: false }).start();
  }, [fill, reduced, share]);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Progress to the next tier" accessibilityValue={{ min: 0, max: 100, now: Math.round(share) }} style={styles.progress}>
      <View style={styles.head}>
        <Txt variant="small" color="muted" style={styles.grow}>
          Progress to the next tier
        </Txt>
        <Txt variant="small" color="muted" tabular>
          {Math.round(share)}%
        </Txt>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <Animated.View style={[styles.track, { backgroundColor: colors.accent, width: fill.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }) }]} />
      </View>
    </View>
  );
}

function Redeem({ held, onRedeem, onDone }: { held: number; onRedeem: ReturnType<typeof useLoyalty>["redeemPoints"]; onDone: () => void }) {
  const { showSuccessToast } = useToast();
  const { refreshProfileData } = useProfile();
  const most = Math.floor(held / POINTS_PER_CEDI) * POINTS_PER_CEDI;
  const [text, setText] = useState(String(POINTS_PER_CEDI));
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

  const redeem = async () => {
    const sure = await confirm({
      title: `Redeem ${points(amount)} points?`,
      message: `${worth} is added to your ODOS Wallet. Points can't be taken back once redeemed.`,
      confirmLabel: "Redeem",
    });
    if (!sure) return;
    setProblem(null);
    setIsRedeeming(true);
    const result = await onRedeem(amount);
    setIsRedeeming(false);
    if (result.success) {
      haptic.success();
      showSuccessToast(`${formatMoney(result.cashValue ?? amount / POINTS_PER_CEDI)} added to your wallet`);
      setText(String(POINTS_PER_CEDI));
      void refreshProfileData();
      onDone();
    } else {
      haptic.error();
      setProblem(result.error ?? "We couldn't redeem those points.");
    }
  };

  return (
    <View style={styles.section}>
      <SectionHeader title="Redeem points" description={`${POINTS_PER_CEDI} points = ${formatMoney(1)}. Redeemed points are added to your ODOS Wallet.`} />
      {most === 0 ? (
        <Txt variant="label" weight="regular" color="muted">
          You can redeem once you have {POINTS_PER_CEDI} points.
        </Txt>
      ) : (
        <>
          <View style={styles.entry}>
            <TextField
              label="Points to redeem"
              value={text}
              onChangeText={(next) => setText(next.replace(/\D/g, ""))}
              keyboardType="number-pad"
              containerStyle={styles.field}
            />
            <Button label="Use all" variant="ghost" disabled={amount === most} onPress={() => setText(String(most))} style={styles.all} />
          </View>
          {wrong ? (
            <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
              {wrong}
            </Txt>
          ) : null}
          {problem ? <Notice tone="danger" message={problem} /> : null}
          <Button full size="lg" variant="accent" label={wrong || !amount ? "Redeem" : `Redeem ${worth}`} loading={isRedeeming} disabled={Boolean(wrong) || !amount} onPress={() => void redeem()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 22, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  balance: { gap: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  progress: { gap: 8 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  section: { gap: 12 },
  entry: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  field: { flex: 1, marginBottom: 0 },
  all: { alignSelf: "flex-end" },
});
