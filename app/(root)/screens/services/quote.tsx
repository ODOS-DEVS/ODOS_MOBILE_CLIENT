import { FilePicks } from "@/components/services/FilePicks";
import { FormPart } from "@/components/services/FormPart";
import { ProviderAway } from "@/components/services/ProviderAway";
import { StepFrame } from "@/components/services/StepFrame";
import { DayStrip } from "@/components/services/WhenPicker";
import { WherePicker } from "@/components/services/WherePicker";
import { Button, Chip, ErrorState, haptic, RowSkeleton, ScreenHeader, TextField } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useProviderAway } from "@/hooks/useProviderAway";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useService } from "@/hooks/useServices";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { addQuotationFiles, requestQuotation } from "@/services/serviceMarketplaceService";
import { useResponsive } from "@/styles/responsive";
import type { ServiceDetail, ServiceLocationMode } from "@/types/service";
import { bookableDays } from "@/utils/bookingDays";
import { parseCedis } from "@/utils/priceInput";
import { attemptAnswered, attemptKey } from "@/utils/attemptKey";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

const STEPS = 3;
const BRIEF = { min: 10, max: 4000 };
const MAX_FILES = 12;

export default function AskForQuoteScreen() {
  const { serviceId = "", packageId } = useLocalSearchParams<{ serviceId: string; packageId?: string }>();
  const { colors } = useTheme();
  const { service, problem, refresh } = useService(serviceId);
  if (service) return <QuoteForm key={service.id} service={service} firstPackage={packageId ?? null} />;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Ask for a price" />
      {problem ? <ErrorState error={problem} onRetry={() => void refresh()} /> : <View style={styles.loading}><RowSkeleton /><RowSkeleton /></View>}
    </View>
  );
}

function QuoteForm({ service, firstPackage }: { service: ServiceDetail; firstPackage: string | null }) {
  const { accessToken } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const { horizontalPadding } = useResponsive();
  const packages = service.packages.filter((pack) => pack.isActive);
  const provider = service.provider?.name ?? service.providerName ?? "The provider";
  const onBreak = useProviderAway(service.storeId);

  const [brief, setBrief] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [mode, setMode] = useState<ServiceLocationMode | null>(service.locationModes.length === 1 ? service.locationModes[0] : null);
  const [town, setTown] = useState("");
  const [packageId, setPackageId] = useState(packages.some((pack) => pack.id === firstPackage) ? firstPackage : null);
  const [budget, setBudget] = useState("");
  const [sending, setSending] = useState(false);
  const [sentAs, setSentAs] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState(false);
  const back = useCallback(() => setAt((now) => Math.max(0, now - 1)), []);
  const [days] = useState(() => bookableDays(service.leadTimeHours, service.maxAdvanceDays));
  useUnsavedGuard(!sentAs && Boolean(brief.trim() || files.length), "What you wrote hasn’t been sent yet.");

  // Once the guard has let go, or it would ask about leaving something already sent.
  useEffect(() => {
    if (sentAs) router.replace(`/(root)/screens/services/enquiry/${sentAs}` as never);
  }, [sentAs]);

  const words = brief.trim().length;
  const money = parseCedis(budget);
  const badBudget = budget.trim() ? money.problem : null;

  const send = async () => {
    if (!requireAuth({ title: "Log in to ask for a price", message: "Their answer comes to your ODOS account." }) || !accessToken) return;
    setRefusal(null);
    setSending(true);
    try {
      const wanted = {
        brief,
        preferredDate: date,
        locationMode: mode,
        locationCity: town.trim() || null,
        budgetAmount: budget.trim() ? money.amount : null,
        packageId,
      };
      const quotation = await requestQuotation(accessToken, service.id, wanted, attemptKey([service.id, wanted]));
      attemptAnswered();
      haptic.success();
      let attached = true;
      if (files.length) {
        // The request is already with them, so photos that fail are said on their own.
        await addQuotationFiles(accessToken, quotation.id, files).catch(() => {
          attached = false;
        });
      }
      if (attached) showSuccessToast(`Sent. ${provider} will reply with a price.`);
      else showErrorToast("Your request was sent, but the photos weren’t. You can add them from the quote.");
      setSentAs(quotation.id);
    } catch (error) {
      haptic.error();
      setRefusal(problemText(error, "We couldn’t send that request. Check your connection and try again."));
    } finally {
      setSending(false);
    }
  };

  const next = () => {
    setAsked(true);
    if (at === 0 && words < BRIEF.min) return haptic.error();
    setAt(at + 1);
  };

  const field = { marginBottom: 0 };

  return (
    <StepFrame
      header={service.title}
      title={["What do you need done?", "When and where?", "Your budget"][at]}
      hint={
        [
          `${provider} replies with a price. Nothing is booked or charged until you accept it.`,
          "Skip what you don’t know yet.",
          packages.length ? "Both are optional." : undefined,
        ][at]
      }
      at={at}
      count={STEPS}
      onBack={back}
      refusal={refusal}
      bar={
        at < STEPS - 1 ? (
          <Button full label="Next" disabled={onBreak.away} onPress={next} style={styles.fill} />
        ) : (
          <Button full variant="accent" label={accessToken ? "Send my request" : "Log in to send"} loading={sending} disabled={Boolean(badBudget)} onPress={() => void send()} style={styles.fill} />
        )
      }
    >
      {at === 0 ? (
        <>
          {onBreak.away ? <ProviderAway name={provider} message={onBreak.message} /> : null}
          <TextField
            label="Describe the job"
            value={brief}
            onChangeText={setBrief}
            multiline
            numberOfLines={5}
            maxLength={BRIEF.max}
            placeholder="Size, condition, how many, anything unusual."
            helperText={words < BRIEF.min ? `At least ${BRIEF.min} characters` : undefined}
            errorMessage={asked && words < BRIEF.min ? `Say a little more, at least ${BRIEF.min} characters.` : undefined}
            containerStyle={field}
          />
          <FormPart title="Photos" optional hint="A photo gets you a more accurate price.">
            <FilePicks files={files} onChange={setFiles} limit={MAX_FILES} documents />
          </FormPart>
        </>
      ) : at === 1 ? (
        <>
          <FormPart title="The day you’d like" optional>
            <DayStrip days={days} value={date} inset={horizontalPadding} onChange={(next) => setDate(next === date ? null : next)} />
          </FormPart>
          {service.locationModes.length ? (
            <FormPart title="Where" optional>
              <WherePicker modes={service.locationModes} value={mode} onChange={(next) => setMode(next === mode && service.locationModes.length > 1 ? null : next)} />
              {mode === "customer" || mode === "agreed" ? (
                <TextField label="Town or area" value={town} onChangeText={setTown} maxLength={120} placeholder="Such as Madina" helperText="Travel can change the price." containerStyle={field} />
              ) : null}
            </FormPart>
          ) : null}
        </>
      ) : (
        <>
          <CedisField
            label="Your budget"
            hint="Optional"
            value={budget}
            onChangeText={setBudget}
            errorMessage={badBudget ?? undefined}
            helperText="They can shape the job around it, or tell you early that it can’t be done for that."
            containerStyle={field}
          />
          {packages.length ? (
            <FormPart title="Package" optional hint="It gives them a price to start from.">
              <View style={styles.chips}>
                {packages.map((pack) => (
                  <Chip key={pack.id} label={pack.name} selected={packageId === pack.id} onPress={() => setPackageId(packageId === pack.id ? null : pack.id)} />
                ))}
              </View>
            </FormPart>
          ) : null}
        </>
      )}
    </StepFrame>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  loading: { padding: 20, gap: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
