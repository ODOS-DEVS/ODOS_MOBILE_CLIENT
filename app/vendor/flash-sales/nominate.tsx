import { BottomBar, discountPercent, formatMoney, Icon, ListRow, Media, Notice, Press, Sheet, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { ProductPicker } from "@/components/vendor/catalogue/ProductPicker";
import { useUnverifiedShop, VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useFlashSaleEvents, useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { createVendorFlashSaleNomination } from "@/services/vendorFlashSaleService";
import type { VendorProduct } from "@/types/store";
import { optionalCount, parseCedis } from "@/utils/priceInput";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import { longDay } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 7);

export default function VendorFlashSaleNominateScreen() {
  const { colors } = useTheme();
  const { session } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const unverified = Boolean(useUnverifiedShop());
  const live = useFlashSaleEvents();
  const upcoming = useUpcomingFlashSaleEvents();
  const [product, setProduct] = useState<VendorProduct | null>(null);
  const [event, setEvent] = useState<{ id: string; title: string } | null>(null);
  const [price, setPrice] = useState("");
  const [units, setUnits] = useState("");
  const [each, setEach] = useState("");
  const [note, setNote] = useState("");
  const [choosing, setChoosing] = useState<"product" | "event" | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  useUnsavedGuard(Boolean(product || price || note) && !sent, "This nomination hasn’t been sent.");
  useEffect(() => {
    if (sent) router.replace("/vendor/flash-sales" as never);
  }, [sent]);

  const events = [...live.events, ...upcoming.events].filter((entry, index, all) => all.findIndex((other) => other.id === entry.id) === index);
  const amount = parseCedis(price).amount;
  const tooHigh = Boolean(product && amount && amount >= product.price);
  const off = product && amount ? discountPercent(amount, product.price) : 0;
  const tooMany = Boolean(product && (optionalCount(units) ?? 0) > product.stock);

  const send = async () => {
    if (!product || !amount) return;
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
      showSuccessToast("Nomination sent to ODOS for review");
      setSent(true);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send that nomination. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <SellerScreen
      title="Nominate a product"
      requires="products"
      footer={
        <BottomBar>
          <SaveButton label="Send nomination" saving={sending} disabled={unverified || !product || !amount || tooHigh || tooMany} onPress={() => void send()} />
        </BottomBar>
      }
    >
      <SellerScroll gap={20}>
        <VerifyFirst />
        <View style={styles.group}>
          <Txt variant="label">Product</Txt>
          <Press
            onPress={() => setChoosing("product")}
            sink={0.99}
            accessibilityLabel={product ? `${product.name}. Change product` : "Choose a product"}
            style={[styles.choice, { borderColor: colors.line, backgroundColor: colors.surface }]}
          >
            {product ? <Media source={product.imageUrl} name={product.name} style={styles.photo} /> : <Icon name="package" size={20} color={colors.muted} />}
            <View style={styles.fill}>
              <Txt weight={product ? "medium" : "regular"} color={product ? "foreground" : "muted"} numberOfLines={2}>
                {product?.name ?? "Choose a product"}
              </Txt>
              {product ? <Txt variant="small" color="muted" tabular>{`${formatMoney(product.price)}, ${product.stock} in stock`}</Txt> : null}
            </View>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </Press>
        </View>
        <View>
          <CedisField
            label="Flash price"
            value={price}
            onChangeText={setPrice}
            errorMessage={tooHigh ? "Must be below your current price." : undefined}
            helperText={product ? (off ? `${off}% off ${formatMoney(product.price)}` : `Normally ${formatMoney(product.price)}`) : undefined}
          />
          <View style={styles.pair}>
            <TextField
              label="Units"
              value={units}
              onChangeText={(text) => setUnits(digits(text))}
              keyboardType="number-pad"
              placeholder="All"
              errorMessage={tooMany ? `You have ${product?.stock}.` : undefined}
              containerStyle={styles.fill}
            />
            <TextField label="Most per shopper" value={each} onChangeText={(text) => setEach(digits(text))} keyboardType="number-pad" placeholder="No limit" containerStyle={styles.fill} />
          </View>
          <View style={styles.event}>
            <Txt variant="label">Event</Txt>
            <Press onPress={() => setChoosing("event")} sink={0.99} accessibilityLabel={`Event, ${event?.title ?? "any upcoming event"}`} style={[styles.choice, { borderColor: colors.line, backgroundColor: colors.surface }]}>
              <Txt style={styles.fill}>{event?.title ?? "Any upcoming event"}</Txt>
              <Icon name="chevron-right" size={18} color={colors.muted} />
            </Press>
          </View>
          <TextField label="Note to ODOS" hint="Optional" value={note} onChangeText={setNote} maxLength={255} multiline numberOfLines={3} />
        </View>
        <Notice message="Your normal price stays as it is. The flash price applies only while the sale runs, and only if ODOS approves it." />
      </SellerScroll>

      <ProductPicker
        open={choosing === "product"}
        onClose={() => setChoosing(null)}
        onPick={(chosen) => {
          setProduct(chosen);
          setChoosing(null);
        }}
      />
      <Sheet open={choosing === "event"} onClose={() => setChoosing(null)} title="Event">
        <View style={styles.menu}>
          {[{ id: "", title: "Any upcoming event", startsAt: null as string | null }, ...events].map((entry, index, all) => {
            const chosen = (event?.id ?? "") === entry.id;
            return (
              <ListRow
                key={entry.id || "any"}
                title={entry.title}
                description={entry.startsAt ? `Starts ${longDay(entry.startsAt)}` : undefined}
                divider={index < all.length - 1}
                trailing={chosen ? <Icon name="check" size={20} color={colors.accentInk} /> : <View />}
                onPress={() => {
                  setEvent(entry.id ? { id: entry.id, title: entry.title } : null);
                  setChoosing(null);
                }}
              />
            );
          })}
        </View>
      </Sheet>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  group: { gap: 6 },
  event: { gap: 6, marginBottom: 16 },
  pair: { flexDirection: "row", gap: 12 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  photo: { width: 44, height: 44, borderRadius: radius.md },
  menu: { marginHorizontal: -16, marginTop: -8 },
});
