import { useBottomChrome } from "@/components/product/useBottomChrome";
import { FormPart } from "@/components/services/FormPart";
import { PackagePlans } from "@/components/services/PackagePlans";
import { ProviderAway } from "@/components/services/ProviderAway";
import { DayStrip, TimeGrid } from "@/components/services/WhenPicker";
import { WherePicker } from "@/components/services/WherePicker";
import { BottomBar, Button, Chip, ErrorState, formatMoney, haptic, IconButton, Media, Notice, QuantityStepper, RowSkeleton, ScreenHeader, TextField, Txt } from "@/components/ui";
import { Line } from "@/components/vendor/orders/Panel";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useBookingPrice, useFreeTimes } from "@/hooks/useBookingChoices";
import { usePayBooking } from "@/hooks/usePayBooking";
import { useProviderAway } from "@/hooks/useProviderAway";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useService } from "@/hooks/useServices";
import { ApiError } from "@/services/apiClient";
import { createBooking } from "@/services/serviceMarketplaceService";
import { useResponsive } from "@/styles/responsive";
import type { BookingDraft, ServiceDetail, ServiceLocationMode, TimeWindow } from "@/types/service";
import { bookableDays, dayLabel, timeLabel } from "@/utils/bookingDays";
import { cancellationTermsText } from "@/utils/bookingTerms";
import { problemText } from "@/utils/problemText";
import { missingBookingField, missingForPrice, TIME_WINDOWS } from "@/utils/serviceBookings";
import { formatDuration } from "@/utils/serviceDuration";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

const HOURS = { min: 1, max: 12, step: 0.5 };
/** One for each attempt. A retry after a dropped connection sends the same one, so it can't book twice. */
const newAttempt = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export default function BookServiceScreen() {
  const { serviceId = "", packageId } = useLocalSearchParams<{ serviceId: string; packageId?: string }>();
  const { colors } = useTheme();
  const { service, problem, refresh } = useService(serviceId);
  if (service) return <BookingForm key={service.id} service={service} firstPackage={packageId ?? null} />;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Book" />
      {problem ? <ErrorState error={problem} onRetry={() => void refresh()} /> : <View style={styles.loading}><RowSkeleton /><RowSkeleton /><RowSkeleton /></View>}
    </View>
  );
}

