import { BottomBar, Button, Chip, discountPercent, EmptyState, ErrorState, formatMoney, formatPrice, Icon, ListRow, Media, Press, RowSkeleton, Sheet, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { useUnverifiedShop, VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SaveButton, SellerScreen, SellerScroll, useSellerBottom } from "@/components/vendor/SellerScreen";
import { StepBar } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useFlashSaleEvents, useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useStepBack } from "@/hooks/useStepBack";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { createVendorFlashSaleNomination } from "@/services/vendorFlashSaleService";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import { cedisWire, optionalCount, parseCedis } from "@/utils/priceInput";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import { longDay } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 7);
const CUTS = [10, 20, 30, 50];
/** A whole number of cedis when that still leaves a price. */
const cut = (price: number, percent: number) => cedisWire(Math.floor((price * (100 - percent)) / 100) || (price * (100 - percent)) / 100);

/** Two steps: which product, then at what price. */
export default function VendorFlashSaleNominateScreen() {
  const { colors } = useTheme();
  const { horizontalPadding, width } = useResponsive();
  const bottom = useSellerBottom();
  const { session, products, complete, error: productsError, refresh } = useCatalogue();
  const { showSuccessToast, showErrorToast } = useToast();
  const unverified = Boolean(useUnverifiedShop());
  const live = useFlashSaleEvents();
  const upcoming = useUpcomingFlashSaleEvents();
  const [query, setQuery] = useState("");
  const [product, setProduct] = useState<VendorProduct | null>(null);
  const [event, setEvent] = useState<{ id: string; title: string } | null>(null);
  const [price, setPrice] = useState("");
  const [units, setUnits] = useState("");
  const [each, setEach] = useState("");
  const [note, setNote] = useState("");
  const [choosingEvent, setChoosingEvent] = useState(false);
  const [limits, setLimits] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  useUnsavedGuard(Boolean(product && (price || note)) && !sent, "This product hasn’t been sent to ODOS.");
  useEffect(() => {
    if (sent) router.replace("/vendor/flash-sales" as never);
  }, [sent]);
  const back = () => {
    setProduct(null);
    setPrice("");
    setUnits("");
  };
  useStepBack(product !== null, back);

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase();
    return products.filter((entry) => entry.status === "active" && entry.name.toLowerCase().includes(words));
  }, [products, query]);
  const column = Math.floor((Math.min(width, 720) - horizontalPadding * 2 - 12) / 2);

  if (!product) {
    return (
      <SellerScreen title="Flash sale" requires="products">
        <FlatList
          data={rows}
          keyExtractor={(entry) => entry.id}
          numColumns={2}
          columnWrapperStyle={styles.columns}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingBottom: bottom, gap: 20 }}
          ListHeaderComponent={
            <View style={styles.head}>
              <StepBar done={1} of={2} label="Step 1 of 2" />
              <Txt variant="heading">Which product?</Txt>
              <VerifyFirst />
              <SearchBox value={query} onChange={setQuery} label="Search your products" placeholder="Search your products" />
            </View>
          }
          ListEmptyComponent={
            productsError ? (
              <ErrorState error={productsError} onRetry={() => void refresh()} />
            ) : !complete ? (
              <RowSkeleton />
            ) : (
              <EmptyState icon="search" title={query.trim() ? "No products match" : "Nothing on sale yet"} message={query.trim() ? "Try a different search." : "Products need to be approved and in stock first."} />
            )
          }
          renderItem={({ item }) => (
            <Press onPress={() => setProduct(item)} accessibilityLabel={`${item.name}, ${formatPrice(item.price)}, ${item.stock} in stock`} style={{ width: column }}>
              <Media source={item.imageUrl} name={item.name} width={column} style={styles.tile} />
              <Txt variant="label" numberOfLines={2} style={styles.name}>
                {item.name}
              </Txt>
              <Txt variant="small" color="muted" tabular>{`${formatPrice(item.price)}, ${item.stock} in stock`}</Txt>
            </Press>
          )}
        />
      </SellerScreen>
    );
  }

  const events = [...live.events, ...upcoming.events].filter((entry, index, all) => all.findIndex((other) => other.id === entry.id) === index);
  const amount = parseCedis(price).amount;
  const tooHigh = Boolean(amount && amount >= product.price);
  const off = amount ? discountPercent(amount, product.price) : 0;
  const tooMany = (optionalCount(units) ?? 0) > product.stock;

  const send = async () => {
    if (!amount) return;
    setSending(true);
    try {
      await createVendorFlashSaleNomination(session, {
        productId: product.id,
        eventId: event?.id ?? null,
        proposedPrice: amount,
        proposedOldPrice: product.price,
        stockLimit: optionalCount(units),
        maxPerUser: optionalCount(each),
        vendorNote: note.trim() || null,
      });
      clearSellerAnswers();
      showSuccessToast("Sent to ODOS for review");
      setSent(true);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send that. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <SellerScreen
      title="Flash sale"
      requires="products"
      onBack={back}
      footer={
        <BottomBar>
          <SaveButton label={amount && !tooHigh ? `Send it at ${formatPrice(amount)}` : "Send to ODOS"} saving={sending} disabled={unverified || !amount || tooHigh || tooMany} onPress={() => void send()} />
        </BottomBar>
      }
    >
      <SellerScroll gap={22}>
        <StepBar done={2} of={2} label="Step 2 of 2" />
        <VerifyFirst />
        <View style={[styles.deal, { borderColor: colors.line }]}>
          <Media source={product.imageUrl} name={product.name} style={styles.photo} />
          <View style={styles.dealWords}>
            <Txt variant="label" numberOfLines={2}>
              {product.name}
            </Txt>
            <Txt variant="heading" accessibilityRole="none" tabular color={off && !tooHigh ? "accentInk" : "foreground"}>
              {formatPrice(amount && !tooHigh ? amount : product.price)}
            </Txt>
            <Txt variant="small" color="muted" tabular>
              {off && !tooHigh ? `${off}% off ${formatPrice(product.price)}` : "Your price now"}
            </Txt>
          </View>
        </View>
        <Txt variant="heading">How much off?</Txt>
        <View style={styles.chips}>
          {CUTS.map((percent) => (
            <Chip key={percent} label={`${percent}%`} selected={price === cut(product.price, percent)} onPress={() => setPrice(cut(product.price, percent))} />
          ))}
        </View>
        <View>
          <CedisField label="Or type the price" value={price} onChangeText={setPrice} errorMessage={tooHigh ? `Must be below ${formatMoney(product.price)}.` : undefined} />
          <View style={styles.event}>
            <Txt variant="label">Which sale?</Txt>
            <Press onPress={() => setChoosingEvent(true)} sink={0.99} accessibilityLabel={`Which sale, ${event?.title ?? "any upcoming one"}`} style={[styles.choice, { borderColor: colors.line }]}>
              <Txt style={styles.fill}>{event?.title ?? "Any upcoming one"}</Txt>
              <Icon name="chevron-down" size={18} color={colors.muted} />
            </Press>
          </View>
          {limits ? (
            <>
              <View style={styles.pair}>
                <TextField
                  label="Units"
                  value={units}
                  onChangeText={(text) => setUnits(digits(text))}
                  keyboardType="number-pad"
                  placeholder={`All ${product.stock}`}
                  errorMessage={tooMany ? `You have ${product.stock}.` : undefined}
                  containerStyle={styles.fill}
                />
                <TextField label="Per shopper" value={each} onChangeText={(text) => setEach(digits(text))} keyboardType="number-pad" placeholder="No limit" containerStyle={styles.fill} />
              </View>
              <TextField label="Note to ODOS" hint="Optional" value={note} onChangeText={setNote} maxLength={255} multiline numberOfLines={3} />
            </>
          ) : (
            <Button label="Add limits or a note" icon="plus" size="sm" variant="ghost" onPress={() => setLimits(true)} style={styles.start} />
          )}
        </View>
        <Txt variant="small" color="muted">
          Your normal price stays as it is. The flash price applies only while the sale runs.
        </Txt>
      </SellerScroll>

      <Sheet open={choosingEvent} onClose={() => setChoosingEvent(false)} title="Which sale?">
        <View style={styles.menu}>
          {[{ id: "", title: "Any upcoming one", startsAt: null as string | null | undefined }, ...events].map((entry) => (
            <ListRow
              key={entry.id || "any"}
              title={entry.title}
              description={entry.startsAt ? `Starts ${longDay(entry.startsAt)}` : undefined}
              trailing={(event?.id ?? "") === entry.id ? <Icon name="check" size={20} color={colors.accentInk} /> : <View />}
              onPress={() => {
                setEvent(entry.id ? { id: entry.id, title: entry.title } : null);
                setChoosingEvent(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { gap: 16, paddingTop: 8 },
  columns: { gap: 12 },
  tile: { width: "100%", aspectRatio: 1, borderRadius: radius.lg },
  name: { marginTop: 8 },
  deal: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  photo: { width: 72, height: 72, borderRadius: radius.md },
  dealWords: { flex: 1, gap: 2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  event: { gap: 6, marginBottom: 16 },
  pair: { flexDirection: "row", gap: 12 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderWidth: 2, borderRadius: radius.md, borderCurve: "continuous", paddingHorizontal: 16, paddingVertical: 10 },
  start: { alignSelf: "flex-start", marginLeft: -8 },
  menu: { marginHorizontal: -16, marginTop: -8 },
});
