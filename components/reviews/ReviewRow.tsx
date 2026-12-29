import { Stars } from "@/components/reviews/Stars";
import { SafetyMenu } from "@/components/safety";
import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ProductReview } from "@/hooks/useReviews";
import { onShortDay } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One shopper's review, and the shop's answer to it. */
export function ReviewRow({ review, divider = true, onBlockChange }: { review: ProductReview; divider?: boolean; onBlockChange?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, divider ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
      <View style={styles.head}>
        <View style={styles.who}>
          <Txt variant="label" weight="semibold" numberOfLines={1}>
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
      <Txt variant="label" weight="regular" selectable>
        {review.comment}
      </Txt>
      {review.vendorReply ? (
        <View style={[styles.reply, { borderLeftColor: colors.line }]}>
          <Txt variant="small" weight="semibold">
            Reply from the vendor
          </Txt>
          <Txt variant="small" color="muted">
            {review.vendorReply}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 16, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  who: { flex: 1, minWidth: 0, gap: 3 },
  rated: { flexDirection: "row", alignItems: "center", gap: 8 },
  reply: { borderLeftWidth: 2, paddingLeft: 12, gap: 2, marginTop: 4 },
});
