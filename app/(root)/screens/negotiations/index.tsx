import { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import { SignInState } from "@/components/orders/SignInState";
import { Chip, ChipRow, EmptyState, ErrorState, formatMoney, formatPrice, Media, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { countNegotiations, listNegotiations, type Negotiation, type NegotiationActor, type NegotiationFilter } from "@/services/negotiationService";
import { useResponsive } from "@/styles/responsive";
import { NEGOTIATION_FILTERS, negotiationSummary } from "@/utils/negotiationWords";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Counts = Record<NegotiationFilter, number>;
/** Rows with what they were asked for, so a late answer never shows under the wrong heading. */
type Page = { key: string; rows: Negotiation[]; error: unknown };

/** Every price being talked about, as a shopper and as a seller. */
export default function NegotiationsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, accessToken, isHydrating } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const sells = user?.role === "vendor" || params.role === "vendor";
  const [role, setRole] = useState<NegotiationActor>(params.role === "vendor" ? "vendor" : "customer");
  const [filter, setFilter] = useState<NegotiationFilter>("all");
  const [page, setPage] = useState<Page | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  const signedIn = Boolean(user);
  const key = `${role}:${filter}`;

  const load = useCallback(async () => {
    if (!signedIn) return;
    const [rows, totals] = await Promise.allSettled([listNegotiations(role, accessToken, filter), countNegotiations(role, accessToken)]);
    setPage((held) =>
      rows.status === "fulfilled" ? { key, rows: rows.value, error: null } : { key, rows: held?.key === key ? held.rows : [], error: rows.reason },
    );
    if (totals.status === "fulfilled") setCounts(totals.value);
  }, [accessToken, filter, key, role, signedIn]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const current = page?.key === key ? page : null;
  const changeRole = (next: NegotiationActor) => {
    setRole(next);
    setFilter("all");
    setCounts(null);
  };

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Offers" />
        <SignInState icon="handshake" title="Log in to see your offers" message="Offers you make and the sellers' answers are kept with your account." />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Offers" />
      {sells ? (
        <View style={[styles.role, { paddingHorizontal: horizontalPadding }]}>
          <Segmented
            value={role}
            onChange={changeRole}
            options={[
              { value: "customer", label: "Buying" },
              { value: "vendor", label: "Selling" },
            ]}
          />
        </View>
      ) : null}
      <ChipRow inset={horizontalPadding}>
        {NEGOTIATION_FILTERS.map(({ id, label }) => (
          <Chip key={id} label={label} selected={filter === id} count={counts?.[id] || undefined} onPress={() => setFilter(id)} />
        ))}
      </ChipRow>
      <FlatList
        data={current?.rows ?? []}
        keyExtractor={(row) => row.id}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 90 }]}
        refreshControl={
          <RefreshControl
            refreshing={isPulling}
            onRefresh={() => {
              setIsPulling(true);
              void load().finally(() => setIsPulling(false));
            }}
            tintColor={colors.muted}
          />
        }
        renderItem={({ item }) => <OfferRow row={item} viewer={role} />}
        ListEmptyComponent={
          !current ? (
            <View accessibilityLabel="Loading offers" style={styles.loading}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : current.error ? (
            <ErrorState title="We couldn't load your offers" error={current.error} onRetry={() => void load()} />
          ) : filter !== "all" ? (
            <EmptyState compact icon="handshake" title="Nothing here" action={{ label: "Show all", onPress: () => setFilter("all") }} />
          ) : (
            <EmptyState
              icon="handshake"
              title="No offers yet"
              message={
                role === "customer"
                  ? "Some sellers let you name your price. Look for “Make an offer” on a product."
                  : "When a shopper names a price for one of your products, it lands here."
              }
              action={role === "customer" ? { label: "Browse products", onPress: () => router.push("/(root)/screens/products") } : undefined}
            />
          )
        }
      />
    </View>
  );
}

/** The product, and the last price said about it. The ones waiting on me stand out in colour. */
function OfferRow({ row, viewer }: { row: Negotiation; viewer: NegotiationActor }) {
  const { colors } = useTheme();
  const price = row.agreement?.agreedUnitPrice ?? row.latestOffer?.unitPrice ?? null;
  const myMove = row.status === "open" && row.awaiting === viewer;
  const summary = negotiationSummary(row, viewer);
  const who = viewer === "vendor" ? (row.customerName ?? "Shopper") : (row.storeName ?? "Seller");
  const mine = row.latestOffer?.actorRole === viewer;
  const tag = myMove ? cloth.maize : row.status === "agreed" ? cloth.leaf : null;
  const quiet = !tag && row.status !== "open";
  return (
    <Press sink={0.98} onPress={() => openNegotiation(row.id)} accessibilityLabel={`${row.productTitle}, ${who}, ${summary}${price ? `, ${formatMoney(price)}` : ""}`} style={styles.row}>
      <Media source={row.productImageUrl} name={row.productTitle} width={84} style={[styles.photo, quiet ? styles.quiet : null]} />
      <View style={styles.words}>
        <Txt variant="small" color="muted" numberOfLines={1}>
          {who}
        </Txt>
        <Txt variant="subheading" numberOfLines={1}>
          {row.productTitle}
        </Txt>
        <View style={styles.said}>
          {price ? (
            <View style={[styles.bubble, mine && !tag ? styles.nibRight : styles.nibLeft, { backgroundColor: tag?.fill ?? colors.surfaceMuted }]}>
              <Txt variant="label" weight="extrabold" tabular style={tag ? { color: tag.ink } : null}>
                {formatPrice(price)}
              </Txt>
            </View>
          ) : null}
          <Txt variant="small" color={myMove ? "foreground" : "muted"} weight={myMove ? "bold" : undefined} numberOfLines={2} style={styles.summary}>
            {row.status === "agreed" ? (viewer === "customer" ? "It's a deal. Ready to buy" : "It's a deal") : summary}
          </Txt>
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  role: { paddingBottom: 12 },
  content: { flexGrow: 1, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  loading: { gap: 14, paddingTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 },
  photo: { width: 84, height: 84, borderRadius: radius.lg },
  quiet: { opacity: 0.5 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  said: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  bubble: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  nibLeft: { borderBottomLeftRadius: 4 },
  nibRight: { borderBottomRightRadius: 4 },
  summary: { flex: 1 },
});
