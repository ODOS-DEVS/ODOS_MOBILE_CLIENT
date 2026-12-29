import { BottomBar, discountPercent, EmptyState, ErrorState, formatMoney, Media, Notice, Segmented, Txt } from "@/components/ui";
import { PickProductRow } from "@/components/vendor/catalogue/PickProductRow";
import { CedisField } from "@/components/vendor/CedisField";
import { ReviewedProduct, reviewStatus } from "@/components/vendor/marketing/ReviewedProduct";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SaveButton, SellerScreen, SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { FigureLine } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { getCampaign, submitToCampaign, type Campaign } from "@/services/sellerMarketingService";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import { parseCedis } from "@/utils/priceInput";
import { longDay, plural } from "@/utils/sellerFigures";
import { useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

/** The most products the server takes in one entry. */
const LIMIT = 100;

/** The highest whole price that still meets the campaign's discount. */
const suggest = (product: VendorProduct, floor: number | null) =>
  floor ? String(Math.floor((product.price * (100 - floor)) / 100) || Math.floor(product.price * (100 - floor)) / 100) : "";

function priceProblem(product: VendorProduct, text: string, campaign: Campaign) {
  if (!campaign.needsPrice) return null;
  const { amount, problem } = parseCedis(text);
  if (problem) return problem;
  if (!amount) return "Enter a campaign price.";
  if (amount >= product.price) return "Must be below your current price.";
  if (campaign.minDiscount && ((product.price - amount) / product.price) * 100 < campaign.minDiscount) {
    return `This campaign needs at least ${campaign.minDiscount}% off.`;
  }
  return null;
}

export default function VendorCampaignSubmitScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const { showSuccessToast, showErrorToast } = useToast();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const { session, products, complete, error: productsError, refresh: refreshProducts } = useCatalogue();
  const workspace = useSellerQuery(`campaign:${slug}`, (token) => getCampaign(token, slug));
  const [tab, setTab] = useState<"choose" | "sent">("choose");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [refused, setRefused] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const ids = Object.keys(picked);
  useUnsavedGuard(ids.length > 0 && !sending, "These products haven’t been sent to the campaign.");

  const campaign = workspace.data?.campaign;
  const entries = workspace.data?.entries;
  const sent = useMemo(() => new Map((entries ?? []).map((entry) => [entry.productId, entry.status])), [entries]);
  const live = useMemo(() => {
    const words = query.trim().toLowerCase();
    return products.filter((product) => product.status === "active" && (!words || `${product.name} ${product.category}`.toLowerCase().includes(words)));
  }, [products, query]);

  if (!campaign || !entries) {
    return (
      <SellerScreen title="Campaign" requires="products">
        {workspace.error ? <ErrorState error={workspace.error} onRetry={() => void workspace.refresh()} /> : <SellerSkeleton />}
      </SellerScreen>
    );
  }

  const wrong = ids.filter((id) => {
    const product = products.find((entry) => entry.id === id);
    return !product || priceProblem(product, picked[id], campaign);
  }).length;
  const toggle = (product: VendorProduct) =>
    setPicked((now) => {
      const { [product.id]: had, ...rest } = now;
      if (had !== undefined) return rest;
      if (Object.keys(now).length >= LIMIT) {
        showErrorToast(`Send up to ${LIMIT} products at a time.`);
        return now;
      }
      return { ...now, [product.id]: suggest(product, campaign.minDiscount) };
    });

  const send = async () => {
    setSending(true);
    try {
      const result = await submitToCampaign(
        session.accessToken,
        slug,
        ids.map((id) => ({ productId: id, price: campaign.needsPrice ? parseCedis(picked[id]).amount : null })),
      );
      const accepted = new Set(result.outcomes.filter((outcome) => outcome.accepted).map((outcome) => outcome.product_id));
      setPicked((now) => Object.fromEntries(Object.entries(now).filter(([id]) => !accepted.has(id))));
      setRefused(
        Object.fromEntries(result.outcomes.filter((outcome) => !outcome.accepted).map((outcome) => [outcome.product_id, outcome.detail ?? "This one couldn’t be entered."])),
      );
      await workspace.refresh();
      if (result.submitted) showSuccessToast(`${plural(result.submitted, "product")} sent to ODOS for review`);
      if (result.rejected) showErrorToast(`${plural(result.rejected, "product")} couldn’t be entered. The reason is under each one.`);
      else setTab("sent");
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send these products. Try again.");
    } finally {
      setSending(false);
    }
  };

  const choosing = campaign.open && tab === "choose";
  const head = (
    <View style={styles.head}>
      {campaign.imageUrl ? <Media source={campaign.imageUrl} name={campaign.title} style={styles.banner} /> : null}
      {campaign.description || campaign.subtitle ? <Txt color="muted">{campaign.description || campaign.subtitle}</Txt> : null}
      <View>
        <FigureLine label="Entries close" value={campaign.closesAt ? longDay(campaign.closesAt) : "No deadline"} />
        {campaign.endsAt ? <FigureLine label="Campaign ends" value={longDay(campaign.endsAt)} /> : null}
        <FigureLine label="Smallest discount" value={campaign.minDiscount ? `${campaign.minDiscount}% off` : "None set"} last />
      </View>
      {campaign.open ? (
        <Segmented
          options={[
            { value: "choose", label: "Choose products" },
            { value: "sent", label: entries.length ? `Sent (${entries.length})` : "Sent" },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : (
        <Notice message="Entries for this campaign have closed. Anything you already sent is still being reviewed and is listed below." />
      )}
      {choosing ? (
        <>
          <Txt variant="small" color="muted">
            Only products on sale can be entered. Your normal price never changes.
          </Txt>
          <SearchBox value={query} onChange={setQuery} label="Search your products" placeholder="Search your products" />
        </>
      ) : null}
    </View>
  );
  const content = { paddingHorizontal: horizontalPadding, paddingBottom: bottom };

  return (
    <SellerScreen
      title={campaign.title}
      requires="products"
      footer={
        choosing ? (
          <BottomBar>
            <SaveButton
              label={!ids.length ? "Choose products to enter" : wrong ? `${plural(wrong, "price")} to fix` : `Send ${plural(ids.length, "product")}`}
              saving={sending}
              disabled={!ids.length || wrong > 0}
              onPress={() => void send()}
            />
          </BottomBar>
        ) : null
      }
    >
      {choosing ? (
        <FlatList
          key="choose"
          data={live}
          keyExtractor={(product) => product.id}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={content}
          ListHeaderComponent={head}
          ListEmptyComponent={
            productsError ? (
              <ErrorState error={productsError} onRetry={() => void refreshProducts()} />
            ) : !complete ? (
              <SellerSkeleton rows={3} />
            ) : (
              <EmptyState icon="search" title={query.trim() ? "No products match" : "Nothing on sale to enter"} message={query.trim() ? "Try a different search." : "Products need to be approved and in stock first."} />
            )
          }
          renderItem={({ item }) => {
            const already = sent.get(item.id);
            const text = picked[item.id];
            const problem = text === undefined ? null : priceProblem(item, text, campaign);
            const off = text === undefined ? 0 : discountPercent(parseCedis(text).amount ?? 0, item.price);
            return (
              <PickProductRow product={item} picked={text !== undefined} locked={Boolean(already)} badge={already ? reviewStatus(already) : undefined} onToggle={() => toggle(item)}>
                {text !== undefined && campaign.needsPrice ? (
                  <CedisField
                    label="Campaign price"
                    accessibilityLabel={`Campaign price for ${item.name}`}
                    value={text}
                    onChangeText={(price) => setPicked((now) => ({ ...now, [item.id]: price }))}
                    errorMessage={problem ?? undefined}
                    helperText={off ? `${off}% off ${formatMoney(item.price)}` : undefined}
                    containerStyle={styles.price}
                  />
                ) : null}
                {refused[item.id] && !already ? (
                  <Txt variant="small" color="danger" style={styles.price}>
                    {refused[item.id]}
                  </Txt>
                ) : null}
              </PickProductRow>
            );
          }}
        />
      ) : (
        <FlatList
          key="sent"
          data={entries}
          keyExtractor={(entry) => entry.id}
          contentContainerStyle={content}
          ListHeaderComponent={head}
          ListEmptyComponent={<EmptyState icon="tag" title="Nothing sent yet" message="Products you enter appear here with what ODOS decided." />}
          renderItem={({ item }) => (
            <ReviewedProduct
              title={item.productTitle}
              imageUrl={item.imageUrl}
              lines={[item.price === null ? null : `${formatMoney(item.price)}${item.oldPrice ? `, down from ${formatMoney(item.oldPrice)}` : ""}`, `Sent ${longDay(item.createdAt)}`]}
              status={item.status}
              notes={item.reviewNotes}
            />
          )}
        />
      )}
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 16, paddingTop: 8, paddingBottom: 12 },
  banner: { width: "100%", aspectRatio: 2.4, borderRadius: radius.lg },
  price: { marginLeft: 34, marginBottom: 14 },
});
