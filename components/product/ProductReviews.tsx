import { ReviewRow } from "@/components/reviews/ReviewRow";
import { Stars } from "@/components/reviews/Stars";
import { Button, ErrorState, SectionHeader, Skeleton, Txt } from "@/components/ui";
import { useProductReviews } from "@/hooks/useReviews";
import { buildReviewComposerRoute } from "@/utils/reviewNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const SHOWN = 3;

/** The product's rating and its newest few reviews. The rating and count are the product's own, not worked out from these. */
export function ProductReviews({ productId, title, rating, count }: { productId: string; title: string; rating?: number; count: number }) {
  const { reviews, isLoadingProductReviews, productReviewsError, refreshProductReviews } = useProductReviews(productId, SHOWN);
  // The stored count can outlive reviews that were removed or whose writer is blocked: no score without anything to read.
  const nothingToRead = !isLoadingProductReviews && !productReviewsError && reviews.length === 0;
  const total = nothingToRead ? 0 : Math.max(count, reviews.length);
  const seeAll = () => router.push({ pathname: "/(root)/screens/product-reviews/[productId]", params: { productId, title, rating: String(rating ?? ""), count: String(total) } });

  return (
    <View style={styles.section}>
      <SectionHeader title="Reviews" />
      {total > 0 && rating ? (
        <View style={styles.summary}>
          <Txt variant="hero" accessibilityRole="text" tabular>
            {rating.toFixed(1)}
          </Txt>
          <View style={styles.words}>
            <Stars value={rating} size={18} />
            <Txt variant="small" color="muted">
              from {total} {total === 1 ? "review" : "reviews"}
            </Txt>
          </View>
        </View>
      ) : null}
      {isLoadingProductReviews && reviews.length === 0 ? (
        <Skeleton height={72} />
      ) : productReviewsError && reviews.length === 0 ? (
        <ErrorState compact error={productReviewsError} title="We couldn't load the reviews" onRetry={() => void refreshProductReviews()} />
      ) : reviews.length === 0 ? (
        <Txt variant="label" weight="regular" color="muted">
          No reviews yet.
        </Txt>
      ) : (
        <View style={styles.list}>
          {reviews.map((review) => (
            <ReviewRow key={review.id} review={review} onBlockChange={() => void refreshProductReviews()} />
          ))}
        </View>
      )}
      <View style={styles.actions}>
        {total > SHOWN ? <Button label={`See all ${total} reviews`} variant="outline" size="sm" onPress={seeAll} /> : null}
        <Button
          label="Write a review"
          variant={total > SHOWN ? "ghost" : "outline"}
          size="sm"
          accessibilityHint="For people who bought this and received it"
          onPress={() => router.push(buildReviewComposerRoute({ productId }))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 16 },
  list: { gap: 28, marginVertical: 6 },
  summary: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { gap: 3 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
