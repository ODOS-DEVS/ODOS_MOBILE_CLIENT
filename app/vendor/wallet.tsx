import { BottomBar, Button, ErrorState, formatMoney, Icon, ListRow, Notice, RowGroup, Rule, Segmented, Sheet, Skeleton, Txt, type IconName } from "@/components/ui";
import { WalletHistory, Withdrawals } from "@/components/vendor/money/EarningsLists";
import { PayoutSheet } from "@/components/vendor/money/PayoutSheet";
import { WithdrawSheet } from "@/components/vendor/money/WithdrawSheet";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useRealtime } from "@/context/RealtimeContext";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getEarnings, type Earnings } from "@/services/vendorMoneyService";
import { useStoreStore } from "@/stores/storeStore";
import { accountEnding, comingReleases, WITHDRAWAL_MINIMUM } from "@/utils/earnings";
import { shortDay } from "@/utils/shortDate";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function VendorEarningsScreen() {
  const query = useSellerQuery("earnings", getEarnings);
  const { subscribe } = useRealtime();
  const { data: earnings, refresh, setData } = query;
  const [sheet, setSheet] = useState<"withdraw" | "payout" | "hold" | null>(null);
  const [tab, setTab] = useState<"activity" | "withdrawals">("activity");
  const shop = useStoreStore((state) => state.storeProfile);

  useEffect(() => {
    const stops = [subscribe("vendor.wallet.updated", () => void refresh()), subscribe("vendor.dashboard.updated", () => void refresh())];
    return () => stops.forEach((stop) => stop());
  }, [refresh, subscribe]);

  if (!earnings) {
    return (
      <SellerScreen title="Earnings">
        {query.error ? <ErrorState error={query.error} title="We couldn’t load your earnings" onRetry={() => void refresh()} /> : <Loading />}
      </SellerScreen>
    );
  }
  const { payout } = earnings;
  const unverified = Boolean(shop && shop.verificationStatus !== "verified");
  const waiting = shop?.verificationStatus === "pending";
  const enough = earnings.withdrawable >= WITHDRAWAL_MINIMUM;
  const next = comingReleases(earnings.entries, earnings.holdDays)[0];

  return (
    <SellerScreen
      title="Earnings"
      footer={
        <BottomBar
          note={
            payout && !unverified && !enough ? (
              <Txt variant="small" color="muted" align="center">
                You need at least {formatMoney(WITHDRAWAL_MINIMUM)} ready to withdraw.
              </Txt>
            ) : null
          }
        >
          <Button
            size="lg"
            variant="accent"
            label={payout ? "Withdraw" : "Add where to be paid"}
            disabled={Boolean(payout) && (!enough || unverified)}
            onPress={() => setSheet(payout ? "withdraw" : "payout")}
            style={styles.fill}
          />
        </BottomBar>
      }
    >
      <SellerScroll isRefreshing={query.isRefreshing} onRefresh={() => void refresh()}>
        <RowGroup>
          <View style={styles.balance}>
            <Txt variant="small" color="muted">
              Ready to withdraw
            </Txt>
            <Txt variant="display" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {formatMoney(earnings.withdrawable)}
            </Txt>
          </View>
          <Rule />
          <ListRow
            icon="clock"
            title={earnings.held > 0 ? `${formatMoney(earnings.held)} on hold` : "Nothing on hold"}
            description={earnings.held > 0 && next ? `Next ${formatMoney(next.amount)}, due ${shortDay(next.at)}` : "See how you’re paid"}
            divider={earnings.pendingWithdrawals > 0}
            onPress={() => setSheet("hold")}
          />
          {earnings.pendingWithdrawals > 0 ? (
            <ListRow icon="send" title={`${formatMoney(earnings.pendingWithdrawals)} asked for`} description="ODOS is checking the request" onPress={() => setTab("withdrawals")} />
          ) : null}
        </RowGroup>

        {unverified ? (
          <Notice
            tone="warning"
            title={waiting ? "ODOS is checking your business" : "Verify your business to withdraw"}
            message={waiting ? "You can withdraw once your certificate is approved. Your earnings are safe until then." : "ODOS pays out to businesses it has checked. Your earnings are safe until then."}
            action={<Button size="sm" variant="outline" label={waiting ? "See your certificate" : "Add your certificate"} onPress={() => router.push("/vendor/store?part=verify" as never)} style={styles.verify} />}
          />
        ) : null}

        {payout ? (
          <SellerSection title="Paid to">
            <RowGroup>
              <ListRow
                icon={payout.method === "bank_transfer" ? "landmark" : "smartphone"}
                title={payout.provider ?? "Your account"}
                description={[payout.name, accountEnding(payout.accountMasked)].filter(Boolean).join(", ")}
                value="Change"
                onPress={() => setSheet("payout")}
              />
            </RowGroup>
          </SellerSection>
        ) : null}

        <View style={styles.history}>
          {earnings.withdrawals.length ? (
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: "activity", label: "Activity" },
                { value: "withdrawals", label: "Withdrawals" },
              ]}
            />
          ) : (
            <Txt variant="heading">Activity</Txt>
          )}
          {tab === "withdrawals" && earnings.withdrawals.length ? <Withdrawals withdrawals={earnings.withdrawals} /> : <WalletHistory entries={earnings.entries} />}
        </View>

        <SellerSection title="Since you started" gap={4}>
          <FigureLine label="Earned" value={formatMoney(earnings.lifetime)} />
          <FigureLine label="Withdrawn" value={formatMoney(earnings.withdrawn)} />
          <FigureLine last label={`ODOS commission, ${Number((earnings.commissionRate * 100).toFixed(1))}% of goods sold`} value={formatMoney(earnings.commission)} />
        </SellerSection>
      </SellerScroll>

      <WithdrawSheet earnings={earnings} open={sheet === "withdraw"} onClose={() => setSheet(null)} onRequested={() => void refresh()} />
      <PayoutSheet earnings={earnings} open={sheet === "payout"} onClose={() => setSheet(null)} onSaved={(saved) => setData(() => saved)} />
      <Sheet open={sheet === "hold"} onClose={() => setSheet(null)} title={earnings.held > 0 ? `${formatMoney(earnings.held)} on hold` : "How you’re paid"}>
        <HoldDetails earnings={earnings} />
      </Sheet>
    </SellerScreen>
  );
}

