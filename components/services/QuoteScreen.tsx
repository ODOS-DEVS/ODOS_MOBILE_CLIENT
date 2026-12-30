import { useBottomChrome } from "@/components/product/useBottomChrome";
import { AcceptQuoteSheet } from "@/components/services/AcceptQuoteSheet";
import { OfferSheet } from "@/components/services/OfferSheet";
import { QuoteThread } from "@/components/services/QuoteThread";
import { BottomBar, Button, confirm, EmptyState, ErrorState, formatMoney, ListRow, RowGroup, RowSkeleton, ScreenHeader, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useService } from "@/hooks/useServices";
import { acceptQuotation, addQuotationFiles, declineQuotation, fetchMyQuotations, offerOnQuotation, removeQuotationFile } from "@/services/serviceMarketplaceService";
import { listProviderQuotations, sendQuote } from "@/services/vendorServicesService";
import { useResponsive } from "@/styles/responsive";
import type { Party, Quotation, SharedFile } from "@/types/service";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import { isQuotationOpen, quotationLabel } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

const MAX_FILES = 12;

export const QUOTES_KEY: Record<Party, string> = { customer: "my-quotes", provider: "provider-quotes" };
export const loadQuotes = (viewer: Party) => (viewer === "customer" ? fetchMyQuotations : listProviderQuotations);

/** One request for a price and everything said about it, for whichever side is reading. */
export function QuoteScreen({ quotationId, viewer }: { quotationId: string; viewer: Party }) {
  const { colors } = useTheme();
  const query = useSellerQuery<Quotation[]>(quotationId ? QUOTES_KEY[viewer] : null, loadQuotes(viewer));
  const quotation = query.data?.find((item) => item.id === quotationId);
  const replace = (next: Quotation) => query.setData((rows) => (rows ?? []).map((row) => (row.id === next.id ? next : row)));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={viewer === "customer" ? "Quote" : (quotation?.customerName ?? "Quote request")} subtitle={quotation?.reference} />
      {quotation ? (
        <Quote key={quotation.id} quotation={quotation} viewer={viewer} replace={replace} refresh={query.refresh} refreshing={query.isRefreshing} />
      ) : query.error && !query.data ? (
        <ErrorState error={query.error} title="We couldn’t load this quote" retrying={query.isRefreshing} onRetry={() => void query.refresh()} />
      ) : query.isLoading || !query.data ? (
        <View accessibilityLabel="Loading quote" style={styles.loading}>
          <RowSkeleton />
          <RowSkeleton />
        </View>
      ) : (
        <EmptyState icon="file-text" title="This quote isn’t here" message="It may belong to another account." action={{ label: "Try again", variant: "outline", onPress: () => void query.refresh() }} />
      )}
    </View>
  );
}

