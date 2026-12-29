import { VoucherTile } from "@/components/cards/VoucherTile";
import { Shelf } from "@/components/home/HomeSection";
import { useSaveOffer } from "@/hooks/useSaveOffer";
import type { StoreVoucherOffer } from "@/hooks/useVouchers";
import React from "react";

/** Codes to save, side by side. */
export function OfferShelf({ offers, inset }: { offers: StoreVoucherOffer[]; inset: number }) {
  const { busyId, isSaved, save, use } = useSaveOffer();
  return (
    <Shelf inset={inset}>
      {offers.map((offer) => (
        <VoucherTile
          key={offer.id}
          offer={{ ...offer, claimed: isSaved(offer) }}
          width={248}
          busy={busyId === offer.id}
          onClaim={() => void save(offer)}
          onUse={() => use(offer)}
        />
      ))}
    </Shelf>
  );
}
