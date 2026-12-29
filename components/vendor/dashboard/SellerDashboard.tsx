import {
  Badge,
  Button,
  CardSkeleton,
  Chip,
  ChipRow,
  ErrorState,
  formatMoney,
  IconButton,
  Icon,
  ListRow,
  Media,
  RowGroup,
  Segmented,
  Skeleton,
  Txt,
  type IconName,
} from "@/components/ui";
import { SetupChecklist } from "@/components/vendor/dashboard/SetupChecklist";
import { ServiceWorkSections } from "@/components/vendor/dashboard/ServiceWork";
import { Dimmed, Figure, FigureGrid, orders, SoldProduct } from "@/components/vendor/insights/InsightParts";
import { TrendChart } from "@/components/vendor/insights/TrendChart";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useSellerSetup } from "@/hooks/useSellerSetup";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerInsights, getSellerSales, getSellerTotals, getServiceWork } from "@/services/sellerInsightsService";
import { getEarnings } from "@/services/vendorMoneyService";
import { getVendorOrderSummary, listVendorOrders } from "@/services/vendorOrdersService";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorAnalyticsPeriod } from "@/types/vendor";
import { resolveApiMediaUrl } from "@/utils/media";
import { minutesInWords, PERIODS, plural, share } from "@/utils/sellerFigures";
import { isVendorOrderOverdue, waitLabel } from "@/utils/vendorOrderFulfillment";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const open = (href: string) => router.push(href as never);

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

type Todo = { label: string; count: number; icon: IconName; href: string; tone: "danger" | "warning" | "muted" };

/** What needs doing today comes first; how the shop is doing comes after it. */
export function SellerDashboard({ tab = false }: { tab?: boolean }) {
  return (
    <SellerScreen
      tab={tab}
      title="Dashboard"
      actions={
        <>
          <IconButton icon="bell" label="Notifications" onPress={() => open("/vendor/notifications")} />
          <SellerMenuButton />
        </>
      }
    >
      <DashboardBody />
    </SellerScreen>
  );
}

