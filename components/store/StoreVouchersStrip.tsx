import { Shelf } from "@/components/home/HomeSection";
import { Button, formatPrice, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSaveOffer } from "@/hooks/useSaveOffer";
import { useVouchers, type StoreVoucherOffer } from "@/hooks/useVouchers";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

const termsOf = (offer: StoreVoucherOffer) => {
  const terms = [
    offer.minSubtotal > 0 ? `Spend ${formatPrice(offer.minSubtotal)} or more` : null,
    offer.chosenProductsOnly ? "chosen products" : null,
    offer.maxDiscount ? `up to ${formatPrice(offer.maxDiscount)} off` : null,
  ].filter((term) => term !== null);
  const line = terms.join(", ");
  return line ? line.charAt(0).toUpperCase() + line.slice(1) : offer.title;
};

/** The shop's own codes as slim tickets. A shop without any shows nothing here. */
export default function StoreVouchersStrip({ storeId, inset }: { storeId: string; inset: number }) {
  const { colors } = useTheme();
  const { fetchStoreVouchers } = useVouchers();
  const { busyId, isSaved, save, use } = useSaveOffer({ stay: true });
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
    <View style={styles.strip}>
      <Shelf inset={inset} gap={10}>
        {offers.map((offer) => {
          const saved = isSaved(offer);
          const canSave = offer.availability === "claim" || offer.availability === "auto";
          return (
            <View key={offer.id} style={[styles.ticket, { backgroundColor: colors.accentSoft }]}>
              <View style={styles.words}>
                <Txt variant="label" weight="bold" color="accentInk" numberOfLines={1}>
                  {offer.rewardText}
                </Txt>
                <Txt variant="caption" numberOfLines={3}>
                  {termsOf(offer)}
                </Txt>
              </View>
              {saved || canSave ? (
                <View style={[styles.cut, { borderLeftColor: colors.accent }]}>
                  <Button
                    label={saved ? "Use" : "Save"}
                    size="sm"
                    variant="ghost"
                    loading={busyId === offer.id}
                    accessibilityLabel={`${saved ? "Use" : "Save"} ${offer.title}`}
                    onPress={() => (saved ? use(offer) : void save(offer))}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
      </Shelf>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { marginBottom: 20 },
  ticket: { flexDirection: "row", alignItems: "center", borderRadius: radius.md, borderCurve: "continuous", minHeight: 56 },
  words: { maxWidth: 190, paddingLeft: 14, paddingRight: 12, paddingVertical: 8, gap: 1 },
  cut: { alignSelf: "stretch", justifyContent: "center", borderLeftWidth: 1, borderStyle: "dashed", paddingHorizontal: 2 },
});
