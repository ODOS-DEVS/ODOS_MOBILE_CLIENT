import { GuideHintLink } from "@/components/help/GuideUi";
import ReturnRequestSheet, { type ReturnTarget } from "@/components/orders/ReturnRequestSheet";
import { SignInState } from "@/components/orders/SignInState";
import { Button, Card, EmptyState, ErrorState, formatMoney, Media, Notice, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useOrders } from "@/hooks/useOrders";
import { useResponsive } from "@/styles/responsive";
import type { Order, OrderItem, ReturnRequest } from "@/types/order";
import { goBackOr } from "@/utils/navigation";
import { onDay } from "@/utils/orderDates";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { isOrderDelivered } from "@/utils/orderState";
import { resolveImageSource } from "@/utils/media";
import { latestReturnFor, returnBlockedBecause, returnStatusCopy, returnTypeLabel } from "@/utils/returns";
import { router, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Line = { key: string; order: Order; item: OrderItem | null; request: ReturnRequest | null; blocked: string | null };
type Tab = "items" | "requests";

const newest = (left?: string | null, right?: string | null) => (right ?? "").localeCompare(left ?? "");

/** What has arrived and can go back, and every request already made. */
function linesOf(orders: Order[]): Record<Tab, Line[]> {
  const items = orders
    .filter(isOrderDelivered)
    .sort((a, b) => newest(a.delivered_at, b.delivered_at))
    .flatMap((order) =>
      order.items.flatMap((item): Line[] => {
        const request = latestReturnFor(order, item.id);
        const blocked = returnBlockedBecause(order, item);
        // Something with a request belongs under requests, unless it was declined and can be asked again.
        return blocked || (request && request.status !== "rejected") ? [] : [{ key: item.id, order, item, request, blocked }];
      }),
    );
  const requests = orders
    .flatMap((order) =>
      (order.return_requests ?? []).map((request): Line => ({
        key: request.id,
        order,
        item: order.items.find((item) => item.id === request.order_item_id) ?? null,
        request,
        blocked: null,
      })),
    )
    .sort((a, b) => newest(a.request?.created_at, b.request?.created_at));
  return { items, requests };
}

export default function ReturnsScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { showSuccessToast } = useToast();
  const { orders, isLoadingOrders, ordersError, createReturnRequest, refreshOrders } = useOrders();
  const [tab, setTab] = useState<Tab>("items");
  const [target, setTarget] = useState<ReturnTarget | null>(null);
  const [pulled, setPulled] = useState(false);
  const lines = useMemo(() => linesOf(orders), [orders]);

  const refresh = async () => {
    setPulled(true);
    await refreshOrders();
    setPulled(false);
  };

  let body: React.ReactNode;
  if (!user && !isHydrating) {
    body = <SignInState icon="undo-2" title="Log in to see your returns" message="Start a return and follow it from your account." />;
  } else if (!orders.length && (isLoadingOrders || !user)) {
    body = (
      <View style={{ paddingHorizontal: horizontalPadding }} accessible accessibilityLabel="Loading your returns">
        {[0, 1, 2, 3].map((key) => (
          <RowSkeleton key={key} />
        ))}
      </View>
    );
  } else if (!orders.length && ordersError) {
    body = <ErrorState title="We couldn't load your returns" message="Check your connection and try again." onRetry={() => void refresh()} retrying={pulled} />;
  } else {
    body = (
      <FlatList
        data={lines[tab]}
        keyExtractor={(line) => line.key}
        contentContainerStyle={[styles.list, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void refresh()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Txt variant="title">Returns</Txt>
            {ordersError ? <Notice tone="warning" message="We couldn't refresh, so this may be out of date. Pull down to try again." /> : null}
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: "items", label: "Send back", count: lines.items.length || undefined },
                { value: "requests", label: "Requests", count: lines.requests.length || undefined },
              ]}
            />
          </View>
        }
        renderItem={({ item: line }) =>
          tab === "requests" && line.request ? (
            <RequestCard line={line} request={line.request} />
          ) : line.item ? (
            <ItemRow line={line} item={line.item} onStart={() => line.item && setTarget({ order: line.order, item: line.item })} />
          ) : null
        }
        ListEmptyComponent={
          tab === "items" ? (
            <EmptyState
              icon="package"
              title="Nothing to send back"
              message="Once an order arrives, you can ask for a refund or an exchange here."
              action={{ label: "Your orders", onPress: () => router.push("/(root)/screens/profileScreens/orders"), variant: "outline" }}
            />
          ) : (
            <EmptyState icon="undo-2" title="No requests yet" message="When you ask for a return, you can follow it here." />
          )
        }
        ListFooterComponent={<GuideHintLink slug="returns-and-refunds" label="How returns and refunds work" />}
      />
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      {body}
      <ReturnRequestSheet
        target={target}
        onClose={() => setTarget(null)}
        onSubmit={async (payload) => {
          if (!target) return;
          await createReturnRequest(target.order.id, payload);
          setTarget(null);
          setTab("requests");
          showSuccessToast("Return request submitted");
          await refreshOrders();
        }}
      />
    </View>
  );
}

