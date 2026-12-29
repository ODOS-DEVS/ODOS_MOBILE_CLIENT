import { useBottomChrome } from "@/components/product/useBottomChrome";
import { FilePicks } from "@/components/services/FilePicks";
import { FormPart } from "@/components/services/FormPart";
import { ProviderAway } from "@/components/services/ProviderAway";
import { WherePicker } from "@/components/services/WherePicker";
import { BottomBar, Button, Chip, ErrorState, haptic, Notice, RowSkeleton, ScreenHeader, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { DateField } from "@/components/vendor/DateField";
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
import { isoDay } from "@/utils/bookingDays";
import { parseCedis } from "@/utils/priceInput";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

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
  const { colors } = useTheme();
  const { accessToken, user } = useAuth();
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
  const [barHeight, setBarHeight] = useState(0);
  useBottomChrome(barHeight);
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
      const quotation = await requestQuotation(accessToken, service.id, {
        brief,
        preferredDate: date ? isoDay(new Date(date)) : null,
        locationMode: mode,
        locationCity: town.trim() || null,
        budgetAmount: budget.trim() ? money.amount : null,
        packageId,
      });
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

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Ask for a price" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[wide, styles.content]}>
        <View style={styles.intro}>
          <Txt weight="semibold">{service.title}</Txt>
          <Txt color="muted">
            {`Tell ${provider} what you need. They’ll send back a price you can accept or turn down. Nothing is booked and nothing is charged until you accept.`}
          </Txt>
        </View>

        {onBreak.away ? <ProviderAway name={provider} message={onBreak.message} /> : null}

        <TextField
          label="What do you need done?"
          value={brief}
          onChangeText={setBrief}
          multiline
          numberOfLines={5}
          maxLength={BRIEF.max}
          placeholder="Size, condition, how many, anything unusual. The more detail you give, the more accurate the price."
          helperText={words < BRIEF.min ? `At least ${BRIEF.min} characters` : undefined}
          containerStyle={styles.field}
        />

        <FormPart title="Photos of the job" optional hint="A photo gets you a far more accurate price than a description does.">
          <FilePicks files={files} onChange={setFiles} limit={MAX_FILES} documents />
        </FormPart>

        <DateField label="When would you like it?" hint="Optional" value={date} onChange={setDate} minimumDate={new Date()} />

        {service.locationModes.length ? (
          <FormPart title="Where" optional>
            <WherePicker modes={service.locationModes} value={mode} onChange={(next) => setMode(next === mode && service.locationModes.length > 1 ? null : next)} />
            {mode === "customer" || mode === "agreed" ? (
              <TextField
                label="Which town or area?"
                value={town}
                onChangeText={setTown}
                maxLength={120}
                placeholder="Such as Madina"
                helperText="Travel can change the price, so this helps them quote accurately."
                containerStyle={styles.field}
              />
            ) : null}
          </FormPart>
        ) : null}

        {packages.length ? (
          <FormPart title="Which package were you looking at?" optional hint="Starting from one of their packages and describing the difference is a perfectly good brief.">
            <View style={styles.chips}>
              {packages.map((pack) => (
                <Chip key={pack.id} label={pack.name} selected={packageId === pack.id} onPress={() => setPackageId(packageId === pack.id ? null : pack.id)} />
              ))}
            </View>
          </FormPart>
        ) : null}

        <CedisField
          label="Your budget"
          hint="Optional"
          value={budget}
          onChangeText={setBudget}
          errorMessage={badBudget ?? undefined}
          helperText="Saying what you have often gets a better answer. They can shape the job around it, or tell you early that it can’t be done for that."
          containerStyle={styles.field}
        />
        {refusal ? <Notice tone="danger" message={refusal} /> : null}
      </ScrollView>
      <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        <BottomBar>
          <Button
            full
            size="lg"
            variant="accent"
            label={user ? "Send my request" : "Log in to send"}
            loading={sending}
            disabled={words < BRIEF.min || Boolean(badBudget)}
            onPress={() => void send()}
            style={styles.fill}
          />
        </BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  loading: { padding: 20, gap: 16 },
  content: { paddingTop: 8, paddingBottom: 36, gap: 30 },
  intro: { gap: 4 },
  field: { marginBottom: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
