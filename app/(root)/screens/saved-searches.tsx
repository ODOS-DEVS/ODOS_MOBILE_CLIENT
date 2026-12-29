import { PageIntro } from "@/components/catalog/PageIntro";
import { EmptyState, ErrorState, formatMoney, IconButton, Media, Press, RowSkeleton, ScreenHeader, SectionHeader, ToggleRow, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { usePriceAlert, usePriceAlerts, useSavedSearches } from "@/hooks/useShopperAlerts";
import { useResponsive } from "@/styles/responsive";
import type { PriceAlert, SavedSearch } from "@/types/shopperAlerts";
import { openSignInFromApp } from "@/utils/authNavigation";
import { openProductDetail } from "@/utils/productNavigation";
import { describeFilters, savedSearchRoute, savedSearchTitle } from "@/utils/savedSearch";
import { router, type Href } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

function SearchRow({ search, onAlerts, onDelete }: { search: SavedSearch; onAlerts: (on: boolean) => void; onDelete: () => void }) {
  const { colors } = useTheme();
  const title = savedSearchTitle(search);
  const about = [search.scope === "services" ? "Services" : null, ...describeFilters(search.filters, formatMoney)].filter(Boolean).join(", ");
  return (
    <View style={[styles.search, { borderColor: colors.line }]}>
      <View style={styles.line}>
        <Press
          sink={0.99}
          onPress={() => router.push(savedSearchRoute(search) as Href)}
          accessibilityLabel={`${title}. ${about}`}
          accessibilityHint="Shows the results"
          style={styles.words}
        >
          <Txt variant="label" weight="semibold" numberOfLines={2}>
            {title}
          </Txt>
          {about ? (
            <Txt variant="small" color="muted">
              {about}
            </Txt>
          ) : null}
        </Press>
        <IconButton icon="trash-2" iconSize={18} label={`Delete saved search ${title}`} onPress={onDelete} />
      </View>
      <ToggleRow title={search.alertsEnabled ? "Alerts on" : "Alerts off"} value={search.alertsEnabled} onChange={onAlerts} />
    </View>
  );
}

function AlertRow({ alert }: { alert: PriceAlert }) {
  const { colors } = useTheme();
  const { toggle } = usePriceAlert(alert.productId);
  const { product, currentPrice, priceAtSubscription } = alert;
  const title = product?.title ?? "A product that was taken down";
  const cheaper = currentPrice !== null && currentPrice < priceAtSubscription;
  return (
    <View style={[styles.alert, { borderBottomColor: colors.line }]}>
      <Press
        sink={0.99}
        disabled={!product}
        onPress={() => product && openProductDetail({ id: product.id, title: product.title }, { sourceScreen: "price_alerts" })}
        accessibilityLabel={title}
        accessibilityHint="Opens the product"
        style={styles.product}
      >
        <Media source={product?.imageUrl} name={title} width={64} style={styles.photo} />
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={2}>
            {title}
          </Txt>
          <Txt variant="small" color="muted" tabular>
            Watching from {formatMoney(priceAtSubscription)}
          </Txt>
          {!product?.available ? (
            <Txt variant="small" color="muted">
              Not available right now
            </Txt>
          ) : currentPrice !== null && currentPrice !== priceAtSubscription ? (
            <Txt variant="small" weight="semibold" color={cheaper ? "success" : "foreground"} tabular>
              Now {formatMoney(currentPrice)}
            </Txt>
          ) : null}
        </View>
      </Press>
      <IconButton icon="trash-2" iconSize={18} label={`Stop watching ${title}`} onPress={() => void toggle()} />
    </View>
  );
}

/** Two things ODOS watches for a shopper, kept together because both end in a notification. */
export default function SavedSearchesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { horizontalPadding: pad } = useResponsive();
  const searches = useSavedSearches();
  const alerts = usePriceAlerts();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pull = async () => {
    setIsRefreshing(true);
    await Promise.all([searches.refresh(), alerts.refresh()]);
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={styles.page}
        refreshControl={user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} /> : undefined}
      >
        <PageIntro
          title="Saved searches and alerts"
          message={
            user
              ? "We look once a day for new items that match a saved search, and tell you when something you watch gets cheaper. Both arrive in your notifications."
              : undefined
          }
          inset={pad}
        />
        {!user ? (
          <EmptyState
            icon="bookmark-outline"
            title="Log in to see your saved searches"
            message="Saved searches and price alerts belong to your account, so they reach you on any device."
            action={{ label: "Log in", onPress: () => openSignInFromApp(router) }}
          />
        ) : (
          <View style={[styles.lists, { paddingHorizontal: pad }]}>
            <View>
              <SectionHeader title="Saved searches" />
              {searches.searches.length ? (
                <View style={styles.searches}>
                  {searches.searches.map((search) => (
                    <SearchRow
                      key={search.id}
                      search={search}
                      onAlerts={(on) => void searches.setAlerts(search, on)}
                      onDelete={() => void searches.remove(search)}
                    />
                  ))}
                </View>
              ) : searches.isLoading ? (
                <RowSkeleton />
              ) : searches.problem ? (
                <ErrorState error={searches.problem} compact onRetry={() => void searches.refresh()} />
              ) : (
                <EmptyState
                  icon="search"
                  compact
                  title="No saved searches yet"
                  message="Search for something, then press Save this search on the results."
                  action={{ label: "Search products", onPress: () => router.push("/(root)/screens/search"), variant: "outline" }}
                />
              )}
            </View>
            <View>
              <SectionHeader title="Price alerts" />
              {alerts.alerts.length ? (
                alerts.alerts.map((alert) => <AlertRow key={alert.productId} alert={alert} />)
              ) : alerts.isLoading ? (
                <RowSkeleton />
              ) : alerts.problem ? (
                <ErrorState error={alerts.problem} compact onRetry={() => void alerts.refresh()} />
              ) : (
                <EmptyState
                  icon="bell"
                  compact
                  title="No price alerts yet"
                  message="Turn one on from a product or your saved items, and we’ll tell you when it gets cheaper."
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { paddingBottom: 96 },
  lists: { gap: 44 },
  searches: { gap: 12 },
  search: { borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" },
  line: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 4, paddingTop: 8 },
  words: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: "center", gap: 2 },
  alert: { flexDirection: "row", alignItems: "center", gap: 4, borderBottomWidth: 1, paddingVertical: 12 },
  product: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
});
