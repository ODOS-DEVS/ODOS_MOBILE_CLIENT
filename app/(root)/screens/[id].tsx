import { useDotFlight } from "@/components/brand/DotFlight";
import { FlashSaleCountdown } from "@/components/deals/FlashSaleCountdown";
import ProductImageGalleryModal from "@/components/media/ProductImageGalleryModal";
import MakeOfferSheet, { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import { BuyBar } from "@/components/product/BuyBar";
import { PriceAlert } from "@/components/product/PriceAlert";
import { ProductGrid } from "@/components/home/ProductForms";
import ProductGallery, { galleryHeight, ProductThumbs } from "@/components/product/ProductGallery";
import { PAGE_TABS, PHOTO_HEADER, type PageTab } from "@/components/catalog/PhotoHeader";
import { ProductHeader } from "@/components/product/ProductHeader";
import { ProductOfferCard } from "@/components/product/ProductOfferCard";
import { ColourOptions, SizeOptions } from "@/components/product/ProductOptions";
import { ProductRail } from "@/components/product/ProductRail";
import { ProductReviews } from "@/components/product/ProductReviews";
import { ProductPromises, ProductSeller } from "@/components/product/ProductSeller";
import { ProductDescription, ProductSpecs } from "@/components/product/ProductWords";
import { useBottomChrome } from "@/components/product/useBottomChrome";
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
  Press,
  Price,
  QuantityStepper,
  Rating,
  ScreenHeader,
  SectionHeader,
  Skeleton,
  Txt,
} from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { sellable, useCatalogProduct, useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useWhenOver } from "@/hooks/useCountdown";
import { useStore } from "@/hooks/useCommerce";
import { useDeliveryPriceFrom } from "@/hooks/useDeliveryQuote";
import { useForYouRecommendations, useSimilarProducts } from "@/hooks/useRecommendations";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { BEHAVIOR_EVENT_TYPES, trackBehaviorEvent } from "@/services/behaviorTracking";
import { useResponsive } from "@/styles/responsive";
import { allInCart, maxQuantity, MAX_LINE_QUANTITY, roundMoney, type CartLineInput } from "@/utils/cartLines";
import { getSecondsRemaining } from "@/utils/countdown";
import { pinOf } from "@/utils/delivery";
import { CachedFetchError } from "@/utils/fetchCache";
import { resolveApiMediaUrl, resolveImageSource } from "@/utils/media";
import { productImages } from "@/utils/productImages";
import { shareProduct } from "@/utils/shareCatalog";
import { cleanOptions, initialOption, missingChoice } from "@/utils/variantChoice";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewInstance, type ViewInstance } from "react-native";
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
const PARTS: PageTab[] = [
  { key: "overview", label: "Overview" },
  { key: "details", label: "Details" },
  { key: "reviews", label: "Reviews" },
  { key: "similar", label: "Similar" },
];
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
  const { product, isLoading, failure, isUnavailable, refresh } = useCatalogProduct({ productId: id, fallback });
  useWhenOver(product.flashSaleEndsAt, () => void refresh());

  if (isUnavailable) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader />
        <EmptyState
          icon="package"
          title="This product is no longer available"
          message="It sold out or the seller took it down. There may be others like it."
          action={
            givenTitle
              ? { label: "Find others like it", icon: "search", onPress: () => router.replace({ pathname: "/(root)/screens/search", params: { q: givenTitle } }) }
              : { label: "Keep shopping", onPress: () => router.replace("/(root)/(tabs)") }
          }
          secondary={givenTitle ? { label: "Keep shopping", onPress: () => router.replace("/(root)/(tabs)") } : undefined}
        />
      </View>
    );
  }
  // Only the server's answer carries a stock count, so without one nothing here can be sold.
  if (!isLoading && product.stock === undefined) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title={product.title || undefined} />
        <ErrorState title="We couldn’t load this product" error={failure} onRetry={onRetry} />
      </View>
    );
  }
  if (isLoading && !product.title) return <ProductLoading />;
  return <ProductBody product={product} isLoading={isLoading} />;
}

