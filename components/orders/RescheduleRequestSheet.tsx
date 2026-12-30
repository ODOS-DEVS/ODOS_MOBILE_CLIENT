import { Button, Sheet, TextField } from "@/components/ui";
import type { PackageView } from "@/utils/orderView";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList } from "./ChoiceList";

/** Asks the shop to bring a package at another time. `packages` are the ones it can be asked about. */
export default function RescheduleRequestSheet({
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
  onSubmit: (request: { note: string; packageId?: string }) => void;
}) {
  const [note, setNote] = useState("");
  const [asked, setAsked] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const about = packages.find((p) => p.id === chosen)?.id ?? packages[0]?.id;
  const send = () => {
    setAsked(true);
    if (note.trim()) onSubmit({ note: note.trim(), packageId: about });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Reschedule"
      description="The shop gets your note and will be in touch about a new time."
      footer={
        <Button full label="Request reschedule" loading={busy} onPress={send} />
      }
    >
      <View style={styles.body}>
        {packages.length > 1 && about ? (
          <ChoiceList
            label="Which package?"
            options={packages.map((p) => ({ value: p.id, label: p.storeName }))}
            value={about}
            onChange={setChosen}
          />
        ) : null}
        <TextField
          label="When would suit you better?"
          value={note}
          onChangeText={setNote}
          errorMessage={asked && !note.trim() ? "Say when suits you." : undefined}
          multiline
          maxLength={280}
          placeholder="Tomorrow morning, or after 5pm"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { gap: 20 } });
