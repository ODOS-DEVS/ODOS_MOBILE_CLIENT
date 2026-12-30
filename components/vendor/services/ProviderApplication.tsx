import { StepDots, useStepBack } from "@/components/services/StepFrame";
import { BottomBar, Button, Chip, ErrorState, haptic, Notice, TextField, Txt } from "@/components/ui";
import { BigChoice } from "@/components/vendor/application/parts";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SaveButton, SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { ListField } from "@/components/vendor/services/ListField";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useServiceCategories } from "@/hooks/useServices";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { applyAsProvider, getProviderState } from "@/services/vendorServicesService";
import type { ProviderState } from "@/types/service";
import { problemText } from "@/utils/problemText";
import { WORK_PLACES } from "@/utils/sellerApplication";
import { groupTrades } from "@/utils/serviceTrades";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const MOST = { trades: 12, places: 3, areas: 40, credentials: 12 };

export function ProviderApplicationPage() {
  const standing = useSellerQuery("provider-state", getProviderState);
  if (standing.data) return <Application state={standing.data} onSent={(state) => standing.setData(() => state)} />;
  return (
    <SellerScreen title="Your service details">
      {standing.error ? <ErrorState error={standing.error} retrying={standing.isRefreshing} onRetry={() => void standing.refresh()} /> : <SellerSkeleton rows={5} />}
    </SellerScreen>
  );
}

