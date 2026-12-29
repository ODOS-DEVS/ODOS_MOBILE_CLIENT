import { ReviewRow } from "@/components/reviews/ReviewRow";
import { Button, EmptyState, ErrorState, RowSkeleton, ScreenHeader } from "@/components/ui";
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
  const { productId, title } = useLocalSearchParams<{ productId: string; title?: string }>();
  const [limit, setLimit] = useState(PAGE);
  const { reviews, isLoadingProductReviews, productReviewsError, refreshProductReviews } = useProductReviews(productId, limit);
  const first = isLoadingProductReviews && reviews.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Reviews" subtitle={title} />
      <FlatList
        data={reviews}
        keyExtractor={(review) => review.id}
        renderItem={({ item, index }) => <ReviewRow review={item} divider={index > 0} onBlockChange={() => void refreshProductReviews()} />}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 90 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshProductReviews()} tintColor={colors.muted} />}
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
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center" },
  loading: { gap: 14, paddingTop: 12 },
});
