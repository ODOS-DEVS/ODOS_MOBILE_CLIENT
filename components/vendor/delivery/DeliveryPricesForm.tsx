import { Badge, Button, formatPrice, Notice, RowGroup, TextField, ToggleRow, Txt } from "@/components/ui";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { saveDeliveryPrices, type DeliverySettings } from "@/services/vendorDeliveryService";
import { cedisWire, editCedis, parseCedis } from "@/utils/priceInput";
import { deliveryPriceProblems, type DeliveryPriceInput } from "@/utils/vendorDelivery";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const boxes = (settings: DeliverySettings): DeliveryPriceInput => {
  const text = (value: number | null) => (value === null ? "" : cedisWire(value));
  return {
    economy: text(settings.economyFee),
    express: text(settings.expressFee),
    sameDay: text(settings.sameDayFee),
    threshold: text(settings.freeDeliveryThreshold),
  };
};

/** What shoppers will see beside the shop's products, worked out as the server does it. */
function promise(input: DeliveryPriceInput) {
  const threshold = parseCedis(input.threshold).amount;
  if (parseCedis(input.economy).amount === 0 || threshold === 0) return "Free delivery";
  return threshold === null ? null : `Free over ${formatPrice(threshold)}`;
}

export function DeliveryPricesForm({ settings, onSaved }: { settings: DeliverySettings; onSaved: (settings: DeliverySettings) => void }) {
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [input, setInput] = useState(() => boxes(settings));
  const [refused, setRefused] = useState<Partial<DeliveryPriceInput>>({});
  const [express, setExpress] = useState(settings.expressEnabled);
  const [sameDay, setSameDay] = useState(settings.sameDayEnabled);
  const [saving, setSaving] = useState(false);

  const problems = deliveryPriceProblems(input, settings);
  const saved = boxes(settings);
  const keys = Object.keys(saved) as (keyof DeliveryPriceInput)[];
  const changed =
    keys.some((key) => input[key].trim() !== saved[key]) || express !== settings.expressEnabled || sameDay !== settings.sameDayEnabled;
  const badge = promise(input);

  const { byDistance } = settings;

  const box = (key: keyof DeliveryPriceInput, label: string, usual: number, max: number, helper?: string) => (
    <TextField
      key={key}
      label={label}
      prefix="GH₵"
      value={input[key]}
      placeholder={byDistance && key !== "express" ? (key === "threshold" ? "Not offered" : "By distance") : cedisWire(usual)}
      keyboardType="decimal-pad"
      onChangeText={(raw) => {
        const next = editCedis(input[key], raw);
        setInput((now) => ({ ...now, [key]: next.value }));
        setRefused((now) => ({ ...now, [key]: next.notice ?? undefined }));
      }}
      errorMessage={refused[key] ?? problems[key]}
      helperText={helper ?? (byDistance ? `Up to ${formatPrice(max)}` : `ODOS price ${formatPrice(usual)}, up to ${formatPrice(max)}`)}
    />
  );

  const save = async () => {
    if (Object.keys(problems).length > 0) return;
    setSaving(true);
    try {
      const next = await saveDeliveryPrices(accessToken, {
        economyFee: parseCedis(input.economy).amount,
        expressFee: parseCedis(input.express).amount,
        sameDayFee: parseCedis(input.sameDay).amount,
        freeDeliveryThreshold: parseCedis(input.threshold).amount,
        expressEnabled: express,
        sameDayEnabled: sameDay,
      });
      onSaved(next);
      setInput(boxes(next));
      showToast("Delivery settings saved", "success");
    } catch (error) {
      showToast(messageOf(error, "We couldn’t save those prices. Try again."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerSection
      title="What shoppers pay"
      description={`Leave a box empty to use the ODOS price${byDistance ? ", which goes by how far the order travels" : " shown inside it"}. Typing 0 is different: it means you deliver that way for free.`}
    >
      <View>
        {box("economy", "Day delivery", settings.defaultEconomyFee, settings.maxFee)}
        {box("sameDay", "Fast delivery", settings.defaultSameDayFee, settings.maxFee)}
        {box(
          "express",
          "Express",
          settings.defaultExpressFee,
          settings.maxFee,
          byDistance ? `Only older versions of the app offer this. ODOS price ${formatPrice(settings.defaultExpressFee)}` : undefined,
        )}
        {box(
          "threshold",
          "Free delivery over",
          settings.defaultFreeDeliveryThreshold,
          settings.maxFreeDeliveryThreshold,
          "The basket total at which you stop charging. 0 means always free.",
        )}
      </View>
      {badge ? (
        <View style={styles.badge}>
          <Txt variant="small" color="muted">
            Shoppers see
          </Txt>
          <Badge label={badge} tone="success" />
        </View>
      ) : null}
      <Notice message="Free or cheaper delivery is your offer to the shopper. If an ODOS rider makes the trip, the part of the usual ODOS fee you didn’t charge comes off what you’re paid for that order." />
      <View style={styles.tiers}>
        <Txt variant="label" weight="semibold">
          Faster delivery you offer
        </Txt>
        <RowGroup>
          <ToggleRow title="Fast delivery" divider value={sameDay} onChange={setSameDay} />
          <ToggleRow title="Express" value={express} onChange={setExpress} />
        </RowGroup>
        <Txt variant="small" color="muted">
          Turning one off hides it at checkout for your products.
        </Txt>
      </View>
      <Button
        full
        size="lg"
        label="Save delivery settings"
        loading={saving}
        disabled={!changed || Object.keys(problems).length > 0}
        onPress={() => void save()}
      />
      <Txt variant="small" color="muted">
        New prices apply to new orders only.
      </Txt>
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: "row", alignItems: "center", gap: 8 },
  tiers: { gap: 8 },
});
