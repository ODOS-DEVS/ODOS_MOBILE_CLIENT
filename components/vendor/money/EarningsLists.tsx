import { Badge, formatMoney, Press, ShowMoreButton, Txt } from "@/components/ui";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useTheme } from "@/context/ThemeContext";
import type { WalletEntry, Withdrawal } from "@/services/vendorMoneyService";
import { accountEnding, walletEntryNote, withdrawalLook } from "@/utils/earnings";
import { shortDay } from "@/utils/shortDate";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const PAGE = 6;

/** The latest thing that happened to a withdrawal. */
function progress(request: Withdrawal) {
  if (request.paidAt) return `Paid ${shortDay(request.paidAt)}`;
  if (request.transferStartedAt) return `Sent ${shortDay(request.transferStartedAt)}`;
  if (request.reviewedAt) return `Reviewed ${shortDay(request.reviewedAt)}`;
  return null;
}

export function Withdrawals({ withdrawals }: { withdrawals: Withdrawal[] }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(PAGE);
  if (withdrawals.length === 0) return null;
  return (
    <SellerSection title="Withdrawal requests" gap={0}>
      {withdrawals.slice(0, shown).map((request) => {
        const look = withdrawalLook(request.status);
        const step = progress(request);
        const reason = request.failureReason ?? request.adminNote;
        return (
          <View key={request.id} style={[styles.row, { borderBottomColor: colors.line }]}>
            <View style={styles.words}>
              <Txt weight="semibold" tabular>
                {formatMoney(request.amount)}
              </Txt>
              <Txt variant="small" color="muted" tabular>
                To {request.provider ?? "your account"} {accountEnding(request.accountMasked)}
              </Txt>
              <Txt variant="small" color="muted" tabular>
                Asked {shortDay(request.createdAt)}
                {step ? `. ${step}` : ""}
              </Txt>
              {request.note ? <Txt variant="small">“{request.note}”</Txt> : null}
              {reason ? (
                <Txt variant="small" color={look.tone === "danger" ? "danger" : "foreground"}>
                  {reason}
                </Txt>
              ) : null}
            </View>
            <Badge label={look.label} tone={look.tone} />
          </View>
        );
      })}
      {withdrawals.length > shown ? <ShowMoreButton remainingCount={withdrawals.length - shown} onPress={() => setShown(shown + PAGE)} /> : null}
    </SellerSection>
  );
}

export function WalletHistory({ entries }: { entries: WalletEntry[] }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(PAGE);
  return (
    <SellerSection title="Recent activity" gap={0}>
      {entries.length === 0 ? (
        <Txt variant="label" weight="regular" color="muted" style={styles.empty}>
          Your share of each delivered order comes in here, and withdrawals leave from here.
        </Txt>
      ) : null}
      {entries.slice(0, shown).map((entry) => {
        const note = walletEntryNote(entry.kind);
        const { orderId } = entry;
        const body = (
          <>
            <View style={styles.words}>
              <Txt variant="label">{entry.title}</Txt>
              {note ? (
                <Txt variant="small" color="muted">
                  {note}
                </Txt>
              ) : null}
              <Txt variant="small" color="muted" tabular>
                {shortDay(entry.createdAt)}
                {entry.commissionAmount ? `, after ${formatMoney(entry.commissionAmount)} commission` : ""}
              </Txt>
            </View>
            <View style={styles.sums}>
              <Txt variant="label" weight="semibold" tabular color={entry.amount < 0 ? "foreground" : "success"}>
                {entry.amount < 0 ? "" : "+"}
                {formatMoney(entry.amount)}
              </Txt>
              {entry.balanceAfter !== null ? (
                <Txt variant="caption" color="muted" tabular>
                  Balance {formatMoney(entry.balanceAfter)}
                </Txt>
              ) : null}
            </View>
          </>
        );
        const look = [styles.row, { borderBottomColor: colors.line }];
        return orderId ? (
          <Press
            key={entry.id}
            sink={0.99}
            onPress={() => router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId } })}
            accessibilityLabel={`${entry.title}, ${formatMoney(entry.amount)}, ${shortDay(entry.createdAt)}`}
            accessibilityHint="Opens the order"
            style={look}
          >
            {body}
          </Press>
        ) : (
          <View key={entry.id} style={look}>
            {body}
          </View>
        );
      })}
      {entries.length > shown ? <ShowMoreButton remainingCount={entries.length - shown} onPress={() => setShown(shown + PAGE)} /> : null}
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  sums: { alignItems: "flex-end", flexShrink: 0, maxWidth: "45%" },
  empty: { paddingTop: 8 },
});
