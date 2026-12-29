import { FlashSaleCountdown } from "@/components/deals/FlashSaleCountdown";
import ProductImageGalleryModal from "@/components/media/ProductImageGalleryModal";
import MakeOfferSheet from "@/components/negotiation/MakeOfferSheet";
import { BuyBar } from "@/components/product/BuyBar";
import { PriceAlert } from "@/components/product/PriceAlert";
import ProductGallery from "@/components/product/ProductGallery";
import { ProductHeader } from "@/components/product/ProductHeader";
import { ProductOfferCard } from "@/components/product/ProductOfferCard";
import { ColourOptions, SizeOptions } from "@/components/product/ProductOptions";
import { ProductRail } from "@/components/product/ProductRail";
import { ProductReviews } from "@/components/product/ProductReviews";
import { ProductSeller, SellerLine } from "@/components/product/ProductSeller";
import { ProductDescription, ProductSpecs } from "@/components/product/ProductWords";
import { useBottomChrome } from "@/components/product/useBottomChrome";
import { useFlyToCart } from "@/components/product/useFlyToCart";
import { useProductOffer } from "@/components/product/useProductOffer";
import { ReportLink } from "@/components/safety";
import {
  Badge,
  discountPercent,
  EmptyState,
  ErrorState,
  formatMoney,
  haptic,
  Notice,
  Price,
  QuantityStepper,
  Rating,
  Rule,
  ScreenHeader,
  Skeleton,
  Txt,
} from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogProduct, type CatalogProductItem } from "@/hooks/useCatalog";
import { useStore } from "@/hooks/useCommerce";
import { useForYouRecommendations, useSimilarProducts } from "@/hooks/useRecommendations";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { BEHAVIOR_EVENT_TYPES, trackBehaviorEvent } from "@/services/behaviorTracking";
import { useResponsive } from "@/styles/responsive";
import { addLine, maxQuantity, MAX_LINE_QUANTITY, roundMoney, type CartLineInput } from "@/utils/cartLines";
import { getSecondsRemaining } from "@/utils/countdown";
import { CachedFetchError } from "@/utils/fetchCache";
import { resolveApiMediaUrl, resolveImageSource } from "@/utils/media";
import { productImages } from "@/utils/productImages";
import { shareProduct } from "@/utils/shareCatalog";
import { cleanOptions, initialOption, missingChoice } from "@/utils/variantChoice";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Params = {
  id: string;
  title?: string;
  category?: string;
  price?: string;
  oldPrice?: string;
  image?: string;
  imageKey?: string;
  imageUrl?: string;
};

const LOW_STOCK = 5;
const positive = (value?: string) => (Number(value) > 0 ? Number(value) : undefined);

export default function ProductScreen() {
  const { id = "" } = useLocalSearchParams<Params>();
  // A new key asks the server again after a failure, and starts another product from scratch.
  const [attempt, setAttempt] = useState(0);
  return <ProductPage key={`${id}:${attempt}`} onRetry={() => setAttempt((count) => count + 1)} />;
}

function ProductPage({ onRetry }: { onRetry: () => void }) {
  const { colors } = useTheme();
  const params = useLocalSearchParams<Params>();
  const { id = "", title: givenTitle, category, price, oldPrice, image, imageKey, imageUrl } = params;
  // What the card that was tapped already knew, shown until the product itself arrives.
  const fallback = useMemo(
    () => ({
      id,
      title: givenTitle ?? "",
      category,
      price: positive(price),
      oldPrice: positive(oldPrice),
      image: resolveImageSource(imageUrl ?? image, imageKey),
      imageKey,
      imageUrl: resolveApiMediaUrl(imageUrl ?? image),
    }),
    [category, givenTitle, id, image, imageKey, imageUrl, oldPrice, price],
  );
  const { product, isLoading, isUnavailable } = useCatalogProduct({ productId: id, fallback });

  if (isUnavailable) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader />
        <EmptyState
          icon="package"
          title="This product is no longer available"
          message="It sold out or the seller took it down. There may be others like it."
          action={{ label: "Keep shopping", onPress: () => router.replace("/(root)/(tabs)") }}
        />
      </View>
    );
  }
  // Only the server's answer carries a stock count, so without one nothing here can be sold.
  if (!isLoading && product.stock === undefined) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title={product.title || undefined} />
        <ErrorState title="We couldn't load this product" onRetry={onRetry} />
      </View>
    );
  }
  if (isLoading && !product.title) return <ProductLoading />;
  return <ProductBody product={product} isLoading={isLoading} />;
}

