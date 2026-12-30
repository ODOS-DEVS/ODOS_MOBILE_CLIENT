import { OfferFields, readOffer, useOfferDraft } from "@/components/negotiation/OfferFields";
import { Button, Sheet } from "@/components/ui";
import React from "react";

/** Another price in answer to theirs. */
export function CounterSheet({
  open,
  onClose,
  title,
  listed,
  quantity,
  isSending,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  listed: number;
  quantity: number;
  isSending: boolean;
  onSend: (offer: { unitPrice: number; quantity: number; message: string | null }) => void;
}) {
  const [draft, setDraft] = useOfferDraft({ quantity });
  const offer = readOffer(draft, listed);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Name your price"
      description={title}
      footer={<Button full size="lg" variant="accent" label="Send my price" loading={isSending} disabled={!offer} onPress={() => offer && onSend(offer)} />}
    >
      <OfferFields draft={draft} onChange={setDraft} listed={listed} showIdeas />
    </Sheet>
  );
}
