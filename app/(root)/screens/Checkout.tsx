import { CheckoutPayment } from "@/components/checkout/CheckoutPayment";
import { CheckoutPlace, MOST_NOTES } from "@/components/checkout/CheckoutPlace";
import { CheckoutProblemSheet } from "@/components/checkout/CheckoutProblemSheet";
import { CheckoutSpeed } from "@/components/checkout/CheckoutSpeed";
import { CheckoutVoucherField } from "@/components/checkout/CheckoutVoucherField";
import { LineRow } from "@/components/checkout/LineRow";
import { PinSheet } from "@/components/checkout/PinSheet";
import { useCheckoutLines } from "@/components/checkout/useCheckoutLines";
import { useCheckoutVoucher } from "@/components/checkout/useCheckoutVoucher";
import { useDeliverTo } from "@/components/checkout/useDeliverTo";
import { usePlaceOrder, type Refusal } from "@/components/checkout/usePlaceOrder";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { Figures } from "@/components/orders/Figures";
import { SignInState } from "@/components/orders/SignInState";
import {
  BottomBar,
  Button,
  confirm,
  EmptyState,
  formatMoney,
  haptic,
  Icon,
  Media,
  Notice,
  Press,
  QuantityStepper,
  ScreenHeader,
  Sheet,
  Skeleton,
  Txt,
} from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { useStore } from "@/hooks/useCommerce";
import { refreshShownQueries } from "@/hooks/useCachedQuery";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import { useDeliveryStore } from "@/stores/deliveryStore";
import { useResponsive } from "@/styles/responsive";
import { cartCount, cartSubtotal, lineProblem, maxQuantity, roundMoney, toOrderItems, type CartLine, type CartLineInput } from "@/utils/cartLines";
import { payWays } from "@/utils/checkoutPayment";
import { describeCheckoutProblem, type CheckoutProblem } from "@/utils/checkoutProblem";
import { resolveActiveDeliveryMethod } from "@/utils/delivery";
import { streetToSend, tidyLandmark } from "@/utils/addressWords";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { paymentUnavailableReason, preselectPaymentMethod } from "@/utils/paymentChoice";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { StyleSheet, View, type ScrollViewInstance } from "react-native";

/** Up to this many are simply listed; more become a row of photos that opens. */
const FEW = 2;
const PHOTOS = 4;

type Params = {
  mode?: string;
  id?: string;
  title?: string;
  price?: string;
  category?: string;
  imageKey?: string;
  imageUrl?: string;
  selectedColor?: string;
  selectedSize?: string;
  quantity?: string;
};

function useBuyNow(params: Params): CartLineInput | null {
  const { mode, id, title, price, category, imageKey, imageUrl, selectedColor, selectedSize, quantity } = params;
  return useMemo(
    () =>
      mode === "cart" || !id
        ? null
        : {
            id,
            title: title ?? "Product",
            price: Number(price) || 0,
            category,
            imageKey,
            imageUrl,
            selectedColor: selectedColor || null,
            selectedSize: selectedSize || null,
            quantity: Number(quantity) || 1,
          },
    [category, id, imageKey, imageUrl, mode, price, quantity, selectedColor, selectedSize, title],
  );
}

export default function CheckoutScreen() {
  const { user, isHydrating } = useAuth();
  if (isHydrating) return <CheckoutFrame />;
  if (!user) {
    return (
      <CheckoutFrame>
        <SignInState icon="lock" title="Log in to check out" message="Your cart stays on this phone and will be waiting for you." />
      </CheckoutFrame>
    );
  }
  return <CheckoutForm />;
}

function CheckoutFrame({ children }: { children?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Checkout" />
      {children ?? (
        <View accessibilityLabel="Loading checkout" style={styles.loading}>
          <Skeleton width="45%" height={22} />
          <Skeleton height={76} />
          <Skeleton width="45%" height={22} style={styles.next} />
          <Skeleton height={58} />
          <Skeleton height={58} />
        </View>
      )}
    </View>
  );
}