function Loading() {
  return (
    <SellerScroll gap={14}>
      <Skeleton height={190} round={radius.lg} />
      <Skeleton height={76} round={radius.lg} />
      <Skeleton height={220} round={radius.lg} />
    </SellerScroll>
  );
}

/** When each sale is released, and how a sale becomes money in hand. */
function HoldDetails({ earnings }: { earnings: Earnings }) {
  const { colors } = useTheme();
  const releases = earnings.held > 0 ? comingReleases(earnings.entries, earnings.holdDays) : [];
  const steps: { icon: IconName; title: string; body: string }[] = [
    { icon: "package-check", title: "The order is delivered", body: "Your share goes on hold." },
    {
      icon: "clock",
      title: earnings.holdDays === null ? "The return window closes" : `${earnings.holdDays} days pass`,
      body: "The customer has this long to return it. Then the money is yours to withdraw.",
    },
    { icon: "banknote", title: "You ask for it", body: "ODOS approves the request and pays your account." },
  ];
  return (
    <>
      {releases.length ? (
        <View>
          {releases.map((release, index) => (
            <FigureLine key={release.id} label={`${release.title.replace(/^Order #| settled$/g, "")}, ${shortDay(release.at)}`} value={formatMoney(release.amount)} last={index === releases.length - 1} />
          ))}
          <Txt variant="small" color="muted">
            An order waits longer if it is being returned, or if part of it hasn’t arrived.
          </Txt>
        </View>
      ) : null}
      {releases.length ? <Txt variant="subheading">How you’re paid</Txt> : null}
      {steps.map((step) => (
        <View key={step.title} style={styles.step}>
          <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
            <Icon name={step.icon} size={18} />
          </View>
          <View style={styles.fill}>
            <Txt variant="label">{step.title}</Txt>
            <Txt variant="small" color="muted">
              {step.body}
            </Txt>
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  balance: { gap: 2, padding: 14 },
  verify: { alignSelf: "flex-start", marginTop: 6 },
  history: { gap: 10 },
  step: { flexDirection: "row", alignItems: "center", gap: 14 },
  mark: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
