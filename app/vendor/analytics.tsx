import { Reveal } from "@/components/brand/Reveal";
import { Button, CardSkeleton, Chip, ErrorState, formatMoney, Segmented, ShowMoreButton, Skeleton, Txt } from "@/components/ui";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { PromoResults } from "@/components/vendor/insights/PromoResults";
import { Answer, Bar, Dimmed, Figure, FigureGrid, OrderPipeline, orders, SoldProduct, WeekColumns } from "@/components/vendor/insights/InsightParts";
import { TrendChart } from "@/components/vendor/insights/TrendChart";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { FigureLine } from "@/components/vendor/SellerSection";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerInsights, getSellerSales } from "@/services/sellerInsightsService";
import { fetchVendorProductPerformance } from "@/services/sellerStockService";
import { fetchVendorPromoOverview } from "@/services/vendorService";
import { useStoreStore } from "@/stores/storeStore";
import type { VendorAnalyticsPeriod } from "@/types/vendor";
import { longDay, minutesInWords, periodDays, PERIODS, plural, WEEKDAYS } from "@/utils/sellerFigures";
import { shortDay } from "@/utils/shortDate";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

type Sort = "revenue" | "units" | "orders";
const SHOWN = 5;
const SORTS: { value: Sort; label: string }[] = [
  { value: "revenue", label: "Most money" },
  { value: "units", label: "Most sold" },
  { value: "orders", label: "Most orders" },
];

/** "12% more than the 30 days before", or nothing when there was nothing to compare with. */
function compared(now: number, before: number, words: string) {
  if (before <= 0) return now > 0 ? `You sold nothing in the ${words} before.` : null;
  const change = Math.round(((now - before) / before) * 100);
  if (change === 0) return `The same as the ${words} before.`;
  if (change >= 200) return `${Math.round(now / before)} times the ${words} before.`;
  return `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than the ${words} before.`;
}

export default function VendorAnalyticsScreen() {
  return (
    <SellerScreen>
      <Analytics />
    </SellerScreen>
  );
}

