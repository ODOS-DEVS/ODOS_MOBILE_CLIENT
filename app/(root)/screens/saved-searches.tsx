import { EmptyState, ErrorState, formatPrice, IconButton, Media, Press, RowGroup, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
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

function SearchRow({ search, divider, onAlerts, onDelete }: { search: SavedSearch; divider: boolean; onAlerts: (on: boolean) => void; onDelete: () => void }) {
  const { colors } = useTheme();
  const title = savedSearchTitle(search);
  const about = [search.scope === "services" ? "Services" : null, ...describeFilters(search.filters, formatPrice)].filter(Boolean).join(", ");
  return (
    <View style={[styles.row, divider ? { borderBottomWidth: 1, borderBottomColor: colors.line } : null]}>
      <Press
        sink={0.99}
        onPress={() => router.push(savedSearchRoute(search) as Href)}
        accessibilityLabel={`${title}. ${about}`}
        accessibilityHint="Shows the results"
        style={styles.words}
      >
        <Txt weight="medium" numberOfLines={2}>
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

function AlertRow({ alert, divider }: { alert: PriceAlert; divider: boolean }) {
  const { colors } = useTheme();
  const { toggle } = usePriceAlert(alert.productId);
  const { product, currentPrice, priceAtSubscription } = alert;
  const title = product?.title ?? "A product that was taken down";
  const cheaper = currentPrice !== null && currentPrice < priceAtSubscription;
  return (
    <View style={[styles.row, divider ? { borderBottomWidth: 1, borderBottomColor: colors.line } : null]}>
      <Press
        sink={0.99}
        disabled={!product}
        onPress={() => product && openProductDetail({ id: product.id, title: product.title }, { sourceScreen: "price_alerts" })}
        accessibilityLabel={title}
        accessibilityHint="Opens the product"
        style={styles.product}
      >
        <Media source={product?.imageUrl} name={title} width={PHOTO} style={styles.photo} />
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
      <ScreenHeader title="Saved searches and alerts" />
      <ScrollView
        contentContainerStyle={styles.page}
        refreshControl={user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} /> : undefined}
      >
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
                { value: "prices", label: "Price alerts", count: alerts.alerts.length },
              ]}
            />
            <Txt variant="small" color="muted">
              {view === "searches" ? "We tell you once a day about new items that match." : "We tell you as soon as one gets cheaper."}
            </Txt>
            {view === "searches" ? (
              searches.searches.length ? (
                <RowGroup>
                  {searches.searches.map((search, index) => (
                    <SearchRow
                      key={search.id}
                      search={search}
                      divider={index < searches.searches.length - 1}
                      onAlerts={(on) => void searches.setAlerts(search, on)}
                      onDelete={() => void searches.remove(search)}
                    />
                  ))}
                </RowGroup>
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
              <RowGroup>
                {alerts.alerts.map((alert, index) => (
                  <AlertRow key={alert.productId} alert={alert} divider={index < alerts.alerts.length - 1} />
                ))}
              </RowGroup>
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

const PHOTO = 64;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { paddingTop: 4, paddingBottom: 96 },
  lists: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingRight: 4, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center", gap: 1 },
  product: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.md, borderCurve: "continuous" },
});