function ProductLoading() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityLabel="Loading product" style={[styles.screen, { backgroundColor: colors.background }]}>
      <Skeleton width={width} height={insets.top + Math.min(width, height * 0.5)} />
      <View style={styles.loading}>
        <Skeleton width="80%" height={26} />
        <Skeleton width="40%" height={26} />
        <Skeleton height={90} />
      </View>
    </View>
  );
}

function ProductBody({ product, isLoading }: { product: CatalogProductItem; isLoading: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { horizontalPadding } = useResponsive();
  const { requireAuth } = useRequireAuth();
  const { showErrorToast } = useToast();
  const { addItemsToCart, cart } = useCart();
  const { selectedAddress } = useProfile();
  const { store, problem: storeProblem } = useStore({ storeId: product.storeId });
  const similar = useSimilarProducts({ productId: product.id, limit: 8 });
  const forYou = useForYouRecommendations({ limit: 12 });

  const scroll = useRef<ScrollViewInstance>(null);
  const optionsAt = useRef(0);
  const scrollY = useAnimatedValue(0);
  const [photo, setPhoto] = useState(0);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isOffering, setIsOffering] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [showMissing, setShowMissing] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [pickedSize, setSize] = useState<string | null>(null);
  const [pickedColor, setColor] = useState<string | null>(null);
  useBottomChrome(barHeight);

  const title = product.title ?? "Product";
  const price = product.price ?? 0;
  const stock = product.stock ?? 0;
  const sizes = cleanOptions(product.sizeOptions);
  const colours = cleanOptions(product.colorOptions);
  const size = pickedSize ?? initialOption(sizes);
  const color = pickedColor ?? initialOption(colours);
  const missing = isLoading ? null : missingChoice({ sizes, colors: colours }, size, color);

  const images = useMemo(() => productImages(product), [product]);
  const { root: screenRef, from: addRef, cart: cartRef, bump, fly, overlay } = useFlyToCart(images[0], title);
  const offer = useProductOffer(product.id, size, color, Boolean(product.isNegotiable));
  const agreed = offer.agreed;

  const line: CartLineInput = {
    id: product.id,
    title,
    category: product.category,
    price,
    image: product.image,
    imageKey: product.imageKey,
    imageUrl: product.imageUrl,
    selectedColor: color,
    selectedSize: size,
    storeId: product.storeId ?? null,
    storeName: store?.title ?? null,
    stock: product.stock ?? null,
    negotiatedUnitPrice: agreed?.unitPrice ?? null,
    agreedQuantity: agreed?.quantity ?? null,
  };
  const most = maxQuantity(line);
  const count = Math.min(quantity, most);
  const inCart = cart.find((held) => held.id === product.id && (held.selectedSize ?? null) === size && (held.selectedColor ?? null) === color);

  const soldOut = !isLoading && stock <= 0;
  // Suspended or shut for good: the shop is no longer listed, and the order would be refused.
  const shopGone = !store && storeProblem instanceof CachedFetchError && storeProblem.status === 404;
  const onBreak = Boolean(store?.isOnVacation) || shopGone;
  const onSale = getSecondsRemaining(product.flashSaleEndsAt) > 0;
  const percent = product.oldPrice ? discountPercent(price, product.oldPrice) : 0;
  const reviewCount = Number(product.reviews) || 0;
  const total = roundMoney((agreed?.unitPrice ?? price) * count);
  const listTotal = roundMoney((agreed ? price : (product.oldPrice ?? price)) * count);
  const variant = [color, size].filter(Boolean).join(", ");

  const blocked = isLoading
    ? { label: "Add to cart", fixable: false }
    : soldOut
      ? { label: "Sold out", fixable: false }
      : onBreak
        ? { label: shopGone ? "Not taking orders" : "Shop is taking a break", fixable: false }
        : missing
          ? { label: missing, fixable: true }
          : null;

  const viewed = !isLoading;
  const tracked = useRef(false);
  useEffect(() => {
    if (!viewed || tracked.current) return;
    tracked.current = true;
    trackBehaviorEvent({
      eventType: BEHAVIOR_EVENT_TYPES.PRODUCT_VIEW,
      productId: product.id,
      storeId: product.storeId ?? null,
      category: product.categorySlugs?.[0] ?? product.category ?? null,
      sourceScreen: "product_detail",
      metadata: { price: product.price },
    });
  }, [product, viewed]);

  const showOptions = () => {
    haptic.warning();
    setShowMissing(true);
    scroll.current?.scrollTo({ y: Math.max(0, optionsAt.current - insets.top - 80), animated: true });
  };

  const add = () => {
    if (inCart && inCart.quantity >= most) {
      haptic.warning();
      showErrorToast(
        agreed && most === agreed.quantity
          ? `Your agreed price covers ${agreed.quantity}, and they're already in your cart.`
          : stock <= MAX_LINE_QUANTITY
            ? `You already have all ${most} in your cart.`
            : `You can buy ${most} of one item at a time.`,
      );
      return;
    }
    void fly(() => void addItemsToCart([{ ...line, quantity: count }]));
  };

  const buyNow = () => {
    if (!requireAuth({ title: "Log in to buy now", message: "Log in or create an account to go straight to checkout." })) return;
    router.push({
      pathname: "/(root)/screens/Checkout",
      params: {
        id: product.id,
        title,
        price: String(price),
        category: product.category ?? "",
        imageKey: product.imageKey ?? "",
        imageUrl: product.imageUrl ?? "",
        selectedColor: color ?? "",
        selectedSize: size ?? "",
        quantity: String(count),
      },
    });
  };

  const makeOffer = () => {
    if (missing) return showOptions();
    if (requireAuth({ title: "Log in to make an offer", message: "The seller answers you by name, so offers need an account." })) setIsOffering(true);
  };

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  const others = forYou.products.filter((item) => item.id !== product.id && !similar.products.some((near) => near.id === item.id)).slice(0, 8);

  return (
    <View ref={screenRef} collapsable={false} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ProductHeader
        title={title}
        scrollY={scrollY}
        solidAt={Math.min(width, height * 0.5) - 40}
        wishlistProduct={{ ...product, title, reviews: product.reviews }}
        onShare={() => void shareProduct({ id: product.id, title, price, storeName: store?.title }).catch(() => undefined)}
        cartRef={cartRef}
        cartScale={bump}
      />
      <Animated.ScrollView
        ref={scroll}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        contentContainerStyle={styles.content}
      >
        <ProductGallery
          images={images}
          title={title}
          activeIndex={Math.min(photo, Math.max(0, images.length - 1))}
          onActiveIndexChange={setPhoto}
          onPressImage={() => setIsGalleryOpen(true)}
          idPrefix={`product-${product.id}`}
          horizontalPadding={horizontalPadding}
          topInset={insets.top}
        />

        <View style={[wide, styles.main]}>
          <View style={styles.intro}>
            {store ? <SellerLine store={store} /> : null}
            <Txt variant="title" accessibilityRole="header">
              {title}
            </Txt>
            {product.rating && reviewCount > 0 ? <Rating value={product.rating} count={reviewCount} /> : null}
            <Price value={price} compareAt={product.oldPrice} size="lg" />
            {percent > 0 || onSale || product.isNegotiable ? (
              <View style={styles.badges}>
                {percent > 0 ? <Badge label={`Save ${percent}%`} tone="accent" /> : null}
                {onSale ? <Badge label="Flash sale" tone="warning" icon="zap" /> : null}
                {product.isNegotiable ? <Badge label="Price negotiable" icon="handshake" /> : null}
              </View>
            ) : null}
            {onSale ? <FlashSaleCountdown endsAt={product.flashSaleEndsAt} /> : null}
          </View>

          {onBreak ? (
            <Notice
              tone="warning"
              title={shopGone ? "This shop isn't on ODOS right now" : "This shop is taking a break"}
              message={store?.vacationMessage?.trim() || "It isn't taking orders right now. You can still save this for later."}
            />
          ) : null}

          {isLoading ? (
            <View style={styles.intro}>
              <Skeleton height={48} />
              <Skeleton height={90} />
            </View>
          ) : (
            <>
              <View
                style={styles.options}
                onLayout={(event) => {
                  // Reported against the padded block, which starts right under the photos.
                  optionsAt.current = event.nativeEvent.layout.y + Math.min(width, height * 0.5) + insets.top;
                }}
              >
                {colours.length > 0 ? (
                  <ColourOptions options={colours} value={color} onChange={setColor} missing={showMissing && !color} />
                ) : null}
                {sizes.length > 0 ? <SizeOptions options={sizes} value={size} onChange={setSize} missing={showMissing && !size} /> : null}
                <View style={styles.quantity}>
                  <QuantityStepper value={count} max={most} disabled={soldOut} onChange={setQuantity} />
                  <Txt
                    variant="label"
                    weight={soldOut || stock <= LOW_STOCK ? "medium" : "regular"}
                    color={soldOut ? "danger" : stock <= LOW_STOCK ? "warning" : "muted"}
                    accessibilityLiveRegion="polite"
                    style={styles.stock}
                  >
                    {soldOut
                      ? "Currently sold out"
                      : stock <= LOW_STOCK
                        ? `Only ${stock} left in stock`
                        : agreed && count >= agreed.quantity
                          ? `Your agreed price covers ${agreed.quantity}`
                          : "In stock"}
                  </Txt>
                </View>
              </View>

              {product.isNegotiable && !soldOut ? <ProductOfferCard offer={offer} note={product.negotiationNote} onMake={makeOffer} /> : null}

              <ProductDescription text={product.description} />
              <ProductSpecs specs={cleanOptions(product.specifications)} />
              <PriceAlert productId={product.id} price={price} />
              <Rule />
              <ProductSeller
                product={product}
                store={store}
                line={soldOut || onBreak || missing ? null : addLine([], { ...line, quantity: count })[0]}
                address={selectedAddress}
              />
              <Rule />
              <ProductReviews productId={product.id} title={title} rating={product.rating} count={reviewCount} />
              <ReportLink target="product" targetId={product.id} />
            </>
          )}
        </View>

        <ProductRail title="Similar products" products={similar.products} isLoading={similar.isLoading} sourceScreen="product_detail_similar" inset={horizontalPadding} />
        <ProductRail title="Picked for you" products={others} isLoading={false} sourceScreen="product_detail_for_you" inset={horizontalPadding} />
      </Animated.ScrollView>

      <BuyBar
        total={total}
        was={listTotal}
        choice={`${count > 1 ? `${count} × ` : ""}${variant || (count > 1 ? formatMoney(agreed?.unitPrice ?? price) : agreed ? "Your agreed price" : "")}`}
        blocked={blocked}
        onBlocked={showOptions}
        addRef={addRef}
        onAdd={add}
        onBuyNow={buyNow}
        onHeight={setBarHeight}
      />
      {overlay}

      <ProductImageGalleryModal
        visible={isGalleryOpen && images.length > 0}
        images={images}
        activeIndex={photo}
        title={title}
        onClose={() => setIsGalleryOpen(false)}
        onIndexChange={setPhoto}
      />
      <MakeOfferSheet
        visible={isOffering}
        onClose={() => setIsOffering(false)}
        productId={product.id}
        productTitle={title}
        listedPrice={price}
        negotiationNote={product.negotiationNote}
        selectedColor={color}
        selectedSize={size}
        stock={product.stock}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 14 },
  content: { paddingBottom: 32, gap: 32 },
  main: { gap: 24, paddingTop: 0 },
  intro: { gap: 10 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  options: { gap: 20 },
  quantity: { flexDirection: "row", alignItems: "center", gap: 14 },
  stock: { flex: 1 },
});
