import { Badge, Button, EmptyState, ErrorState, formatMoney, ListRow, Notice, RowSkeleton, Sheet, Txt } from "@/components/ui";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { clothFor } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSellerPages } from "@/hooks/useSellerPages";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listVendorOrders } from "@/services/vendorOrdersService";
import { fetchVendorCustomers } from "@/services/vendorService";
import { useResponsive } from "@/styles/responsive";
import type { VendorCustomer } from "@/types/vendor";
import { longDay, plural } from "@/utils/sellerFigures";
import { shortDay } from "@/utils/shortDate";
import { phoneForDialer, vendorOrderStatusLabel, vendorOrderStatusTone } from "@/utils/vendorOrderFulfillment";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { FlatList, Linking, RefreshControl, StyleSheet, View } from "react-native";

export default function VendorCustomersScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const wait = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(wait);
  }, [text]);
  const customers = useSellerPages<VendorCustomer>({
    key: `customers:${query}`,
    load: (token, page) => fetchVendorCustomers(token, { ...page, q: query }),
    idOf: (customer) => customer.customerKey,
  });
  const [open, setOpen] = useState<VendorCustomer | null>(null);
  const { items, error } = customers;

  return (
    <SellerScreen requires="products">
      {error && !items.length ? (
        <ErrorState error={error} onRetry={() => void customers.refresh()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(customer) => customer.customerKey}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: bottom }}
          refreshControl={<RefreshControl refreshing={customers.isRefreshing} onRefresh={() => void customers.refresh()} tintColor={colors.muted} colors={[colors.accent]} />}
          onEndReachedThreshold={0.6}
          onEndReached={() => void customers.loadMore()}
          ListHeaderComponent={
            <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
              <Txt variant="title">Customers</Txt>
              {items.length || text ? <SearchBox value={text} onChange={setText} label="Search customers" placeholder="Name or phone number" /> : null}
            </View>
          }
          ListEmptyComponent={
            customers.isLoading ? (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </View>
            ) : query ? (
              <EmptyState icon="search" title="No customers match" message="Try part of the name, or the last few digits of the phone number." />
            ) : (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <ClothPanel tone="sky" title="Your first customer is on the way" body="Everyone who orders from you shows up here, with what they bought and how to reach them." />
              </View>
            )
          }
          ListFooterComponent={
            error && items.length ? (
              <View style={[styles.foot, { paddingHorizontal: horizontalPadding }]}>
                <Notice tone="warning" message="We couldn’t load more customers." />
                <Button label="Try again" variant="outline" onPress={() => void customers.loadMore()} />
              </View>
            ) : customers.isLoadingMore ? (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <RowSkeleton />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: horizontalPadding - 16 }}>
              <ListRow
                title={item.customerName}
                description={`${plural(item.orderCount, "order")}${item.lastOrderAt ? `, last on ${shortDay(item.lastOrderAt)}` : ""}`}
                leading={<Face name={item.customerName} />}
                trailing={
                  <Txt weight="semibold" tabular>
                    {formatMoney(item.totalSpent)}
                  </Txt>
                }
                accessibilityLabel={`${item.customerName}, ${plural(item.orderCount, "order")}, ${formatMoney(item.totalSpent)}`}
                onPress={() => setOpen(item)}
              />
            </View>
          )}
        />
      )}
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open?.customerName ?? "Customer"}>
        {open ? <Customer customer={open} onLeave={() => setOpen(null)} /> : <View />}
      </Sheet>
    </SellerScreen>
  );
}

function Face({ name }: { name: string }) {
  const { fill, ink } = clothFor(name);
  const letters = name.split(/\s+/).map((word) => word[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <View style={[styles.face, { backgroundColor: fill }]}>
      <Txt variant="label" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
        {letters}
      </Txt>
    </View>
  );
}

/** What they have spent, a way to reach them, and what they bought. */
function Customer({ customer, onLeave }: { customer: VendorCustomer; onLeave: () => void }) {
  const phone = phoneForDialer(customer.customerPhone);
  const orders = useSellerQuery(`customer-orders:${customer.customerKey}`, async (token) => {
    const queues = await Promise.all((["new", "active", "done"] as const).map((queue) => listVendorOrders(token, { queue, q: customer.customerName })));
    const found = queues.flat().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    // The search matches names and numbers alike, and two people can share a name.
    return found.filter((order) => order.customerName === customer.customerName && (!phone || phoneForDialer(order.customerPhone) === phone));
  });
  const address = orders.data?.[0];
  const place = address ? [address.addressStreet, address.addressCity, address.addressRegion].filter(Boolean).join(", ") : "";
  return (
    <View style={styles.sheet}>
      <ClothPanel
        tone="maize"
        eyebrow="Spent with you"
        number={formatMoney(customer.totalSpent)}
        body={`${plural(customer.orderCount, "order")}, about ${formatMoney(customer.orderCount ? customer.totalSpent / customer.orderCount : 0)} each`}
      />
      {phone ? (
        <View style={styles.reach}>
          <Button label="Call" icon="phone" accessibilityLabel={`Call ${customer.customerPhone}`} onPress={() => void Linking.openURL(`tel:${phone}`)} style={styles.grow} />
          <Button label="Text" icon="message-square" variant="outline" accessibilityLabel={`Text ${customer.customerPhone}`} onPress={() => void Linking.openURL(`sms:${phone}`)} style={styles.grow} />
        </View>
      ) : (
        <Txt color="muted">No phone number on file.</Txt>
      )}
      <View>
        {customer.customerPhone ? <FigureLine label="Phone" value={customer.customerPhone} /> : null}
        <FigureLine label="Last order" value={customer.lastOrderAt ? longDay(customer.lastOrderAt) : "None"} last={!place} />
        {place ? <FigureLine label="Last delivered to" value={place} last /> : null}
      </View>
      <SellerSection title="Recent orders" gap={4}>
        {orders.error && !orders.data ? (
          <ErrorState error={orders.error} onRetry={() => void orders.refresh()} />
        ) : !orders.data ? (
          <RowSkeleton />
        ) : orders.data.length ? (
          <View style={styles.wide}>
            {orders.data.map((order, index, all) => (
              <ListRow
                key={order.id}
                title={order.orderNumber}
                description={`${longDay(order.placedAt)}, ${formatMoney(order.totalAmount)}`}
                trailing={<Badge label={vendorOrderStatusLabel(order)} tone={vendorOrderStatusTone(order)} />}
                divider={index < all.length - 1}
                onPress={() => {
                  onLeave();
                  router.push(`/vendor/orders/${order.id}` as never);
                }}
              />
            ))}
          </View>
        ) : (
          <Txt color="muted">No recent orders under this name.</Txt>
        )}
      </SellerSection>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: 14, paddingTop: 8, paddingBottom: 8 },
  face: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  reach: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  foot: { gap: 10, paddingVertical: 16 },
  sheet: { gap: 20 },
  wide: { marginHorizontal: -16 },
});
