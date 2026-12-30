import { BottomBar, Button, ErrorState, formatMoney, Icon, ListRow, Notice, Press, Segmented, Sheet, Skeleton, Txt, type IconName } from "@/components/ui";
import { Reveal } from "@/components/brand/Reveal";
import { ClothPanel } from "@/components/vendor/ClothPanel";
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
      <SellerScreen>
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
      <SellerScroll gap={28} isRefreshing={query.isRefreshing} onRefresh={() => void refresh()}>
        <View style={styles.top}>
          <Txt variant="title">Earnings</Txt>
          <Reveal>
            <ClothPanel tone="leaf" eyebrow="Ready to withdraw" number={formatMoney(earnings.withdrawable)} style={styles.balance} />
          </Reveal>
          <Reveal order={1} style={styles.pots}>
            <Pot
              icon="clock"
              title={earnings.held > 0 ? `${formatMoney(earnings.held)} on hold` : "Nothing on hold"}
              line={earnings.held > 0 && next ? `Next ${formatMoney(next.amount)}, due ${shortDay(next.at)}` : "See how you’re paid"}
              onPress={() => setSheet("hold")}
            />
            {earnings.pendingWithdrawals > 0 ? (
              <Pot icon="send" title={`${formatMoney(earnings.pendingWithdrawals)} asked for`} line="ODOS is checking the request" onPress={() => setTab("withdrawals")} />
            ) : null}
          </Reveal>
        </View>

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
            <View style={styles.flush}>
              <ListRow
                icon={payout.method === "bank_transfer" ? "landmark" : "smartphone"}
                title={`${payout.provider ?? "Your account"} ${accountEnding(payout.accountMasked)}`}
                description={payout.name}
                value="Change"
                onPress={() => setSheet("payout")}
              />
            </View>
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
      <Skeleton height={34} width="50%" />
      <Skeleton height={132} round={radius.xl} />
      <Skeleton height={76} round={radius.lg} />
      <Skeleton height={76} round={radius.lg} />
    </SellerScroll>
  );
}

/** Money that is the shop's but can't leave yet, and why. */
function Pot({ icon, title, line, onPress }: { icon: IconName; title: string; line: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} sink={0.985} accessibilityLabel={`${title}. ${line}`} style={[styles.pot, { backgroundColor: colors.surfaceMuted }]}>
      <Icon name={icon} size={22} />
      <View style={styles.fill}>
        <Txt variant="subheading" tabular>
          {title}
        </Txt>
        <Txt variant="small" color="muted" tabular>
          {line}
        </Txt>
      </View>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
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
            <Icon name={step.icon} size={20} />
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
  top: { gap: 12 },
  balance: { paddingVertical: 28, marginTop: 4 },
  pots: { gap: 10 },
  pot: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 18, paddingVertical: 14 },
  verify: { alignSelf: "flex-start", marginTop: 6 },
  flush: { marginHorizontal: -16 },
  history: { gap: 10 },
  step: { flexDirection: "row", alignItems: "center", gap: 14 },
  mark: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
