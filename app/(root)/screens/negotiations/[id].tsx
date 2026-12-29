import { AgreementCard } from "@/components/negotiation/AgreementCard";
import { CounterSheet } from "@/components/negotiation/CounterSheet";
import { OfferHistory } from "@/components/negotiation/OfferHistory";
import { SignInState } from "@/components/orders/SignInState";
import {
  BottomBar,
  Button,
  confirm,
  ErrorState,
  formatMoney,
  haptic,
  Media,
  Press,
  ScreenHeader,
  SectionHeader,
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
import { negotiationSummary } from "@/utils/negotiationWords";
import { problemText } from "@/utils/problemText";
import { openProductDetail } from "@/utils/productNavigation";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { AppState, ScrollView, StyleSheet, View } from "react-native";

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
  // A read that was asked before a change must not put the old state back.
  const turn = useRef(0);

  const load = useCallback(async () => {
    if (!signedIn || !id) return;
    const mine = ++turn.current;
    try {
      const next = await getNegotiation(id, accessToken);
      if (mine !== turn.current) return;
      setNegotiation(next);
      setError(null);
    } catch (problem) {
      if (mine === turn.current) setError(problem);
    }
  }, [accessToken, id, signedIn]);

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
      <ScreenHeader title="Negotiation" subtitle={negotiation?.reference} />
      {body}
    </View>
  );

  if (!isHydrating && !user) {
    return page(<SignInState icon="handshake" title="Log in to see this offer" message="Offers are kept with the account they were made from." />);
  }
  if (!negotiation) {
    return page(
      error ? (
        <ErrorState title="We couldn't load this negotiation" error={error} onRetry={() => void load()} />
      ) : (
        <View accessibilityLabel="Loading negotiation" style={styles.loading}>
          <Skeleton height={72} />
          <Skeleton height={150} />
          <Skeleton height={90} />
        </View>
      ),
    );
  }

  const n = negotiation;
  const viewer: NegotiationActor = n.customerUserId === user?.id ? "customer" : "vendor";
  const other = viewer === "customer" ? "the seller" : "the buyer";
  const listed = n.currentListedPrice ?? n.listedUnitPrice;
  const pending = n.latestOffer?.status === "pending" ? n.latestOffer : null;
  const myMove = n.status === "open" && pending && n.awaiting === viewer;
  const mine = n.status === "open" && pending && pending.actorRole === viewer;
  const variant = [n.selectedColor, n.selectedSize].filter(Boolean).join(", ");
  const openProduct = () => openProductDetail({ id: n.productId, title: n.productTitle, imageUrl: n.productImageUrl ?? undefined });

  const message = () =>
    router.push({
      pathname: "/(root)/screens/productDetails/chat/[vendorId]",
      params: {
        vendorId: n.storeId,
        vendorName: viewer === "customer" ? (n.storeName ?? "Seller") : (n.customerName ?? "Shopper"),
        ...(n.threadId ? { threadId: n.threadId } : {}),
        ...(viewer === "vendor" ? { viewer: "vendor" } : {}),
      },
    });

  const decline = async () => {
    if (await confirm({ title: "Decline this offer?", message: `This ends the talk. ${viewer === "customer" ? "You can start another offer later." : "The buyer can make another offer."}`, confirmLabel: "Decline", destructive: true })) {
      await act("reject", () => rejectNegotiationOffer(n.id, null, accessToken), "Offer declined");
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Negotiation" subtitle={n.reference} />
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}>
        <Press sink={0.99} onPress={openProduct} accessibilityLabel={n.productTitle} accessibilityHint="Opens the product" style={styles.product}>
          <Media source={n.productImageUrl} name={n.productTitle} width={64} style={styles.photo} />
          <View style={styles.words}>
            <Txt weight="semibold" numberOfLines={2}>
              {n.productTitle}
            </Txt>
            <Txt variant="small" color="muted">
              {[viewer === "vendor" ? (n.customerName ?? "Shopper") : (n.storeName ?? "Seller"), variant].filter(Boolean).join(", ")}
            </Txt>
            <Txt variant="small" color="muted" tabular>
              Listed at {formatMoney(n.listedUnitPrice)}
              {listed !== n.listedUnitPrice ? `, now ${formatMoney(listed)}` : ""}
            </Txt>
          </View>
        </Press>

        {n.agreement ? <AgreementCard negotiation={n} viewer={viewer} /> : null}
        {!n.agreement && n.status !== "open" ? (
          <Txt color="muted" accessibilityLiveRegion="polite">
            {negotiationSummary(n, viewer)}. Nothing was agreed, so the listed price applies.
          </Txt>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Offer history" />
          <OfferHistory offers={n.offers} viewer={viewer} />
        </View>
        {viewer === "customer" || n.threadId ? (
          <Button label={viewer === "customer" ? "Message the seller" : "Message the buyer"} icon="message-circle" variant="outline" onPress={message} style={styles.message} />
        ) : null}
      </ScrollView>

      {myMove ? (
        <BottomBar
          note={
            <Txt variant="label" accessibilityLiveRegion="polite">
              {pending.actorRole === "vendor" ? "The seller" : "The buyer"} proposed {formatMoney(pending.unitPrice)} each for {pending.quantity}
            </Txt>
          }
        >
          <View style={styles.actions}>
            <Button
              full
              size="lg"
              variant="accent"
              label={`Accept ${formatMoney(pending.unitPrice)}`}
              loading={doing === "accept"}
              disabled={Boolean(doing)}
              onPress={() => void act("accept", () => acceptNegotiationOffer(n.id, accessToken), "Price agreed")}
            />
            <View style={styles.pair}>
              <Button label="Counter" variant="outline" disabled={Boolean(doing)} onPress={() => setIsCountering(true)} style={styles.half} />
              <Button label="Decline" variant="ghost" loading={doing === "reject"} disabled={Boolean(doing)} onPress={() => void decline()} style={styles.half} />
            </View>
          </View>
        </BottomBar>
      ) : mine ? (
        <BottomBar
          note={
            <Txt variant="label" weight="regular" color="muted">
              Waiting for {other} to answer your {formatMoney(pending.unitPrice)} offer.
            </Txt>
          }
        >
          <Button
            label="Withdraw my offer"
            variant="outline"
            loading={doing === "withdraw"}
            onPress={() => void act("withdraw", () => withdrawNegotiationOffer(n.id, accessToken), "Offer withdrawn")}
            style={styles.half}
          />
        </BottomBar>
      ) : n.status === "open" || (viewer === "customer" && !n.agreement) ? (
        <BottomBar>
          <Button
            size="lg"
            label={n.status === "open" ? "Propose a price" : "Make another offer"}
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
        isSending={doing === "counter"}
        onSend={(offer) => void act("counter", () => counterNegotiationOffer(n.id, offer, accessToken), "Counteroffer sent")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 16 },
  content: { gap: 22, paddingTop: 8, paddingBottom: 28, width: "100%", maxWidth: 720, alignSelf: "center" },
  product: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  section: { gap: 12 },
  message: { alignSelf: "flex-start" },
  actions: { flex: 1, gap: 8 },
  pair: { flexDirection: "row", gap: 8 },
  half: { flex: 1 },
});
