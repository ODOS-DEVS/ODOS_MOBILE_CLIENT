import {
  Badge,
  ErrorState,
  formatMoney,
  formatPrice,
  haptic,
  Icon,
  IconButton,
  ListRow,
  Press,
  RowGroup,
  Skeleton,
  Txt,
  type IconName,
} from "@/components/ui";
import { SetupChecklist } from "@/components/vendor/dashboard/SetupChecklist";
import { ServiceWorkSections } from "@/components/vendor/dashboard/ServiceWork";
import { OrderRow } from "@/components/vendor/orders/OrderRow";
import { useNextStep } from "@/components/vendor/orders/ReadyInSheet";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { FigureGroup, SellerSection, type SmallFigure } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useSellerSetup } from "@/hooks/useSellerSetup";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerSales, getSellerTotals, getServiceWork, type SalesPoint, type SellerSales } from "@/services/sellerInsightsService";
import { getEarnings, listVendorReturns } from "@/services/vendorMoneyService";
import { getVendorOrderSummary, listVendorOrders } from "@/services/vendorOrdersService";
import { useStoreStore } from "@/stores/storeStore";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import type { VendorOrder } from "@/types/vendorOrder";
import { vendorReturnNeedsShop } from "@/utils/vendorReturns";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const open = (href: string) => router.push(href as never);
const openOrder = (order: VendorOrder) => open(`/vendor/orders/${order.id}`);

type Todo = { label: string; count: number; icon: IconName; href: string; tone?: "danger" | "warning" };

/** Today’s figures, then what needs doing. Everything slower lives on its own page. */
export function SellerDashboard({ tab = false }: { tab?: boolean }) {
  const name = useStoreStore((state) => state.storeProfile?.name);
  const { unreadCount, isSelling } = useChatInbox();
  return (
    <SellerScreen
      tab={tab}
      title="Today"
      subtitle={name}
      actions={
        <>
          <IconButton
            icon="message-circle"
            count={isSelling ? unreadCount : 0}
            label={isSelling && unreadCount ? "Messages, unread" : "Messages"}
            onPress={() => open("/vendor/chats")}
          />
          <IconButton icon="bell" label="Notifications" onPress={() => open("/vendor/notifications")} />
          <SellerMenuButton />
        </>
      }
    >
      <Today />
    </SellerScreen>
  );
}