function BookingForm({ service, firstPackage }: { service: ServiceDetail; firstPackage: string | null }) {
  const { colors } = useTheme();
  const { accessToken, user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast } = useToast();
  const { horizontalPadding } = useResponsive();
  const { pay, isPaying } = usePayBooking();
  const packages = service.packages.filter((pack) => pack.isActive);
  const extras = service.addons.filter((addon) => addon.isActive);
  const provider = service.provider?.name ?? service.providerName ?? "The provider";
  const onBreak = useProviderAway(service.storeId);
  const hourly = service.pricingModel === "hourly";

  const [packageId, setPackageId] = useState<string | null>(packages.some((pack) => pack.id === firstPackage) ? firstPackage : packages.length === 1 ? packages[0].id : null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [hours, setHours] = useState(() => Math.min(HOURS.max, Math.max(HOURS.min, Math.round((service.durationMinutes ?? 120) / 30) / 2)));
  const [day, setDay] = useState<string | null>(null);
  const [startAt, setStartAt] = useState<string | null>(null);
  const [part, setPart] = useState<TimeWindow>("any");
  const [mode, setMode] = useState<ServiceLocationMode | null>(service.locationModes.length === 1 ? service.locationModes[0] : null);
  const [address, setAddress] = useState("");
  const [town, setTown] = useState("");
  const [note, setNote] = useState("");
  const [booking, setBooking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [barHeight, setBarHeight] = useState(0);
  const attempt = useRef(newAttempt());
  useBottomChrome(barHeight);

  const chosen = packages.find((pack) => pack.id === packageId) ?? null;
  const addons = useMemo(() => Object.entries(quantities).filter(([, count]) => count > 0).map(([addonId, quantity]) => ({ addonId, quantity })), [quantities]);
  const priced = { packageId, addons, hours: hourly && !packageId ? hours : null };
  const waitingFor = missingForPrice(service, priced);
  const { price, isCurrent, error: priceError, retry } = useBookingPrice(service.id, priced, !waitingFor);
  // The API gives a start time to anything with a length, extras included, so its own answer decides.
  const timed = (price?.durationMinutes ?? 0) > 0;
  const { times, error: timesError, isLoading: timesLoading, reload } = useFreeTimes(service.id, timed ? day : null, priced);
  // Changing the job can take away the time that was picked.
  const start = startAt && (!times || times.some((slot) => slot.startAt === startAt)) ? startAt : null;
  const days = useMemo(() => bookableDays(service.leadTimeHours, service.maxAdvanceDays), [service.leadTimeHours, service.maxAdvanceDays]);

  const draft: BookingDraft = {
    ...priced,
    startAt: timed ? start : null,
    locationMode: mode,
    locationAddress: mode === "customer" ? address : null,
    locationCity: mode === "customer" ? town : null,
    customerNote: note,
    preferredDate: timed ? null : day,
    preferredTimeWindow: timed || !day ? null : part,
  };
  const missing = missingBookingField(service, draft, price?.durationMinutes ?? 0);
  const instant = service.bookingType === "instant";
  const total = price?.totalAmount ?? null;
  const upfront = service.paymentTiming === "upfront";
  const terms = cancellationTermsText({ freeHours: service.cancellationFreeHours, feePercent: service.cancellationFeePercent });

  const book = async () => {
    if (!requireAuth({ title: "Log in to book", message: "Your booking and its payment stay in your ODOS account." }) || !accessToken) return;
    if (missing) {
      haptic.error();
      setRefusal(missing);
      return;
    }
    setRefusal(null);
    setBooking(true);
    try {
      const made = await createBooking(accessToken, service.id, { ...draft, idempotencyKey: attempt.current });
      attempt.current = newAttempt();
      haptic.success();
      if (made.status === "pending_payment" && !(await pay(made.id))) return;
      // It is booked from here on, whatever happened to the payment page.
      showSuccessToast(
        made.status === "pending_payment"
          ? "Booking made. Finish payment below."
          : made.status === "confirmed"
            ? "It’s booked."
            : `Request sent. ${provider} will confirm.`,
      );
      router.replace({ pathname: "/(root)/screens/services/booking/[bookingId]", params: { bookingId: made.id } } as never);
    } catch (error) {
      haptic.error();
      if (error instanceof ApiError && error.status === 409) {
        setStartAt(null);
        reload();
      }
      setRefusal(problemText(error, "We couldn’t reach ODOS, so we can’t tell if your booking went through. Try again. It won’t be booked twice."));
    } finally {
      setBooking(false);
    }
  };

  const busy = booking || isPaying;
  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={instant ? "Book" : "Ask to book"} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[wide, styles.content]}>
        <View style={styles.service}>
          <Media source={service.images[0] ?? service.imageUrl} name={service.title} width={64} style={styles.photo} />
          <View style={styles.fill}>
            <Txt weight="semibold">{service.title}</Txt>
            <Txt variant="small" color="muted">
              {provider}
            </Txt>
          </View>
        </View>

        {onBreak.away ? <ProviderAway name={provider} message={onBreak.message} /> : null}

        {chosen && packages.length ? (
          <FormPart title="Your choice">
            <View style={[styles.choice, { borderColor: colors.line, backgroundColor: colors.surface }]}>
              <View style={styles.fill}>
                <Txt weight="semibold">{chosen.name}</Txt>
                <Txt variant="label" weight="regular" color="muted" tabular>
                  {formatMoney(chosen.price)}
                  {chosen.durationMinutes ? `, ${formatDuration(chosen.durationMinutes).toLowerCase()}` : ""}
                </Txt>
              </View>
              {packages.length > 1 ? <Button size="sm" variant="outline" label="Change" onPress={() => setPackageId(null)} /> : null}
            </View>
          </FormPart>
        ) : packages.length ? (
          <FormPart title="Choose a package">
            <PackagePlans headed={false} packages={packages} chosen={packageId} onChoose={setPackageId} />
          </FormPart>
        ) : null}

        {hourly && !packageId ? (
          <FormPart title="How long do you need?" hint={service.basePrice !== null ? `${formatMoney(service.basePrice)} an hour` : undefined}>
            <View style={styles.hours}>
              <IconButton icon="minus" variant="outline" label="Half an hour less" disabled={hours <= HOURS.min} onPress={() => setHours(hours - HOURS.step)} />
              <Txt variant="heading" tabular align="center" accessibilityLiveRegion="polite" style={styles.count}>
                {hours === 1 ? "1 hour" : `${hours} hours`}
              </Txt>
              <IconButton icon="plus" variant="outline" label="Half an hour more" disabled={hours >= HOURS.max} onPress={() => setHours(hours + HOURS.step)} />
            </View>
          </FormPart>
        ) : null}

        {extras.length ? (
          <FormPart title="Add extras" optional>
            <View>
              {extras.map((addon) => (
                <View key={addon.id} style={[styles.extra, { borderBottomColor: colors.line }]}>
                  <View style={styles.fill}>
                    <Txt variant="label">{addon.name}</Txt>
                    <Txt variant="small" color="muted" tabular>
                      {formatMoney(addon.price)}
                    </Txt>
                  </View>
                  <QuantityStepper
                    size="sm"
                    min={0}
                    max={addon.maxQuantity}
                    label={addon.name}
                    value={quantities[addon.id] ?? 0}
                    onChange={(count) => setQuantities((now) => ({ ...now, [addon.id]: count }))}
                  />
                </View>
              ))}
            </View>
          </FormPart>
        ) : null}

        {price ? (
          <FormPart title={timed ? "Pick a time" : "Preferred date"} hint={instant ? undefined : timed ? `${provider} confirms before anything is charged.` : `${provider} confirms the exact time.`}>
            <DayStrip
              days={days}
              value={day}
              inset={horizontalPadding}
              onChange={(next) => {
                setDay(next);
                setStartAt(null);
              }}
            />
            {timed && day ? <TimeGrid day={day} times={times} isLoading={timesLoading} error={timesError} value={start} onChange={setStartAt} onRetry={reload} /> : null}
            {!timed && day ? (
              <View style={styles.part}>
                <Txt variant="label">What time suits you?</Txt>
                <View style={styles.chips}>
                  {TIME_WINDOWS.map((option) => (
                    <Chip key={option.value} label={option.label} selected={part === option.value} onPress={() => setPart(option.value)} />
                  ))}
                </View>
              </View>
            ) : null}
          </FormPart>
        ) : null}

        {service.locationModes.length ? (
          <FormPart title="Where">
            <WherePicker modes={service.locationModes} value={mode} onChange={setMode} />
            {mode === "customer" ? (
              <View style={styles.part}>
                <TextField label="Address" value={address} onChangeText={setAddress} placeholder="Street or landmark" autoComplete="street-address" maxLength={300} containerStyle={styles.field} />
                <TextField label="Town or area" value={town} onChangeText={setTown} placeholder="Such as Madina" maxLength={120} containerStyle={styles.field} />
              </View>
            ) : null}
          </FormPart>
        ) : null}

        <TextField
          label="Anything they should know"
          hint="Optional"
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={3}
          maxLength={2000}
          placeholder={service.requirementsNote ?? "Parking, access, the size of the job"}
          containerStyle={styles.field}
        />

        <View style={[styles.price, { borderTopColor: colors.line }]}>
          {waitingFor ? (
            <Txt variant="label" weight="regular" color="muted">
              {packages.length ? "Choose a package to see what this costs." : waitingFor}
            </Txt>
          ) : priceError ? (
            <View style={styles.part}>
              <Notice tone="danger" message={problemText(priceError, "We couldn’t work out the price. Check your connection and try again.")} />
              <Button size="sm" variant="outline" label="Try again" onPress={retry} style={styles.start} />
            </View>
          ) : price ? (
            <View style={[styles.lines, { opacity: isCurrent ? 1 : 0.5 }]}>
              <Line label="Service" value={formatMoney(price.baseAmount)} />
              {price.addons.map((line) => (
                <Line key={line.title} label={line.quantity > 1 ? `${line.title}, ${line.quantity}` : line.title} value={formatMoney(line.unitPrice * line.quantity)} />
              ))}
              <Line strong label="Total" value={formatMoney(price.totalAmount)} />
            </View>
          ) : null}
          {upfront && total ? (
            <Notice
              title={instant ? `You pay ${formatMoney(total)} now and ODOS holds it` : `Once ${provider} accepts, you pay ${formatMoney(total)} and ODOS holds it`}
              message="The provider is only paid once you confirm the work is done, or automatically 48 hours after they mark it complete. Raise a problem instead and ODOS steps in."
            />
          ) : null}
          {terms ? (
            <Txt variant="small" color="muted">
              {terms}
            </Txt>
          ) : null}
        </View>
      </ScrollView>

      <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        {refusal ? (
          <View style={[wide, styles.refusal]}>
            <Notice tone="danger" message={refusal} />
          </View>
        ) : null}
        <BottomBar>
          <View style={styles.fill}>
            <Txt variant="small" color="muted" numberOfLines={1}>
              {timed && day && start ? `${dayLabel(day)}, ${timeLabel(start)}` : !timed && day ? dayLabel(day) : "Total"}
            </Txt>
            <Txt variant="subheading" tabular numberOfLines={2}>
              {total !== null ? formatMoney(total) : "To be worked out"}
            </Txt>
          </View>
          <Button
            size="lg"
            variant="accent"
            label={onBreak.away ? "Unavailable" : !user ? "Log in to book" : !instant ? "Send request" : upfront ? "Book and pay" : "Book"}
            loading={busy}
            disabled={onBreak.away || (Boolean(user) && (!price || !isCurrent))}
            onPress={() => void book()}
          />
        </BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1, minWidth: 0 },
  loading: { padding: 20, gap: 16 },
  content: { paddingTop: 8, paddingBottom: 36, gap: 34 },
  service: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, padding: 14 },
  hours: { flexDirection: "row", alignItems: "center", gap: 12 },
  count: { minWidth: 130 },
  extra: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, borderBottomWidth: 1 },
  part: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  field: { marginBottom: 0 },
  price: { borderTopWidth: 1, paddingTop: 20, gap: 16 },
  lines: { gap: 10 },
  start: { alignSelf: "flex-start" },
  refusal: { paddingVertical: 10 },
});
