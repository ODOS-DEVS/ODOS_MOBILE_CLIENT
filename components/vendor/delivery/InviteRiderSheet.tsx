import { Button, Sheet, TextField, Txt } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { inviteRider } from "@/services/vendorDeliveryService";
import { normalizeGhanaPhone } from "@/utils/phone";
import { riderInviteProblems } from "@/utils/vendorDelivery";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const STEPS = [
  "They download the ODOS Rider app.",
  "They sign up with this exact phone number.",
  "Once they enter the code we text them, they join your riders. ODOS doesn’t need to approve them.",
];

export function InviteRiderSheet({ open, onClose, onInvited }: { open: boolean; onClose: () => void; onInvited: () => void }) {
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const problems = riderInviteProblems({ fullName, phone });
  const shown = tried ? problems : {};

  const send = async () => {
    setTried(true);
    const number = normalizeGhanaPhone(phone);
    if (problems.fullName || problems.phone || !number) return;
    setSaving(true);
    try {
      await inviteRider(accessToken, fullName.trim(), number);
      showToast(`Invite sent to ${fullName.trim()}`, "success");
      setFullName("");
      setPhone("");
      setTried(false);
      onInvited();
      onClose();
    } catch (error) {
      showToast(messageOf(error, "We couldn’t send that invite. Try again."), "error");
      // It may have gone through with the answer lost: then it shows in the list behind.
      onInvited();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title="Invite a rider"
      footer={<Button full size="lg" variant="accent" label="Send invite" loading={saving} onPress={() => void send()} />}
    >
      <View>
        <TextField label="Full name" value={fullName} onChangeText={setFullName} autoCapitalize="words" autoCorrect={false} errorMessage={shown.fullName} />
        <TextField
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="054 123 4567"
          errorMessage={shown.phone}
          helperText="The number they’ll sign up with."
          containerStyle={styles.flush}
        />
      </View>
      <View style={styles.steps}>
        <Txt variant="label" weight="semibold">
          What happens next
        </Txt>
        {STEPS.map((step, index) => (
          <View key={step} style={styles.step}>
            <Txt variant="label" color="muted" tabular>
              {index + 1}.
            </Txt>
            <Txt variant="label" weight="regular" style={styles.words}>
              {step}
            </Txt>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flush: { marginBottom: 0 },
  steps: { gap: 8 },
  step: { flexDirection: "row", gap: 8 },
  words: { flex: 1 },
});
