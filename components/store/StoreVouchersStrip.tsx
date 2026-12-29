import { PageSection } from "@/components/catalog/PageSection";
import { OfferShelf } from "@/components/deals/OfferShelf";
import { useVouchers, type StoreVoucherOffer } from "@/hooks/useVouchers";
import React, { useEffect, useState } from "react";

/** The shop's own codes. A shop without any shows nothing here. */
export default function StoreVouchersStrip({ storeId, inset }: { storeId: string; inset: number }) {
  const { fetchStoreVouchers } = useVouchers();
  const [offers, setOffers] = useState<StoreVoucherOffer[]>([]);
  useEffect(() => {
    let live = true;
    fetchStoreVouchers(storeId)
      .then((items) => {
        if (live) setOffers(items);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [fetchStoreVouchers, storeId]);
  if (!offers.length) return null;
  return (
    <PageSection title="Vouchers" description="Save one and use it at checkout." inset={inset}>
      <OfferShelf offers={offers} inset={inset} />
    </PageSection>
  );
}
