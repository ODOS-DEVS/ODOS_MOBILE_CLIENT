import { Badge, Button, confirm, EmptyState, ErrorState, formatMoney, haptic, ListRow, Media, Press, RowGroup, TextField, Txt } from "@/components/ui";
import { Line, Panel } from "@/components/vendor/orders/Panel";
import { PhotoViewer } from "@/components/vendor/returns/PhotoViewer";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { ApiError } from "@/services/apiClient";
import { getVendorReturn, updateVendorReturn } from "@/services/vendorMoneyService";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDay } from "@/utils/shortDate";
import { vendorReturnActions, vendorReturnLook, type ReturnAction } from "@/utils/vendorReturns";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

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
  const { showToast } = useToast();
  const query = useSellerQuery(id ? `return:${id}` : null, (token) => getVendorReturn(token, id));
  const [note, setNote] = useState("");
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
  const actions = vendorReturnActions(item.status);
  const photos = item.photos.map((url) => resolveApiMediaUrl(url)).filter((url): url is string => Boolean(url));

  const apply = async (action: ReturnAction) => {
    if (action.confirm) {
      const agreed = await confirm({ ...action.confirm, confirmLabel: action.label, destructive: action.destructive });
      if (!agreed) return;
    }
    setSaving(action.status);
    try {
      const next = await updateVendorReturn(accessToken, item.id, action.status, note);
      query.setData(() => next);
      setNote("");
      haptic.success();
      showToast(`Return marked ${vendorReturnLook(next.status).label.toLowerCase()}`, "success");
    } catch (error) {
      showToast(messageOf(error, "We couldn’t update this return. Try again."), "error");
    } finally {
      setSaving(null);
    }
  };

  return (
    <SellerScroll gap={0} isRefreshing={query.isRefreshing} onRefresh={() => void query.refresh()}>
      <View style={styles.head}>
        <Media source={resolveApiMediaUrl(item.productImageUrl)} name={item.productTitle} width={104} style={styles.photo} />
        <View style={styles.words}>
          <Txt variant="heading">{item.productTitle}</Txt>
          <Txt variant="label" weight="regular" color="muted" tabular>
            Quantity {item.quantity}
          </Txt>
          <Badge label={look.label} tone={look.tone} />
        </View>
      </View>

      <Panel title={item.requestType === "exchange" ? "Exchange request" : "Refund request"}>
        <View style={styles.reason}>
          <Txt variant="subheading">{item.reason}</Txt>
          {item.details ? <Txt>{item.details}</Txt> : null}
        </View>
        {photos.length > 0 ? (
          <View style={styles.photos}>
            {photos.map((url, index) => (
              <Press key={url} onPress={() => setPhoto(index)} accessibilityLabel={`Open photo ${index + 1} of ${photos.length}`}>
                <Media source={url} name="Photo" alt="" width={96} style={styles.evidence} />
              </Press>
            ))}
          </View>
        ) : null}
        <Line label="Customer" value={item.customerName ?? "Customer"} />
        <Line label="Asked on" value={shortDay(item.createdAt) ?? ""} />
        {item.refundAmount !== null ? <Line label="Refund amount" value={formatMoney(item.refundAmount)} /> : null}
        {item.note ? <Line label="Note on file" value={item.note} /> : null}
        <RowGroup soft>
          <ListRow
            icon="receipt-text"
            title={`Order ${item.orderNumber}`}
            onPress={() => router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: item.orderId } })}
          />
        </RowGroup>
      </Panel>

      {actions.length > 0 ? (
        <Panel title="Your decision">
          <TextField
            label="Note to the shopper"
            hint="Optional"
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={1000}
            helperText="Saved with whichever decision you take."
            containerStyle={styles.flush}
          />
          {actions.map((action, index) => (
            <Button
              key={action.status}
              full
              size="lg"
              label={action.label}
              variant={index === 0 ? "accent" : action.destructive ? "danger" : "outline"}
              loading={saving === action.status}
              disabled={saving !== null}
              onPress={() => void apply(action)}
            />
          ))}
        </Panel>
      ) : null}
      <PhotoViewer photos={photos} start={photo} onClose={() => setPhoto(null)} />
    </SellerScroll>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 16, paddingBottom: 20 },
  photo: { width: 104, height: 104, borderRadius: radius.lg },
  words: { flex: 1, minWidth: 0, gap: 4, alignItems: "flex-start" },
  reason: { gap: 4 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  evidence: { width: 84, height: 84, borderRadius: radius.md },
  flush: { marginBottom: 0 },
});
