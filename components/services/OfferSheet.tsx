import { DurationField } from "@/components/services/DurationField";
import { Button, haptic, Notice, Sheet, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import type { Party, Quotation } from "@/types/service";
import { parseCedis } from "@/utils/priceInput";
import { problemText } from "@/utils/problemText";
import { durationDraft, durationMinutes } from "@/utils/serviceDuration";
import React, { useState } from "react";

/** A price with the words that say what it covers. */
export function OfferSheet({
  open,
  onClose,
  quotation,
  viewer,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  quotation: Quotation;
  viewer: Party;
  onSend: (offer: { amount: number; message: string; durationMinutes: number | null }) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [length, setLength] = useState(() => durationDraft(quotation.estimatedDurationMinutes));
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const first = viewer === "provider" && quotation.status === "requested";
  const price = parseCedis(amount);
  const minutes = durationMinutes(length);
  const ready = price.amount !== null && price.amount > 0 && !price.problem && minutes !== undefined;

  const send = async () => {
    setAsked(true);
    if (!ready || price.amount === null) return haptic.error();
    setProblem(null);
    setBusy(true);
    try {
      await onSend({ amount: price.amount, message, durationMinutes: viewer === "provider" ? (minutes ?? null) : null });
      haptic.success();
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn’t send that offer. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={first ? "Send a quote" : "Make an offer"}
      footer={<Button full size="lg" variant="accent" label={first ? "Send quote" : "Send offer"} loading={busy} onPress={() => void send()} />}
    >
      {viewer === "provider" ? (
        <Txt color="muted">The full price for the job as they described it. They can accept it or come back with their own.</Txt>
      ) : null}
      <CedisField label={viewer === "provider" ? "Your price" : "Your offer"} value={amount} onChangeText={setAmount} errorMessage={asked && !price.amount ? (price.problem ?? "Enter a price.") : undefined} placeholder="0" containerStyle={{ marginBottom: 0 }} />
      {viewer === "provider" ? <DurationField label="How long will it take?" value={length} onChange={setLength} /> : null}
      <TextField
        label="What it covers"
        hint="Optional"
        value={message}
        onChangeText={setMessage}
        multiline
        numberOfLines={3}
        maxLength={1000}
        placeholder={viewer === "customer" ? "I’ll buy the paint myself." : "Two coats, and I supply the paint."}
        containerStyle={{ marginBottom: 0 }}
      />
      {problem ? <Notice tone="danger" message={problem} /> : null}
    </Sheet>
  );
}
