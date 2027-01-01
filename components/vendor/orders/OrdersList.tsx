import {
  Button,
  Chip,
  ChipRow,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  Press,
  RowSkeleton,
  Sheet,
  Txt,
} from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorOrder, VendorOrderStatus, VendorOrderTab } from "@/types/vendorOrder";
import {
  bulkSteps,
  isVendorOrderOverdue,
  queueOf,
  sortVendorOrders,
  VENDOR_ORDER_SORTS,
  type VendorOrderSort,
} from "@/utils/vendorOrderFulfillment";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CancellationRequests } from "./CancellationRequests";
import { Choice, ChoiceGroup } from "./Choice";
import { OrderRow } from "./OrderRow";
import { useNextStep } from "./ReadyInSheet";
import { SearchBox } from "./SearchBox";

const TABS: { value: VendorOrderTab; label: string }[] = [
  { value: "overdue", label: "Late" },
  { value: "new", label: "New" },
  { value: "active", label: "In hand" },
  { value: "done", label: "Done" },
];

const EMPTY: Record<VendorOrderTab, { title: string; message: string }> = {
  overdue: { title: "Nothing is late", message: "An order that waits more than 45 minutes shows here." },
  new: { title: "No new orders", message: "New orders will appear here as soon as customers check out." },
  active: { title: "Nothing in hand", message: "Orders you’re packing or sending out show here." },
  done: { title: "No finished orders yet", message: "Delivered and cancelled orders are kept here." },
};

/** The heading over orders waiting for the same thing, in the order the work is done. */
const GROUPS: Partial<Record<VendorOrderStatus, string>> = {
  pending: "Accept these",
  confirmed: "Pack these",
  processing: "Being packed",
  ready: "Packed and waiting",
  out_for_delivery: "On the way",
};
const GROUP_ORDER = Object.keys(GROUPS);

const isTab = (value: string | null | undefined): value is VendorOrderTab => TABS.some((tab) => tab.value === value);

const openOrder = (order: VendorOrder) =>
  router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: order.id } });

