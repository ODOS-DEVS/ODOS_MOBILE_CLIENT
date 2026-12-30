import { FilePicks } from "@/components/services/FilePicks";
import { Button, Chip, formatMoney, haptic, Notice, Sheet, TextField, Txt } from "@/components/ui";
import { addDisputeEvidence, raiseDispute } from "@/services/serviceMarketplaceService";
import type { BookingDispute } from "@/types/service";
import { DISPUTE_OUTCOMES, DISPUTE_REASONS, MAX_ACCOUNT, MAX_EVIDENCE, MIN_ACCOUNT } from "@/utils/bookingDisputes";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Tells ODOS what went wrong, which stops the payment until someone has looked. */
export function DisputeSheet({
  open,
  onClose,
  accessToken,
  bookingId,
  amountHeld,
  onRaised,
}: {
  open: boolean;
  onClose: () => void;
  accessToken: string;
  bookingId: string;
  amountHeld: number;
  /** `filesMissing` when the case is open but the photos didn't go with it. */
  onRaised: (dispute: BookingDispute, filesMissing: boolean) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [account, setAccount] = useState("");
  const [outcome, setOutcome] = useState<string | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const words = account.trim().length;

  const send = async () => {
    setAsked(true);
    if (!reason || words < MIN_ACCOUNT) return haptic.error();
    setProblem(null);
    setBusy(true);
    try {
      const dispute = await raiseDispute(accessToken, bookingId, { reasonCode: reason, description: account, desiredOutcome: outcome });
      let evidence = dispute.evidence;
      let missing = false;
      if (files.length) {
        try {
          evidence = await addDisputeEvidence(accessToken, bookingId, files);
        } catch {
          missing = true;
        }
      }
      haptic.success();
      onRaised({ ...dispute, evidence }, missing);
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn’t send that. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const missing = !asked ? null : !reason ? "Choose what the problem is." : words < MIN_ACCOUNT ? "Tell us what happened, in a sentence or two." : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="What went wrong?"
      footer={
        <>
          {/* This form is longer than the sheet, so what stops it is said where the button is. */}
          <Notice tone="danger" message={missing ?? problem ?? ""} />
          <Button full size="lg" variant="accent" label="Send to ODOS" loading={busy} onPress={() => void send()} />
        </>
      }
    >
      <Txt color="muted">
        {amountHeld > 0
          ? `ODOS is still holding ${formatMoney(amountHeld)}. Raising this stops it being released while our team reviews it with you and the provider.`
          : "Our team will review this booking with you and the provider."}
      </Txt>
      <View style={styles.part}>
        <Txt variant="label">What is the problem?</Txt>
        <View style={styles.chips}>
          {DISPUTE_REASONS.map((option) => (
            <Chip key={option.value} label={option.label} selected={reason === option.value} onPress={() => setReason(option.value)} />
          ))}
        </View>
      </View>
      <TextField
        label="Tell us what happened"
        value={account}
        onChangeText={setAccount}
        multiline
        numberOfLines={5}
        maxLength={MAX_ACCOUNT}
        placeholder="What was agreed, what was actually done, and when. The more specific you are, the faster this is settled."
        helperText={words < MIN_ACCOUNT ? `At least ${MIN_ACCOUNT} characters` : undefined}
        errorMessage={asked && words < MIN_ACCOUNT ? `Say a little more, at least ${MIN_ACCOUNT} characters.` : undefined}
        containerStyle={styles.field}
      />
      <View style={styles.part}>
        <Txt variant="label">What would you like done?</Txt>
        <View style={styles.chips}>
          {DISPUTE_OUTCOMES.map((option) => (
            <Chip key={option.value} label={option.label} selected={outcome === option.value} onPress={() => setOutcome(outcome === option.value ? null : option.value)} />
          ))}
        </View>
      </View>
      <View style={styles.part}>
        <View>
          <Txt variant="label">Photos or documents</Txt>
          <Txt variant="small" color="muted">
            For most disputes a photograph settles it faster than anything written.
          </Txt>
        </View>
        <FilePicks files={files} onChange={setFiles} limit={MAX_EVIDENCE} documents />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  part: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  field: { marginBottom: 0 },
});
