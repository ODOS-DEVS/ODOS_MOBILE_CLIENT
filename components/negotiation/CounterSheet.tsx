import { OfferFields, readOffer, useOfferDraft } from "@/components/negotiation/OfferFields";
import { Button, Sheet } from "@/components/ui";
import { offerIdeas } from "@/utils/offerMath";
import React from "react";

/** Another price in answer to theirs. */
export function CounterSheet({
  open,
  onClose,
  title,
  listed,
  quantity,
  theirs,
  mine,
  buying,
  isSending,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  listed: number;
  quantity: number;
  /** What the other side has just offered for each one. */
  theirs?: number;
  /** The most this person has offered or asked so far. */
  mine: number;
  buying: boolean;
  isSending: boolean;
  onSend: (offer: { unitPrice: number; quantity: number; message: string | null }) => void;
}) {
  const [draft, setDraft] = useOfferDraft({ quantity });
  // Nobody bids above what the seller has just offered for the same number. For fewer, that offer says nothing.
  const most = buying && theirs && draft.quantity >= quantity ? Math.min(theirs, listed) : listed;
  const ideas = offerIdeas(most).filter((idea) => idea > (buying ? mine : (theirs ?? 0)));
  const offer = readOffer(draft, most);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Counter offer"
      description={title}
      footer={<Button full variant="accent" label="Send offer" loading={isSending} disabled={!offer} onPress={() => offer && onSend(offer)} />}
    >
      <OfferFields draft={draft} onChange={setDraft} listed={most} theirs={theirs} ideas={ideas} />
    </Sheet>
  );
}