function Today() {
  const { session } = useVendorSession();
  const store = useStoreStore((state) => state.storeProfile);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);
  const busyIds = useVendorOrdersStore((state) => state.busyIds);
  const { go, sheet } = useNextStep();
  const products = !store || store.offerings.includes("products");
  const services = Boolean(store?.offerings.includes("services"));

  const totals = useSellerQuery("totals", getSellerTotals);
  const summary = useSellerQuery(products ? "order-summary" : null, getVendorOrderSummary);
  const waiting = useSellerQuery(products ? "new-orders" : null, (token) => listVendorOrders(token, { queue: "new", limit: 3, offset: 0 }));
  const sales = useSellerQuery(products ? "sales:7d" : null, (token) => getSellerSales(token, "7d"));
  const earnings = useSellerQuery("earnings", getEarnings);
  const work = useSellerQuery(services ? "service-work" : null, getServiceWork);
  const returns = useSellerQuery(products ? "returns" : null, listVendorReturns);
  const setup = useSellerSetup();

  const refresh = () => {
    void fetchStoreProfile(session);
    for (const query of [totals, summary, waiting, sales, earnings, work, returns]) void query.refresh();
  };

  if (!totals.data && totals.error) return <ErrorState error={totals.error} onRetry={refresh} />;
  const t = totals.data;
  if (!t) return <TodaySkeleton />;
  const s = summary.data;
  const w = work.data;

  const accept = s?.byStatus.pending ?? t.pendingOrders;
  const pack = (s?.byStatus.confirmed ?? 0) + (s?.byStatus.processing ?? 0);
  const ready = s?.byStatus.ready ?? 0;
  const late = s?.overdue ?? 0;
  const answer = w?.awaitingAnswer ?? 0;
  const quotes = w?.quotesToPrice.length ?? 0;
  const packing = s?.byStatus.processing ? "/vendor/orders?tab=active" : "/vendor/orders?tab=new";

  const todos = (
    [
      { label: "Late orders", count: late, icon: "timer", href: "/vendor/orders?tab=overdue", tone: "danger" },
      { label: "Orders to accept", count: products ? accept : 0, icon: "shopping-bag", href: "/vendor/orders?tab=new", tone: "warning" },
      { label: "Orders to pack", count: products ? pack : 0, icon: "package", href: packing },
      { label: "Packed, ready to go", count: products ? ready : 0, icon: "package-check", href: "/vendor/orders?tab=active" },
      { label: "Customers asking to cancel", count: s?.cancellationRequests ?? 0, icon: "circle-x", href: "/vendor/orders", tone: "warning" },
      { label: "Bookings to answer", count: answer, icon: "calendar-clock", href: "/vendor/bookings", tone: "warning" },
      { label: "Quotes to price", count: quotes, icon: "message-square", href: "/vendor/bookings?queue=quotes", tone: "warning" },
      { label: "Returns to deal with", count: returns.data?.filter((entry) => vendorReturnNeedsShop(entry.status)).length ?? 0, icon: "rotate-ccw", href: "/vendor/returns", tone: "warning" },
      { label: "Out of stock", count: products ? t.outOfStockCount : 0, icon: "package-x", href: "/vendor/inventory?show=out", tone: "danger" },
      { label: "Running low", count: products ? t.lowStockCount : 0, icon: "triangle-alert", href: "/vendor/inventory?show=low" },
      { label: "Service listings to fix", count: w?.listings.filter((listing) => listing.status === "rejected").length ?? 0, icon: "wrench", href: "/vendor/services", tone: "warning" },
    ] satisfies Todo[] as Todo[]
  ).filter((todo) => todo.count > 0);

  // Only a full set of answers can say there is nothing to do.
  const sure = (!products || s) && (!services || w);
  const unsure = summary.error || work.error ? "We couldn’t check everything. Pull down to try again." : "Checking what’s new";
  const after = () => {
    void waiting.refresh();
    void summary.refresh();
  };

  return (
    <SellerScroll onRefresh={refresh} isRefreshing={totals.isRefreshing}>
      {products ? sales.data ? <SalesToday sales={sales.data} /> : sales.error ? null : <Skeleton height={FIGURES_HEIGHT} round={radius.lg} /> : null}
      {products ? null : (
        <FigureGroup
          figures={[
            { label: "To answer", value: String(answer), onPress: () => open("/vendor/bookings") },
            { label: "To price", value: String(quotes), onPress: () => open("/vendor/bookings?queue=quotes") },
            { label: "Coming up", value: String(w?.diary.length ?? 0), onPress: () => open("/vendor/bookings") },
          ]}
        />
      )}

      {store?.isOnVacation || t.isOnVacation ? (
        <RowGroup>
          <ListRow icon="sun" title="Your shop isn’t taking orders" description="Vacation mode is on. Turn it off when you’re back." onPress={() => open("/vendor/store")} />
        </RowGroup>
      ) : null}

      {setup.steps ? <SetupChecklist steps={setup.steps} onHide={setup.hide} /> : null}

      <SellerSection title="Needs you" description={sure ? undefined : unsure}>
        {todos.length ? (
          <RowGroup>
            {todos.map(({ label, count, icon, href, tone }, index) => (
              <ListRow
                key={label}
                icon={icon}
                title={label}
                divider={index < todos.length - 1}
                trailing={<Badge label={String(count)} tone={tone} />}
                accessibilityLabel={`${label}, ${count}`}
                onPress={() => open(href)}
                style={styles.todo}
              />
            ))}
          </RowGroup>
        ) : sure ? (
          <RowGroup>
            <ListRow icon="circle-check" title="All caught up" description="New work shows here as it comes in." />
          </RowGroup>
        ) : null}
      </SellerSection>

      <Shortcuts
        items={[
          ...(products ? [{ icon: "plus", label: "Add product", href: "/vendor/products/new" } as const] : []),
          ...(services ? [{ icon: "wrench", label: "Add service", href: "/vendor/services" } as const] : []),
          ...(products ? [{ icon: "ticket", label: "New voucher", href: "/vendor/vouchers?new=1" } as const] : []),
          ...(store ? [{ icon: "store", label: "View shop", href: `/screens/stores/${store.id}` } as const] : []),
        ]}
      />

      {waiting.data?.length ? (
        <SellerSection title="Next up" actionLabel="All orders" onAction={() => open("/vendor/orders")}>
          <View style={styles.orders}>
            {waiting.data.map((order) => (
              <OrderRow key={order.id} order={order} busy={busyIds.includes(order.id)} onOpen={openOrder} onAdvance={(row) => void go([row], after)} />
            ))}
          </View>
        </SellerSection>
      ) : null}

      {w ? <ServiceWorkSections work={w} /> : null}

      <RowGroup>
        {earnings.data ? (
          <ListRow
            icon="wallet"
            title="Earnings"
            description={earnings.data.held > 0 ? `${formatMoney(earnings.data.held)} on hold until return windows close` : undefined}
            value={earnings.data.withdrawable > 0 ? formatMoney(earnings.data.withdrawable) : undefined}
            accessibilityLabel={`Earnings, ${formatMoney(earnings.data.withdrawable)} to withdraw`}
            divider={products}
            onPress={() => open("/vendor/wallet")}
          />
        ) : null}
        {products ? <ListRow icon="chart-column" title="Analytics" divider={!services && Boolean(store)} onPress={() => open("/vendor/analytics")} /> : null}
        {products && !services && store ? (
          <ListRow icon="wrench" title="Do you also offer services?" description="Take bookings alongside your products." onPress={() => open("/vendor/services")} />
        ) : null}
      </RowGroup>
      {sheet}
    </SellerScroll>
  );
}