function DashboardBody() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { session } = useVendorSession();
  const store = useStoreStore((state) => state.storeProfile);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);
  const [period, setPeriod] = useState<VendorAnalyticsPeriod>("30d");
  const products = !store || store.offerings.includes("products");
  const services = Boolean(store?.offerings.includes("services"));

  const totals = useSellerQuery("totals", getSellerTotals);
  const summary = useSellerQuery(products ? "order-summary" : null, getVendorOrderSummary);
  const waiting = useSellerQuery(products ? "new-orders" : null, (token) => listVendorOrders(token, { queue: "new", limit: 3, offset: 0 }));
  const sales = useSellerQuery(products ? `sales:${period}` : null, (token) => getSellerSales(token, period));
  const insights = useSellerQuery(products ? `insights:${period}` : null, (token) => getSellerInsights(token, period));
  const earnings = useSellerQuery("earnings", getEarnings);
  const work = useSellerQuery(services ? "service-work" : null, getServiceWork);
  const setup = useSellerSetup();

  const refreshing = totals.isRefreshing;
  const refresh = () => {
    void fetchStoreProfile(session);
    for (const query of [totals, summary, waiting, sales, insights, earnings, work]) void query.refresh();
  };

  if (!totals.data && totals.error) return <ErrorState error={totals.error} onRetry={refresh} />;
  const t = totals.data;
  if (!t) {
    return (
      <SellerScroll>
        <Skeleton height={56} width="70%" />
        <CardSkeleton />
        <CardSkeleton />
      </SellerScroll>
    );
  }
  const s = summary.data;
  const a = sales.data;
  const i = insights.data;
  const e = earnings.data;
  const w = work.data;
  const words = PERIODS.find((entry) => entry.value === period)!.label;

  const todos: Todo[] = (
    [
      { label: "Orders to confirm", count: s?.byStatus.pending ?? t.pendingOrders, icon: "shopping-bag", href: "/vendor/orders", tone: "danger" },
      { label: `Orders waiting over ${s?.overdueMinutes ?? 45} minutes`, count: s?.overdue ?? 0, icon: "timer", href: "/vendor/orders?tab=overdue", tone: "danger" },
      { label: "Cancellation requests to answer", count: s?.cancellationRequests ?? 0, icon: "circle-x", href: "/vendor/orders", tone: "warning" },
      { label: "Bookings waiting for your answer", count: w?.awaitingAnswer ?? 0, icon: "calendar-clock", href: "/vendor/bookings", tone: "danger" },
      { label: "Quote requests to price", count: w?.quotesToPrice.length ?? 0, icon: "message-square", href: "/vendor/bookings", tone: "danger" },
      { label: "Orders being prepared", count: (s?.byStatus.confirmed ?? 0) + (s?.byStatus.processing ?? 0), icon: "boxes", href: "/vendor/orders?tab=active", tone: "muted" },
      { label: "Packed and ready to go", count: s?.byStatus.ready ?? 0, icon: "package-check", href: "/vendor/orders?tab=active", tone: "muted" },
      { label: "Returns to deal with", count: a?.openReturns ?? 0, icon: "rotate-cw", href: "/vendor/returns", tone: "warning" },
      { label: "Products out of stock", count: products ? t.outOfStockCount : 0, icon: "package-x", href: "/vendor/inventory?show=out", tone: "danger" },
      { label: "Products running low", count: products ? t.lowStockCount : 0, icon: "triangle-alert", href: "/vendor/inventory?show=low", tone: "warning" },
      { label: "Service listings that need changes", count: w?.listings.filter((listing) => listing.status === "rejected").length ?? 0, icon: "wrench", href: "/vendor/services", tone: "warning" },
    ] satisfies Todo[]
  ).filter((todo) => todo.count > 0);
  // Only a full set of answers can say there is nothing to do.
  const sure = (!products || s) && (!services || w);

  return (
    <SellerScroll onRefresh={refresh} isRefreshing={refreshing} gap={32}>
      <View style={styles.hero}>
        <View style={styles.name}>
          <Txt variant="label" weight="regular" color="muted">
            {greeting()}
          </Txt>
          {store?.isOnVacation || t.isOnVacation ? <Badge label="Vacation mode on" tone="warning" /> : null}
        </View>
        <Txt variant="title">{t.storeName}</Txt>
        {products && a ? (
          <Txt color="muted" tabular>
            <Txt weight="semibold" tabular>
              {formatMoney(a.todaySales)}
            </Txt>
            {` today from ${orders(a.todayOrders)}`}
            {a.weekOrders > 0 ? `, ${formatMoney(a.weekSales)} this week` : ""}
          </Txt>
        ) : null}
      </View>

      {store?.isOnVacation ? (
        <RowGroup>
          <ListRow
            icon="sun"
            title="Your store isn’t taking orders"
            description="Vacation mode is on. Turn it off when you’re back."
            onPress={() => open("/vendor/store")}
          />
        </RowGroup>
      ) : null}

      {setup.steps ? <SetupChecklist steps={setup.steps} onHide={setup.hide} /> : null}

      <SellerSection title="Needs your attention">
        {todos.length > 0 ? (
          <RowGroup>
            {todos.map((todo, index) => (
              <ListRow
                key={todo.label}
                title={todo.label}
                leading={<Icon name={todo.icon} size={20} color={colors[todo.tone]} />}
                value={String(todo.count)}
                divider={index < todos.length - 1}
                accessibilityLabel={`${todo.label}, ${todo.count}`}
                onPress={() => open(todo.href)}
              />
            ))}
          </RowGroup>
        ) : (
          <View style={styles.clear}>
            <Icon name={sure ? "badge-check" : "cloud-off"} size={20} color={sure ? colors.success : colors.muted} />
            <Txt color="muted" style={styles.fill}>
              {sure ? "Nothing needs you right now. You’re all caught up." : "We couldn’t check your orders. Pull down to try again."}
            </Txt>
          </View>
        )}
      </SellerSection>

      {waiting.data?.length ? (
        <SellerSection title="New orders" actionLabel="View all" onAction={() => open("/vendor/orders")}>
          <RowGroup>
            {waiting.data.map((order, index) => {
              const late = isVendorOrderOverdue(order);
              return (
                <ListRow
                  key={order.id}
                  title={order.customerName ?? order.orderNumber}
                  description={`${order.items[0]?.title ?? order.orderNumber}${order.items.length > 1 ? ` and ${order.items.length - 1} more` : ""}\n${waitLabel(order)}`}
                  leading={<Media source={resolveApiMediaUrl(order.items[0]?.imageUrl)} name={order.items[0]?.title ?? "Order"} style={styles.photo} />}
                  trailing={
                    <View style={styles.amount}>
                      <Txt variant="label" weight="semibold" tabular>
                        {formatMoney(order.totalAmount)}
                      </Txt>
                      {late ? <Badge label="Late" tone="danger" /> : null}
                    </View>
                  }
                  divider={index < waiting.data!.length - 1}
                  onPress={() => open(`/vendor/orders/${order.id}`)}
                />
              );
            })}
          </RowGroup>
        </SellerSection>
      ) : null}

      {w ? <ServiceWorkSections work={w} /> : null}

      <ChipRow inset={horizontalPadding} style={{ marginHorizontal: -horizontalPadding }}>
        {products ? <Chip icon="plus" label="Add product" onPress={() => open("/vendor/products/new")} /> : null}
        {services ? <Chip icon="wrench" label="Add service" onPress={() => open("/vendor/services")} /> : null}
        {products ? <Chip icon="ticket" label="Create voucher" onPress={() => open("/vendor/vouchers?new=1")} /> : null}
        <Chip icon="wallet" label="Withdraw" onPress={() => open("/vendor/wallet")} />
        {store ? <Chip icon="store" label="View store" onPress={() => open(`/screens/stores/${store.id}`)} /> : null}
      </ChipRow>

      {products ? (
        <SellerSection title="How your store is doing" description={`Compared with the ${words} before.`} gap={20}>
          <Segmented options={PERIODS} value={period} onChange={setPeriod} />
          {sales.error && !a ? (
            <ErrorState error={sales.error} onRetry={() => void sales.refresh()} />
          ) : !a ? (
            <CardSkeleton />
          ) : (
            <Dimmed stale={sales.isStale || insights.isStale} gap={24}>
              <FigureGrid>
                <Figure label="Revenue" value={formatMoney(a.periodSales)} current={i?.sales} previous={i?.previousSales} />
                <Figure label="Orders" value={String(a.periodOrders)} current={i?.orders} previous={i?.previousOrders} />
              </FigureGrid>
              <TrendChart key={period} points={a.points} metric="sales" />
              {i ? (
                <View>
                  {i.averageOrder != null ? <FigureLine label="Average order" value={formatMoney(i.averageOrder)} /> : null}
                  {i.customers > 0 ? <FigureLine label="Repeat customers" value={share(i.returningCustomers, i.customers)} /> : null}
                  {i.confirmMinutes != null ? (
                    <FigureLine label="Time to confirm" value={minutesInWords(i.confirmMinutes)} tone={i.confirmMinutes > 45 ? "warning" : undefined} />
                  ) : null}
                  {i.cancellationRate != null ? (
                    <FigureLine
                      label="Cancelled orders"
                      value={`${(i.cancellationRate * 100).toFixed(1)}%`}
                      tone={i.cancellationRate >= 0.1 ? "danger" : i.cancellationRate >= 0.05 ? "warning" : undefined}
                    />
                  ) : null}
                  <FigureLine
                    label="Rating"
                    value={t.avgRating ? `${t.avgRating.toFixed(1)} from ${plural(t.reviewCount, "review")}` : "No reviews yet"}
                    last
                  />
                </View>
              ) : null}
            </Dimmed>
          )}
          <Button label="See all analytics" variant="outline" onPress={() => open("/vendor/analytics")} />
        </SellerSection>
      ) : null}

      {products && a?.topProducts.length ? (
        <SellerSection title="Best sellers" description={`Last ${words}`}>
          <Dimmed stale={sales.isStale} gap={16}>
            {a.topProducts.slice(0, 5).map((product) => (
              <SoldProduct
                key={product.productId}
                name={product.name}
                imageUrl={product.imageUrl}
                revenue={formatMoney(product.revenue)}
                facts={[`${product.unitsSold} sold`]}
                part={product.revenue}
                whole={a.periodSales}
              />
            ))}
          </Dimmed>
        </SellerSection>
      ) : null}

      {e ? (
        <SellerSection title="Earnings" actionLabel="Open" onAction={() => open("/vendor/wallet")}>
          <View>
            <FigureLine label="Ready to withdraw" value={formatMoney(e.withdrawable)} tone={e.withdrawable > 0 ? "success" : undefined} />
            {e.held > 0 ? <FigureLine label="On hold until return windows close" value={formatMoney(e.held)} /> : null}
            {e.pendingWithdrawals > 0 ? <FigureLine label="On its way to you" value={formatMoney(e.pendingWithdrawals)} /> : null}
            <FigureLine label="Earned so far" value={formatMoney(e.lifetime)} last />
          </View>
        </SellerSection>
      ) : null}

      {products && !services && store ? (
        <RowGroup>
          <ListRow
            icon="wrench"
            title="Do you also offer services?"
            description="Take bookings alongside your products."
            onPress={() => open("/vendor/services")}
          />
        </RowGroup>
      ) : null}
    </SellerScroll>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { gap: 4 },
  name: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  clear: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  photo: { width: 44, height: 44, borderRadius: 10 },
  amount: { alignItems: "flex-end", gap: 6 },
});
