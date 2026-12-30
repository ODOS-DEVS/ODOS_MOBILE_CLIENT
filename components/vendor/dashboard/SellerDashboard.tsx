import {
  Badge,
  Chip,
  ChipRow,
  ErrorState,
  formatMoney,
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
import { Reveal } from "@/components/brand/Reveal";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { SetupChecklist } from "@/components/vendor/dashboard/SetupChecklist";
import { ServiceWorkSections } from "@/components/vendor/dashboard/ServiceWork";
import { OrderRow } from "@/components/vendor/orders/OrderRow";
import { useNextStep } from "@/components/vendor/orders/ReadyInSheet";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useSellerSetup } from "@/hooks/useSellerSetup";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerSales, getSellerTotals, getServiceWork, type SalesPoint, type SellerSales } from "@/services/sellerInsightsService";
import { getEarnings } from "@/services/vendorMoneyService";
import { getVendorOrderSummary, listVendorOrders } from "@/services/vendorOrdersService";
import { useStoreStore } from "@/stores/storeStore";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorOrder } from "@/types/vendorOrder";
import { plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const open = (href: string) => router.push(href as never);
const openOrder = (order: VendorOrder) => open(`/vendor/orders/${order.id}`);

type Todo = { label: string; count: number; icon: IconName; href: string; tone: "danger" | "warning" | "muted" };

/** What needs doing now, then the money made today. Everything slower lives on its own page. */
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
            variant="soft"
            count={isSelling ? unreadCount : 0}
            label={isSelling && unreadCount ? "Messages, unread" : "Messages"}
            onPress={() => open("/vendor/chats")}
          />
          <IconButton icon="bell" variant="soft" label="Notifications" onPress={() => open("/vendor/notifications")} />
          <SellerMenuButton />
        </>
      }
    >
      <Today />
    </SellerScreen>
  );
}

function Today() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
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
  const setup = useSellerSetup();

  const refresh = () => {
    void fetchStoreProfile(session);
    for (const query of [totals, summary, waiting, sales, earnings, work]) void query.refresh();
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
  const jobs: { label: string; count: number; href: string }[] = products
    ? [
        { label: "To accept", count: accept, href: "/vendor/orders?tab=new" },
        { label: "To pack", count: pack, href: s?.byStatus.processing ? "/vendor/orders?tab=active" : "/vendor/orders?tab=new" },
        { label: "Packed", count: ready, href: "/vendor/orders?tab=active" },
      ]
    : [
        { label: "To answer", count: w?.awaitingAnswer ?? 0, href: "/vendor/bookings" },
        { label: "To price", count: w?.quotesToPrice.length ?? 0, href: "/vendor/bookings" },
        { label: "Coming up", count: w?.diary.length ?? 0, href: "/vendor/bookings" },
      ];

  const todos: Todo[] = (
    [
      { label: "Late orders", count: late, icon: "timer", href: "/vendor/orders?tab=overdue", tone: "danger" },
      { label: "Customers asking to cancel", count: s?.cancellationRequests ?? 0, icon: "circle-x", href: "/vendor/orders", tone: "warning" },
      { label: "Bookings to answer", count: products ? (w?.awaitingAnswer ?? 0) : 0, icon: "calendar-clock", href: "/vendor/bookings", tone: "danger" },
      { label: "Quotes to price", count: products ? (w?.quotesToPrice.length ?? 0) : 0, icon: "message-square", href: "/vendor/bookings", tone: "danger" },
      { label: "Returns to deal with", count: sales.data?.openReturns ?? 0, icon: "rotate-ccw", href: "/vendor/returns", tone: "warning" },
      { label: "Out of stock", count: products ? t.outOfStockCount : 0, icon: "package-x", href: "/vendor/inventory?show=out", tone: "danger" },
      { label: "Running low", count: products ? t.lowStockCount : 0, icon: "triangle-alert", href: "/vendor/inventory?show=low", tone: "warning" },
      { label: "Service listings to fix", count: w?.listings.filter((listing) => listing.status === "rejected").length ?? 0, icon: "wrench", href: "/vendor/services", tone: "warning" },
    ] satisfies Todo[]
  ).filter((todo) => todo.count > 0);

  // Only a full set of answers can say there is nothing to do.
  const sure = (!products || s) && (!services || w);
  const count = products ? accept + pack + ready : jobs[0].count + jobs[1].count;
  const headline = count > 0 ? `${plural(count, products ? "order" : "request")} ${count === 1 ? "needs" : "need"} you` : sure ? "All caught up" : "Today";
  const after = () => {
    void waiting.refresh();
    void summary.refresh();
  };

  return (
    <SellerScroll onRefresh={refresh} isRefreshing={totals.isRefreshing} gap={28}>
      <Reveal style={styles.now}>
        <Txt variant="heading">{headline}</Txt>
        {sure ? null : (
          <Txt color="muted">{summary.error || work.error ? "We couldn’t check everything. Pull down to try again." : "Checking what’s new"}</Txt>
        )}
        <View style={styles.jobs}>
          {jobs.map((job, index) => (
            <Job key={job.label} {...job} loud={index === 0 && job.count > 0} />
          ))}
        </View>
      </Reveal>

      {store?.isOnVacation || t.isOnVacation ? (
        <RowGroup soft>
          <ListRow icon="sun" title="Your store isn’t taking orders" description="Vacation mode is on. Turn it off when you’re back." onPress={() => open("/vendor/store")} />
        </RowGroup>
      ) : null}

      {setup.steps ? <SetupChecklist steps={setup.steps} onHide={setup.hide} /> : null}

      {products && sales.data ? (
        <Reveal order={1}>
          <MoneyToday sales={sales.data} />
        </Reveal>
      ) : null}

      {waiting.data?.length ? (
        <SellerSection title="Next up" actionLabel="All orders" onAction={() => open("/vendor/orders")}>
          <View>
            {waiting.data.map((order) => (
              <OrderRow key={order.id} order={order} busy={busyIds.includes(order.id)} onOpen={openOrder} onAdvance={(row) => void go([row], after)} />
            ))}
          </View>
        </SellerSection>
      ) : null}

      {todos.length > 0 ? (
        <SellerSection title="Also waiting">
          <RowGroup soft>
            {todos.map((todo) => (
              <ListRow
                key={todo.label}
                title={todo.label}
                leading={<Icon name={todo.icon} size={20} color={colors[todo.tone]} />}
                trailing={<Badge label={String(todo.count)} tone={todo.tone === "muted" ? "neutral" : todo.tone} />}
                accessibilityLabel={`${todo.label}, ${todo.count}`}
                onPress={() => open(todo.href)}
              />
            ))}
          </RowGroup>
        </SellerSection>
      ) : null}

      {w ? <ServiceWorkSections work={w} /> : null}

      <ChipRow inset={horizontalPadding} style={{ marginHorizontal: -horizontalPadding }}>
        {products ? <Chip icon="plus" label="Add product" onPress={() => open("/vendor/products/new")} /> : null}
        {services ? <Chip icon="wrench" label="Add service" onPress={() => open("/vendor/services")} /> : null}
        {products ? <Chip icon="ticket" label="Create voucher" onPress={() => open("/vendor/vouchers?new=1")} /> : null}
        {store ? <Chip icon="store" label="View store" onPress={() => open(`/screens/stores/${store.id}`)} /> : null}
      </ChipRow>

      <RowGroup soft>
        {earnings.data ? (
          <ListRow
            icon="wallet"
            title={earnings.data.withdrawable > 0 ? `${formatMoney(earnings.data.withdrawable)} to withdraw` : "Your earnings"}
            description={earnings.data.held > 0 ? `${formatMoney(earnings.data.held)} on hold until return windows close` : undefined}
            onPress={() => open("/vendor/wallet")}
          />
        ) : null}
        {products ? <ListRow icon="chart-column" title="How your store is doing" onPress={() => open("/vendor/analytics")} /> : null}
        {products && !services && store ? (
          <ListRow icon="wrench" title="Do you also offer services?" description="Take bookings alongside your products." onPress={() => open("/vendor/services")} />
        ) : null}
      </RowGroup>
      {sheet}
    </SellerScroll>
  );
}

