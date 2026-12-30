import { PayLogo } from "@/components/payment/PayLogo";
import PhoneVerificationField from "@/components/profile/PhoneVerificationField";
import { Button, haptic, Notice, Press, Segmented, Sheet, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useProfile, type MomoNetwork } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { formatCardExpiryInput, isCardExpiryValid } from "@/utils/cardPayment";
import { formatPhoneInput, normalizeGhanaPhone } from "@/utils/phone";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const NETWORKS: { id: MomoNetwork; label: string }[] = [
  { id: "MTN", label: "MTN MoMo" },
  { id: "Telecel", label: "Telecel Cash" },
  { id: "AT", label: "AT Money" },
];

/** Notes a way to pay for next time. A card's number is never asked for. */
export function AddMethodSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: (id: string) => void }) {
  const { colors } = useTheme();
  const { showSuccessToast, showInfoToast } = useToast();
  const { paymentMethods, addPayment } = useProfile();
  const [kind, setKind] = useState<"momo" | "card">("momo");
  const [network, setNetwork] = useState(NETWORKS[0]);
  const [phone, setPhone] = useState("");
  const [cardName, setCardName] = useState("");
  const [last4, setLast4] = useState("");
  const [expiry, setExpiry] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const verification = usePhoneVerification(phone, { linkToProfile: false });

  const number = normalizeGhanaPhone(phone);
  const known = kind === "momo" && number !== null && paymentMethods.some((held) => held.type === "momo" && normalizeGhanaPhone(held.phone ?? "") === number);
  const expiryProblem = expiry.length === 5 && !isCardExpiryValid(expiry) ? "That card has expired" : undefined;
  const ready = kind === "momo" ? Boolean(number) && !known && verification.isVerified : last4.length === 4 && !expiryProblem && (expiry === "" || expiry.length === 5);

  const phoneProblem = known
    ? "This mobile money number is already added"
    : !asked || verification.isVerified
      ? undefined
      : number
        ? "Verify this number first, with the code we text you."
        : "Enter your mobile money number.";

  const save = async () => {
    setAsked(true);
    if (!ready) return haptic.error();
    setProblem(null);
    setIsSaving(true);
    try {
      const isDefault = paymentMethods.length === 0;
      const id = await addPayment(
        kind === "momo"
          ? { type: "momo", label: network.label, network: network.id, phone: phone.trim(), isDefault }
          : { type: "card", label: cardName.trim() || "Bank card", cardName: cardName.trim() || "Card", cardLast4: last4, expiry: expiry || undefined, isDefault },
      );
      haptic.success();
      showSuccessToast("Payment method added");
      setAsked(false);
      setPhone("");
      setCardName("");
      setLast4("");
      setExpiry("");
      if (id) onSaved?.(id);
      onClose();
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn't save that payment method. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add a way to pay"
      footer={<Button full size="lg" variant="accent" label="Save" loading={isSaving} onPress={() => void save()} />}
    >
      <Segmented
        value={kind}
        onChange={(next) => {
          setKind(next);
          setAsked(false);
        }}
        options={[
          { value: "momo", label: "Mobile money" },
          { value: "card", label: "Bank card" },
        ]}
      />
      {kind === "momo" ? (
        <View style={styles.fields}>
          <View accessibilityRole="radiogroup" accessibilityLabel="Mobile money network" style={styles.networks}>
            {NETWORKS.map((entry) => {
              const on = entry.id === network.id;
              return (
                <Press
                  key={entry.id}
                  accessibilityRole="radio"
                  accessibilityLabel={entry.label}
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    haptic.tap();
                    setNetwork(entry);
                  }}
                  style={[styles.network, { borderColor: on ? colors.foreground : colors.line }]}
                >
                  <PayLogo kind="momo" network={entry.id} />
                  <Txt variant="small" weight={on ? "semibold" : "regular"} align="center">
                    {entry.label}
                  </Txt>
                </Press>
              );
            })}
          </View>
          <PhoneVerificationField
            label="Phone number"
            value={phone}
            onChangeText={(next) => setPhone(formatPhoneInput(next))}
            fieldError={phoneProblem}
            verification={verification}
            onSendCode={async () => {
              const sent = await verification.handleSendCode();
              if (sent.success) showInfoToast("We sent a verification code");
              return sent.success;
            }}
            onVerify={async (code) => {
              await verification.handleVerify(code);
            }}
          />
        </View>
      ) : (
        <View style={styles.fields}>
          <TextField label="Card type" hint="Optional" value={cardName} onChangeText={setCardName} placeholder="Visa, Mastercard…" maxLength={40} containerStyle={styles.field} />
          <View style={styles.pair}>
            <TextField
              label="Last 4 digits"
              value={last4}
              onChangeText={(next) => setLast4(next.replace(/\D/g, "").slice(0, 4))}
              placeholder="8451"
              errorMessage={asked && last4.length < 4 ? "Enter all four" : undefined}
              keyboardType="number-pad"
              containerStyle={styles.half}
            />
            <TextField
              label="Expiry"
              value={expiry}
              onChangeText={(next) => setExpiry(formatCardExpiryInput(next))}
              errorMessage={expiryProblem ?? (asked && expiry && expiry.length < 5 ? "Use MM/YY" : undefined)}
              placeholder="MM/YY"
              keyboardType="number-pad"
              containerStyle={styles.half}
            />
          </View>
          <Txt variant="small" color="muted">
            This only saves a reference to the card. You&apos;ll enter the full details on the secure payment page when you check out.
          </Txt>
        </View>
      )}
      {problem ? <Notice tone="danger" message={problem} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 14 },
  networks: { flexDirection: "row", gap: 8 },
  network: { flex: 1, minHeight: 72, borderWidth: 1, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", gap: 6, padding: 8 },
  field: { marginBottom: 0 },
  pair: { flexDirection: "row", gap: 12 },
  half: { flex: 1, marginBottom: 0 },
});
