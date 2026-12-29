import {
  Button,
  Chip,
  ChipRow,
  confirm,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  Press,
  RowSkeleton,
  ScreenHeader,
  Sheet,
  Txt,
} from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorOrder, VendorOrderTab } from "@/types/vendorOrder";
import { phoneHref } from "@/utils/deliveryStatus";
import {
  bulkSteps,
  isVendorOrderOverdue,
  queueOf,
  sortVendorOrders,
  VENDOR_ORDER_SORTS,
  VENDOR_ORDER_STATUS_LABELS,
  type VendorOrderSort,
} from "@/utils/vendorOrderFulfillment";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Linking, RefreshControl, StyleSheet, View } from "react-native";
import { CancellationRequests } from "./CancellationRequests";
import { Choice, ChoiceGroup } from "./Choice";
import { OrderRow } from "./OrderRow";
import { OrdersSummary } from "./OrdersSummary";
import { PackingSlipSheet } from "./PackingSlipSheet";
import { SearchBox } from "./SearchBox";

const TABS: { value: VendorOrderTab; label: string }[] = [
  { value: "overdue", label: "Overdue" },
  { value: "new", label: "New" },
  { value: "active", label: "Active" },
  { value: "done", label: "Done" },
];

const EMPTY: Record<VendorOrderTab, { title: string; message: string }> = {
  overdue: { title: "Nothing is overdue", message: "An order that waits more than 45 minutes shows here first." },
  new: { title: "No new orders", message: "New orders will appear here as soon as customers check out." },
  active: { title: "Nothing in progress", message: "Orders you’re packing or sending out show here." },
  done: { title: "No finished orders yet", message: "Delivered and cancelled orders are kept here." },
};

const isTab = (value: string | null | undefined): value is VendorOrderTab => TABS.some((tab) => tab.value === value);

const openOrder = (order: VendorOrder) =>
  router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: order.id } });