/** One kind of work and how much of it there is. */
function Job({ label, count, href, loud }: { label: string; count: number; href: string; loud: boolean }) {
  const { colors } = useTheme();
  const ink = loud ? cloth.dot.ink : count ? colors.foreground : colors.muted;
  return (
    <Press
      onPress={() => {
        haptic.tap();
        open(href);
      }}
      accessibilityLabel={`${label}, ${count}`}
      style={[styles.job, { backgroundColor: loud ? cloth.dot.fill : colors.surfaceMuted }]}
    >
      <Txt variant="display" tabular maxFontSizeMultiplier={1.2} style={{ color: ink }}>
        {count}
      </Txt>
      <Txt variant="label" maxFontSizeMultiplier={1.3} style={{ color: ink }}>
        {label}
      </Txt>
    </Press>
  );
}

/** Today's sales, with the week behind them. It opens the full figures. */
function MoneyToday({ sales }: { sales: SellerSales }) {
  return (
    <Press
      sink={0.985}
      onPress={() => open("/vendor/analytics")}
      accessibilityLabel={`Sales today, ${formatMoney(sales.todaySales)} from ${plural(sales.todayOrders, "order")}. ${formatMoney(sales.weekSales)} this week`}
      accessibilityHint="Opens your analytics"
    >
      <ClothPanel
        tone="maize"
        eyebrow="Sales today"
        number={formatMoney(sales.todaySales)}
        body={`${sales.todayOrders ? `From ${plural(sales.todayOrders, "order")}` : "No orders yet"}, ${formatMoney(sales.weekSales)} this week`}
      >
        <WeekBars points={sales.points.slice(-7)} />
      </ClothPanel>
    </Press>
  );
}

/** Seven days side by side, today last. The words above say the figures. */
function WeekBars({ points }: { points: SalesPoint[] }) {
  const most = Math.max(...points.map((point) => point.sales), 0);
  if (!most) return null;
  const { ink } = cloth.maize;
  return (
    <View style={styles.bars}>
      {points.map((point, index) => (
        <View key={point.date} style={styles.day}>
          <View style={[styles.bar, { height: Math.max(4, (point.sales / most) * 56), backgroundColor: ink, opacity: index === points.length - 1 ? 1 : 0.28 }]} />
          <Txt variant="caption" maxFontSizeMultiplier={1.1} style={{ color: ink }}>
            {new Date(`${point.date.slice(0, 10)}T12:00:00Z`).toUTCString().slice(0, 1)}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function TodaySkeleton() {
  return (
    <SellerScroll>
      <Skeleton height={36} width="70%" />
      <View style={styles.jobs}>
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} round={radius.lg} style={styles.job} />
        ))}
      </View>
      <Skeleton height={190} round={radius.xl} />
      <Skeleton height={180} round={radius.xl} />
    </SellerScroll>
  );
}

const styles = StyleSheet.create({
  now: { gap: 14 },
  jobs: { flexDirection: "row", gap: 10 },
  job: { flex: 1, minHeight: 104, borderRadius: radius.lg, borderCurve: "continuous", padding: 14, justifyContent: "space-between" },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 14 },
  day: { flex: 1, alignItems: "center", gap: 6 },
  bar: { alignSelf: "stretch", borderRadius: 6 },
});
