import { Button, Chip, formatMoney, formatPrice, haptic, Sheet, TextField, Txt } from "@/components/ui";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { requestWithdrawal, type Earnings } from "@/services/vendorMoneyService";
import { accountEnding, WITHDRAWAL_MINIMUM, withdrawalProblem } from "@/utils/earnings";
import { newCreateKey } from "@/utils/ownServices";
import { cedisWire, editCedis, parseCedis } from "@/utils/priceInput";
import React, { useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

const ROUND = [50, 100, 200, 500, 1000];

/** How much, and exactly what will arrive where. */
export function WithdrawSheet({
  earnings,
  open,
  onClose,
  onRequested,
}: {
  earnings: Earnings;
  open: boolean;
  onClose: () => void;
  onRequested: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [noting, setNoting] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const attempt = useRef({ amount: "", key: "" });

  const { withdrawable, payout } = earnings;
  const problem = withdrawalProblem(amount, withdrawable);
  const value = parseCedis(amount).amount;
  // Too much is said at once; too little might only be half typed.
  const error = refused ?? (tried || (value !== null && value > withdrawable) ? problem : null);
  const ready = !problem && value !== null;

  const choose = (text: string) => {
    setAmount(text);
    setRefused(null);
  };
  const send = async () => {
    setTried(true);
    if (problem || value === null) return;
    // Sent again after a lost answer, it must not take the money twice.
    if (attempt.current.amount !== amount) attempt.current = { amount, key: newCreateKey() };
    setSaving(true);
    try {
      await requestWithdrawal(accessToken, value, note, attempt.current.key);
      attempt.current = { amount: "", key: "" };
      haptic.success();
      showToast("Withdrawal requested. ODOS reviews it before paying out.", "success");
      setAmount("");
      setNote("");
      setNoting(false);
      setTried(false);
      onRequested();
      onClose();
    } catch (failure) {
      showToast(messageOf(failure, "We couldn’t send that request. Try again."), "error");
      onRequested();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title="Withdraw"
      description={`${formatMoney(withdrawable)} ready`}
      footer={<Button full size="lg" variant="accent" label={ready ? `Withdraw ${formatMoney(value)}` : "Withdraw"} loading={saving} onPress={() => void send()} />}
    >
      <View style={styles.amount}>
        <Txt variant="heading" color="muted" importantForAccessibility="no">
          GH₵
        </Txt>
        <TextInput
          value={amount}
          onChangeText={(raw) => {
            const next = editCedis(amount, raw);
            setAmount(next.value);
            setRefused(next.notice);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.placeholder}
          selectionColor={colors.accent}
          keyboardAppearance={isDark ? "dark" : "light"}
          accessibilityLabel="Amount to withdraw, in cedis"
          maxFontSizeMultiplier={1.3}
          style={[styles.input, { color: colors.foreground }]}
        />
      </View>
      <Txt variant="small" align="center" color={error ? "danger" : "muted"} accessibilityLiveRegion="polite">
        {error ?? `From ${formatPrice(WITHDRAWAL_MINIMUM)}`}
      </Txt>
      <View style={styles.chips}>
        {ROUND.filter((sum) => sum < withdrawable)
          .slice(-3)
          .map((sum) => (
            <Chip key={sum} label={formatPrice(sum)} selected={value === sum} onPress={() => choose(String(sum))} />
          ))}
        <Chip label="All of it" selected={value === withdrawable} onPress={() => choose(cedisWire(withdrawable))} />
      </View>
      {payout ? (
        <View style={[styles.arrives, { borderColor: colors.line }]}>
          <View style={styles.line}>
            <Txt variant="label" weight="regular" color="muted">
              You receive
            </Txt>
            <Txt variant="subheading" tabular>
              {formatMoney(ready ? value : 0)}
            </Txt>
          </View>
          <Txt variant="small" color="muted">
            {`The full amount, to ${payout.name}, ${payout.provider ?? "your account"} ${accountEnding(payout.accountMasked)}, once ODOS approves it.`}
          </Txt>
        </View>
      ) : null}
      {noting ? (
        <TextField label="Note" value={note} onChangeText={setNote} maxLength={255} autoFocus containerStyle={styles.flush} />
      ) : (
        <Button size="sm" variant="ghost" icon="plus" label="Add a note" onPress={() => setNoting(true)} style={styles.note} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  amount: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  input: { minWidth: 60, maxWidth: "78%", flexShrink: 1, padding: 0, fontFamily: Fonts.extrabold, fontSize: 30, letterSpacing: -1, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  arrives: { borderWidth: 1, borderRadius: radius.lg, padding: 14, gap: 4 },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12 },
  note: { alignSelf: "center" },
  flush: { marginBottom: 0 },
});
