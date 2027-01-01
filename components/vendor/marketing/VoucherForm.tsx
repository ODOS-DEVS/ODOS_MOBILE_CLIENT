import { BottomBar, Button, Chip, formatPrice, Notice, Segmented, TextField, Txt } from "@/components/ui";
import { BigChoice } from "@/components/vendor/application/parts";
import { CedisField } from "@/components/vendor/CedisField";
import { DateField } from "@/components/vendor/DateField";
import { VoucherTicket } from "@/components/vendor/marketing/VoucherTicket";
import { StepBar } from "@/components/vendor/SellerSection";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { useToast } from "@/context/ToastContext";
import { useStepBack } from "@/hooks/useStepBack";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { createVendorVoucher, updateVendorVoucher } from "@/services/vendorVoucherService";
import type { VendorVoucher } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { newCreateKey } from "@/utils/ownServices";
import { editCedis } from "@/utils/priceInput";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import { EMPTY_VOUCHER, readVoucherDraft, voucherDraft, voucherNames, voucherReward, VOUCHER_WHO, type VoucherDraft, type VoucherErrors } from "@/utils/voucherForm";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 7);
const QUICK = { percent: ["5", "10", "15", "20", "25"], fixed: ["5", "10", "20", "50"] };
const FIRST_STEP: (keyof VoucherDraft)[] = ["value", "minimum", "cap"];