/** Only what is new: the shop's identity was checked when it joined. Filled in with what was sent before. */
function Application({ state, onSent }: { state: ProviderState; onSent: (state: ProviderState) => void }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast } = useToast();
  const { categories, problem: tradesProblem, refresh } = useServiceCategories();
  const [headline, setHeadline] = useState(state.headline ?? "");
  const [bio, setBio] = useState(state.bio ?? "");
  const [years, setYears] = useState(state.yearsExperience !== null ? String(state.yearsExperience) : "");
  const [trades, setTrades] = useState(state.categoryIds);
  const [modes, setModes] = useState(state.locationModes);
  const [areas, setAreas] = useState(state.serviceAreas);
  const [credentials, setCredentials] = useState(state.credentials);
  const [query, setQuery] = useState("");
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const back = useCallback(() => {
    setRefusal(null);
    setStep((now) => Math.max(0, now - 1));
  }, []);
  useStepBack(step, back);
  useUnsavedGuard(touched && !sent, "Your application hasn’t been sent.");
  useEffect(() => {
    if (!sent) return;
    if (router.canGoBack()) router.back();
    else router.replace("/vendor/services" as never);
  }, [sent]);

  const set = <T,>(change: (value: T) => void) => (value: T) => {
    setTouched(true);
    change(value);
  };
  const groups = useMemo(() => {
    const words = query.trim().toLowerCase();
    return groupTrades(categories)
      .map(({ group, trades: inside }) => ({ group, trades: inside.filter((trade) => !words || `${trade.title} ${group.title}`.toLowerCase().includes(words)) }))
      .filter((group) => group.trades.length);
  }, [categories, query]);
  const toggle = (id: string) => {
    if (!trades.includes(id) && trades.length >= MOST.trades) return haptic.warning();
    haptic.tap();
    set(setTrades)(trades.includes(id) ? trades.filter((trade) => trade !== id) : [...trades, id]);
  };
  const travels = modes.includes("customer") || modes.includes("agreed");
  const noWork = headline.trim().length < 3 ? "Say in a line what work you do." : !trades.length ? "Choose at least one trade, so we know what we’re checking." : null;
  const noPlace = !modes.length ? "Choose where you work." : travels && !areas.length ? "List the towns or areas you travel to." : null;
  const missing = noWork ?? noPlace;
  const next = () => {
    const why = step === 0 ? noWork : noPlace;
    setRefusal(why);
    if (!why) setStep(step + 1);
  };
  const asked = state.verification === "changes_requested";

  const send = async () => {
    setRefusal(missing);
    if (missing || !accessToken) return;
    setSaving(true);
    try {
      const next = await applyAsProvider(accessToken, {
        headline,
        bio,
        yearsExperience: years ? Number(years) : null,
        categoryIds: trades,
        serviceAreas: areas,
        locationModes: modes,
        credentials,
        // The API replaces the whole list, so what was already looked at goes back with it.
        portfolioUrls: state.portfolioUrls,
      });
      haptic.success();
      onSent(next);
      showSuccessToast(next.canSubmitListings ? "You’re ready. Submit your listings when they’re done." : "Sent to ODOS. You can keep building your listings while you wait.");
      setSent(true);
    } catch (error) {
      haptic.error();
      setRefusal(problemText(error, "We couldn’t send that application. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerScreen
      title={asked ? "Update your application" : state.rejectionReason ? "Apply again" : "Apply to offer services"}
      onBack={step ? back : undefined}
      actions={<StepDots count={3} at={step} />}
      footer={
        <BottomBar note={refusal ? <Notice tone="danger" message={refusal} /> : <Txt variant="small" color="muted">You can keep building listings while this is checked.</Txt>}>
          {step < 2 ? <Button full size="lg" label="Next" onPress={next} style={styles.fill} /> : <SaveButton label={state.rejectionReason ? "Send it again" : "Send to ODOS"} saving={saving} onPress={() => void send()} />}
        </BottomBar>
      }
    >
      <SellerScroll key={step} gap={34}>
        {asked && state.changesRequested ? <Notice tone="warning" title="ODOS asked for" message={state.changesRequested} /> : null}
        {step === 0 ? (
          <>
            <Txt color="muted">
              {asked ? "Your previous answers are below. Change what was asked for and send it again." : "You’re already a checked ODOS vendor, so this is short. We only need to know about the work itself."}
            </Txt>
            <TextField label="What work do you do?" value={headline} onChangeText={set(setHeadline)} maxLength={160} placeholder="Electrical installation and fault-finding" containerStyle={styles.field} />

            <SellerSection title="Which trades?" description={trades.length ? `${trades.length} of ${MOST.trades} chosen` : "Pick all that apply."}>
              {tradesProblem && !categories.length ? <ErrorState compact error={tradesProblem} onRetry={() => void refresh()} /> : null}
              {categories.length ? <SearchBox value={query} onChange={setQuery} label="Search trades" placeholder="Plumbing, catering, tutoring" /> : null}
              {groups.map(({ group, trades: inside }) => (
                <View key={group.id} style={styles.group}>
                  <Txt variant="small" color="muted">
                    {group.title}
                  </Txt>
                  <View style={styles.chips}>
                    {inside.map((trade) => (
                      <Chip key={trade.id} label={trade.title} selected={trades.includes(trade.id)} onPress={() => toggle(trade.id)} />
                    ))}
                  </View>
                </View>
              ))}
            </SellerSection>
          </>
        ) : step === 1 ? (
          <>
            <SellerSection title="Where do you work?" gap={10}>
              {WORK_PLACES.map((place) => {
                const selected = modes.includes(place.value);
                return (
                  <BigChoice
                    key={place.value}
                    many
                    title={place.label}
                    description={place.hint}
                    selected={selected}
                    onPress={() => {
                      if (!selected && modes.length >= MOST.places) return haptic.warning();
                      set(setModes)(selected ? modes.filter((mode) => mode !== place.value) : [...modes, place.value]);
                    }}
                  />
                );
              })}
            </SellerSection>

            <ListField label="Areas you cover" optional={!travels} help="Towns, suburbs or neighbourhoods. Add one at a time." placeholder="Spintex" values={areas} most={MOST.areas} onChange={set(setAreas)} />
          </>
        ) : (
          <>
            <TextField label="Years doing this work" hint="Optional" value={years} onChangeText={(text) => set(setYears)(text.replace(/\D/g, "").slice(0, 2))} keyboardType="number-pad" placeholder="8" containerStyle={styles.field} />
            <ListField label="Certificates or training" optional help="Only needed for trades that require one." placeholder="NVTI Grade 1" values={credentials} most={MOST.credentials} maxLength={160} onChange={set(setCredentials)} />
            <TextField
              label="Anything else we should know?"
              hint="Optional"
              value={bio}
              onChangeText={set(setBio)}
              multiline
              numberOfLines={4}
              maxLength={2000}
              placeholder="Eleven years around Spintex and Tema, mostly homes and small offices."
              helperText="Customers read this on your page."
              containerStyle={styles.field}
            />
          </>
        )}
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: { marginBottom: 0 },
  group: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