function ProductLoading() {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  return (
    <View accessibilityLabel="Loading product" style={[styles.screen, { backgroundColor: colors.background }]}>
      <Skeleton width={width} height={galleryHeight(width, height)} />
      <View style={[styles.panel, styles.loading, { backgroundColor: colors.background }]}>
        <Skeleton width="45%" height={28} />
        <Skeleton width="85%" height={20} />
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
  const fromShop = useCatalogProducts({ storeId: product.storeId, limit: 10, enabled: Boolean(product.storeId) });
  const forYou = useForYouRecommendations({ limit: 12 });

  const { throwToCart } = useDotFlight();
  const addRef = useRef<ViewInstance>(null);
  const addedAt = useRef(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const optionsAt = useRef(0);
  /** How far down each part of the page starts. */
  const partsAt = useRef<Record<string, number>>({ overview: 0 });
  const [part, setPart] = useState<string | null>(null);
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
  const saleLeft = product.flashSaleUnitsRemaining;
  const sizes = cleanOptions(product.sizeOptions);
  const colours = cleanOptions(product.colorOptions);
  const size = pickedSize ?? initialOption(sizes);
  const color = pickedColor ?? initialOption(colours);
  const missing = isLoading ? null : missingChoice({ sizes, colors: colours }, size, color);

  const images = useMemo(() => productImages(product), [product]);
  const arranged = useProductOffer(product.id, size, color, Boolean(product.isNegotiable));
  // A sale can go below the price the seller agreed. Then the sale price is what ODOS charges.
  const agreed = arranged.agreed && arranged.agreed.unitPrice < price ? arranged.agreed : null;
  const offer = { ...arranged, agreed };
  const deliveryFrom = useDeliveryPriceFrom(product.storeId ?? undefined, pinOf(selectedAddress));
  const photoHeight = galleryHeight(width, height);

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
    stock: product.stock === undefined ? null : agreed ? stock : sellable(product),
    negotiatedUnitPrice: agreed?.unitPrice ?? null,
    agreedQuantity: agreed?.quantity ?? null,
  };
  const each = agreed ? undefined : product.flashSaleMaxPerUser;
  const most = Math.min(maxQuantity(line), each ?? Infinity);
  const fewAtSale = !agreed && saleLeft !== undefined && saleLeft <= LOW_STOCK && saleLeft < stock;
  const atThisPrice = fewAtSale
    ? `Only ${saleLeft} left at this price${each ? `, ${each} per person` : ""}`
    : each
      ? `${each} per person at this price`
      : null;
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
    scroll.current?.scrollTo({ y: Math.max(0, optionsAt.current - insets.top - PHOTO_HEADER - PAGE_TABS - 16), animated: true });
  };

  // The height of what covers the top of the page once it has scrolled.
  const covered = insets.top + PHOTO_HEADER + PAGE_TABS;
  const solidAt = photoHeight - insets.top - PHOTO_HEADER - 24;
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      const passed = PARTS.filter(({ key }) => value + covered + 40 >= (partsAt.current[key] ?? Infinity));
      setPart(value >= solidAt ? (passed[passed.length - 1]?.key ?? "overview") : null);
    });
    return () => scrollY.removeListener(id);
  }, [covered, scrollY, solidAt]);
  const parts = PARTS.filter(({ key }) => key !== "similar" || similar.products.length > 0);
  const goToPart = (key: string) => {
    haptic.tap();
    scroll.current?.scrollTo({ y: Math.max(0, (partsAt.current[key] ?? 0) - covered - 24), animated: true });
  };
  const inPanel = (key: string) => (event: LayoutChangeEvent) => {
    partsAt.current[key] = event.nativeEvent.layout.y + photoHeight;
  };

  const add = () => {
    // How many is chosen above, so a double tap is one add and not two.
    if (Date.now() - addedAt.current < 600) return;
    if (inCart && inCart.quantity >= most) {
      haptic.warning();
      showErrorToast(
        agreed && most === agreed.quantity
          ? `Your agreed price covers ${agreed.quantity}, and they're already in your cart.`
          : each === most
            ? `You can buy ${each} at the sale price, and ${each === 1 ? "it's" : "they're"} already in your cart.`
            : stock <= MAX_LINE_QUANTITY
              ? allInCart(most)
              : `You can buy ${most} of one item at a time.`,
      );
      return;
    }
    addedAt.current = Date.now();
    throwToCart(addRef.current, () => void addItemsToCart([{ ...line, quantity: count }]));
  };

  const buyNow = () => {
    const next: Href = {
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
    };
    if (requireAuth({ title: "Log in to buy now", message: "Log in or create an account to go straight to checkout.", next })) router.push(next);
  };

  const talk = offer.agreed?.negotiationId ?? offer.open?.id;
  const makeOffer = () => {
    if (talk) return openNegotiation(talk);
    if (missing) return showOptions();
    if (requireAuth({ title: "Log in to make an offer", message: "The seller answers you by name, so offers need an account." })) setIsOffering(true);
  };

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  const shopMore = fromShop.products.filter((item) => item.id !== product.id && item.stock !== 0);
  const others = forYou.products.filter((item) => item.id !== product.id && !similar.products.some((near) => near.id === item.id)).slice(0, 8);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ProductHeader
        title={title}
        scrollY={scrollY}
        solidAt={solidAt}
        wishlistProduct={{ ...product, title, reviews: product.reviews }}
        onShare={() => void shareProduct({ id: product.id, title, price, storeName: store?.title }).catch(() => undefined)}
        parts={parts}
        part={part}
        onPart={goToPart}
      />
      <Animated.ScrollView
        ref={scroll}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        contentContainerStyle={styles.content}
      >
        <View>
          <ProductGallery
            images={images}
            title={title}
            activeIndex={Math.min(photo, Math.max(0, images.length - 1))}
            onActiveIndexChange={setPhoto}
            onPressImage={() => setIsGalleryOpen(true)}
            idPrefix={`product-${product.id}`}
            scrollY={scrollY}
          />

          <View style={[wide, styles.panel, { backgroundColor: colors.background }]}>
            <ProductThumbs images={images} activeIndex={photo} onPick={setPhoto} inset={horizontalPadding} />
            <View style={styles.intro}>
              <View style={styles.priceRow}>
                <Price value={price} compareAt={product.oldPrice} size="lg" style={styles.price} />
                {percent > 0 ? <Badge label={`−${percent}%`} tone="accent" style={styles.off} /> : null}
                {onSale ? <FlashSaleCountdown endsAt={product.flashSaleEndsAt} /> : null}
              </View>
              <Txt variant="heading" weight="medium">
                {title}
              </Txt>
              <View style={styles.facts}>
                {product.rating && reviewCount > 0 ? (
                  <Press onPress={() => goToPart("reviews")} accessibilityLabel={`Rated ${product.rating} from ${reviewCount} reviews`} accessibilityHint="Goes to the reviews" hitSlop={13}>
                    <Rating value={product.rating} count={reviewCount} />
                  </Press>
                ) : null}
                {isLoading ? null : (
                  <Txt variant="small" color={soldOut ? "danger" : stock <= LOW_STOCK ? "warning" : "muted"} accessibilityLiveRegion="polite">
                    {soldOut ? "Sold out" : stock <= LOW_STOCK ? `Only ${stock} left` : "In stock"}
                  </Txt>
                )}
                {atThisPrice && !soldOut ? (
                  <Txt variant="small" color="warning">
                    {atThisPrice}
                  </Txt>
                ) : null}
              </View>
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
                    optionsAt.current = event.nativeEvent.layout.y + photoHeight;
                  }}
                >
                  {colours.length > 0 ? (
                    <ColourOptions options={colours} value={color} onChange={setColor} missing={showMissing && !color} />
                  ) : null}
                  {sizes.length > 0 ? <SizeOptions options={sizes} value={size} onChange={setSize} missing={showMissing && !size} /> : null}
                  {soldOut ? null : (
                    <View style={styles.quantity}>
                      <Txt variant="label" weight="bold" style={styles.grow}>
                        Quantity
                      </Txt>
                      {agreed && count >= agreed.quantity ? (
                        <Txt variant="small" color="muted" style={styles.covered}>
                          Your agreed price covers {agreed.quantity}
                        </Txt>
                      ) : null}
                      <QuantityStepper size="sm" value={count} max={most} onChange={setQuantity} />
                    </View>
                  )}
                </View>

                {product.isNegotiable && !soldOut ? <ProductOfferCard offer={offer} note={product.negotiationNote} onMake={makeOffer} /> : null}
                <ProductPromises amount={deliveryFrom} badge={store?.deliveryBadge} place={selectedAddress?.city} paused={onBreak} total={total} />
                <ProductSeller product={product} store={store} />

                <View onLayout={inPanel("details")} style={styles.part}>
                  <SectionHeader title="Details" style={styles.flush} />
                  <ProductDescription text={product.description} />
                  <ProductSpecs specs={cleanOptions(product.specifications)} />
                  <PriceAlert productId={product.id} price={price} />
                </View>
                <View onLayout={inPanel("reviews")}>
                  <ProductReviews productId={product.id} title={title} rating={product.rating} count={reviewCount} />
                </View>
                <ReportLink target="product" targetId={product.id} />
              </>
            )}
          </View>
        </View>

        <ProductRail title={store ? `More from ${store.title}` : "More from this shop"} products={shopMore} isLoading={false} sourceScreen="product_detail_shop" inset={horizontalPadding} />
        <View
          onLayout={(event) => {
            partsAt.current.similar = event.nativeEvent.layout.y;
          }}
        >
          <ProductRail title="Similar products" products={similar.products} isLoading={similar.isLoading} sourceScreen="product_detail_similar" inset={horizontalPadding} />
        </View>
        {others.length ? (
          <View>
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <SectionHeader title="You may also like" />
            </View>
            <ProductGrid products={others} inset={horizontalPadding} width={width} sourceScreen="product_detail_for_you" />
          </View>
        ) : null}
      </Animated.ScrollView>

      <BuyBar
        total={total}
        was={listTotal}
        choice={`${count > 1 ? `${count} × ` : ""}${variant || (count > 1 ? formatMoney(agreed?.unitPrice ?? price) : agreed ? "Your agreed price" : "")}`}
        blocked={blocked}
        onBlocked={showOptions}
        offer={product.isNegotiable && !soldOut && !onBreak ? { label: agreed ? "See your deal" : offer.open ? "See your offer" : "Make an offer", onPress: makeOffer } : null}
        addRef={addRef}
        onAdd={add}
        onBuyNow={buyNow}
        onHeight={setBarHeight}
      />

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
  loading: { paddingHorizontal: 20, gap: 14 },
  content: { paddingBottom: 32, gap: 28 },
  panel: { paddingTop: 14, gap: 22 },
  intro: { gap: 6 },
  priceRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4 },
  price: { flexShrink: 1 },
  options: { gap: 18 },
  quantity: { flexDirection: "row", alignItems: "center", gap: 14 },
  off: { alignSelf: "center" },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  grow: { flexGrow: 1 },
  covered: { flexShrink: 1 },
  part: { gap: 12 },
  flush: { marginBottom: 0 },
});
