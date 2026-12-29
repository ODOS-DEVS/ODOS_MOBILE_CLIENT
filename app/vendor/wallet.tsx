import { Button, ErrorState, formatMoney, Icon, ListRow, Notice, RowGroup, Txt, type IconName } from "@/components/ui";
import { WalletHistory, Withdrawals } from "@/components/vendor/money/EarningsLists";
import { PayoutSheet } from "@/components/vendor/money/PayoutSheet";
import { WithdrawSheet } from "@/components/vendor/money/WithdrawSheet";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { useTheme } from "@/context/ThemeContext";
import { useRealtime } from "@/context/RealtimeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getEarnings, type Earnings } from "@/services/vendorMoneyService";
import { useStoreStore } from "@/stores/storeStore";
import { accountEnding, WITHDRAWAL_MINIMUM } from "@/utils/earnings";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function VendorEarningsScreen() {
  return (
    <SellerScreen title="Earnings">
      <EarningsPage />
    </SellerScreen>
  );
}

function EarningsPage() {
  const query = useSellerQuery("earnings", getEarnings);
  const { subscribe } = useRealtime();
  const { refresh, setData } = query;
  const [sheet, setSheet] = useState<"withdraw" | "payout" | null>(null);
  const shop = useStoreStore((state) => state.storeProfile);

  useEffect(() => {
    const stops = [subscribe("vendor.wallet.updated", () => void refresh()), subscribe("vendor.dashboard.updated", () => void refresh())];
    return () => stops.forEach((stop) => stop());
  }, [refresh, subscribe]);

  if (!query.data) {
    return query.error ? (
      <ErrorState error={query.error} title="We couldn’t load your earnings" onRetry={() => void refresh()} />
    ) : (
      <SellerSkeleton />
    );
  }
  const earnings = query.data;
  const { payout } = earnings;
  const unverified = Boolean(shop && shop.verificationStatus !== "verified");
  const enough = earnings.withdrawable >= WITHDRAWAL_MINIMUM;

  return (
    <SellerScroll gap={32} isRefreshing={query.isRefreshing} onRefresh={() => void refresh()}>
      <View style={styles.balance}>
        <Txt variant="label" weight="regular" color="muted">
          Ready to withdraw
        </Txt>
        <Txt variant="display" tabular adjustsFontSizeToFit numberOfLines={1}>
          {formatMoney(earnings.withdrawable)}
        </Txt>
        <Txt variant="label" weight="regular" color="muted">
          {earnings.held > 0 ? `${formatMoney(earnings.held)} more is on hold` : "Nothing on hold"}
        </Txt>
        <Button
          full
          size="lg"
          variant="accent"
          icon="banknote"
          label={payout ? "Withdraw" : "Add payout details"}
          disabled={Boolean(payout) && (!enough || unverified)}
          onPress={() => setSheet(payout ? "withdraw" : "payout")}
          style={styles.withdraw}
        />
        {payout && !enough ? (
          <Txt variant="small" color="muted">
            You need at least {formatMoney(WITHDRAWAL_MINIMUM)} ready to withdraw.
          </Txt>
        ) : null}
      </View>

      {unverified ? (
        <Notice
          tone="warning"
          title={shop?.verificationStatus === "pending" ? "ODOS is checking your business" : "Verify your business to withdraw"}
          message={
            shop?.verificationStatus === "pending"
              ? "You can withdraw once your certificate is approved. Your earnings are safe until then."
              : "ODOS only pays out to businesses it has checked. Add your business certificate, and your earnings stay safe until then."
          }
          action={<Button size="sm" variant="outline" label="Open shop details" onPress={() => router.push("/vendor/store")} style={styles.verify} />}
        />
      ) : null}

      <SellerSection title="Payout account">
        <RowGroup>
          {payout ? (
            <ListRow
              icon={payout.method === "bank_transfer" ? "landmark" : "smartphone"}
              title={`${payout.provider ?? "Your account"} ${accountEnding(payout.accountMasked)}`}
              description={payout.name}
              value="Change"
              onPress={() => setSheet("payout")}
            />
          ) : (
            <ListRow
              icon="landmark"
              title="Add payout details"
              description="Where your money goes when you withdraw."
              onPress={() => setSheet("payout")}
            />
          )}
        </RowGroup>
      </SellerSection>

      <SellerSection title="So far" gap={4}>
        <FigureLine label="Lifetime earnings" value={formatMoney(earnings.lifetime)} />
        <FigureLine label="Withdrawn" value={formatMoney(earnings.withdrawn)} />
        <FigureLine label="Withdrawals waiting for ODOS" value={formatMoney(earnings.pendingWithdrawals)} />
        <FigureLine
          last
          label={`ODOS commission, ${Number((earnings.commissionRate * 100).toFixed(1))}% of goods sold`}
          value={formatMoney(earnings.commission)}
        />
      </SellerSection>

      <PayoutSteps earnings={earnings} />
      <Withdrawals withdrawals={earnings.withdrawals} />
      <WalletHistory entries={earnings.entries} />

      <WithdrawSheet earnings={earnings} open={sheet === "withdraw"} onClose={() => setSheet(null)} onRequested={() => void refresh()} />
      <PayoutSheet earnings={earnings} open={sheet === "payout"} onClose={() => setSheet(null)} onSaved={(next) => setData(() => next)} />
    </SellerScroll>
  );
}

/** How a sale becomes money in hand. */
function PayoutSteps({ earnings }: { earnings: Earnings }) {
  const { colors } = useTheme();
  const steps: { icon: IconName; title: string; body: string }[] = [
    { icon: "package-check", title: "The order is delivered", body: "Your share goes into your balance, on hold." },
    {
      icon: "clock",
      title: earnings.holdDays === null ? "The return window closes" : `${earnings.holdDays} days pass`,
      body: "That is how long the customer has to return it. Then the money is ready to withdraw.",
    },
    { icon: "banknote", title: "You ask for it", body: "ODOS reviews the request, then pays your account." },
  ];
  return (
    <SellerSection title="How you’re paid">
      {steps.map((step) => (
        <View key={step.title} style={styles.step}>
          <Icon name={step.icon} size={20} color={colors.muted} />
          <View style={styles.words}>
            <Txt variant="label">{step.title}</Txt>
            <Txt variant="small" color="muted">
              {step.body}
            </Txt>
          </View>
        </View>
      ))}
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  balance: { gap: 2, paddingTop: 4 },
  withdraw: { marginTop: 14, marginBottom: 4 },
  verify: { alignSelf: "flex-start", marginTop: 6 },
  step: { flexDirection: "row", gap: 14 },
  words: { flex: 1, gap: 1 },
});
