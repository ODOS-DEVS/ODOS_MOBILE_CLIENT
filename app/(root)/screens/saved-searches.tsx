import { PageIntro } from "@/components/catalog/PageIntro";
import { EmptyState, ErrorState, formatPrice, IconButton, Media, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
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
  const about = [search.scope === "services" ? "Services" : null, ...describeFilters(search.filters, formatPrice)].filter(Boolean).join(", ");
  return (
    <View style={[styles.search, { backgroundColor: colors.surfaceMuted }]}>
      <Press
        sink={0.99}
        onPress={() => router.push(savedSearchRoute(search) as Href)}
        accessibilityLabel={`${title}. ${about}`}
        accessibilityHint="Shows the results"
        style={styles.words}
      >
        <Txt variant="subheading" accessibilityRole="none" numberOfLines={2}>
          {title}
        </Txt>
        <Txt variant="small" color="muted">
          {about || (search.alertsEnabled ? "We look for new ones every day" : "Alerts off")}
        </Txt>
      </Press>
      <IconButton
        icon={search.alertsEnabled ? "bell-ring" : "bell"}
        selected={search.alertsEnabled}
        label={search.alertsEnabled ? `Turn off alerts for ${title}` : `Turn on alerts for ${title}`}
        onPress={() => onAlerts(!search.alertsEnabled)}
      />
      <IconButton icon="trash-2" iconSize={18} label={`Delete saved search ${title}`} onPress={onDelete} />
    </View>
  );
}

function AlertRow({ alert }: { alert: PriceAlert }) {
  const { toggle } = usePriceAlert(alert.productId);
  const { product, currentPrice, priceAtSubscription } = alert;
  const title = product?.title ?? "A product that was taken down";
  const cheaper = currentPrice !== null && currentPrice < priceAtSubscription;
  return (
    <View style={styles.alert}>
      <Press
        sink={0.99}
        disabled={!product}
        onPress={() => product && openProductDetail({ id: product.id, title: product.title }, { sourceScreen: "price_alerts" })}
        accessibilityLabel={title}
        accessibilityHint="Opens the product"
        style={styles.product}
      >
        <Media source={product?.imageUrl} name={title} width={84} style={styles.photo} />
        <View style={styles.words}>
          <Txt weight="medium" numberOfLines={2}>
            {title}
          </Txt>
          <Txt variant="small" color="muted" tabular>
            Was {formatPrice(priceAtSubscription)}
          </Txt>
          {!product?.available ? (
            <Txt variant="small" color="muted">
              Not available right now
            </Txt>
          ) : currentPrice !== null && currentPrice !== priceAtSubscription ? (
            <Txt variant="subheading" accessibilityRole="none" color={cheaper ? "success" : "foreground"} tabular>
              Now {formatPrice(currentPrice)}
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
  const [view, setView] = useState<"searches" | "prices">("searches");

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
          title="Watching for you"
          message={
            !user
              ? undefined
              : view === "searches"
                ? "New items that match, once a day in your notifications."
                : "A notification the moment one gets cheaper."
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
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "searches", label: "Searches", count: searches.searches.length },
                { value: "prices", label: "Prices", count: alerts.alerts.length },
              ]}
            />
            {view === "searches" ? (
              searches.searches.length ? (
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
                  message="Search for something, then tap the bookmark above the results."
                  action={{ label: "Search products", onPress: () => router.push("/(root)/screens/search"), variant: "outline" }}
                />
              )
            ) : alerts.alerts.length ? (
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
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { paddingBottom: 96 },
  lists: { gap: 20 },
  searches: { gap: 10 },
  search: { flexDirection: "row", alignItems: "center", borderRadius: radius.lg, borderCurve: "continuous", paddingLeft: 18, paddingRight: 8, paddingVertical: 12 },
  words: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: "center", gap: 2 },
  alert: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  product: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 84, height: 84, borderRadius: radius.lg, borderCurve: "continuous" },
});