const openOrder = (order: Order) =>
  router.push({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId: order.id } });

function ItemRow({ line, item, onStart }: { line: Line; item: OrderItem; onStart: () => void }) {
  return (
    <View style={styles.row}>
      <Press sink={0.99} accessibilityRole="link" accessibilityLabel={`${item.title}, order ${line.order.order_number}`} onPress={() => openOrder(line.order)} style={styles.product}>
        <Media source={resolveOrderItemImageSource(item)} name={item.title} width={76} style={styles.photo} />
        <View style={styles.words}>
          <Txt weight="semibold" numberOfLines={2} style={styles.name}>
            {item.title}
          </Txt>
          <Txt variant="small" color={line.request ? "danger" : "muted"}>
            {line.request ? "Not approved last time" : `Delivered ${onDay(line.order.delivered_at)}`.trim()}
          </Txt>
        </View>
      </Press>
      <Button size="sm" variant="outline" label={line.request ? "Ask again" : "Return"} accessibilityLabel={`Return ${item.title}`} onPress={onStart} />
    </View>
  );
}

/** How far a request has got: sent, looked at, settled. */
const STAGE: Record<string, number> = { requested: 0, pending: 0, refunded: 2, exchanged: 2, rejected: 2 };
const STAGES = ["Sent", "Reviewed", "Settled"] as const;

function RequestPath({ status }: { status: string }) {
  const { colors } = useTheme();
  const at = STAGE[status] ?? 1;
  return (
    <View style={styles.path} accessible accessibilityLabel={`Step ${at + 1} of 3: ${STAGES[at]}`}>
      {STAGES.map((name, index) => (
        <View key={name} style={styles.step}>
          <View style={[styles.bar, { backgroundColor: index <= at ? colors.foreground : colors.line }]} />
          {index === at ? <View style={[styles.dot, { backgroundColor: colors.accent, borderColor: colors.surface }]} /> : null}
          <Txt variant="caption" weight={index === at ? "bold" : "medium"} color={index <= at ? "foreground" : "muted"}>
            {name}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function RequestCard({ line, request }: { line: Line; request: ReturnRequest }) {
  const status = returnStatusCopy(request.status);
  const name = line.item?.title ?? "Item no longer on the order";
  return (
    <Card style={styles.card}>
      <Press sink={0.99} accessibilityRole="link" accessibilityLabel={`${name}, ${status.label}`} onPress={() => openOrder(line.order)} style={styles.request}>
        <View style={styles.words}>
          <Txt variant="heading" accessibilityRole="text" color={status.tone === "danger" ? "danger" : "foreground"}>
            {status.label}
          </Txt>
          <Txt variant="label" numberOfLines={2}>
            {name}
          </Txt>
          <Txt variant="small" color="muted">
            {returnTypeLabel(request.request_type)}, {request.quantity === 1 ? "1 item" : `${request.quantity} items`}, sent {onDay(request.created_at)}
          </Txt>
        </View>
        <Media source={line.item ? resolveOrderItemImageSource(line.item) : null} name={name} width={76} style={styles.photo} />
      </Press>
      <RequestPath status={request.status} />
      <Txt variant="label" weight="regular">
        {status.next}
      </Txt>
      {request.refund_amount != null ? (
        <Txt variant="subheading" tabular>
          {formatMoney(request.refund_amount)} back to you
        </Txt>
      ) : null}
      <View>
        <Txt variant="small" color="muted">
          You said: {[request.reason.replace(/\.$/, ""), request.details].filter(Boolean).join(". ")}
        </Txt>
        {request.admin_note ? (
          <Txt variant="small" weight="semibold">
            ODOS says: {request.admin_note}
          </Txt>
        ) : null}
      </View>
      {request.evidence_image_urls?.length ? (
        <View style={styles.photos}>
          {request.evidence_image_urls.map((url, index) => (
            <Media key={url} source={resolveImageSource(url)} name={`Photo ${index + 1}`} alt={`Your photo ${index + 1}`} width={56} style={styles.proof} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { gap: 14 },
  header: { gap: 14, paddingTop: 4, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  product: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14, minHeight: 76 },
  photo: { width: 76, height: 76, borderRadius: radius.lg },
  words: { flex: 1, minWidth: 0, gap: 3 },
  name: { lineHeight: 20, letterSpacing: -0.2 },
  card: { gap: 16 },
  request: { flexDirection: "row", gap: 14 },
  path: { flexDirection: "row", gap: 4, paddingTop: 6 },
  step: { flex: 1, gap: 10 },
  bar: { height: 6, borderRadius: 3 },
  dot: { position: "absolute", right: 0, top: -6, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  photos: { flexDirection: "row", gap: 8 },
  proof: { width: 56, height: 56, borderRadius: radius.md },
});
