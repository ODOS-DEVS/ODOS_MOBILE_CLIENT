import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/components/ui/formatMoney";
import { Icon } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreVoucherOffer } from "@/hooks/useVouchers";
import React from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

function endsOn(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** An offer to save or use: what it takes off, its terms, then its code and button below a cut line. */
export function VoucherTile({
  offer,
  width,
  busy = false,
  copied = false,
  onClaim,
  onUse,
  onCopy,
  style,
}: {
  offer: StoreVoucherOffer;
  width: DimensionValue;
  busy?: boolean;
  copied?: boolean;
  onClaim?: () => void;
  onUse?: () => void;
  onCopy?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const claimable = offer.availability === "claim" || offer.availability === "auto";
  const ends = endsOn(offer.expiresAt);
  const terms = [
    offer.minSubtotal > 0 ? `Spend ${formatPrice(offer.minSubtotal)} or more.` : null,
    offer.chosenProductsOnly ? "On chosen products." : null,
    offer.maxDiscount ? `Up to ${formatPrice(offer.maxDiscount)} off.` : null,
    ends ? `Ends ${ends}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const code = (
    <>
      <Txt variant="small" weight="semibold" numberOfLines={1} style={styles.shrink}>
        {copied ? "Copied" : offer.code}
      </Txt>
      {onCopy ? <Icon name={copied ? "check" : "copy"} size={14} color={colors.muted} /> : null}
    </>
  );

  return (
    <View style={[styles.card, { width, borderColor: colors.line, backgroundColor: colors.surface }, style]}>
      <View style={styles.body}>
        <Txt variant="heading" color="accentInk" numberOfLines={1} adjustsFontSizeToFit>
          {offer.rewardText}
        </Txt>
        <Txt variant="label" numberOfLines={2}>
          {offer.title}
        </Txt>
        {terms ? (
          <Txt variant="small" color="muted">
            {terms}
          </Txt>
        ) : null}
        {offer.description ? (
          <Txt variant="small" color="muted" numberOfLines={2}>
            {offer.description}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.stub, { borderTopColor: colors.line }]}>
        {onCopy ? (
          <Press onPress={onCopy} hitSlop={8} accessibilityLabel={`Copy code ${offer.code}`} style={styles.code}>
            {code}
          </Press>
        ) : (
          <View style={styles.code}>{code}</View>
        )}
        {offer.claimed && onUse ? (
          <Button label="Use" size="sm" accessibilityLabel={`Use ${offer.title}`} onPress={onUse} />
        ) : claimable && onClaim ? (
          <Button label="Save" size="sm" variant="outline" accessibilityLabel={`Save ${offer.title}`} loading={busy} onPress={onClaim} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, justifyContent: "space-between" },
  body: { padding: 14, gap: 3 },
  stub: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 58,
    borderTopWidth: 1,
    borderStyle: "dashed",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  code: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32 },
  shrink: { flexShrink: 1 },
});