/** The shop's orders: what is late, what is new, and the next step for each. */
export function OrdersList({ bottomInset, tabParam, back }: { bottomInset: number; tabParam?: string | null; back: boolean }) {
  const { colors } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const { accessToken: token } = useVendorSession();
  const { top } = useSafeAreaInsets();
  const { go, sheet: readyIn } = useNextStep();
  const store = useVendorOrdersStore();
  const { byId, queues, query, summary, requestIds, busyIds, load, loadAll, loadMore, search, refreshSummary } = store;

  // A choice belongs to the link it was made under, so a new link takes over from it.
  const param = tabParam ?? null;
  const [chosen, setChosen] = useState<{ param: string | null; tab: VendorOrderTab } | null>(null);
  const tab = chosen && chosen.param === param ? chosen.tab : isTab(param) ? param : "new";

  const [typed, setTyped] = useState(query);
  const [sorting, setSorting] = useState(false);
  const [sort, setSort] = useState<VendorOrderSort | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [searching, setSearching] = useState(Boolean(query));

  // Late orders are in both of the server's open queues, oldest first in each.
  const sources = useMemo(() => (tab === "overdue" ? (["new", "active"] as const) : ([tab] as const)), [tab]);
  const natural: VendorOrderSort = tab === "done" ? "newest" : "waiting";
  const order = tab === "overdue" ? natural : (sort ?? natural);
  // Put under headings by what they wait for, unless the seller asked for another order.
  const grouped = order === natural && (tab === "new" || tab === "active");

  const refresh = useCallback(async () => {
    // Groups, lateness and any other order are only true over the whole queue.
    const fetch = tab === "done" && order === natural ? load : loadAll;
    await Promise.all([refreshSummary(token), ...sources.map((queue) => fetch(token, queue))]);
  }, [load, loadAll, natural, order, refreshSummary, sources, tab, token]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh, query]), // eslint-disable-line react-hooks/exhaustive-deps -- a new search empties the queues
  );

  useEffect(() => {
    const timer = setTimeout(() => search(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [search, typed]);

  // Waiting times on screen keep counting.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const overdueLimit = summary?.overdueMinutes;
  const orders = useMemo(() => {
    const rows = sources.flatMap((queue) => queues[queue].ids.map((id) => byId[id])).filter(Boolean);
    const sorted = sortVendorOrders(tab === "overdue" ? rows.filter((row) => isVendorOrderOverdue(row, now, overdueLimit)) : rows, order);
    // Sorting keeps the order of equals, so each group stays oldest first.
    return grouped ? sorted.sort((a, b) => GROUP_ORDER.indexOf(a.status) - GROUP_ORDER.indexOf(b.status)) : sorted;
  }, [byId, grouped, now, order, overdueLimit, queues, sources, tab]);

  const states = sources.map((queue) => queues[queue]);
  const waiting = states.some((state) => !state.loaded && !state.error);
  const problem = states.find((state) => state.error && !state.loaded)?.error;
  const loadingMore = states.some((state) => state.loading && state.loaded) && !refreshing;
  const requests = requestIds.map((id) => byId[id]).filter((row) => row && row.cancellationStatus === "requested" && queueOf(row.status) !== "done");

  const counts: Record<VendorOrderTab, number | undefined> = {
    overdue: summary?.overdue,
    new: summary?.queues.new,
    active: summary?.queues.active,
    done: summary?.queues.done,
  };

  const chooseTab = useCallback(
    (next: VendorOrderTab) => {
      setChosen({ param, tab: next });
      setSelection(null);
    },
    [param],
  );

  const toggle = useCallback((row: VendorOrder) => {
    setSelection((ids) => (ids?.includes(row.id) ? ids.filter((id) => id !== row.id) : [...(ids ?? []), row.id]));
  }, []);
  const advance = useCallback((row: VendorOrder) => void go([row]), [go]);

  const picked = orders.filter((row) => selection?.includes(row.id));
  const steps = bulkSteps(picked);
  const allPicked = orders.length > 0 && picked.length === orders.length;

  const moveAll = (step: (typeof steps)[number]) =>
    void go(step.orders, (stuck) => {
      // What didn't go through stays chosen, ready to try again.
      const moved = new Set(step.orders.map((row) => row.id).filter((id) => !stuck.includes(id)));
      setSelection((ids) => {
        const left = (ids ?? []).filter((id) => !moved.has(id));
        return left.length ? left : null;
      });
    });

  const frame = { width: "100%" as const, maxWidth: contentMaxWidth, alignSelf: "center" as const };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[frame, { paddingTop: top + 8 }]}>
        <View style={[styles.top, { paddingHorizontal: horizontalPadding }]}>
          {back && !selection ? (
            <IconButton icon="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)/vendor"))} />
          ) : null}
          <Txt variant="title" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
            {selection ? `${picked.length} chosen` : "Orders"}
          </Txt>
          {selection ? (
            <>
              <Button size="sm" variant="ghost" label={allPicked ? "None" : "All"} accessibilityLabel={allPicked ? "Choose none" : "Choose all"} onPress={() => setSelection(allPicked ? [] : orders.map((row) => row.id))} />
              <IconButton icon="x" label="Stop choosing" onPress={() => setSelection(null)} />
            </>
          ) : (
            <>
              <IconButton
                icon={searching ? "x" : "search"}
               
                label={searching ? "Close search" : "Search your orders"}
                onPress={() => {
                  setTyped("");
                  setSearching(!searching);
                }}
              />
              {tab === "overdue" ? null : <IconButton icon="arrow-up-down" label="Sort orders" selected={order !== natural} onPress={() => setSorting(true)} />}
              {tab !== "done" && orders.length > 1 ? (
                <IconButton icon="list-checks" label="Choose several orders" onPress={() => setSelection([])} />
              ) : null}
            </>
          )}
        </View>
        {searching ? (
          <SearchBox
            value={typed}
            onChange={setTyped}
            autoFocus
            label="Search your orders"
            placeholder="Number, name or phone"
            style={{ marginHorizontal: horizontalPadding, marginBottom: 10 }}
          />
        ) : null}
        <ChipRow inset={horizontalPadding} style={styles.chips}>
          {/* "Late" is there while something is late, and gets out of the way when nothing is. */}
          {TABS.filter((option) => option.value !== "overdue" || tab === "overdue" || counts.overdue).map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              count={query ? undefined : counts[option.value]}
              selected={tab === option.value}
              onPress={() => chooseTab(option.value)}
            />
          ))}
        </ChipRow>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(row) => row.id}
        style={styles.list}
        contentContainerStyle={[frame, { paddingHorizontal: horizontalPadding, paddingBottom: selection ? 24 : bottomInset }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        windowSize={9}
        extraData={now}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.muted}
            onRefresh={() => {
              setRefreshing(true);
              void refresh().finally(() => setRefreshing(false));
            }}
          />
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => sources.forEach((queue) => void loadMore(token, queue))}
        ListHeaderComponent={
          query || selection ? undefined : (
            <View style={styles.header}>
              <CancellationRequests orders={requests} onOpen={openOrder} />
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <>
            {grouped && item.status !== orders[index - 1]?.status ? (
              <GroupHeading status={item.status} count={orders.filter((row) => row.status === item.status).length} />
            ) : null}
            <View style={styles.row}>
              <OrderRow
                order={item}
                busy={busyIds.includes(item.id)}
                selecting={selection !== null}
                selected={selection?.includes(item.id) ?? false}
                onOpen={openOrder}
                onToggle={toggle}
                onAdvance={advance}
              />
            </View>
          </>
        )}
        ListEmptyComponent={
          problem ? (
            <ErrorState error={problem} title="We couldn’t load your orders" onRetry={() => void refresh()} />
          ) : waiting ? (
            <View accessibilityLabel="Loading orders">
              {[0, 1, 2, 3, 4].map((key) => (
                <RowSkeleton key={key} />
              ))}
            </View>
          ) : query ? (
            <EmptyState
              icon="search"
              title="No orders match"
              message={`Nothing under ${TABS.find((option) => option.value === tab)?.label} matches “${query}”.`}
              action={{ label: "Clear search", variant: "outline", onPress: () => setTyped("") }}
            />
          ) : (
            <EmptyState icon="receipt-text" {...EMPTY[tab]} />
          )
        }
        ListFooterComponent={
          loadingMore && orders.length > 0 ? (
            <ActivityIndicator color={colors.muted} style={styles.more} />
          ) : orders.length > 0 && states.some((state) => state.error) ? (
            <Press onPress={() => void refresh()} style={styles.more}>
              <Txt variant="label" align="center">
                We couldn’t refresh this list. Try again.
              </Txt>
            </Press>
          ) : undefined
        }
      />

      {selection ? (
        <View style={[styles.bar, { backgroundColor: colors.background, paddingBottom: Math.max(12, bottomInset) }]}>
          <View style={[frame, styles.steps]}>
            {steps.length > 0 ? (
              steps.map((step) => (
                <Button
                  key={step.status}
                  label={`${step.label} (${step.orders.length})`}
                  size="lg"
                  variant={step === steps[0] ? "accent" : "outline"}
                  loading={step.orders.some((row) => busyIds.includes(row.id))}
                  onPress={() => moveAll(step)}
                  style={styles.step}
                />
              ))
            ) : (
              <View style={styles.hint}>
                <Icon name="info" size={18} color={colors.muted} />
                <Txt variant="label" weight="regular" color="muted" style={styles.hintText}>
                  {picked.length === 0
                    ? "Tap the orders to move on together."
                    : "These go out one at a time. Open each order to hand it over."}
                </Txt>
              </View>
            )}
          </View>
        </View>
      ) : null}

      <Sheet open={sorting} onClose={() => setSorting(false)} title="Sort orders">
        <ChoiceGroup title="Show first">
          {VENDOR_ORDER_SORTS.map((option) => (
            <Choice
              key={option.value}
              label={option.label}
              picked={order === option.value}
              onPick={() => {
                setSort(option.value === natural ? null : option.value);
                setSorting(false);
              }}
            />
          ))}
        </ChoiceGroup>
      </Sheet>
      {readyIn}
    </View>
  );
}

function GroupHeading({ status, count }: { status: VendorOrderStatus; count: number }) {
  return (
    <View style={styles.group}>
      <Txt variant="label" color="muted" accessibilityRole="header" accessibilityLabel={`${GROUPS[status]}, ${count}`}>{GROUPS[status]}</Txt>
      <Txt variant="label" weight="regular" color="muted" tabular accessible={false}>
        {count}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  chips: { marginBottom: 6 },
  list: { flex: 1 },
  header: { paddingTop: 6 },
  more: { minHeight: 56, justifyContent: "center" },
  bar: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: "continuous", paddingTop: 14, paddingHorizontal: 16, boxShadow: "0 -6px 24px rgba(22,22,24,0.08)" },
  top: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingBottom: 4, marginRight: -10 },
  title: { flex: 1, minWidth: 0 },
  group: { flexDirection: "row", alignItems: "baseline", gap: 6, paddingTop: 14, paddingBottom: 10 },
  row: { paddingBottom: 12 },
  steps: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  step: { flexGrow: 1 },
  hint: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, flex: 1 },
  hintText: { flex: 1 },
});
