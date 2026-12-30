import { ReviewRow } from "@/components/reviews/ReviewRow";
import { Stars } from "@/components/reviews/Stars";
import { Button, EmptyState, ErrorState, RowSkeleton, ScreenHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useProductReviews } from "@/hooks/useReviews";
import { useResponsive } from "@/styles/responsive";
import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PAGE = 40;
/** The most the server gives in one answer. */
const MOST = 200;

/** Everyone's reviews of one product. */
export default function ProductReviewsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { productId, title, rating, count } = useLocalSearchParams<{ productId: string; title?: string; rating?: string; count?: string }>();
  const score = Number(rating) || 0;
  const [limit, setLimit] = useState(PAGE);
  const { reviews, isLoadingProductReviews, productReviewsError, refreshProductReviews } = useProductReviews(productId, limit);
  // The count is stored with the product, so it can outlive reviews that were removed or whose writer is blocked.
  const nothingToRead = !isLoadingProductReviews && !productReviewsError && reviews.length === 0;
  const first = isLoadingProductReviews && reviews.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={title ?? "Reviews"} />
      <FlatList
        data={reviews}
        keyExtractor={(review) => review.id}
        renderItem={({ item }) => <ReviewRow review={item} onBlockChange={() => void refreshProductReviews()} />}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 90 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshProductReviews()} tintColor={colors.muted} />}
        ListHeaderComponent={
          score > 0 && !nothingToRead ? (
            <View style={styles.score}>
              <Txt variant="hero" tabular style={styles.big}>
                {score.toFixed(1)}
              </Txt>
              <View style={styles.words}>
                <Stars value={score} size={20} />
                <Txt variant="label" color="muted">
                  from {count} {count === "1" ? "review" : "reviews"}
                </Txt>
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          first ? (
            <View accessibilityLabel="Loading reviews" style={styles.loading}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : productReviewsError ? (
            <ErrorState error={productReviewsError} title="We couldn't load the reviews" onRetry={() => void refreshProductReviews()} retrying={isLoadingProductReviews} />
          ) : (
            <EmptyState icon="star" title="No reviews yet" message="Reviews come from people who bought this and received it." />
          )
        }
        ListFooterComponent={
          reviews.length >= limit && limit < MOST ? (
            <Button
              label="Show more reviews"
              variant="outline"
              loading={isLoadingProductReviews}
              onPress={() => setLimit((now) => Math.min(MOST, now + PAGE))}
            />
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: 32, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  score: { flexDirection: "row", alignItems: "center", gap: 16 },
  big: { fontSize: 64, lineHeight: 70 },
  words: { gap: 6 },
  loading: { gap: 14, paddingTop: 12 },
});
