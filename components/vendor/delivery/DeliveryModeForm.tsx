import { Button, Notice, TextField } from "@/components/ui";
import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { saveDeliveryMode, type DeliverySettings } from "@/services/vendorDeliveryService";
import { deliveryModeNote, deliveryModeOptions, fallbackMinutesProblem, minutesLabel } from "@/utils/vendorDelivery";
import React, { useState } from "react";
import { StyleSheet } from "react-native";

/** Who carries the shop's orders: its own riders, ODOS riders, or its own first. */
export function DeliveryModeForm({
  settings,
  riderCount,
  onSaved,
}: {
  settings: DeliverySettings;
  riderCount: number;
  onSaved: (settings: DeliverySettings) => void;
}) {
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [mode, setMode] = useState(settings.mode);
  const [minutes, setMinutes] = useState(String(settings.fallbackMinutes));
  const [saving, setSaving] = useState(false);

  const problem = mode === "hybrid" ? fallbackMinutesProblem(minutes) : null;
  const typed = problem ? settings.fallbackMinutes : Number(minutes);
  const minutesChanged = mode === "hybrid" && minutes.trim() !== String(settings.fallbackMinutes);
  const changed = mode !== settings.mode || minutesChanged;
  const note = deliveryModeNote(mode, riderCount);

  const save = async () => {
    if (problem) return;
    setSaving(true);
    try {
      const saved = await saveDeliveryMode(accessToken, mode, minutesChanged ? typed : undefined);
      onSaved(saved);
      setMinutes(String(saved.fallbackMinutes));
      showToast("Delivery choice saved", "success");
    } catch (error) {
      showToast(messageOf(error, "We couldn’t save that. Try again."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerSection title="Who delivers your orders">
      <ChoiceGroup title="Who delivers your orders" titleHidden>
        {deliveryModeOptions(typed).map((option, index) => {
          const uncovered = option.usesOdos && !settings.odosAvailable;
          return (
            <Choice
              key={option.value}
              first={index === 0}
              label={option.title}
              detail={uncovered ? "ODOS riders don’t cover your area yet." : `${option.pickup} ${option.pay}`}
              picked={mode === option.value}
              // A shop that chose it earlier can still see its choice.
              disabled={saving || (uncovered && settings.mode !== option.value)}
              onPick={() => setMode(option.value)}
            />
          );
        })}
      </ChoiceGroup>
      {mode === "hybrid" ? (
        <TextField
          label="Minutes your riders get first"
          value={minutes}
          onChangeText={setMinutes}
          keyboardType="number-pad"
          maxLength={3}
          errorMessage={problem ?? undefined}
          helperText={problem ? undefined : `After ${minutesLabel(typed)} the order goes to ODOS riders.`}
          containerStyle={styles.flush}
        />
      ) : null}
      {note ? <Notice message={note} /> : null}
      {changed ? (
        <>
          <Notice message="Changes apply to orders you mark ready from now on. Orders already on the way stay as they are." />
          <Button full size="lg" label="Save delivery choice" loading={saving} disabled={Boolean(problem)} onPress={() => void save()} />
        </>
      ) : null}
    </SellerSection>
  );
}

const styles = StyleSheet.create({ flush: { marginBottom: 0 } });
