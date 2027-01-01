import { AgreementBar, AgreementCard } from "@/components/negotiation/AgreementCard";
import { CounterSheet } from "@/components/negotiation/CounterSheet";
import { OfferHistory } from "@/components/negotiation/OfferHistory";
import { SignInState } from "@/components/orders/SignInState";
import {
  BottomBar,
  Button,
  confirm,
  ErrorState,
  formatMoney,
  formatPrice,
  haptic,
  Icon,
  IconButton,
  Media,
  Press,
  ScreenHeader,
  Skeleton,
  Txt,
} from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import {
  acceptNegotiationOffer,
  counterNegotiationOffer,
  getNegotiation,
  rejectNegotiationOffer,
  withdrawNegotiationOffer,
  type Negotiation,
  type NegotiationActor,
} from "@/services/negotiationService";
import { useResponsive } from "@/styles/responsive";
import { problemText } from "@/utils/problemText";
import { openProductDetail } from "@/utils/productNavigation";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { AppState, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";

/** The other side answers while this is open, and may do it from another phone. */
const REFRESH_MS = 30_000;

type Doing = "accept" | "counter" | "reject" | "withdraw";

export default function NegotiationScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const { user, accessToken, isHydrating } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [isCountering, setIsCountering] = useState(false);
  const signedIn = Boolean(user);
  const userId = user?.id;
  // A read that was asked before a change must not put the old state back.
  const turn = useRef(0);
  const scroll = useRef<ScrollViewInstance>(null);

  const load = useCallback(async () => {
    if (!signedIn || !id) return;
    const mine = ++turn.current;
    try {
      const next = await getNegotiation(id, accessToken);
      if (mine !== turn.current) return;
      setNegotiation(next);
      setError(null);
      const last = next.latestOffer;
      const sentByMe = last?.status === "pending" && last.actorRole === (next.customerUserId === userId ? "customer" : "vendor");
      // The offer went through although its answer was lost, or the talk ended meanwhile.
      if (sentByMe || next.status !== "open") setIsCountering(false);
    } catch (problem) {
      if (mine === turn.current) setError(problem);
    }
  }, [accessToken, id, signedIn, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => AppState.currentState === "active" && void load(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  const act = async (what: Doing, run: () => Promise<Negotiation>, done: string) => {
    setDoing(what);
    turn.current += 1;
    try {
      setNegotiation(await run());
      haptic.success();
      setIsCountering(false);
      showSuccessToast(done);
    } catch (problem) {
      haptic.error();
      showErrorToast(problemText(problem, "That didn't work. Check your connection and try again."));
      void load();
    } finally {
      setDoing(null);
    }
  };

  const page = (body: React.ReactNode) => (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Offer" />
      {body}
    </View>
  );

  if (!isHydrating && !user) {
    return page(<SignInState icon="handshake" title="Log in to see this offer" message="Offers are kept with the account they were made from." />);
  }
  if (!negotiation) {
    return page(
      error ? (
        <ErrorState title="We couldn't load this offer" error={error} onRetry={() => void load()} />
      ) : (
        <View accessibilityLabel="Loading the offer" style={styles.loading}>
          <Skeleton height={76} />
          <Skeleton width="50%" height={64} />
          <Skeleton width="50%" height={64} style={styles.right} />
        </View>
      ),
    );
  }

  const n = negotiation;
  const viewer: NegotiationActor = n.customerUserId === user?.id ? "customer" : "vendor";
  const other = viewer === "customer" ? "the seller" : "the buyer";
  const otherName = viewer === "vendor" ? (n.customerName ?? "Shopper") : (n.storeName ?? "Seller");
  const listed = n.currentListedPrice ?? n.listedUnitPrice;
  const pending = n.latestOffer?.status === "pending" ? n.latestOffer : null;
  const myMove = n.status === "open" && pending && n.awaiting === viewer;
  const mine = n.status === "open" && pending && pending.actorRole === viewer;
  const variant = [n.selectedColor, n.selectedSize].filter(Boolean).join(", ");
  const terms = [variant, `${listed !== n.listedUnitPrice ? "Now" : "Listed at"} ${formatPrice(listed)}`].filter(Boolean).join(", ");
  const openProduct = () => openProductDetail({ id: n.productId, title: n.productTitle, imageUrl: n.productImageUrl ?? undefined });

  const message = () =>
    router.push({
      pathname: "/(root)/screens/productDetails/chat/[vendorId]",
      params: {
        vendorId: n.storeId,
        vendorName: otherName,
        ...(n.threadId ? { threadId: n.threadId } : {}),
        ...(viewer === "vendor" ? { viewer: "vendor" } : {}),
      },
    });

  const decline = async () => {
    if (await confirm({ title: "Decline this offer?", message: `This ends the offer. ${viewer === "customer" ? "You can start another offer later." : "The buyer can make another offer."}`, confirmLabel: "Decline", destructive: true })) {
      await act("reject", () => rejectNegotiationOffer(n.id, null, accessToken), "Offer declined");
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={otherName}
        subtitle={n.reference}
        actions={
          viewer === "customer" || n.threadId ? (
            <IconButton icon="message-circle" label={viewer === "customer" ? "Message the seller" : "Message the buyer"} onPress={message} />
          ) : null
        }
      />
      <ScrollView
        ref={scroll}
        // A talk is read from its last word.
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}
      >
        <Press sink={0.99} onPress={openProduct} accessibilityLabel={[n.productTitle, terms].join(", ")} accessibilityHint="Opens the product" style={[styles.product, { borderColor: colors.line }]}>
          <Media source={n.productImageUrl} name={n.productTitle} width={52} style={styles.photo} />
          <View style={styles.words}>
            <Txt variant="label" numberOfLines={2}>
              {n.productTitle}
            </Txt>
            <Txt variant="small" color="muted" tabular>
              {terms}
            </Txt>
          </View>
          <Icon name="chevron-right" size={18} color={colors.muted} />
        </Press>

        <OfferHistory offers={n.offers} viewer={viewer} listed={n.listedUnitPrice} sellerName={n.storeName ?? "The seller"} />
        {n.agreement ? <AgreementCard negotiation={n} viewer={viewer} /> : null}
        {mine ? (
          <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
            Waiting for {other} to answer. We&apos;ll tell you when they do.
          </Txt>
        ) : null}
        {!n.agreement && n.status !== "open" ? (
          <Txt variant="small" color="muted" align="center" accessibilityLiveRegion="polite">
            {n.status === "withdrawn" ? "This offer was withdrawn." : n.status === "expired" ? "This offer has expired." : "This offer was declined."} The listed price still stands.
          </Txt>
        ) : null}
      </ScrollView>

      {myMove ? (
        <BottomBar>
          <View style={styles.actions}>
            <Button
              full
              variant="accent"
              label={`Accept ${formatPrice(pending.unitPrice)}`}
              accessibilityHint={`Agrees ${formatMoney(pending.unitPrice)} each for ${pending.quantity}`}
              loading={doing === "accept"}
              disabled={Boolean(doing)}
              onPress={() => void act("accept", () => acceptNegotiationOffer(n.id, accessToken), "Offer accepted")}
            />
            <View style={styles.pair}>
              <Button label="Counter offer" variant="outline" disabled={Boolean(doing)} onPress={() => setIsCountering(true)} style={styles.half} />
              <Button label="Decline" variant="outline" loading={doing === "reject"} disabled={Boolean(doing)} onPress={() => void decline()} style={styles.half} />
            </View>
          </View>
        </BottomBar>
      ) : mine ? (
        <BottomBar>
          <Button
            label="Withdraw offer"
            variant="outline"
            loading={doing === "withdraw"}
            onPress={() => void act("withdraw", () => withdrawNegotiationOffer(n.id, accessToken), "Offer withdrawn")}
            style={styles.half}
          />
        </BottomBar>
      ) : n.agreement && viewer === "customer" ? (
        <AgreementBar negotiation={n} />
      ) : n.status === "open" || viewer === "customer" ? (
        <BottomBar>
          <Button
            label={n.status === "open" ? "Make an offer" : "Make another offer"}
            onPress={n.status === "open" ? () => setIsCountering(true) : openProduct}
            style={styles.half}
          />
        </BottomBar>
      ) : null}

      <CounterSheet
        open={isCountering}
        onClose={() => setIsCountering(false)}
        title={n.productTitle}
        listed={listed}
        quantity={pending?.quantity ?? 1}
        theirs={myMove ? pending.unitPrice : undefined}
        mine={Math.max(0, ...n.offers.filter((offer) => offer.actorRole === viewer).map((offer) => offer.unitPrice))}
        buying={viewer === "customer"}
        isSending={doing === "counter"}
        onSend={(offer) => void act("counter", () => counterNegotiationOffer(n.id, offer, accessToken), "Offer sent")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 14 },
  content: { gap: 16, paddingTop: 4, paddingBottom: 24, width: "100%", maxWidth: 720, alignSelf: "center" },
  product: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  photo: { width: 52, height: 52, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  right: { alignSelf: "flex-end" },
  actions: { flex: 1, gap: 8 },
  pair: { flexDirection: "row", gap: 8 },
  half: { flex: 1 },
});