function CheckoutForm() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { showErrorToast } = useToast();
  const scroll = useRef<ScrollViewInstance>(null);

  const buyNow = useBuyNow(useLocalSearchParams<Params>());
  const basket = useCheckoutLines(buyNow);
  const { lines, isReady } = basket;
  const deliverTo = useDeliverTo();
  const { addresses, paymentMethods, customerWallet, isLoadingProfileData, profileDataError, refreshProfileData, checkoutPaymentId, setCheckoutPaymentId } = useProfile();
  const { selectedMethodId, setSelectedMethodId } = useDeliveryStore();
  const { place, isPlacing } = usePlaceOrder();
  // The note saved with the address, until something else is written for this order.
  const [ownNotes, setNotes] = useState<string | null>(null);
  const notes = ownNotes ?? deliverTo.to.deliveryInstructions?.slice(0, MOST_NOTES) ?? "";
  const [isPinning, setIsPinning] = useState(false);
  const [isListing, setIsListing] = useState(false);
  const [refusal, setRefusal] = useState<{ problem: CheckoutProblem; unsure: boolean } | null>(null);
  // Backing out half way would leave someone unsure whether they had paid.
  useBlockBackNavigation(isPlacing);

  const region = matchGhanaRegion(deliverTo.to.region);
  const delivery = useDeliveryQuote({
    lines,
    region,
    city: deliverTo.to.city.trim() || null,
    method: selectedMethodId,
    pin: deliverTo.pin,
    enabled: isReady && !isLoadingProfileData,
  });
  const quote = delivery.quote;
  const method = quote ? resolveActiveDeliveryMethod(quote.options, selectedMethodId) : selectedMethodId;
  const chosenSpeed = quote?.options.find((option) => option.id === method && option.available);
  const mustChoose = delivery.isCurrent && !chosenSpeed;
  const collecting = method === "collect";
  // Delivery is priced by distance, so until the door is on the map there is no price to pay.
  const needsPin = Boolean(quote?.needsPin) && !collecting;
  const shipping = delivery.isCurrent && chosenSpeed && !needsPin ? chosenSpeed.amount : null;
  // Collecting is only offered when everything comes from one shop.
  const { store: shop } = useStore({ storeId: collecting ? (lines[0]?.storeId ?? undefined) : undefined });

  const subtotal = cartSubtotal(lines);
  const voucher = useCheckoutVoucher(lines, shipping, isReady);
  const total = roundMoney(Math.max(0, subtotal + (shipping ?? 0) - voucher.discount));
  const priced = shipping !== null && voucher.isSettled;

  const walletBalance = customerWallet?.available_balance ?? 0;
  const context = { total, walletBalance, walletReady: customerWallet !== null && priced };
  const ways = payWays(paymentMethods, customerWallet ? formatMoney(walletBalance) : null).map((way) => ({
    ...way,
    problem: priced ? paymentUnavailableReason(way, context, formatMoney) : null,
  }));
  const paying = ways.find((way) => way.id === checkoutPaymentId) ?? preselectPaymentMethod(ways, context);
  const fromWallet = paying?.kind === "wallet";

  const blocked = lines.find((line) => lineProblem(line) || line.toChoose);
  // Without this, an empty address form looks as if the saved ones were lost.
  const detailsMissing = profileDataError !== null && (addresses.length === 0 || customerWallet === null);

  if (isReady && lines.length === 0) {
    return (
      <CheckoutFrame>
        <EmptyState
          icon="shopping-bag"
          title="Nothing to check out"
          message="Add something to your cart first."
          action={{ label: "Browse products", onPress: () => router.replace("/(root)/(tabs)") }}
        />
      </CheckoutFrame>
    );
  }
  if (!isReady || isLoadingProfileData) return <CheckoutFrame />;

  const review = () => {
    if (buyNow) scroll.current?.scrollToEnd({ animated: true });
    else router.navigate("/(root)/(tabs)/cart");
  };

  const refuse = ({ message, offline }: Refusal) => {
    haptic.error();
    const about = lines.map((line) => ({ key: line.key, productId: line.id, name: line.title, quantity: line.quantity }));
    setRefusal({
      problem: offline ? { message } : describeCheckoutProblem(message, about),
      unsure: offline && fromWallet,
    });
    // The refusal is usually news about price or stock, so show the new figures behind it.
    if (offline) return;
    void basket.refresh();
    void refreshShownQueries((url) => url.includes("/catalog/stores"));
    delivery.retry();
    voucher.refresh();
  };

  const pay = async () => {
    if (!priced || shipping === null || !paying || paying.problem) return;
    const goesTo = collecting ? (matchGhanaRegion(shop?.region ?? "") ?? region ?? "Greater Accra") : region;
    if (!(collecting ? deliverTo.canCollect : deliverTo.canDeliver) || !goesTo) {
      deliverTo.revealErrors();
      scroll.current?.scrollTo({ y: 0, animated: true });
      showErrorToast(collecting ? "Tell us who will collect it." : "Finish the address first.");
      return;
    }
    if (
      fromWallet &&
      !(await confirm({
        title: `Pay ${formatMoney(total)} from your wallet?`,
        message: `You'll have ${formatMoney(walletBalance - total)} left.`,
        confirmLabel: "Pay now",
      }))
    ) {
      return;
    }
    const { to, pin } = deliverTo;
    if (!collecting) void deliverTo.keepForNextTime().then((kept) => {
      if (!kept) showErrorToast("We couldn't save that address. You can add it from your account.");
    });
    const refused = await place({
      source: buyNow ? "buy_now" : "cart",
      items: toOrderItems(lines),
      subtotal_amount: subtotal,
      shipping_amount: shipping,
      delivery_method: method,
      ...(quote?.byDistance ? { delivery_pricing: "distance" as const } : null),
      discount_amount: voucher.discount,
      total_amount: total,
      voucher_code: voucher.code,
      address_full_name: to.fullName.trim(),
      address_phone: to.phone.trim(),
      // An order that is collected carries the shop's own address.
      address_street: collecting ? shop?.address?.trim() || "Collect from the shop" : streetToSend(to),
      address_city: collecting ? shop?.city?.trim() || goesTo : to.city.trim(),
      address_region: goesTo,
      ...(collecting
        ? null
        : {
            address_landmark: tidyLandmark(to.landmark ?? "") || null,
            address_house_number: to.houseNumber?.trim() || null,
            address_area: to.area?.trim() || null,
            address_gps_code: to.gpsCode?.trim() || null,
          }),
      address_latitude: collecting ? null : (pin?.latitude ?? null),
      address_longitude: collecting ? null : (pin?.longitude ?? null),
      delivery_instructions: (!collecting && notes.trim()) || null,
      payment_type: paying.kind,
      payment_label: paying.label,
      payment_network: paying.saved?.network ?? null,
      payment_phone: paying.saved?.phone ?? null,
      payment_last4: paying.saved?.cardLast4 ?? null,
    });
    if (refused) refuse(refused);
  };

  const saving = lines.reduce((sum, line) => sum + (line.price - (line.negotiatedUnitPrice ?? line.price)) * line.quantity, 0);

  const lineRow = (line: CartLine) => {
    const problem = lineProblem(line);
    return (
      <LineRow key={line.key} line={line}>
        {problem || line.toChoose ? (
          <Txt variant="small" color="warning">
            {problem ?? line.toChoose}
          </Txt>
        ) : null}
        {buyNow ? (
          <QuantityStepper
            size="sm"
            label={`Quantity of ${line.title}`}
            value={line.quantity}
            max={maxQuantity(line)}
            onChange={(next) => basket.setQuantity(line.key, next)}
            style={styles.stepper}
          />
        ) : null}
      </LineRow>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Checkout" />
      <KeyboardAwareScrollView
        ref={scroll}
        pointerEvents={isPlacing ? "none" : "auto"}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}
      >
        {detailsMissing ? (
          <Notice
            tone="warning"
            title="We couldn't load your saved details"
            message="Your addresses and ways to pay are safe. Check your connection and try again."
            action={
              <Button
                label="Try again"
                size="sm"
                variant="outline"
                onPress={() => {
                  void refreshProfileData();
                  void basket.refresh();
                  delivery.retry();
                }}
                style={styles.inline}
              />
            }
          />
        ) : basket.failed ? (
          <Notice
            tone="warning"
            title="We couldn't check the latest prices"
            message="ODOS checks them again before you pay, so you won't be charged a price you haven't seen."
            action={<Button label="Try again" size="sm" variant="outline" onPress={() => void basket.refresh()} style={styles.inline} />}
          />
        ) : null}

        <CheckoutPlace state={deliverTo} collecting={collecting} notes={notes} onNotes={setNotes} onMark={() => setIsPinning(true)} />
        <CheckoutSpeed state={delivery} method={method} onChange={setSelectedMethodId} onMark={() => setIsPinning(true)} />
        <CheckoutPayment ways={ways} chosen={ways.find((way) => way.id === paying?.id)} onChoose={setCheckoutPaymentId} />

        <View style={styles.block}>
          <Txt variant="heading">{`${cartCount(lines)} ${cartCount(lines) === 1 ? "item" : "items"}`}</Txt>
          {buyNow || lines.length <= FEW || blocked ? (
            <View style={styles.lines}>{lines.map(lineRow)}</View>
          ) : (
            <Press sink={0.98} onPress={() => setIsListing(true)} accessibilityLabel="See everything in this order" style={styles.photos}>
              {lines.slice(0, PHOTOS).map((line) => (
                <Media key={line.key} source={line.image} name={line.title} width={56} style={styles.photo} />
              ))}
              {lines.length > PHOTOS ? (
                <View style={[styles.photo, styles.more, { backgroundColor: colors.surfaceMuted }]}>
                  <Txt variant="label">+{lines.length - PHOTOS}</Txt>
                </View>
              ) : null}
            </Press>
          )}
          <CheckoutVoucherField voucher={voucher} />
          <Figures
            rows={[
              { label: "Items", value: formatMoney(subtotal) },
              voucher.discount > 0 && { label: "Discount", value: `−${formatMoney(voucher.discount)}`, tone: "success" },
              {
                label: collecting ? "Collecting it yourself" : "Delivery",
                value: shipping !== null ? (shipping > 0 ? formatMoney(shipping) : "Free") : needsPin ? "After you mark your place" : delivery.failed ? "No price yet" : mustChoose ? "Not available" : "Calculating…",
              },
            ]}
          />
          {saving > 0 ? (
            <Txt variant="small" color="success">
              Your agreed price saves you {formatMoney(saving)}.
            </Txt>
          ) : null}
        </View>
      </KeyboardAwareScrollView>

      <BottomBar
        note={
          <View style={styles.secure}>
            <Icon name={blocked || paying?.problem ? "circle-alert" : "lock"} size={13} color={blocked || paying?.problem ? colors.warning : colors.muted} />
            <Txt variant="caption" color={blocked || paying?.problem ? "warning" : "muted"} style={styles.shrink} accessibilityLiveRegion="polite">
              {blocked
                ? `${blocked.title}: ${(lineProblem(blocked) ?? blocked.toChoose ?? "").toLowerCase()}`
                : paying?.problem
                  ? "Your wallet is short for this order"
                  : delivery.failed
                    ? "You can pay once delivery has a price"
                    : mustChoose && !needsPin
                      ? "Choose a delivery option to go on"
                      : fromWallet
                        ? "Paid from your ODOS wallet"
                        : "You pay on a secure page"}
            </Txt>
          </View>
        }
      >
        {/* A long total pushes the button to the next line: it is never cut. */}
        <View style={styles.pay}>
          <View style={styles.total}>
            <Txt variant="small" color="muted">
              {shipping === null ? "Before delivery" : "Total"}
            </Txt>
            <Txt variant="heading" weight="extrabold" accessibilityRole="text" tabular>
              {formatMoney(total)}
            </Txt>
          </View>
          {blocked && !buyNow ? (
            <Button label="Review cart" onPress={review} style={styles.go} />
          ) : needsPin && delivery.isCurrent ? (
            <Button label="Mark my place" icon="map-pin" variant="accent" onPress={() => setIsPinning(true)} style={styles.go} />
          ) : (
            <Button
              label="Pay now"
              accessibilityLabel={isPlacing ? (fromWallet ? "Placing order" : "Starting payment") : priced ? `Pay ${formatMoney(total)}` : undefined}
              variant="accent"
              loading={isPlacing || (!priced && !delivery.failed && !mustChoose)}
              disabled={!priced || !paying || Boolean(paying.problem) || Boolean(blocked)}
              onPress={() => void pay()}
              style={styles.go}
            />
          )}
        </View>
      </BottomBar>

      <PinSheet open={isPinning} onClose={() => setIsPinning(false)} pin={deliverTo.pin} to={deliverTo.to} onPin={deliverTo.setPin} />
      <Sheet open={isListing} onClose={() => setIsListing(false)} title="In this order">
        <View style={styles.lines}>{lines.map(lineRow)}</View>
      </Sheet>
      <CheckoutProblemSheet
        problem={refusal?.problem ?? null}
        unsure={refusal?.unsure}
        onClose={() => setRefusal(null)}
        onQuantity={basket.setQuantity}
        onRemove={basket.remove}
        onRemoveVoucher={voucher.remove}
        reviewLabel={refusal?.unsure ? "See my orders" : refusal?.problem.updated ? "See the new total" : buyNow ? "Back to my order" : "Review cart"}
        onReview={() => {
          if (refusal?.unsure) router.replace("/(root)/screens/profileScreens/orders");
          else if (refusal?.problem.updated) scroll.current?.scrollToEnd({ animated: true });
          else review();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  content: { gap: 26, paddingTop: 8, paddingBottom: 24, width: "100%", maxWidth: 720, alignSelf: "center" },
  next: { marginTop: 14 },
  inline: { alignSelf: "flex-start", marginTop: 8 },
  block: { gap: 14 },
  lines: { gap: 14 },
  photos: { flexDirection: "row", gap: 8 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  more: { alignItems: "center", justifyContent: "center" },
  stepper: { marginTop: 6 },
  secure: { flexDirection: "row", alignItems: "center", gap: 5 },
  shrink: { flexShrink: 1 },
  pay: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  total: { flexGrow: 1, maxWidth: "100%" },
  go: { flexGrow: 1, minWidth: 140, paddingHorizontal: 10 },
});
