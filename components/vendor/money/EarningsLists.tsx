import { Badge, formatMoney, Icon, Press, ShowMoreButton, Txt, type IconName } from "@/components/ui";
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

function Mark({ icon }: { icon: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
      <Icon name={icon} size={18} />
    </View>
  );
}

export function Withdrawals({ withdrawals }: { withdrawals: Withdrawal[] }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <View>
      {withdrawals.slice(0, shown).map((request) => {
        const look = withdrawalLook(request.status);
        const step = progress(request);
        const reason = request.failureReason ?? request.adminNote;
        return (
          <View key={request.id} style={styles.row}>
            <Mark icon="banknote" />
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
    </View>
  );
}

export function WalletHistory({ entries }: { entries: WalletEntry[] }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <View>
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
            <Mark icon={entry.amount < 0 ? "arrow-up-right" : "arrow-down-left"} />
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
              {entry.balanceAfter !== null ? (
                <Txt variant="small" color="muted" tabular>
                  Balance {formatMoney(entry.balanceAfter)}
                </Txt>
              ) : null}
            </View>
            <View style={styles.sums}>
              <Txt variant="label" weight="semibold" tabular color={entry.amount < 0 ? "foreground" : "success"}>
                {entry.amount < 0 ? "" : "+"}
                {formatMoney(entry.amount)}
              </Txt>
            </View>
          </>
        );
        return orderId ? (
          <Press
            key={entry.id}
            sink={0.99}
            onPress={() => router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId } })}
            accessibilityLabel={`${entry.title}, ${formatMoney(entry.amount)}, ${shortDay(entry.createdAt)}`}
            accessibilityHint="Opens the order"
            style={styles.row}
          >
            {body}
          </Press>
        ) : (
          <View key={entry.id} style={styles.row}>
            {body}
          </View>
        );
      })}
      {entries.length > shown ? <ShowMoreButton remainingCount={entries.length - shown} onPress={() => setShown(shown + PAGE)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12 },
  mark: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  sums: { alignItems: "flex-end", flexShrink: 0, maxWidth: "45%" },
  empty: { paddingTop: 8 },
});
