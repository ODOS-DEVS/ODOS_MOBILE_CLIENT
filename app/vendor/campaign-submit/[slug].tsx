import { BottomBar, Button, Chip, discountPercent, EmptyState, ErrorState, formatMoney, IconButton, Media, Notice, Segmented, Txt } from "@/components/ui";
import { PickProductRow } from "@/components/vendor/catalogue/PickProductRow";
import { CedisField } from "@/components/vendor/CedisField";
import { ReviewedProduct, reviewStatus } from "@/components/vendor/marketing/ReviewedProduct";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { useUnverifiedShop, VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { SaveButton, SellerScreen, SellerScroll, SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { StepBar } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useStepBack } from "@/hooks/useStepBack";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { getCampaign, submitToCampaign, type Campaign } from "@/services/sellerMarketingService";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import { parseCedis } from "@/utils/priceInput";
import { navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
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

/** Discounts offered for all the chosen products at once, from the least the campaign takes. */
const quickCuts = (least: number | null) => (least ? [least, least + 5, least + 10, least + 20] : [10, 15, 20, 30]).filter((cut) => cut <= 80);

export default function VendorCampaignSubmitScreen() {
  const { slug = "" } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useTheme();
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
  const [pricing, setPricing] = useState(false);
  const unverified = Boolean(useUnverifiedShop());
  useStepBack(pricing, () => setPricing(false));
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
      else {
        setPricing(false);
        setTab("sent");
      }
    } catch (error) {
      // They may have arrived with the answer lost. Sent again, each would be refused as already entered.
      const now = await getCampaign(session.accessToken, slug).catch(() => null);
      const waiting = new Set(now?.entries.filter((entry) => entry.status === "pending").map((entry) => entry.productId));
      if (now && ids.every((id) => waiting.has(id))) {
        workspace.setData(() => now);
        setPicked({});
        setPricing(false);
        setTab("sent");
        showSuccessToast(`${plural(ids.length, "product")} sent to ODOS for review`);
        return;
      }
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send these products. Try again.");
    } finally {
      setSending(false);
    }
  };

  const terms = [
    campaign.minDiscount ? `Take at least ${campaign.minDiscount}% off.` : null,
    campaign.open ? (campaign.closesAt ? `Entries close ${longDay(campaign.closesAt)}.` : null) : null,
    campaign.endsAt ? `It ends ${longDay(campaign.endsAt)}.` : null,
  ].filter(Boolean);
  const about = campaign.description || campaign.subtitle;

  if (pricing && ids.length) {
    const chosen = ids.map((id) => products.find((product) => product.id === id)).filter((product): product is VendorProduct => Boolean(product));
    return (
      <SellerScreen
        title={campaign.title}
        requires="products"
        onBack={() => setPricing(false)}
        footer={
          <BottomBar>
            <SaveButton label={wrong ? `${plural(wrong, "price")} to fix` : `Send ${plural(ids.length, "product")}`} saving={sending} disabled={wrong > 0} onPress={() => void send()} />
          </BottomBar>
        }
      >
        <SellerScroll gap={14}>
          <StepBar done={2} of={2} label="Step 2 of 2" />
          <Txt variant="heading">{campaign.needsPrice ? "Set the campaign price" : "Ready to send?"}</Txt>
          {campaign.needsPrice ? (
            <View style={styles.cuts}>
              {quickCuts(campaign.minDiscount).map((cut) => (
                <Chip key={cut} label={`${cut}% off`} onPress={() => setPicked(Object.fromEntries(chosen.map((product) => [product.id, suggest(product, cut)])))} />
              ))}
            </View>
          ) : null}
          {chosen.map((product) => {
            const text = picked[product.id];
            const off = discountPercent(parseCedis(text).amount ?? 0, product.price);
            return (
              <View key={product.id} style={[styles.chosen, { borderColor: colors.line }]}>
                <View style={styles.product}>
                  <Media source={product.imageUrl} name={product.name} style={styles.photo} />
                  <View style={styles.fill}>
                    <Txt variant="label" numberOfLines={2}>
                      {product.name}
                    </Txt>
                    <Txt variant="small" color="muted" tabular>{`Now ${formatMoney(product.price)}`}</Txt>
                  </View>
                  <IconButton icon="x" label={`Take out ${product.name}`} onPress={() => toggle(product)} />
                </View>
                {campaign.needsPrice ? (
                  <CedisField
                    label="Campaign price"
                    accessibilityLabel={`Campaign price for ${product.name}`}
                    value={text}
                    onChangeText={(price) => setPicked((now) => ({ ...now, [product.id]: price }))}
                    errorMessage={priceProblem(product, text, campaign) ?? undefined}
                    helperText={off ? `${off}% off` : undefined}
                    containerStyle={styles.flush}
                  />
                ) : null}
                {refused[product.id] ? (
                  <Txt variant="small" color="danger">
                    {refused[product.id]}
                  </Txt>
                ) : null}
              </View>
            );
          })}
          <Notice message="Your normal price never changes. The campaign price applies only while it runs, once ODOS approves it." />
        </SellerScroll>
      </SellerScreen>
    );
  }

  const choosing = campaign.open && tab === "choose";
  const head = (
    <View style={styles.head}>
      {choosing ? <StepBar done={1} of={2} label="Step 1 of 2" /> : null}
      <View style={styles.words}>
        {about ? <Txt variant="label" weight="regular" color="muted">{about}</Txt> : null}
        {terms.length ? <Txt variant="label">{terms.join(" ")}</Txt> : null}
      </View>
      <VerifyFirst />
      {!campaign.open ? (
        <Notice message="Entries have closed. Anything you already sent is still being reviewed." />
      ) : entries.length ? (
        <Segmented
          options={[
            { value: "choose", label: "Choose" },
            { value: "sent", label: "Sent", count: entries.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : null}
      {choosing ? <SearchBox value={query} onChange={setQuery} label="Search your products" placeholder="Search your products" /> : null}
    </View>
  );
  const content = { paddingHorizontal: horizontalPadding, paddingBottom: bottom };

  return (
    <SellerScreen
      title={campaign.title}
      requires="products"
      actions={<IconButton icon="external-link" label="See the campaign page" onPress={() => navigateToMerchandisingCampaign(campaign.slug, campaign.title)} />}
      footer={
        choosing ? (
          <BottomBar>
            <Button
              label={ids.length ? `Next, with ${plural(ids.length, "product")}` : "Choose products to enter"}
              size="lg"
              disabled={!ids.length || unverified}
              onPress={() => setPricing(true)}
              style={styles.fill}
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
            return <PickProductRow product={item} picked={picked[item.id] !== undefined} locked={Boolean(already)} badge={already ? reviewStatus(already) : undefined} onToggle={() => toggle(item)} />;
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
  fill: { flex: 1, minWidth: 0 },
  head: { gap: 14, paddingTop: 4, paddingBottom: 12 },
  words: { gap: 4 },
  cuts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chosen: { gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  product: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  flush: { marginBottom: 0 },
});
