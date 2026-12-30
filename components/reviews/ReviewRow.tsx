import { Stars } from "@/components/reviews/Stars";
import { SafetyMenu } from "@/components/safety";
import { Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ProductReview } from "@/hooks/useReviews";
import { onShortDay } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One shopper's words, and the shop's answer under them. */
export function ReviewRow({ review, onBlockChange }: { review: ProductReview; onBlockChange?: () => void }) {
  const { colors } = useTheme();
  const face = clothFor(review.author);
  return (
    <View style={styles.row}>
      <View style={styles.head}>
        <View importantForAccessibility="no-hide-descendants" style={[styles.face, { backgroundColor: face.fill }]}>
          <Txt variant="subheading" maxFontSizeMultiplier={1} style={{ color: face.ink }}>
            {review.author.trim().charAt(0).toUpperCase()}
          </Txt>
        </View>
        <View style={styles.who}>
          <Txt variant="label" weight="bold" numberOfLines={1}>
            {review.author}
          </Txt>
          <View style={styles.rated}>
            <Stars value={review.rating} />
            <Txt variant="small" color="muted">
              {onShortDay(review.createdAt)}
            </Txt>
          </View>
        </View>
        {review.isMine ? null : (
          <SafetyMenu target="review" targetId={review.id} name={review.author} knownAs="reviewer" onBlockChange={onBlockChange} />
        )}
      </View>
      <Txt selectable>{review.comment}</Txt>
      {review.vendorReply ? (
        <View style={[styles.reply, { backgroundColor: colors.surfaceMuted }]}>
          <Txt variant="small" weight="bold">
            The shop answered
          </Txt>
          <Txt variant="label" weight="regular">
            {review.vendorReply}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  face: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  who: { flex: 1, minWidth: 0, gap: 3 },
  rated: { flexDirection: "row", alignItems: "center", gap: 8 },
  reply: { marginLeft: 24, borderRadius: radius.lg, borderTopLeftRadius: 6, borderCurve: "continuous", padding: 14, gap: 2 },
});
