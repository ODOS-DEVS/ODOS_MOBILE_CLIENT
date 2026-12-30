import { OfferFields, readOffer, useOfferDraft } from "@/components/negotiation/OfferFields";
import { Button, haptic, Notice, Sheet, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { startNegotiation } from "@/services/negotiationService";
import { offerIdeas } from "@/utils/offerMath";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useState } from "react";

export const openNegotiation = (id: string) => router.push({ pathname: "/(root)/screens/negotiations/[id]", params: { id } });

/**
 * A price to put to the seller. Their lowest price is private: it is never
 * hinted at here, and an offer below it still reaches them.
 */
export default function MakeOfferSheet({
  visible,
  onClose,
  productId,
  productTitle,
  listedPrice,
  negotiationNote,
  selectedColor = null,
  selectedSize = null,
  stock,
}: {
  visible: boolean;
  onClose: () => void;
  productId: string;
  productTitle: string;
  listedPrice: number;
  negotiationNote?: string;
  /** As the seller wrote them: the agreed price only holds for this exact choice. */
  selectedColor?: string | null;
  selectedSize?: string | null;
  stock?: number | null;
}) {
  const { accessToken } = useAuth();
  const { showSuccessToast } = useToast();
  const [draft, setDraft] = useOfferDraft();
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const offer = readOffer(draft, listedPrice);
  const variant = [selectedSize && `size ${selectedSize}`, selectedColor?.toLowerCase()].filter(Boolean).join(", ");

  const send = async () => {
    if (!offer) return;
    setProblem(null);
    setIsSending(true);
    try {
      const negotiation = await startNegotiation({ productId, ...offer, selectedColor, selectedSize }, accessToken);
      haptic.success();
      setDraft({ price: "", quantity: 1, message: "" });
      onClose();
      showSuccessToast("Offer sent to the seller");
      openNegotiation(negotiation.id);
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn't send that offer. Check your connection and try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Sheet
      open={visible}
      onClose={onClose}
      title="Make an offer"
      description={variant ? `${productTitle}, ${variant}` : productTitle}
      footer={<Button full variant="accent" label="Send offer" loading={isSending} disabled={!offer} onPress={() => void send()} />}
    >
      {negotiationNote ? <Notice title="The seller says" message={negotiationNote} /> : null}
      <OfferFields draft={draft} onChange={setDraft} listed={listedPrice} stock={stock} ideas={offerIdeas(listedPrice)} />
      {problem ? <Notice tone="danger" message={problem} /> : null}
      <Txt variant="small" color="muted">
        The seller can accept, decline, or send a counter offer.
      </Txt>
    </Sheet>
  );
}
