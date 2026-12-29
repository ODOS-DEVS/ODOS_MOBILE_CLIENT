import { CardSkeleton, ErrorState, formatMoney, Segmented, ShowMoreButton, Txt } from "@/components/ui";
import { PromoResults } from "@/components/vendor/insights/PromoResults";
import { Bar, Dimmed, Figure, FigureGrid, OrderPipeline, orders, SoldProduct } from "@/components/vendor/insights/InsightParts";
import { TrendChart } from "@/components/vendor/insights/TrendChart";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerInsights, getSellerSales } from "@/services/sellerInsightsService";
import { fetchVendorProductPerformance } from "@/services/sellerStockService";
import { fetchVendorPromoOverview } from "@/services/vendorService";
import { useStoreStore } from "@/stores/storeStore";
import type { VendorAnalyticsPeriod } from "@/types/vendor";
import { minutesInWords, periodDays, PERIODS, plural, share, WEEKDAYS } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";

type Sort = "revenue" | "units" | "orders";
const SHOWN = 8;

export default function VendorAnalyticsScreen() {
  return (
    <SellerScreen title="Analytics">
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
  const bestDay = i ? Math.max(0, ...i.weekdays.map((day) => day.sales)) : 0;
  const best = i?.weekdays.find((day) => day.sales === bestDay && bestDay > 0);
  const mostOrders = i ? Math.max(0, ...i.cities.map((city) => city.orders)) : 0;

  return (
    <SellerScroll onRefresh={refresh} isRefreshing={sales.isRefreshing} gap={36}>
      <View style={{ gap: 12 }}>
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />
        <Txt variant="small" color="muted">{`The last ${words}, compared with the ${words} before.`}</Txt>
      </View>

      {sales.error && !a ? (
        <ErrorState error={sales.error} onRetry={refresh} />
      ) : !a ? (
        <CardSkeleton />
      ) : (
        <SellerSection title="Sales" gap={20}>
          <Dimmed stale={sales.isStale || insights.isStale} gap={24}>
            <FigureGrid>
              <Figure
                label="Revenue"
                value={formatMoney(a.periodSales)}
                current={i?.sales}
                previous={i?.previousSales}
                note={i && i.previousSales > 0 ? `${formatMoney(i.previousSales)} before` : undefined}
              />
              <Figure
                label="Orders"
                value={String(a.periodOrders)}
                current={i?.orders}
                previous={i?.previousOrders}
                note={i && i.previousOrders > 0 ? `${i.previousOrders} before` : undefined}
              />
              {i?.averageOrder != null ? (
                <Figure
                  label="Average order"
                  value={formatMoney(i.averageOrder)}
                  current={i.averageOrder}
                  previous={i.previousAverageOrder}
                  note={`${plural(i.unitsSold, "item")} sold`}
                />
              ) : null}
              {i ? (
                <Figure
                  label="Customers"
                  value={String(i.customers)}
                  note={i.customers > 0 ? `${share(i.returningCustomers, i.customers)} came back` : undefined}
                />
              ) : null}
            </FigureGrid>
            <Segmented
              options={[
                { value: "sales", label: "Revenue" },
                { value: "orders", label: "Orders" },
              ]}
              value={metric}
              onChange={setMetric}
            />
            <TrendChart key={`${period}${metric}`} points={a.points} metric={metric} />
          </Dimmed>
        </SellerSection>
      )}

      {insights.error && !i ? (
        <ErrorState error={insights.error} onRetry={() => void insights.refresh()} />
      ) : i ? (
        <Dimmed stale={insights.isStale} gap={36}>
          <SellerSection title="Fulfilment">
            <View>
              <FigureLine
                label={i.confirmSample > 0 ? `Time to confirm, over ${orders(i.confirmSample)}` : "Time to confirm"}
                value={i.confirmMinutes != null ? minutesInWords(i.confirmMinutes) : "None confirmed yet"}
                tone={i.confirmMinutes != null && i.confirmMinutes > 45 ? "warning" : undefined}
              />
              <FigureLine
                label={i.dispatchSample > 0 ? `Time to dispatch, over ${plural(i.dispatchSample, "package")}` : "Time to dispatch"}
                value={i.dispatchHours != null ? minutesInWords(i.dispatchHours * 60) : "None sent yet"}
              />
              <FigureLine
                label="Cancelled orders"
                value={i.cancellationRate != null ? `${i.cancelledOrders}, or ${(i.cancellationRate * 100).toFixed(1)}%` : String(i.cancelledOrders)}
                tone={i.cancellationRate != null && i.cancellationRate >= 0.1 ? "danger" : undefined}
              />
              <FigureLine label="Open returns" value={String(a?.openReturns ?? 0)} tone={a?.openReturns ? "warning" : undefined} last />
            </View>
          </SellerSection>

          <SellerSection title="Where orders stand">
            <OrderPipeline byStatus={i.byStatus} />
          </SellerSection>

          {i.customers > 0 ? (
            <SellerSection title="Customers">
              <View style={{ gap: 14 }}>
                <Bar label="Returning" value={String(i.returningCustomers)} fraction={i.returningCustomers / i.customers} />
                <Bar label="New" value={String(i.newCustomers)} fraction={i.newCustomers / i.customers} />
              </View>
            </SellerSection>
          ) : null}

          {best ? (
            <SellerSection title="Best days to sell" description={`${WEEKDAYS[best.weekday]} brought in the most.`}>
              <View style={{ gap: 14 }}>
                {[...i.weekdays]
                  .sort((x, y) => x.weekday - y.weekday)
                  .map((day) => (
                    <Bar key={day.weekday} label={WEEKDAYS[day.weekday]} value={formatMoney(day.sales)} fraction={day.sales / bestDay} />
                  ))}
              </View>
            </SellerSection>
          ) : null}

          {i.cities.length ? (
            <SellerSection title="Where orders go">
              <View style={{ gap: 14 }}>
                {i.cities.map((city) => (
                  <Bar key={city.city} label={city.city} value={orders(city.orders)} note={formatMoney(city.sales)} fraction={city.orders / mostOrders} />
                ))}
              </View>
            </SellerSection>
          ) : null}
        </Dimmed>
      ) : (
        <CardSkeleton />
      )}

      <SellerSection title="Product performance" gap={18}>
        {performance.error && !performance.data ? (
          <ErrorState error={performance.error} onRetry={() => void performance.refresh()} />
        ) : !performance.data ? (
          <CardSkeleton />
        ) : rows.length === 0 ? (
          <Txt color="muted">No products sold in this period.</Txt>
        ) : (
          <>
            <Segmented
              options={[
                { value: "revenue", label: "Revenue" },
                { value: "units", label: "Units" },
                { value: "orders", label: "Orders" },
              ]}
              value={sort}
              onChange={setSort}
            />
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
                  ]}
                  part={row.grossSales}
                  whole={total}
                />
              ))}
            </Dimmed>
            {!all && rows.length > SHOWN ? <ShowMoreButton remainingCount={rows.length - SHOWN} onPress={() => setAll(true)} /> : null}
          </>
        )}
      </SellerSection>

      {promos.data ? <PromoResults overview={promos.data} words={words} onOpenVouchers={() => router.push("/vendor/vouchers" as never)} /> : null}
    </SellerScroll>
  );
}
