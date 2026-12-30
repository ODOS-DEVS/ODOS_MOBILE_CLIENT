import AddToCartBtn from "@/components/buttons/AddToCartBtn";
import AddToWishList from "@/components/buttons/AddToWishList";
import { Badge } from "@/components/ui/Badge";
import { discountPercent, formatPrice } from "@/components/ui/formatMoney";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Price } from "@/components/ui/Money";
import { Press } from "@/components/ui/Press";
import { Rating } from "@/components/ui/Rating";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useStoreMark } from "@/hooks/useStoreMark";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export type TileProduct = {
  id: string;
  image?: any;
  imageKey?: string;
  title: string;
  category?: string;
  price?: number;
  oldPrice?: number;
  /** The server's own words for the reduction, used when there is no old price to work from. */
  discount?: string;
  rating?: number;
  reviews?: number | string;
  /** Gives the shop's name and its verified mark. */
  storeId?: string;
  /** Used when the shop's id is not known. */
  storeName?: string;
  soldOut?: boolean;
  stock?: number;
  createdAt?: string;
  placementTags?: string[];
  imageUrl?: string;
  colorOptions?: string[];
  sizeOptions?: string[];
};

const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;

export const isSoldOut = ({ soldOut, stock }: Pick<TileProduct, "soldOut" | "stock">) => soldOut ?? stock === 0;

function isNew({ createdAt, placementTags }: Pick<TileProduct, "createdAt" | "placementTags">) {
  if (placementTags?.some((tag) => tag === "new" || tag === "new-arrival" || tag === "new-arrivals")) return true;
  const made = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(made) && Date.now() - made < NEW_FOR_MS;
}

export function reductionLabel({ price, oldPrice, discount }: Pick<TileProduct, "price" | "oldPrice" | "discount">) {
  if (typeof price === "number" && typeof oldPrice === "number") {
    const off = discountPercent(price, oldPrice);
    return off > 0 ? `−${off}%` : null;
  }
  return discount?.trim() || null;
}

export function reviewCount(reviews: TileProduct["reviews"]) {
  const count = Number(reviews);
  return Number.isFinite(count) && count > 0 ? count : undefined;
}

/** A product as it is read out: what is on its card, the name first. */
export function productWords(product: TileProduct, seller?: string) {
  const { title, price, oldPrice, rating } = product;
  const reduced = typeof price === "number" && typeof oldPrice === "number" && discountPercent(price, oldPrice) > 0;
  return [
    title,
    isSoldOut(product) ? "sold out" : null,
    typeof price === "number" ? formatPrice(price) : null,
    reduced ? `was ${formatPrice(oldPrice)}` : null,
    seller,
    typeof rating === "number" && rating > 0 ? `rated ${rating.toFixed(1)}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export type ProductTileProps = {
  product: TileProduct;
  width: number;
  onPress: () => void;
  /** Replaces the heart, as the wishlist does with its own remove button. */
  corner?: React.ReactNode;
  /** On the photo's lower left, such as a countdown. */
  onPhoto?: React.ReactNode;
  /** Under the price. */
  footer?: React.ReactNode;
  /** On a shop's own page, where every product is its own. */
  hideSeller?: boolean;
  /** Nothing can be bought here now, such as from a shop on vacation. */
  viewOnly?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Who sells it, with the mark only for a shop ODOS has checked. */
export function SoldBy({ storeId, name, style }: { storeId?: string; name?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const store = useStoreMark(storeId);
  const shown = store?.name ?? name;
  if (!shown) return null;
  return (
    <View style={[styles.seller, style]}>
      <Txt variant="caption" color="muted" numberOfLines={1} style={styles.shrink}>
        {shown}
      </Txt>
      {store?.verified ? <Icon name="badge-check" size={14} color={colors.muted} /> : null}
    </View>
  );
}

/**
 * One product in a grid or a row: its photo, the price, its name, then who sells it.
 * The price comes straight under the photo, so a row of prices always lines up.
 */
export const ProductTile = React.memo(function ProductTile({ product, width, onPress, corner, onPhoto, footer, hideSeller = false, viewOnly = false, style }: ProductTileProps) {
  const { price, oldPrice, rating, title } = product;
  const off = reductionLabel(product);
  const count = reviewCount(product.reviews);
  const rated = typeof rating === "number" && rating > 0;
  const soldOut = isSoldOut(product);
  const store = useStoreMark(product.storeId);

  return (
    <View style={[{ width }, style]}>
      <Press onPress={onPress} sink={0.98} accessibilityLabel={productWords(product, hideSeller ? undefined : (store?.name ?? product.storeName))} accessibilityHint="Opens the product">
        <Media source={product.image} name={title} width={width} style={styles.photo} />
        {typeof price === "number" ? <Price value={price} compareAt={oldPrice} style={styles.price} /> : null}
        <Txt variant="small" numberOfLines={2} style={styles.name}>
          {title}
        </Txt>
        {hideSeller ? null : <SoldBy storeId={product.storeId} name={product.storeName ?? product.category} style={styles.meta} />}
        {rated ? <Rating value={rating} count={count} style={styles.meta} /> : null}
        {footer}
      </Press>

      {/* Beside the pressable, not inside it: a button within a button is one target to a screen reader. */}
      <View pointerEvents="box-none" style={[styles.over, { height: width }]}>
        <View pointerEvents="none" style={styles.badges}>
          {soldOut ? (
            <Badge label="Sold out" tone="danger" />
          ) : off ? (
            <Badge label={off} tone="accent" />
          ) : isNew(product) ? (
            <Badge label="New" />
          ) : null}
        </View>
        <View style={styles.corner}>{corner ?? <AddToWishList product={product} size={16} buttonSize={32} />}</View>
        {onPhoto ? (
          <View pointerEvents="none" style={styles.onPhoto}>
            {onPhoto}
          </View>
        ) : null}
        {soldOut || viewOnly ? null : (
          <View style={styles.bag}>
            <AddToCartBtn item={{ ...product, price: price ?? 0 }} iconVariant="overlay" buttonSize={34} />
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  photo: { aspectRatio: 1, borderRadius: radius.lg, borderCurve: "continuous" },
  name: { marginTop: 1 },
  price: { marginTop: 8 },
  meta: { marginTop: 3 },
  seller: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  over: { position: "absolute", top: 0, left: 0, right: 0 },
  badges: { position: "absolute", top: 6, left: 6, right: 42 },
  corner: { position: "absolute", top: 8, right: 8 },
  bag: { position: "absolute", bottom: 8, right: 8 },
  onPhoto: { position: "absolute", bottom: 8, left: 8, right: 52, flexDirection: "row" },
});