function Quote({
  quotation,
  viewer,
  replace,
  refresh,
  refreshing,
}: {
  quotation: Quotation;
  viewer: Party;
  replace: (next: Quotation) => void;
  refresh: () => Promise<void>;
  refreshing: boolean;
}) {
  const { colors } = useTheme();
  const { accessToken } = useAuth();
  const { horizontalPadding } = useResponsive();
  const { showSuccessToast, showErrorToast } = useToast();
  const { service } = useService(quotation.serviceId);
  const [sheet, setSheet] = useState<"offer" | "accept" | "files" | null>(null);
  const [busy, setBusy] = useState<"decline" | "files" | null>(null);
  const [barHeight, setBarHeight] = useState(0);

  const open = isQuotationOpen(quotation.status);
  const live = quotation.offers.find((offer) => offer.status === "pending") ?? null;
  const priced = Boolean(live);
  // The provider prices first. Until then there is nothing for a shopper to answer.
  const canOffer = open && (viewer === "provider" || priced);
  const canAccept = open && quotation.canAccept && priced;
  useBottomChrome(canOffer ? barHeight : 0);
  const left = open ? timeLeft(quotation.expiresAt) : null;
  const room = MAX_FILES - quotation.attachments.length;

  if (!accessToken) return null;

  const offer = async (input: { amount: number; message: string; durationMinutes: number | null }) => {
    const first = viewer === "provider" && quotation.status === "requested";
    replace(await (first ? sendQuote : offerOnQuotation)(accessToken, quotation.id, input));
    setSheet(null);
    showSuccessToast(first ? "Quote sent." : "Your offer is with them.");
  };

  const accept = async (input: { startAt: string; locationAddress: string }) => {
    // The price on this screen goes with it, so one changed a moment ago is never agreed to unseen.
    const booking = await acceptQuotation(accessToken, quotation.id, { ...input, amount: quotation.quotedAmount }).catch((problem: unknown) => {
      void refresh();
      throw problem;
    });
    setSheet(null);
    showSuccessToast(viewer === "customer" ? "Accepted. Pay to confirm your time." : "Accepted. The customer has been asked to pay.");
    void refresh();
    router.replace(
      (viewer === "customer"
        ? { pathname: "/(root)/screens/services/booking/[bookingId]", params: { bookingId: booking.id } }
        : `/vendor/bookings/${booking.id}`) as never,
    );
  };

  const decline = async () => {
    const agreed = await confirm(
      viewer === "customer"
        ? { title: "Turn down this quote?", message: "The provider is told you’ve declined. You can always ask them again later.", confirmLabel: "Decline", destructive: true }
        : { title: "Turn down this request?", message: "The customer is told you can’t take this one.", confirmLabel: "Turn down", destructive: true },
    );
    if (!agreed) return;
    setBusy("decline");
    try {
      replace(await declineQuotation(accessToken, quotation.id));
      showSuccessToast(viewer === "customer" ? "Declined. The provider has been told." : "Turned down. The customer has been told.");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t decline that. Check your connection and try again."));
      void refresh();
    } finally {
      setBusy(null);
    }
  };

  const addFiles = async (files: PickedFile[]) => {
    setBusy("files");
    try {
      const added = await addQuotationFiles(accessToken, quotation.id, files);
      replace({ ...quotation, attachments: [...quotation.attachments.filter((file) => !added.some((next) => next.id === file.id)), ...added] });
      showSuccessToast("Added. They can see it now.");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t add that. Check your connection and try again."));
    } finally {
      setBusy(null);
    }
  };

  const removeFile = async (file: SharedFile) => {
    if (!(await confirm({ title: "Remove this file?", message: "The other side won’t see it any more.", confirmLabel: "Remove", destructive: true }))) return;
    try {
      await removeQuotationFile(accessToken, quotation.id, file.id);
      replace({ ...quotation, attachments: quotation.attachments.filter((item) => item.id !== file.id) });
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t remove that. Check your connection and try again."));
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.muted} onRefresh={() => void refresh()} />}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}
      >
        <View style={styles.head}>
          <Txt variant="subheading" accessibilityRole="header">
            {service?.title ?? "Request for a price"}
          </Txt>
          <Txt variant="small" color="muted">{[quotationLabel(quotation.status, viewer), left ? `${left} left to answer` : null].filter(Boolean).join(", ")}</Txt>
        </View>

        <QuoteThread quotation={quotation} viewer={viewer} open={open} onRemoveFile={open ? (file) => void removeFile(file) : undefined} />
        {open && room > 0 ? (
          <Button
            size="sm"
            variant="outline"
            icon="paperclip"
            label={viewer === "customer" && !quotation.attachments.length ? "Add a photo of the job" : "Add photos or files"}
            loading={busy === "files"}
            onPress={() => setSheet("files")}
            style={styles.start}
          />
        ) : null}
        {quotation.bookingId ? (
          <Button
            full
            label="Open the booking"
            onPress={() => router.push(`${viewer === "customer" ? "/(root)/screens/services/booking" : "/vendor/bookings"}/${quotation.bookingId}` as never)}
          />
        ) : null}

        <RowGroup>
          {service ? (
            <ListRow icon="wrench" title="See the service" onPress={() => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: quotation.serviceId } })} />
          ) : null}
          {viewer === "customer" ? (
            <ListRow
              icon="message-circle"
              title="Ask them a question"
              onPress={() =>
                router.push({
                  pathname: "/(root)/screens/productDetails/chat/[vendorId]",
                  params: { vendorId: quotation.storeId, vendorName: service?.provider?.name ?? "", serviceId: quotation.serviceId },
                })
              }
            />
          ) : null}
          {open && !canAccept ? <ListRow icon="x" title={viewer === "customer" ? "Cancel this request" : "Turn down this request"} destructive disabled={busy === "decline"} onPress={() => void decline()} /> : null}
        </RowGroup>
      </ScrollView>

      {canOffer ? (
        <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
          <BottomBar
            note={
              canAccept ? (
                <View style={styles.answers}>
                  <Button variant="outline" label="Decline" loading={busy === "decline"} onPress={() => void decline()} style={styles.screen} />
                  <Button variant="outline" label="Counter offer" onPress={() => setSheet("offer")} style={styles.wider} />
                </View>
              ) : undefined
            }
          >
            {canAccept ? (
              <Button full variant="accent" label={`Accept ${formatMoney(quotation.quotedAmount ?? 0)}`} onPress={() => setSheet("accept")} style={styles.screen} />
            ) : (
              <Button full variant={priced ? "outline" : "accent"} label={priced ? "Change your offer" : "Send a price"} onPress={() => setSheet("offer")} style={styles.screen} />
            )}
          </BottomBar>
        </View>
      ) : null}

      <OfferSheet key={quotation.offers.length} open={sheet === "offer"} onClose={() => setSheet(null)} quotation={quotation} viewer={viewer} onSend={offer} />
      <AcceptQuoteSheet open={sheet === "accept"} onClose={() => setSheet(null)} quotation={quotation} viewer={viewer} onAccept={accept} />
      <PhotoSourceSheet open={sheet === "files"} onClose={() => setSheet(null)} title="Add photos or files" certificate limit={Math.max(1, room)} onPicked={(files) => void addFiles(files)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 14 },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingTop: 4, paddingBottom: 28, gap: 18 },
  head: { gap: 2 },
  start: { alignSelf: "flex-start" },
  answers: { flexDirection: "row", gap: 10 },
  wider: { flex: 1.4 },
});