/** Two short steps, what the voucher gives and who gets it, with the voucher itself filling in above. */
export function VoucherForm({ session, voucher }: { session: VendorSessionContext; voucher?: VendorVoucher }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const [start] = useState(() => (voucher ? voucherDraft(voucher) : EMPTY_VOUCHER));
  const [draft, setDraft] = useState<VoucherDraft>(start);
  const [errors, setErrors] = useState<VoucherErrors>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [step, setStep] = useState<0 | 1>(0);
  const [limits, setLimits] = useState(Boolean(start.uses || start.usesEach || start.startsAt || start.endsAt || start.description));
  useUnsavedGuard(draft !== start && !done, "This voucher hasn’t been saved.");
  const left = useRef(false);
  const suggested = useRef(voucherNames(start));
  const attempt = useRef({ draft, key: newCreateKey() });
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
    if (first) {
      if (FIRST_STEP.some((key) => problems[key])) setStep(0);
      else if (problems.uses || problems.usesEach || problems.endsAt) setLimits(true);
      return showErrorToast(first);
    }
    // The same voucher sent again after a lost answer must not become a second one.
    if (attempt.current.draft !== draft) attempt.current = { draft, key: newCreateKey() };
    setSaving(true);
    try {
      const saved = voucher ? await updateVendorVoucher(session, voucher.id, input) : await createVendorVoucher(session, input, attempt.current.key);
      clearSellerAnswers();
      showSuccessToast(saved.approvalStatus === "pending" ? "Saved. ODOS reviews it before shoppers see it." : "Voucher saved");
      setDone(true);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t save this voucher. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    const problems = readVoucherDraft(draft, voucher).errors;
    const here = Object.fromEntries(Object.entries(problems).filter(([key]) => FIRST_STEP.includes(key as keyof VoucherDraft)));
    setErrors(here);
    if (Object.keys(here).length) return;
    const names = voucherNames(draft);
    const { code, title } = suggested.current;
    // A code or title we wrote follows the amount. One the seller wrote, or a code shoppers already hold, stays.
    if (!draft.code || (!voucher && draft.code === code)) change({ code: names.code });
    if (!draft.title || draft.title === title) change({ title: names.title });
    suggested.current = names;
    setStep(1);
  };
  useStepBack(step === 1, () => setStep(0));

  const reward = voucherReward(draft);
  const targeted = voucher?.productIds?.length ?? 0;
  const percent = draft.kind === "percent";
  return (
    <SellerScreen
      title={voucher ? `Edit ${voucher.code}` : "New voucher"}
      requires="products"
      onBack={step === 1 ? () => setStep(0) : undefined}
      footer={
        <BottomBar>
          {step === 0 ? (
            <Button label="Next" size="lg" onPress={next} style={styles.fill} />
          ) : (
            <SaveButton label={voucher ? "Save changes" : "Create voucher"} saving={saving} disabled={Boolean(voucher) && draft === start} onPress={() => void save()} />
          )}
        </BottomBar>
      }
    >
      <SellerScroll key={step} gap={18}>
        <StepBar done={step + 1} of={2} label={`Step ${step + 1} of 2`} />
        <VoucherTicket
          reward={reward ?? "Money off"}
          title={draft.title}
          code={draft.code || "YOUR CODE"}
          facts={VOUCHER_WHO.find((entry) => entry.value === draft.availability)?.help ?? ""}
        />
        {voucher?.approvalStatus === "approved" ? (
          <Notice message="Changing the discount, limits or dates sends this voucher back to ODOS for review, and it stops working until it’s approved." />
        ) : null}

        {step === 0 ? (
          <>
            <Txt variant="heading">How much off?</Txt>
            <Segmented
              options={[
                { value: "percent", label: "Percent" },
                { value: "fixed", label: "Cedis" },
              ]}
              value={draft.kind}
              onChange={(kind) => change({ kind, value: "" })}
            />
            <View style={styles.chips}>
              {QUICK[draft.kind].map((amount) => (
                <Chip key={amount} label={percent ? `${amount}%` : formatPrice(Number(amount))} selected={draft.value === amount} onPress={() => change({ value: amount })} />
              ))}
            </View>
            <View>
              {percent ? (
                <TextField
                  label="Or type your own"
                  value={draft.value}
                  onChangeText={(raw) => change({ value: editCedis(draft.value, raw).value })}
                  keyboardType="decimal-pad"
                  errorMessage={errors.value}
                  placeholder="10"
                  trailing={<Txt color="muted">%</Txt>}
                />
              ) : (
                <CedisField label="Or type your own" value={draft.value} onChangeText={(value) => change({ value })} errorMessage={errors.value} />
              )}
              <CedisField label="Only on orders over" hint="Optional" value={draft.minimum} onChangeText={(minimum) => change({ minimum })} errorMessage={errors.minimum} />
              {percent ? <CedisField label="Never take off more than" hint="Optional" value={draft.cap} onChangeText={(cap) => change({ cap })} errorMessage={errors.cap} /> : null}
            </View>
          </>
        ) : (
          <>
            <Txt variant="heading">Who gets it?</Txt>
            <View style={styles.choices} accessibilityRole="radiogroup">
              {VOUCHER_WHO.map((who) => (
                <BigChoice key={who.value} title={who.label} description={who.help} selected={draft.availability === who.value} onPress={() => change({ availability: who.value })} />
              ))}
            </View>
            {targeted ? <Txt variant="small" color="muted">{`Works on ${targeted} chosen ${targeted === 1 ? "product" : "products"} only. Saving here keeps that choice.`}</Txt> : null}
            <View>
              <TextField
                label="Code"
                value={draft.code}
                onChangeText={(code) => change({ code: code.toUpperCase().replace(/\s/g, "") })}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={40}
                placeholder="SAVE10"
                helperText="What shoppers type or tap at checkout."
                errorMessage={errors.code}
              />
              <TextField label="Title" value={draft.title} onChangeText={(title) => change({ title })} maxLength={120} placeholder="10% off everything" errorMessage={errors.title} />
              {limits ? (
                <>
                  <View style={styles.pair}>
                    <TextField label="Total uses" value={draft.uses} onChangeText={(text) => change({ uses: digits(text) })} keyboardType="number-pad" placeholder="No limit" errorMessage={errors.uses} containerStyle={styles.fill} />
                    <TextField label="Per shopper" value={draft.usesEach} onChangeText={(text) => change({ usesEach: digits(text) })} keyboardType="number-pad" placeholder="No limit" errorMessage={errors.usesEach} containerStyle={styles.fill} />
                  </View>
                  <DateField label="Starts" hint="Optional" value={draft.startsAt} onChange={(startsAt) => change({ startsAt, endsAt: draft.endsAt })} />
                  <DateField label="Ends" hint="Optional" value={draft.endsAt} onChange={(endsAt) => change({ endsAt })} minimumDate={new Date()} endOfDay errorMessage={errors.endsAt} />
                  <TextField label="Description" hint="Optional" value={draft.description} onChangeText={(description) => change({ description })} maxLength={255} multiline numberOfLines={3} />
                </>
              ) : (
                <Button label="Set limits and dates" icon="plus" variant="outline" onPress={() => setLimits(true)} style={styles.start} />
              )}
            </View>
          </>
        )}
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choices: { gap: 10 },
  pair: { flexDirection: "row", gap: 12 },
  fill: { flex: 1 },
  start: { alignSelf: "flex-start" },
});
