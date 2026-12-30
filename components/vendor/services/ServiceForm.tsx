import { StepDots, useStepBack } from "@/components/services/StepFrame";
import { BottomBar, Button, Chip, ChipRow, Notice, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { BigChoice } from "@/components/vendor/application/parts";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { SelectField } from "@/components/vendor/SelectField";
import { ListField } from "@/components/vendor/services/ListField";
import { useToast } from "@/context/ToastContext";
import { useServiceCategories } from "@/hooks/useServices";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { createService, updateService } from "@/services/vendorServicesService";
import { useResponsive } from "@/styles/responsive";
import type { ServiceDetail } from "@/types/service";
import { cancellationTermsText } from "@/utils/bookingTerms";
import { BOOKING_TYPES, hasNoPrice, newCreateKey, PAYMENT_TIMINGS, PRICING_MODELS } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { sellerAnswers } from "@/utils/sellerAnswers";
import { WORK_PLACES } from "@/utils/sellerApplication";
import { DURATION_CHOICES, formatDuration } from "@/utils/serviceDuration";
import { listingEditTriggersReview, serviceDraft, serviceInput, serviceProblems, withPricing, type ServiceDraft } from "@/utils/serviceForm";
import { groupTrades } from "@/utils/serviceTrades";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const NO_LENGTH = "none";

/** The form a part at a time: one after another for a new listing, any of them for one that exists. */
const PARTS = [
  { tab: "The work", problems: ["title", "categoryId"] },
  { tab: "Price", problems: ["price"] },
  { tab: "Booking", problems: ["leadTime", "advance"] },
  { tab: "Where", problems: [] },
  { tab: "Cancelling", problems: ["cancel"] },
];

/** What a listing says and how it is booked. Its packages, photos and hours have their own pages. */
export function ServiceForm({ service }: { service?: ServiceDetail }) {
  const { accessToken, user } = useVendorSession();
  const { showSuccessToast } = useToast();
  const { horizontalPadding } = useResponsive();
  const { categories, isLoading: tradesLoading } = useServiceCategories();
  const [start] = useState(() => serviceDraft(service));
  const [draft, setDraft] = useState(start);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [savedAs, setSavedAs] = useState<string | null>(null);
  const [createKey] = useState(newCreateKey);
  const [part, setPart] = useState(0);
  const last = part === PARTS.length - 1;
  const back = useCallback(() => {
    setRefusal(null);
    setPart((now) => Math.max(0, now - 1));
  }, []);
  // An existing listing's parts are tabs, so back leaves the page.
  useStepBack(service ? 0 : part, back);
  const change = (patch: Partial<ServiceDraft>) => setDraft((now) => ({ ...now, ...patch }));

  useUnsavedGuard(draft !== start && !savedAs, service ? "Your changes to this service will be lost." : "This service hasn’t been created yet.");
  useEffect(() => {
    if (!savedAs) return;
    if (!service) router.replace(`/vendor/services/${savedAs}` as never);
    else if (router.canGoBack()) router.back();
    else router.replace(`/vendor/services/${savedAs}` as never);
  }, [savedAs, service]);

  const problems = serviceProblems(draft);
  const wrong: typeof problems = tried ? problems : {};
  const problemIn = (at: number) => Object.entries(problems).find(([key]) => PARTS[at].problems.includes(key))?.[1];
  const review = Boolean(service) && listingEditTriggersReview(service!.status, start, draft);
  const shown = service?.status === "active" || service?.status === "paused";
  const quoted = draft.pricingModel === "quote" || draft.pricingModel === "consultation";
  const trades = useMemo(
    () => groupTrades(categories).flatMap(({ group, trades: inside }) => inside.map((trade) => ({ value: trade.id, label: trade.title, description: group.title }))),
    [categories],
  );
  const lengths = useMemo(() => {
    const list = DURATION_CHOICES.map((choice) => ({ value: choice.minutes === null ? NO_LENGTH : String(choice.minutes), label: choice.label }));
    // A length saved elsewhere stays on the list, or saving would change it.
    return draft.duration && !list.some((option) => option.value === draft.duration)
      ? [...list, { value: draft.duration, label: `${formatDuration(Number(draft.duration))} (${draft.duration} minutes)` }]
      : list;
  }, [draft.duration]);
  const cancelText = cancellationTermsText({ freeHours: draft.freeHours ? Number(draft.freeHours) : null, feePercent: draft.feePercent ? Number(draft.feePercent) : null }, "customers");

  const save = async () => {
    setTried(true);
    setRefusal(null);
    const first = Object.values(problems)[0];
    if (first || !accessToken) {
      if (first) {
        setRefusal(first);
        setPart(Math.max(0, PARTS.findIndex((_, at) => problemIn(at))));
      }
      return;
    }
    setSaving(true);
    try {
      const input = serviceInput(draft);
      const saved = service ? await updateService(accessToken, service.id, input) : await createService(accessToken, input, createKey);
      if (user?.id) sellerAnswers.delete(`${user.id}:my-service:${saved.id}`);
      showSuccessToast(review ? "Saved. ODOS reviews the changes before shoppers see it again." : service ? "Service updated." : "Service created. Now add your prices, photos and hours.");
      setSavedAs(saved.id);
    } catch (error) {
      setRefusal(problemText(error, "We couldn’t save that service. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    const why = problemIn(part);
    setTried(Boolean(why));
    setRefusal(why ?? null);
    if (!why) setPart(part + 1);
  };

  return (
    <SellerScreen
      title={service ? "Edit service" : "New service"}
      subtitle={service ? undefined : PARTS[part].tab}
      onBack={!service && part ? back : undefined}
      actions={service ? undefined : <StepDots count={PARTS.length} at={part} />}
      footer={
        <BottomBar note={refusal ? <Notice tone="danger" message={refusal} /> : undefined}>
          {!service && !last ? (
            <Button full size="lg" label="Next" onPress={next} style={styles.fill} />
          ) : (
            <SaveButton label={review ? "Save and send for review" : service ? "Save changes" : "Create service"} saving={saving} onPress={() => void save()} />
          )}
        </BottomBar>
      }
    >
      {service ? (
        <ChipRow inset={horizontalPadding} style={styles.tabs}>
          {PARTS.map((item, at) => (
            <Chip key={item.tab} label={item.tab} selected={part === at} onPress={() => setPart(at)} />
          ))}
        </ChipRow>
      ) : null}
      <SellerScroll key={part} gap={36}>
        {part === 0 ? (
          <SellerSection title="What do you do?" gap={18}>
            <TextField label="Service name" value={draft.title} onChangeText={(title) => change({ title })} maxLength={255} placeholder="Knotless braids" errorMessage={wrong.title} containerStyle={styles.field} />
            <SelectField label="Trade" value={draft.categoryId} placeholder="Choose your trade" options={trades} loading={tradesLoading} onChange={(categoryId) => change({ categoryId })} errorMessage={wrong.categoryId} />
            <TextField
              label="Short summary"
              hint="Optional"
              value={draft.summary}
              onChangeText={(summary) => change({ summary: summary.replace(/\n/g, " ") })}
              multiline
              numberOfLines={2}
              maxLength={300}
              helperText="A sentence, shown under the name."
              containerStyle={styles.field}
            />
            <TextField label="Full description" hint="Optional" value={draft.description} onChangeText={(description) => change({ description })} multiline numberOfLines={5} placeholder="What you do, how you work, and what makes it worth it." containerStyle={styles.field} />
            <TextField
              label="What you need from the customer"
              hint="Optional"
              value={draft.requirementsNote}
              onChangeText={(requirementsNote) => change({ requirementsNote })}
              multiline
              numberOfLines={2}
              placeholder="Hair washed and blow-dried"
              containerStyle={styles.field}
            />
          </SellerSection>
        ) : null}

        {part === 1 ? (
          <SellerSection title="How do you charge?" gap={10}>
            {PRICING_MODELS.map((model) => (
              <BigChoice key={model.value} title={model.label} description={model.description} selected={draft.pricingModel === model.value} onPress={() => change(withPricing(draft, model.value))} />
            ))}
            {hasNoPrice(draft.pricingModel) ? (
              draft.pricingModel === "package" ? (
                <Txt variant="small" color="muted">
                  You add the packages next, each with its own price.
                </Txt>
              ) : null
            ) : (
              <CedisField
                label={draft.pricingModel === "hourly" ? "Hourly rate" : draft.pricingModel === "starting_at" ? "Starting price" : "Price"}
                value={draft.price}
                onChangeText={(price) => change({ price })}
                placeholder="200"
                errorMessage={wrong.price}
                containerStyle={styles.price}
              />
            )}
            <View style={styles.length}>
              <SelectField
                label="How long does it usually take?"
                value={draft.duration || NO_LENGTH}
                placeholder="Choose"
                options={lengths}
                onChange={(value) => change({ duration: value === NO_LENGTH ? "" : value })}
                helperText="Customers are offered the free times this fits into."
              />
            </View>
          </SellerSection>
        ) : null}

        {part !== 2 || quoted ? null : (
          <>
            <SellerSection title="How do customers book?" gap={10}>
              {BOOKING_TYPES.map((type) => (
                <BigChoice key={type.value} title={type.label} description={type.description} selected={draft.bookingType === type.value} onPress={() => change({ bookingType: type.value })} />
              ))}
            </SellerSection>
            <SellerSection title="How do you get paid?" gap={10}>
              {PAYMENT_TIMINGS.map((timing) => (
                <BigChoice key={timing.value} title={timing.label} description={timing.description} selected={draft.paymentTiming === timing.value} onPress={() => change({ paymentTiming: timing.value })} />
              ))}
              <Txt variant="small" color="muted">
                ODOS releases the money to you once the customer confirms the work, or by itself 48 hours after you mark it complete.
              </Txt>
            </SellerSection>
          </>
        )}

        {part === 3 ? (
          <SellerSection title="Where do you work?" gap={10}>
            {WORK_PLACES.map((place) => {
              const selected = draft.locationModes.includes(place.value);
              return (
                <BigChoice
                  key={place.value}
                  many
                  title={place.label}
                  description={place.hint}
                  selected={selected}
                  onPress={() => change({ locationModes: selected ? draft.locationModes.filter((mode) => mode !== place.value) : [...draft.locationModes, place.value] })}
                />
              );
            })}
            <View style={styles.length}>
              <ListField label="Areas you cover" optional help="Towns, suburbs or neighbourhoods. Add one at a time." placeholder="Madina" values={draft.serviceAreas} most={40} onChange={(serviceAreas) => change({ serviceAreas })} />
            </View>
          </SellerSection>
        ) : null}

        {part === 2 ? (
          <SellerSection title="How much notice?" description="So nobody books you for an hour from now, or for next year." gap={14}>
            <View style={styles.pair}>
              <TextField label="Hours of notice" value={draft.leadTime} onChangeText={(text) => change({ leadTime: text.replace(/\D/g, "").slice(0, 3) })} keyboardType="number-pad" placeholder="2" errorMessage={wrong.leadTime} containerStyle={styles.half} />
              <TextField label="Days ahead" value={draft.advance} onChangeText={(text) => change({ advance: text.replace(/\D/g, "").slice(0, 3) })} keyboardType="number-pad" placeholder="60" errorMessage={wrong.advance} containerStyle={styles.half} />
            </View>
          </SellerSection>
        ) : null}

        {part === 4 ? (
          <SellerSection title="If a customer cancels" description="Leave both empty and customers who cancel always get everything back." gap={14}>
            <View style={styles.pair}>
              <TextField label="Free until, hours before" value={draft.freeHours} onChangeText={(text) => change({ freeHours: text.replace(/\D/g, "").slice(0, 3) })} keyboardType="number-pad" placeholder="24" containerStyle={styles.half} />
              <TextField label="You keep after that, %" value={draft.feePercent} onChangeText={(text) => change({ feePercent: text.replace(/\D/g, "").slice(0, 3) })} keyboardType="number-pad" placeholder="50" containerStyle={styles.half} />
            </View>
            {wrong.cancel ? (
              <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
                {wrong.cancel}
              </Txt>
            ) : cancelText ? (
              <Txt variant="small" color="muted">
                {cancelText}
              </Txt>
            ) : null}
            <TextField
              label="Anything to add about cancelling"
              hint="Optional"
              value={draft.cancellationPolicy}
              onChangeText={(cancellationPolicy) => change({ cancellationPolicy })}
              multiline
              numberOfLines={2}
              containerStyle={styles.field}
            />
          </SellerSection>
        ) : null}

        {shown ? (
          <Notice
            tone={review ? "warning" : "info"}
            message={
              review
                ? "You’ve changed what shoppers read, so this goes back to ODOS for review. Shoppers can’t see it until it’s approved again."
                : "Price, length and booking changes go live straight away. Changing the name, trade, words or areas sends the service back for review."
            }
          />
        ) : null}
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabs: { paddingBottom: 8 },
  field: { marginBottom: 0 },
  price: { marginBottom: 0, marginTop: 10 },
  length: { marginTop: 10 },
  pair: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  half: { flex: 1, marginBottom: 0 },
});
