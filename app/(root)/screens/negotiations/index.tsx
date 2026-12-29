import { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import { SignInState } from "@/components/orders/SignInState";
import { Chip, ChipRow, EmptyState, ErrorState, formatMoney, Media, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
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
        <ScreenHeader title="Negotiations" />
        <SignInState icon="handshake" title="Log in to see your offers" message="Offers you make and the sellers' answers are kept with your account." />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Negotiations" />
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
        renderItem={({ item, index }) => <NegotiationRow row={item} viewer={role} divider={index > 0} />}
        ListEmptyComponent={
          !current ? (
            <View accessibilityLabel="Loading negotiations" style={styles.loading}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : current.error ? (
            <ErrorState title="We couldn't load your negotiations" error={current.error} onRetry={() => void load()} />
          ) : filter !== "all" ? (
            <EmptyState compact icon="handshake" title="Nothing here" action={{ label: "Show all", onPress: () => setFilter("all") }} />
          ) : (
            <EmptyState
              icon="handshake"
              title="No negotiations yet"
              message={
                role === "customer"
                  ? "Find a product marked “Price negotiable” and make the seller an offer."
                  : "Offers from shoppers on your negotiable products will appear here."
              }
              action={role === "customer" ? { label: "Browse products", onPress: () => router.push("/(root)/screens/products") } : undefined}
            />
          )
        }
      />
    </View>
  );
}

function NegotiationRow({ row, viewer, divider }: { row: Negotiation; viewer: NegotiationActor; divider: boolean }) {
  const { colors } = useTheme();
  const price = row.agreement?.agreedUnitPrice ?? row.latestOffer?.unitPrice ?? null;
  const mine = row.awaiting === viewer;
  const summary = negotiationSummary(row, viewer);
  const who = viewer === "vendor" ? (row.customerName ?? "Shopper") : (row.storeName ?? "Seller");
  const variant = [row.selectedColor, row.selectedSize].filter(Boolean).join(", ");
  return (
    <Press
      sink={0.99}
      onPress={() => openNegotiation(row.id)}
      accessibilityLabel={`${row.productTitle}, ${who}, ${summary}${price ? `, ${formatMoney(price)}` : ""}`}
      style={[styles.row, divider ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}
    >
      <Media source={row.productImageUrl} name={row.productTitle} width={56} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" weight="semibold" numberOfLines={2}>
          {row.productTitle}
        </Txt>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {variant ? `${who}, ${variant}` : who}
        </Txt>
        <Txt variant="small" weight={mine ? "semibold" : "regular"} color={mine ? "accentInk" : row.status === "agreed" ? "success" : "muted"}>
          {summary}
        </Txt>
      </View>
      <View>
        {price ? (
          <Txt variant="label" weight="semibold" tabular align="right">
            {formatMoney(price)}
          </Txt>
        ) : null}
        <Txt variant="small" color="muted" tabular align="right" style={price ? styles.listed : null}>
          {formatMoney(row.listedUnitPrice)}
        </Txt>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  role: { paddingBottom: 12 },
  content: { flexGrow: 1, paddingTop: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  loading: { gap: 14, paddingTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  listed: { textDecorationLine: "line-through" },
});
