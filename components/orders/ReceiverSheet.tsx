import { Button, Sheet, TextField } from "@/components/ui";
import type { Order } from "@/types/order";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type Props = { open: boolean; order: Order; busy: boolean; onClose: () => void; onSave: (name: string | null) => void };

/** Names someone else who will take the delivery, or takes it back. */
export function ReceiverSheet({ open, onClose, ...rest }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Who will receive it?" description="The rider sees this name. Send them your code: they need it at the door.">
      {open ? <ReceiverForm {...rest} /> : null}
    </Sheet>
  );
}

function ReceiverForm({ order, busy, onSave }: Omit<Props, "open" | "onClose">) {
  const [name, setName] = useState(order.receiver_name ?? "");
  return (
    <View style={styles.body}>
      <TextField label="Their name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="off" autoFocus maxLength={120} returnKeyType="done" />
      <Button full size="lg" variant="accent" label="Save" loading={busy} disabled={!name.trim()} onPress={() => onSave(name.trim())} />
      {order.receiver_name ? <Button full variant="ghost" label="I'll receive it myself" disabled={busy} onPress={() => onSave(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ body: { gap: 18 } });
