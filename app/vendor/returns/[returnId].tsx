import { Badge, Button, confirm, EmptyState, ErrorState, formatMoney, haptic, ListRow, Media, Notice, Press, RowGroup, TextField, Txt } from "@/components/ui";
import { Line, Panel } from "@/components/vendor/orders/Panel";
import { PhotoViewer } from "@/components/vendor/returns/PhotoViewer";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { ApiError } from "@/services/apiClient";
import { getVendorReturn, updateVendorReturn } from "@/services/vendorMoneyService";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDay } from "@/utils/shortDate";
import { vendorReturnActions, vendorReturnIsOpen, vendorReturnLook, vendorReturnNext, type ReturnAction } from "@/utils/vendorReturns";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const messageOdos = () =>
  router.push({ pathname: "/screens/support/chat", params: { subject: "Closing an exchange", fallback: "/vendor/returns" } } as never);

export default function VendorReturnScreen() {
  const { returnId } = useLocalSearchParams<{ returnId?: string }>();
  return (
    <SellerScreen title="Return request">
      <Return id={returnId?.trim() ?? ""} />
    </SellerScreen>
  );
}

function Return({ id }: { id: string }) {
  const { accessToken } = useVendorSession();
  const { colors } = useTheme();
  const { showToast } = useToast();
  const query = useSellerQuery(id ? `return:${id}` : null, (token) => getVendorReturn(token, id));
  const [note, setNote] = useState("");
  const [noReason, setNoReason] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const item = query.data;

  if (!item) {
    if (!id || (query.error instanceof ApiError && [404, 422].includes(query.error.status))) {
      return (
        <EmptyState
          icon="undo-2"
          title="Return not found"
          message="This return isn’t in your shop. It may belong to another seller."
          action={{ label: "See your returns", onPress: () => router.replace("/vendor/returns") }}
        />
      );
    }
    return query.error ? (
      <ErrorState error={query.error} title="We couldn’t load this return" onRetry={() => void query.refresh()} />
    ) : (
      <SellerSkeleton />
    );
  }

  const look = vendorReturnLook(item.status);
  const actions = vendorReturnActions(item);
  const photos = item.photos.map((url) => resolveApiMediaUrl(url)).filter((url): url is string => Boolean(url));

  const apply = async (action: ReturnAction) => {
    if (action.status === "rejected" && !note.trim()) {
      haptic.error();
      setNoReason(true);
      return;
    }
    if (action.confirm) {
      const agreed = await confirm({ ...action.confirm, confirmLabel: action.label, destructive: action.destructive });
      if (!agreed) return;
    }
    setNoReason(false);
    setSaving(action.status);
    try {
      const next = await updateVendorReturn(accessToken, item.id, action.status, note);
      query.setData(() => next);
      setNote("");
      haptic.success();
      showToast(`Return marked ${vendorReturnLook(next.status).label.toLowerCase()}`, "success");
    } catch (error) {
      showToast(messageOf(error, "We couldn’t update this return. Try again."), "error");
      // It may have gone through with the answer lost, so show where it stands.
      void query.refresh();
    } finally {
      setSaving(null);
    }
  };

  return (
    <SellerScroll gap={0} isRefreshing={query.isRefreshing} onRefresh={() => void query.refresh()}>
      <View style={[styles.head, { borderColor: colors.line }]}>
        <Media source={resolveApiMediaUrl(item.productImageUrl)} name={item.productTitle} width={72} style={styles.photo} />
        <View style={styles.words}>
          <Txt variant="subheading">{item.productTitle}</Txt>
          <Txt variant="small" color="muted" tabular>
            Quantity {item.quantity}
          </Txt>
          <Badge label={look.label} tone={look.tone} />
        </View>
      </View>

      <Panel title={item.requestType === "exchange" ? "Exchange request" : "Refund request"}>
        <View style={styles.reason}>
          <Txt variant="subheading">{item.reason}</Txt>
          {item.details ? <Txt variant="label" weight="regular">{item.details}</Txt> : null}
        </View>
        {photos.length > 0 ? (
          <View style={styles.photos}>
            {photos.map((url, index) => (
              <Press key={url} onPress={() => setPhoto(index)} accessibilityLabel={`Open photo ${index + 1} of ${photos.length}`}>
                <Media source={url} name="Photo" alt="" width={84} style={styles.evidence} />
              </Press>
            ))}
          </View>
        ) : null}
        <Line label="Customer" value={item.customerName ?? "Customer"} />
        <Line label="Asked on" value={shortDay(item.createdAt) ?? ""} />
        {item.refundAmount !== null ? <Line label="Refund amount" value={formatMoney(item.refundAmount)} /> : null}
        {item.note ? <Line label="Note on file" value={item.note} /> : null}
        <RowGroup>
          <ListRow
            icon="receipt-text"
            title={`Order ${item.orderNumber}`}
            onPress={() => router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: item.orderId } })}
          />
        </RowGroup>
      </Panel>

      {actions.length > 0 ? (
        <Panel title="Your decision">
          <Txt variant="label" weight="regular" color="muted">
            {vendorReturnNext(item)}
          </Txt>
          <TextField
            label="Note to the customer"
            hint="Optional"
            value={note}
            onChangeText={(text) => {
              setNote(text);
              setNoReason(false);
            }}
            multiline
            maxLength={1000}
            helperText="They read it with your answer. Declining needs a reason."
            errorMessage={noReason ? "Tell the customer why you’re declining." : undefined}
            containerStyle={styles.flush}
          />
          {/* The step forward on its own line, the other answers under it. */}
          <View style={styles.answers}>
            {actions.map((action, index) => (
              <Button
                key={action.status}
                size={index === 0 ? "lg" : "md"}
                label={action.label}
                variant={index === 0 ? "accent" : action.destructive ? "danger" : "outline"}
                loading={saving === action.status}
                disabled={saving !== null}
                onPress={() => void apply(action)}
                style={index === 0 ? styles.first : styles.other}
              />
            ))}
          </View>
        </Panel>
      ) : null}
      {actions.length === 0 && vendorReturnIsOpen(item.status) ? <Notice message={vendorReturnNext(item)} style={styles.waiting} /> : null}
      {item.status === "received" && item.requestType === "exchange" ? (
        <Button full variant="outline" icon="headphones" label="Message ODOS" onPress={messageOdos} style={styles.waiting} />
      ) : null}
      <PhotoViewer photos={photos} start={photo} onClose={() => setPhoto(null)} />
    </SellerScroll>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  photo: { width: 72, height: 72, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 4, alignItems: "flex-start" },
  reason: { gap: 4 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  evidence: { width: 84, height: 84, borderRadius: radius.md },
  answers: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  first: { width: "100%" },
  other: { flexGrow: 1, flexBasis: "40%" },
  flush: { marginBottom: 0 },
  waiting: { marginTop: 16 },
});
