import { Button, haptic, Sheet, TextField } from "@/components/ui";
import type { PackageView } from "@/utils/orderView";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList } from "./ChoiceList";

const REASONS = [
  { value: "rider_no_show", label: "Rider didn't arrive" },
  { value: "not_available", label: "I wasn't available" },
  { value: "wrong_delivery", label: "Wrong delivery" },
  { value: "order_issue", label: "Something's wrong with the order" },
  { value: "other", label: "Other" },
] as const;
type Reason = (typeof REASONS)[number]["value"];

const EVERY = "all";

/** What went wrong with a delivery, about one shop's package or all of them. */
export default function DeliveryProblemSheet({
  open,
  packages,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  packages: PackageView[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (report: { reason: string; details?: string; packageId?: string }) => void;
}) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [about, setAbout] = useState(EVERY);
  const [details, setDetails] = useState("");
  const [asked, setAsked] = useState(false);

  const send = () => {
    setAsked(true);
    if (!reason) return haptic.error();
    onSubmit({ reason, details: details.trim() || undefined, packageId: about === EVERY ? undefined : about });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Report a problem"
      footer={
        <Button full size="lg" variant="accent" label="Send report" loading={busy} onPress={send} />
      }
    >
      <View style={styles.body}>
        <ChoiceList label="What went wrong?" options={REASONS} value={reason} onChange={setReason} errorMessage={asked && !reason ? "Choose what went wrong." : undefined} />
        {packages.length > 1 ? (
          // Naming the package also limits the hold on the money to that one shop.
          <ChoiceList
            label="Which package?"
            options={[{ value: EVERY, label: "All packages" }, ...packages.map((p) => ({ value: p.id, label: p.storeName }))]}
            value={about}
            onChange={setAbout}
          />
        ) : null}
        <TextField
          label="Anything else we should know?"
          hint="Optional"
          value={details}
          onChangeText={setDetails}
          multiline
          maxLength={500}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { gap: 20 } });