function Analytics() {
  const { session } = useVendorSession();
  const catalogue = useStoreStore((state) => state.products);
  const fetchProducts = useStoreStore((state) => state.fetchProducts);
  const [period, setPeriod] = useState<VendorAnalyticsPeriod>("30d");
  const [metric, setMetric] = useState<"sales" | "orders">("sales");
  const [sort, setSort] = useState<Sort>("revenue");
  const [all, setAll] = useState(false);
  const words = PERIODS.find((entry) => entry.value === period)!.label;

  const sales = useSellerQuery(`sales:${period}`, (token) => getSellerSales(token, period));
  const insights = useSellerQuery(`insights:${period}`, (token) => getSellerInsights(token, period));
  const performance = useSellerQuery(`performance:${period}`, () => fetchVendorProductPerformance(session, { days: periodDays[period] }));
  const promos = useSellerQuery(`promos:${period}`, () => fetchVendorPromoOverview(session, periodDays[period]));

  // Performance rows carry ids only; the names and photos come from the catalogue.
  useEffect(() => {
    if (session.accessToken && catalogue.length === 0) void fetchProducts(session);
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.accessToken]);

  const rows = useMemo(() => {
    const byId = new Map(catalogue.map((product) => [product.id, product]));
    const key = { revenue: "grossSales", units: "unitsSold", orders: "orderCount" }[sort] as "grossSales" | "unitsSold" | "orderCount";
    return Object.values(performance.data ?? {})
      .map((row) => ({ ...row, product: byId.get(row.productId) }))
      .sort((x, y) => y[key] - x[key]);
  }, [catalogue, performance.data, sort]);

  const refresh = () => {
    for (const query of [sales, insights, performance, promos]) void query.refresh();
  };
  const a = sales.data;
  const i = insights.data;
  const total = rows.reduce((sum, row) => sum + row.grossSales, 0);
  const best = i?.weekdays.reduce<(typeof i.weekdays)[number] | null>((top, day) => (day.sales > (top?.sales ?? 0) ? day : top), null);
  const cities = [...(i?.cities ?? [])].sort((x, y) => y.orders - x.orders);
  const top = rows[0];

  return (
    <SellerScroll onRefresh={refresh} isRefreshing={sales.isRefreshing} gap={44}>
      <View style={styles.top}>
        <Txt variant="title">How it’s going</Txt>
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />
        {sales.error && !a ? (
          <ErrorState error={sales.error} onRetry={refresh} />
        ) : !a ? (
          <Skeleton height={150} round={28} />
        ) : (
          <Reveal>
            <Dimmed stale={sales.isStale || insights.isStale}>
              <ClothPanel
                tone="maize"
                eyebrow={`You sold, in ${words}`}
                number={formatMoney(a.periodSales)}
                body={[a.periodOrders ? `From ${orders(a.periodOrders)}.` : "No orders yet.", i ? compared(i.sales, i.previousSales, words) : null].filter(Boolean).join(" ")}
              />
            </Dimmed>
          </Reveal>
        )}
      </View>

      {a ? (
        <Dimmed stale={sales.isStale} gap={18}>
          <View style={styles.chips}>
            <Chip label="Money" selected={metric === "sales"} onPress={() => setMetric("sales")} />
            <Chip label="Orders" selected={metric === "orders"} onPress={() => setMetric("orders")} />
          </View>
          <TrendChart key={`${period}${metric}`} points={a.points} metric={metric} />
          <Txt variant="small" color="muted">{`${orders(a.todayOrders)} today, ${a.weekOrders} this week.`}</Txt>
          {i ? (
            <FigureGrid>
              {i.averageOrder != null ? <Figure label="A usual order" value={formatMoney(i.averageOrder)} current={i.averageOrder} previous={i.previousAverageOrder} /> : null}
              <Figure label="Items sold" value={i.unitsSold.toLocaleString("en-GH")} />
            </FigureGrid>
          ) : null}
        </Dimmed>
      ) : null}

      {performance.error && !performance.data ? (
        <ErrorState error={performance.error} onRetry={() => void performance.refresh()} />
      ) : !performance.data ? (
        <CardSkeleton />
      ) : (
        <Answer question="What sells best?" answer={top ? (top.product?.name ?? "A product you removed") : `Nothing sold in these ${words}`}>
          {top ? (
            <>
              <View style={styles.chips}>
                {SORTS.map((entry) => (
                  <Chip key={entry.value} label={entry.label} selected={sort === entry.value} onPress={() => setSort(entry.value)} />
                ))}
              </View>
              <Dimmed stale={performance.isStale} gap={18}>
                {(all ? rows : rows.slice(0, SHOWN)).map((row) => (
                  <SoldProduct
                    key={row.productId}
                    name={row.product?.name ?? "Removed product"}
                    imageUrl={row.product?.imageUrl ?? null}
                    revenue={formatMoney(row.grossSales)}
                    facts={[
                      `${row.unitsSold} sold`,
                      orders(row.orderCount),
                      ...(row.product ? [row.product.stock > 0 ? `${row.product.stock} left` : "out of stock"] : []),
                      ...(row.lastSoldAt ? [`last on ${shortDay(row.lastSoldAt)}`] : []),
                    ]}
                    part={row.grossSales}
                    whole={total}
                  />
                ))}
              </Dimmed>
              {!all && rows.length > SHOWN ? <ShowMoreButton remainingCount={rows.length - SHOWN} onPress={() => setAll(true)} /> : null}
            </>
          ) : null}
        </Answer>
      )}

      {insights.error && !i ? (
        <ErrorState error={insights.error} onRetry={() => void insights.refresh()} />
      ) : i ? (
        <Dimmed stale={insights.isStale} gap={44}>
          {best ? (
            <Answer question="When do people buy?" answer={`${WEEKDAYS[best.weekday]} is your best day`}>
              <WeekColumns key={period} days={i.weekdays} />
            </Answer>
          ) : null}

          {i.customers > 0 ? (
            <Answer question="Do people come back?" answer={i.returningCustomers ? `${i.returningCustomers} of ${plural(i.customers, "customer")} bought before` : `All ${i.customers} are new customers`}>
              <View style={styles.bars}>
                <Bar label="Bought before" value={String(i.returningCustomers)} fraction={i.returningCustomers / i.customers} />
                <Bar label="New" value={String(i.newCustomers)} fraction={i.newCustomers / i.customers} />
              </View>
              <Txt variant="small" color="muted">{`${(i.orders / i.customers).toFixed(1)} orders each, on average.`}</Txt>
            </Answer>
          ) : null}

          {cities.length ? (
            <Answer question="Where do orders go?" answer={cities.length > 1 ? `Mostly ${cities[0].city}` : cities[0].city}>
              <View style={styles.bars}>
                {cities.map((city) => (
                  <Bar key={city.city} label={city.city} value={orders(city.orders)} note={formatMoney(city.sales)} fraction={city.orders / cities[0].orders} />
                ))}
              </View>
            </Answer>
          ) : null}

          <Answer question="How quick are you?" answer={i.confirmMinutes != null ? `You confirm in ${minutesInWords(i.confirmMinutes).toLowerCase()}` : "No orders confirmed yet"}>
            <View>
              {i.confirmMinutes != null ? (
                <FigureLine label={`Time to confirm, over ${orders(i.confirmSample)}`} value={minutesInWords(i.confirmMinutes)} tone={i.confirmMinutes > 45 ? "warning" : undefined} />
              ) : null}
              <FigureLine
                label={i.dispatchSample > 0 ? `Time to send, over ${plural(i.dispatchSample, "package")}` : "Time to send"}
                value={i.dispatchHours != null ? minutesInWords(i.dispatchHours * 60) : "None sent yet"}
              />
              <FigureLine
                label="Cancelled orders"
                value={i.cancellationRate != null ? `${i.cancelledOrders}, or ${(i.cancellationRate * 100).toFixed(1)}%` : String(i.cancelledOrders)}
                tone={i.cancellationRate == null || i.cancellationRate < 0.05 ? undefined : i.cancellationRate >= 0.1 ? "danger" : "warning"}
              />
              <FigureLine label="Returns to answer" value={String(a?.openReturns ?? 0)} tone={a?.openReturns ? "warning" : undefined} last />
            </View>
            {a?.openReturns ? <Button label="Open returns" size="sm" variant="outline" onPress={() => router.push("/vendor/returns" as never)} style={styles.start} /> : null}
          </Answer>

          <Answer question="Where are those orders now?" answer={i.byStatus.delivered || i.byStatus.completed ? `${orders((i.byStatus.delivered ?? 0) + (i.byStatus.completed ?? 0))} delivered` : "None delivered yet"}>
            <OrderPipeline byStatus={i.byStatus} />
          </Answer>
        </Dimmed>
      ) : (
        <CardSkeleton />
      )}

      {promos.data ? <PromoResults overview={promos.data} words={words} onOpenVouchers={() => router.push("/vendor/vouchers" as never)} /> : null}
    </SellerScroll>
  );
}

const styles = StyleSheet.create({
  top: { gap: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bars: { gap: 14 },
  start: { alignSelf: "flex-start" },
});
