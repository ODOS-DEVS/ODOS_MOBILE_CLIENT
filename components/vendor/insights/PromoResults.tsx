import { formatMoney, Txt } from "@/components/ui";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import type { VendorPromoOverview } from "@/services/vendorService";
import { plural } from "@/utils/sellerFigures";
import React from "react";
import { View } from "react-native";

/** What vouchers and campaigns brought in, and what they cost. */
export function PromoResults({ overview, words, onOpenVouchers }: { overview: VendorPromoOverview; words: string; onOpenVouchers: () => void }) {
  const active = overview.totalRedemptions > 0 || overview.topPerformers.length > 0;
  return (
    <SellerSection title="Vouchers and campaigns" description={`Last ${words}`} actionLabel="Vouchers" onAction={onOpenVouchers}>
      {active ? (
        <View>
          <FigureLine label="Times used" value={String(overview.totalRedemptions)} />
          <FigureLine label="Discounts given" value={formatMoney(overview.totalDiscountGiven)} last={!overview.topPerformers.length} />
          {overview.topPerformers.slice(0, 5).map((entry, index, list) => (
            <FigureLine
              key={entry.entityId}
              label={entry.entityLabel}
              value={`${plural(entry.impressions, "view")}, ${entry.redemptionCount || entry.conversions} used`}
              last={index === list.length - 1}
            />
          ))}
        </View>
      ) : (
        <Txt color="muted">Nothing yet. Views and uses show here once shoppers see your vouchers or campaigns.</Txt>
      )}
    </SellerSection>
  );
}