/** The shop's orders: what is late, what is new, and the next step for each. */
export function OrdersList({ bottomInset, tabParam, back }: { bottomInset: number; tabParam?: string | null; back: boolean }) {
  const { colors } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const { accessToken: token } = useVendorSession();
  const { showToast } = useToast();
  const actions = useVendorOrderActions();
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
  const [moving, setMoving] = useState(false);
  const [slip, setSlip] = useState<VendorOrder | null>(null);
  const [slipOpen, setSlipOpen] = useState(false);

  // Late orders are in both of the server's open queues, oldest first in each.
  const sources = useMemo(() => (tab === "overdue" ? (["new", "active"] as const) : ([tab] as const)), [tab]);
  const natural: VendorOrderSort = tab === "done" ? "newest" : "waiting";
  const order = tab === "overdue" ? natural : (sort ?? natural);

  const refresh = useCallback(async () => {
    // Any other order is only true over the whole queue.
    const fetch = order === natural ? load : loadAll;
    await Promise.all([refreshSummary(token), ...sources.map((queue) => fetch(token, queue))]);
  }, [load, loadAll, natural, order, refreshSummary, sources, token]);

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
    return sortVendorOrders(tab === "overdue" ? rows.filter((row) => isVendorOrderOverdue(row, now, overdueLimit)) : rows, order);
  }, [byId, now, order, overdueLimit, queues, sources, tab]);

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
  const advance = useCallback((row: VendorOrder) => void actions.advance(row), [actions]);
  const call = useCallback(
    (row: VendorOrder) => {
      const phone = row.customerPhone;
      if (phone) Linking.openURL(phoneHref(phone)).catch(() => showToast(`This phone can’t make calls. The number is ${phone}.`, "error"));
    },
    [showToast],
  );
  const showSlip = useCallback((row: VendorOrder) => {
    setSlip(row);
    setSlipOpen(true);
  }, []);

  const picked = orders.filter((row) => selection?.includes(row.id));
  const steps = bulkSteps(picked);
  const allPicked = orders.length > 0 && picked.length === orders.length;

  const moveAll = async (step: (typeof steps)[number]) => {
    const many = step.orders.length;
    const agreed = await confirm({
      title: `${step.label}: ${many} ${many === 1 ? "order" : "orders"}?`,
      message: `${many === 1 ? "It moves" : "They all move"} to ${VENDOR_ORDER_STATUS_LABELS[step.status].toLowerCase()}, and ${many === 1 ? "the customer is" : "the customers are"} told.`,
      confirmLabel: step.label,
    });
    if (!agreed) return;
    setMoving(true);
    const stuck = await actions.advanceAll(step.orders);
    setMoving(false);
    // What didn't go through stays chosen, ready to try again.
    setSelection((ids) => {
      const moved = new Set(step.orders.map((row) => row.id).filter((id) => !stuck.includes(id)));
      const left = (ids ?? []).filter((id) => !moved.has(id));
      return left.length ? left : null;
    });
  };

  const frame = { width: "100%" as const, maxWidth: contentMaxWidth, alignSelf: "center" as const };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={selection ? `${picked.length} chosen` : "Orders"}
        back={back}
        actions={
          selection ? (
            <>
              <Button size="sm" variant="ghost" label={allPicked ? "Choose none" : "Choose all"} onPress={() => setSelection(allPicked ? [] : orders.map((row) => row.id))} />
              <IconButton icon="x" label="Stop choosing" onPress={() => setSelection(null)} />
            </>
          ) : (
            <>
              {tab !== "done" && orders.length > 1 ? (
                <IconButton icon="check-check" label="Choose several orders" onPress={() => setSelection([])} />
              ) : null}
              {tab === "overdue" ? null : <IconButton icon="arrow-up-down" label="Sort orders" selected={order !== natural} onPress={() => setSorting(true)} />}
            </>
          )
        }
      />
      <View style={frame}>
        <ChipRow inset={horizontalPadding}>
          {TABS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              count={query ? undefined : counts[option.value]}
              selected={tab === option.value}
              onPress={() => chooseTab(option.value)}
            />
          ))}
        </ChipRow>
        <SearchBox
          value={typed}
          onChange={setTyped}
          label="Search your orders"
          placeholder="Order number, customer or phone"
          style={{ marginHorizontal: horizontalPadding, marginTop: 10, marginBottom: 8 }}
        />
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
              {summary && summary.total > 0 ? <OrdersSummary summary={summary} onOpen={chooseTab} /> : null}
            </View>
          )
        }
        renderItem={({ item }) => (
          <OrderRow
            order={item}
            busy={busyIds.includes(item.id)}
            selecting={selection !== null}
            selected={selection?.includes(item.id) ?? false}
            onOpen={openOrder}
            onToggle={toggle}
            onStartSelecting={toggle}
            onAdvance={advance}
            onCall={call}
            onSlip={showSlip}
          />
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
        <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: Math.max(12, bottomInset) }]}>
          <View style={[frame, styles.steps]}>
            {steps.length > 0 ? (
              steps.map((step) => (
                <Button
                  key={step.status}
                  label={`${step.label} (${step.orders.length})`}
                  variant={step === steps[0] ? "primary" : "outline"}
                  loading={moving}
                  onPress={() => void moveAll(step)}
                  style={styles.step}
                />
              ))
            ) : (
              <View style={styles.hint}>
                <Icon name="info" size={18} color={colors.muted} />
                <Txt variant="label" weight="regular" color="muted" style={styles.hintText}>
                  {picked.length === 0
                    ? "Choose orders to confirm, prepare or mark ready together."
                    : "These go out one at a time. Open each order to hand it over."}
                </Txt>
              </View>
            )}
          </View>
        </View>
      ) : null}

      <Sheet open={sorting} onClose={() => setSorting(false)} title="Sort orders">
        <ChoiceGroup title="Show first">
          {VENDOR_ORDER_SORTS.map((option, index) => (
            <Choice
              key={option.value}
              first={index === 0}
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
      <PackingSlipSheet order={slip} open={slipOpen} onClose={() => setSlipOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flex: 1 },
  header: { gap: 12, paddingTop: 4 },
  more: { minHeight: 56, justifyContent: "center" },
  bar: { borderTopWidth: 1, paddingTop: 12, paddingHorizontal: 16 },
  steps: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  step: { flexGrow: 1 },
  hint: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, flex: 1 },
  hintText: { flex: 1 },
});
