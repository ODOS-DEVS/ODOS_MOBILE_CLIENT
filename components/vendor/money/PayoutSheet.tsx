import { Button, ErrorState, Segmented, Sheet, TextField } from "@/components/ui";
import { SelectField } from "@/components/vendor/SelectField";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { listPayoutInstitutions, savePayoutDetails, type Earnings, type PayoutMethod } from "@/services/vendorMoneyService";
import { accountEnding } from "@/utils/earnings";
import { normalizeGhanaPhone } from "@/utils/phone";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Where the shop's money is sent. The number is typed again each time: only its last digits come back. */
export function PayoutSheet({
  earnings,
  open,
  onClose,
  onSaved,
}: {
  earnings: Earnings;
  open: boolean;
  onClose: () => void;
  onSaved: (earnings: Earnings) => void;
}) {
  const { payout } = earnings;
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [method, setMethod] = useState<PayoutMethod>(payout?.method ?? "mobile_money");
  const [provider, setProvider] = useState("");
  const [name, setName] = useState(payout?.name ?? "");
  const [number, setNumber] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const list = useSellerQuery(open ? `payout-institutions:${method}` : null, (token) => listPayoutInstitutions(token, method));
  const options = list.isStale ? [] : (list.data ?? []).map((item) => ({ value: item.name, label: item.name }));
  // What was saved before stays chosen until something else is.
  const chosen = provider || (payout?.method === method ? (options.find((item) => item.label === payout.provider)?.value ?? "") : "");
  const momo = method === "mobile_money";

  const problems = {
    provider: chosen ? undefined : momo ? "Choose the mobile money network." : "Choose the bank.",
    name: name.trim().length < 2 ? "Enter the name on the account." : undefined,
    number: momo
      ? /^0[25]/.test(normalizeGhanaPhone(number) ?? "") ? undefined : "Enter the full number, such as 024 123 4567."
      : /^\d{6,20}$/.test(number.replace(/[\s-]/g, "")) ? undefined : "Enter the full account number.",
  };
  const shown = tried ? problems : { provider: undefined, name: undefined, number: undefined };

  const save = async () => {
    setTried(true);
    if (problems.provider || problems.name || problems.number) return;
    setSaving(true);
    try {
      onSaved(await savePayoutDetails(accessToken, { method, name, number: momo ? (normalizeGhanaPhone(number) ?? number) : number.replace(/[\s-]/g, ""), provider: chosen }));
      showToast("Payout details saved", "success");
      setNumber("");
      setTried(false);
      onClose();
    } catch (error) {
      showToast(messageOf(error, "We couldn’t save those details. Try again."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title="Payout details"
      description="Supported banks and mobile money only."
      footer={<Button full size="lg" variant="accent" label="Save payout details" loading={saving} onPress={() => void save()} />}
    >
      <Segmented
        value={method}
        onChange={(next) => {
          setMethod(next);
          setProvider("");
          setNumber("");
          setTried(false);
        }}
        options={[
          { value: "mobile_money", label: "Mobile money" },
          { value: "bank_transfer", label: "Bank" },
        ]}
      />
      <View>
        {list.error && options.length === 0 ? (
          <ErrorState compact error={list.error} title="We couldn’t load the list" onRetry={() => void list.refresh()} />
        ) : (
          <SelectField
            label={momo ? "Network" : "Bank"}
            value={chosen}
            placeholder={options.length === 0 ? "Loading…" : "Choose one"}
            options={options}
            onChange={setProvider}
            errorMessage={shown.provider}
            loading={options.length === 0}
          />
        )}
        <TextField
          label="Account name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="name"
          errorMessage={shown.name}
          helperText="Exactly as it is on the account."
        />
        <TextField
          label={momo ? "Mobile money number" : "Account number"}
          value={number}
          onChangeText={setNumber}
          keyboardType={momo ? "phone-pad" : "number-pad"}
          autoComplete="off"
          placeholder={momo ? "024 123 4567" : undefined}
          errorMessage={shown.number}
          helperText={payout ? `Now set to the one ${accountEnding(payout.accountMasked)}. Type the full number to save.` : undefined}
          containerStyle={styles.flush}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ flush: { marginBottom: 0 } });
