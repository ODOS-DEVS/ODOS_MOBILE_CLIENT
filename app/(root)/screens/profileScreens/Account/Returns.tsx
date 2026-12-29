import { GuideHintLink } from "@/components/help/GuideUi";
import ReturnRequestSheet, { type ReturnTarget } from "@/components/orders/ReturnRequestSheet";
import { SignInState } from "@/components/orders/SignInState";
import { Badge, Button, Card, EmptyState, ErrorState, formatMoney, Media, Notice, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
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
            {ordersError ? <Notice tone="warning" message="We couldn't refresh, so this may be out of date. Pull down to try again." /> : null}
            <Txt variant="label" weight="regular" color="muted">
              Delivered items you can ask to refund, exchange or return. Each request shows its status here once sent.
            </Txt>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: "items", label: "Delivered items", count: lines.items.length || undefined },
                { value: "requests", label: "Requests", count: lines.requests.length || undefined },
              ]}
            />
          </View>
        }
        renderItem={({ item: line }) =>
          tab === "requests" && line.request ? (
            <RequestCard line={line} request={line.request} />
          ) : line.item ? (
            <ItemCard line={line} item={line.item} onStart={() => line.item && setTarget({ order: line.order, item: line.item })} />
          ) : null
        }
        ListEmptyComponent={
          tab === "items" ? (
            <EmptyState
              icon="package"
              title="Nothing to return yet"
              message="Delivered items show up here with an option to request a refund, exchange or return."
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
      <ScreenHeader title="Returns" onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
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

function Product({ order, item }: { order: Order; item: OrderItem | null }) {
  const name = item?.title ?? "Item no longer on the order";
  return (
    <Press
      sink={0.99}
      accessibilityRole="link"
      accessibilityLabel={`${name}, order ${order.order_number}`}
      onPress={() => router.push({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId: order.id } })}
      style={styles.product}
    >
      <Media source={item ? resolveOrderItemImageSource(item) : null} name={name} width={56} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {name}
        </Txt>
        <Txt variant="small" color="muted" tabular>
          Order {order.order_number}
        </Txt>
        {order.delivered_at ? (
          <Txt variant="small" color="muted">
            Delivered {onDay(order.delivered_at)}
          </Txt>
        ) : null}
      </View>
    </Press>
  );
}

function ItemCard({ line, item, onStart }: { line: Line; item: OrderItem; onStart: () => void }) {
  return (
    <Card style={styles.card}>
      <Product order={line.order} item={item} />
      {line.request ? (
        <Txt variant="small" color="muted">
          {returnStatusCopy(line.request.status).next}
        </Txt>
      ) : null}
      <Button variant="outline" label={line.request ? "Ask again" : "Start request"} accessibilityLabel={`Start a return request for ${item.title}`} onPress={onStart} />
    </Card>
  );
}

function RequestCard({ line, request }: { line: Line; request: ReturnRequest }) {
  const { colors } = useTheme();
  const status = returnStatusCopy(request.status);
  return (
    <Card style={styles.card}>
      <Product order={line.order} item={line.item} />
      <View style={styles.state}>
        <Badge label={status.label} tone={status.tone} />
        <Txt variant="small" color="muted">
          Sent {onDay(request.created_at)}
        </Txt>
      </View>
      <Txt variant="label" weight="regular">
        {status.next}
      </Txt>
      <View>
        <Txt variant="small" color="muted">
          {returnTypeLabel(request.request_type)}, {request.quantity === 1 ? "1 item" : `${request.quantity} items`}. {request.reason}
        </Txt>
        {request.details ? (
          <Txt variant="small" color="muted">
            {request.details}
          </Txt>
        ) : null}
      </View>
      {request.evidence_image_urls?.length ? (
        <View style={styles.photos}>
          {request.evidence_image_urls.map((url, index) => (
            <Media key={url} source={resolveImageSource(url)} name={`Photo ${index + 1}`} alt={`Your photo ${index + 1}`} width={56} style={styles.photo} />
          ))}
        </View>
      ) : null}
      {request.refund_amount != null ? (
        <Txt variant="label" tabular>
          Refund {formatMoney(request.refund_amount)}
        </Txt>
      ) : null}
      {request.admin_note ? (
        <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
          <Txt variant="small" weight="medium">
            Note from ODOS
          </Txt>
          <Txt variant="small">{request.admin_note}</Txt>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { gap: 12, paddingTop: 4 },
  header: { gap: 16, paddingBottom: 4 },
  card: { gap: 12 },
  product: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0 },
  state: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  photos: { flexDirection: "row", gap: 8 },
  note: { borderRadius: radius.md, padding: 12, gap: 2 },
});