/** What a shop opens most, a thumb’s width each. */
function Shortcuts({ items }: { items: { icon: IconName; label: string; href: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tiles, { borderColor: colors.line }]}>
      {items.map(({ icon, label, href }) => (
        <Press
          key={label}
          onPress={() => {
            haptic.tap();
            open(href);
          }}
          sink={0.93}
          accessibilityLabel={label}
          style={styles.tile}
        >
          <Icon name={icon} size={22} filled={false} />
          <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.5}>
            {label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

/** Today’s sales, with the week behind them. Each figure opens the full ones. */
function SalesToday({ sales }: { sales: SellerSales }) {
  const toAnalytics = () => open("/vendor/analytics");
  const figures: SmallFigure[] = [
    { label: "Sales today", value: formatPrice(sales.todaySales), onPress: toAnalytics },
    { label: "Orders today", value: String(sales.todayOrders), onPress: toAnalytics },
    { label: "This week", value: formatPrice(sales.weekSales), onPress: toAnalytics },
  ];
  return (
    <FigureGroup figures={figures}>
      <WeekBars points={sales.points.slice(-7)} />
    </FigureGroup>
  );
}

/** Seven days side by side, today last. The figures above say the same in words. */
function WeekBars({ points }: { points: SalesPoint[] }) {
  const { colors } = useTheme();
  const most = Math.max(...points.map((point) => point.sales), 0);
  if (!most) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Sales over the last ${points.length} days. The most in a day was ${formatMoney(most)}.`} style={[styles.bars, { borderColor: colors.line }]}>
      {points.map((point, index) => {
        const today = index === points.length - 1;
        return (
          <View key={point.date} style={styles.day}>
            <View style={[styles.bar, { height: point.sales ? Math.max(4, (point.sales / most) * BARS_HEIGHT) : 2, backgroundColor: point.sales ? colors.chart1 : colors.chartGrid }]} />
            <Txt variant="caption" weight={today ? "bold" : "medium"} color={today ? "foreground" : "muted"} maxFontSizeMultiplier={1.1}>
              {new Date(`${point.date.slice(0, 10)}T12:00:00Z`).toUTCString().slice(0, 3)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

function TodaySkeleton() {
  return (
    <SellerScroll>
      <Skeleton height={FIGURES_HEIGHT} round={radius.lg} />
      <Skeleton height={224} round={radius.lg} />
      <Skeleton height={80} round={radius.lg} />
      <Skeleton height={130} round={radius.lg} />
    </SellerScroll>
  );
}

const BARS_HEIGHT = 48;
const FIGURES_HEIGHT = 158;

const styles = StyleSheet.create({
  todo: { minHeight: 50 },
  orders: { gap: 12 },
  tiles: { flexDirection: "row", borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingVertical: 10 },
  tile: { flex: 1, minWidth: 0, minHeight: 60, alignItems: "center", gap: 7, paddingTop: 6, paddingHorizontal: 4 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 6, borderTopWidth: 1, marginHorizontal: 12, paddingTop: 12, paddingBottom: 10 },
  day: { flex: 1, alignItems: "center", gap: 6 },
  bar: { width: "100%", maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
