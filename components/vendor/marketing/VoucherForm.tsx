import { BottomBar, Notice, Segmented, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { DateField } from "@/components/vendor/DateField";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useToast } from "@/context/ToastContext";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { createVendorVoucher, updateVendorVoucher } from "@/services/vendorVoucherService";
import type { VendorVoucher } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { editCedis } from "@/utils/priceInput";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import { EMPTY_VOUCHER, readVoucherDraft, voucherDraft, voucherReward, VOUCHER_WHO, type VoucherDraft, type VoucherErrors } from "@/utils/voucherForm";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 7);

export function VoucherForm({ session, voucher }: { session: VendorSessionContext; voucher?: VendorVoucher }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const [start] = useState(() => (voucher ? voucherDraft(voucher) : EMPTY_VOUCHER));
  const [draft, setDraft] = useState<VoucherDraft>(start);
  const [errors, setErrors] = useState<VoucherErrors>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  useUnsavedGuard(draft !== start && !done, "This voucher hasn’t been saved.");
  const left = useRef(false);
  useEffect(() => {
    if (!done || left.current) return;
    left.current = true;
    if (router.canGoBack()) router.back();
    else router.replace("/vendor/vouchers" as never);
  }, [done]);

  const change = (patch: Partial<VoucherDraft>) => {
    setDraft((now) => ({ ...now, ...patch }));
    setErrors((now) => Object.fromEntries(Object.entries(now).filter(([key]) => !(key in patch))));
  };

  const save = async () => {
    const { errors: problems, input } = readVoucherDraft(draft, voucher);
    setErrors(problems);
    const first = Object.values(problems)[0];
    if (first) return showErrorToast(first);
    setSaving(true);
    try {
      const saved = voucher ? await updateVendorVoucher(session, voucher.id, input) : await createVendorVoucher(session, input);
      clearSellerAnswers();
      showSuccessToast(saved.approvalStatus === "pending" ? "Saved. ODOS reviews it before shoppers see it." : "Voucher saved");
      setDone(true);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t save this voucher. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const reward = voucherReward(draft);
  const targeted = voucher?.productIds?.length ?? 0;
  return (
    <SellerScreen
      title={voucher ? `Edit ${voucher.code}` : "New voucher"}
      requires="products"
      footer={
        <BottomBar
          note={
            reward ? (
              <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite">
                {"Shoppers will see: "}
                <Txt variant="label" weight="semibold">
                  {reward}
                </Txt>
              </Txt>
            ) : null
          }
        >
          <SaveButton label={voucher ? "Save changes" : "Create voucher"} saving={saving} disabled={Boolean(voucher) && draft === start} onPress={() => void save()} />
        </BottomBar>
      }
    >
      <SellerScroll>
        {voucher?.approvalStatus === "approved" ? (
          <Notice message="Changing the discount, limits or dates sends this voucher back to ODOS for review, and it stops working until it’s approved." />
        ) : null}
        <SellerSection title="Discount">
          <Segmented
            options={[
              { value: "percent", label: "Percent off" },
              { value: "fixed", label: "Amount off" },
            ]}
            value={draft.kind}
            onChange={(kind) => change({ kind })}
          />
          <View>
            {draft.kind === "percent" ? (
              <TextField
                label="Percent off"
                value={draft.value}
                onChangeText={(raw) => change({ value: editCedis(draft.value, raw).value })}
                keyboardType="decimal-pad"
                errorMessage={errors.value}
                placeholder="10"
                trailing={<Txt color="muted">%</Txt>}
              />
            ) : (
              <CedisField label="Amount off" value={draft.value} onChangeText={(value) => change({ value })} errorMessage={errors.value} />
            )}
            <CedisField label="Smallest order" hint="Optional" value={draft.minimum} onChangeText={(minimum) => change({ minimum })} errorMessage={errors.minimum} />
            {draft.kind === "percent" ? (
              <CedisField
                label="Most it can take off"
                hint="Optional"
                value={draft.cap}
                onChangeText={(cap) => change({ cap })}
                errorMessage={errors.cap}
              />
            ) : null}
          </View>
        </SellerSection>

        <SellerSection title="Name">
          <View>
            <TextField
              label="Code"
              value={draft.code}
              onChangeText={(code) => change({ code: code.toUpperCase().replace(/\s/g, "") })}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={40}
              placeholder="SAVE10"
              errorMessage={errors.code}
            />
            <TextField label="Title" value={draft.title} onChangeText={(title) => change({ title })} maxLength={120} placeholder="10% off everything" errorMessage={errors.title} />
            <TextField
              label="Description"
              hint="Optional"
              value={draft.description}
              onChangeText={(description) => change({ description })}
              maxLength={255}
              multiline
              numberOfLines={3}
            />
          </View>
        </SellerSection>

        <SellerSection title="Who can use it" description={VOUCHER_WHO.find((entry) => entry.value === draft.availability)?.help}>
          <Segmented options={VOUCHER_WHO} value={draft.availability} onChange={(availability) => change({ availability })} />
          {targeted ? <Txt variant="small" color="muted">{`Works on ${targeted} chosen ${targeted === 1 ? "product" : "products"} only. Saving here keeps that choice.`}</Txt> : null}
        </SellerSection>

        <SellerSection title="Limits" description="Leave these blank for no limit.">
          <View>
            <View style={styles.pair}>
              <TextField label="Total uses" value={draft.uses} onChangeText={(text) => change({ uses: digits(text) })} keyboardType="number-pad" placeholder="No limit" errorMessage={errors.uses} containerStyle={styles.fill} />
              <TextField label="Uses per shopper" value={draft.usesEach} onChangeText={(text) => change({ usesEach: digits(text) })} keyboardType="number-pad" placeholder="No limit" errorMessage={errors.usesEach} containerStyle={styles.fill} />
            </View>
            <DateField label="Starts" hint="Optional" value={draft.startsAt} onChange={(startsAt) => change({ startsAt, endsAt: draft.endsAt })} />
            <DateField label="Expires" hint="Optional" value={draft.endsAt} onChange={(endsAt) => change({ endsAt })} minimumDate={new Date()} endOfDay errorMessage={errors.endsAt} />
          </View>
        </SellerSection>
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({ pair: { flexDirection: "row", gap: 12 }, fill: { flex: 1 } });
