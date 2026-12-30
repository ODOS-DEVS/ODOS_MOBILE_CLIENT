import { ReviewRow } from "@/components/reviews/ReviewRow";
import { ErrorState, Icon, Media, Press, Rating, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useProductReviews } from "@/hooks/useReviews";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";

const PRODUCTS = 4;
const EACH = 2;
const THUMB = 48;

/** The products buyers have written about most. */
export const reviewedProducts = (products: CatalogProductItem[]) =>
  products.filter((product) => product.rating && Number(product.reviews) > 0).sort((a, b) => Number(b.reviews) - Number(a.reviews));

function Voice({ product }: { product: CatalogProductItem }) {
  const { colors } = useTheme();
  const { reviews, isLoadingProductReviews, productReviewsError, refreshProductReviews } = useProductReviews(product.id, EACH);
  const open = () => openProductDetail({ ...product, title: product.title ?? "" }, { sourceScreen: "store_reviews", storeId: product.storeId });
  if (!isLoadingProductReviews && !productReviewsError && reviews.length === 0) return null;
  return (
    <View style={[styles.card, { borderColor: colors.line }]}>
      <Press onPress={open} accessibilityLabel={product.title} accessibilityHint="Opens the product" style={[styles.product, { borderBottomColor: colors.line }]}>
        <Media source={product.image} name={product.title ?? ""} width={THUMB} style={styles.thumb} />
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={1}>
            {product.title}
          </Txt>
          <Rating value={product.rating ?? 0} count={Number(product.reviews)} />
        </View>
        <Icon name="chevron-right" size={18} color={colors.muted} />
      </Press>
      {reviews.length ? (
        reviews.map((review) => <ReviewRow key={review.id} review={review} onBlockChange={() => void refreshProductReviews()} />)
      ) : productReviewsError ? (
        <ErrorState compact error={productReviewsError} title="We couldn’t load these reviews" onRetry={() => void refreshProductReviews()} />
      ) : (
        <Skeleton height={64} />
      )}
    </View>
  );
}

/** What buyers said, product by product. */
export function StoreReviews({ products }: { products: CatalogProductItem[] }) {
  return (
    <View style={styles.list}>
      <Txt variant="label" weight="regular" color="muted">
        From people who bought from this shop.
      </Txt>
      {products.slice(0, PRODUCTS).map((product) => (
        <Voice key={product.id} product={product} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 14 },
  card: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14, gap: 18 },
  product: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12, borderBottomWidth: 1 },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
});
