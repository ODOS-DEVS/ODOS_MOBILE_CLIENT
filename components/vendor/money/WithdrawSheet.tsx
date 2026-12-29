import { Button, formatMoney, haptic, Sheet, TextField, Txt } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { requestWithdrawal, type Earnings } from "@/services/vendorMoneyService";
import { accountEnding, WITHDRAWAL_MINIMUM, withdrawalProblem } from "@/utils/earnings";
import { cedisWire, editCedis, parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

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
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [refused, setRefused] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const problem = withdrawalProblem(amount, earnings.withdrawable);
  const value = parseCedis(amount).amount;
  const { payout } = earnings;

  const send = async () => {
    setTried(true);
    if (problem || value === null) return;
    setSaving(true);
    try {
      await requestWithdrawal(accessToken, value, note);
      haptic.success();
      showToast("Withdrawal requested. ODOS reviews it before paying out.", "success");
      setAmount("");
      setNote("");
      setTried(false);
      onRequested();
      onClose();
    } catch (error) {
      showToast(messageOf(error, "We couldn’t send that request. Try again."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title="Withdraw"
      description={`${formatMoney(earnings.withdrawable)} ready to withdraw`}
      footer={
        <>
          {payout ? (
            <Txt variant="small" color="muted" align="center">
              It goes to {payout.provider ?? "your account"} {accountEnding(payout.accountMasked)} once ODOS approves it.
            </Txt>
          ) : null}
          <Button
            full
            size="lg"
            variant="accent"
            label={problem || value === null ? "Request withdrawal" : `Request ${formatMoney(value)}`}
            loading={saving}
            onPress={() => void send()}
          />
        </>
      }
    >
      <View>
        <TextField
          label="Amount"
          prefix="GH₵"
          hint={`From ${formatMoney(WITHDRAWAL_MINIMUM)}`}
          value={amount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          onChangeText={(raw) => {
            const next = editCedis(amount, raw);
            setAmount(next.value);
            setRefused(next.notice);
          }}
          errorMessage={refused ?? (tried ? (problem ?? undefined) : undefined)}
        />
        <Button size="sm" variant="outline" label="Withdraw all of it" onPress={() => setAmount(cedisWire(earnings.withdrawable))} style={styles.all} />
      </View>
      <TextField label="Note" hint="Optional" value={note} onChangeText={setNote} maxLength={255} containerStyle={styles.flush} />
    </Sheet>
  );
}

const styles = StyleSheet.create({ all: { alignSelf: "flex-start" }, flush: { marginBottom: 0 } });
