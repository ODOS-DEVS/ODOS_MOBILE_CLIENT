import { FormPart } from "@/components/services/FormPart";
import { PackagePlans } from "@/components/services/PackagePlans";
import { ProviderAway } from "@/components/services/ProviderAway";
import { StatePanel } from "@/components/services/StatePanel";
import { StepFrame } from "@/components/services/StepFrame";
import { DayStrip, TimeGrid } from "@/components/services/WhenPicker";
import { WherePicker } from "@/components/services/WherePicker";
import { Button, Chip, ErrorState, formatMoney, haptic, Icon, IconButton, Notice, QuantityStepper, RowGroup, RowSkeleton, ScreenHeader, Skeleton, TextField, Txt } from "@/components/ui";
import { Line } from "@/components/vendor/orders/Panel";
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
import { cancellationRefundPreview, cancellationTermsText } from "@/utils/bookingTerms";
import { problemText } from "@/utils/problemText";
import { isQuoted, missingBookingField, missingForPrice, placeLabel, TIME_WINDOWS } from "@/utils/serviceBookings";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

type Step = "what" | "when" | "where" | "check";
const QUESTION: Record<Step, string> = { what: "What do you need?", when: "Pick a day and time", where: "Where is the work?", check: "Check your booking" };
const HOURS = { min: 1, max: 12, step: 0.5 };
/** One for each attempt. A retry after a dropped connection sends the same one, so it can't book twice. */
const newAttempt = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export default function BookServiceScreen() {
  const { serviceId = "", packageId } = useLocalSearchParams<{ serviceId: string; packageId?: string }>();
  const { colors } = useTheme();
  const { service, problem, refresh } = useService(serviceId);
  // An old link can still lead here. There is no price to pay until the provider names one.
  if (service && isQuoted(service)) return <Redirect href={{ pathname: "/(root)/screens/services/quote", params: { serviceId } } as never} />;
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
  const { accessToken } = useAuth();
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
  const [pickedDay, setDay] = useState<string | null>(null);
  const [startAt, setStartAt] = useState<string | null>(null);
  const [part, setPart] = useState<TimeWindow>("any");
  const [mode, setMode] = useState<ServiceLocationMode | null>(service.locationModes.length === 1 ? service.locationModes[0] : null);
  const [address, setAddress] = useState("");
  const [town, setTown] = useState("");
  const [note, setNote] = useState("");
  const [booking, setBooking] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const steps: Step[] = [...(packages.length || hourly || extras.length ? ["what" as const] : []), "when", "where", "check"];
  // A package picked on the service's page has answered the first question, unless there are extras to offer.
  const [at, setAt] = useState(steps[0] === "what" && packageId && !extras.length ? 1 : 0);
  const step = steps[at];
  const back = useCallback(() => {
    setRefusal(null);
    setAt((now) => Math.max(0, now - 1));
  }, []);
  const attempt = useRef(newAttempt());

  const chosen = packages.find((pack) => pack.id === packageId) ?? null;
  const addons = useMemo(() => Object.entries(quantities).filter(([, count]) => count > 0).map(([addonId, quantity]) => ({ addonId, quantity })), [quantities]);
  const priced = { packageId, addons, hours: hourly && !packageId ? hours : null };
  const waitingFor = missingForPrice(service, priced);
  const { price, isCurrent, error: priceError, retry } = useBookingPrice(service.id, priced, !waitingFor);
  // The API gives a start time to anything with a length, extras included, so its own answer decides.
  const timed = (price?.durationMinutes ?? 0) > 0;
  const days = useMemo(() => bookableDays(service.leadTimeHours, service.maxAdvanceDays), [service.leadTimeHours, service.maxAdvanceDays]);
  // Opens on the first day it can be, with its times showing.
  const day = pickedDay ?? (timed ? days[0] : null);
  const { times, error: timesError, isLoading: timesLoading, reload } = useFreeTimes(service.id, timed ? day : null, priced);
  // Changing the job can take away the time that was picked.
  const start = startAt && (!times || times.some((slot) => slot.startAt === startAt)) ? startAt : null;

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
  const cancelling = { freeHours: service.cancellationFreeHours, feePercent: service.cancellationFeePercent };
  // A start this close is already past the free time, so promising it would be wrong.
  const late = total !== null && cancellationRefundPreview(cancelling, { amountPaid: total, scheduledStartAt: timed ? start : null });
  const terms = late && late.late
    ? late.refund > 0
      ? `This is too soon for free cancellation. If you cancel, you get ${formatMoney(late.refund)} back.`
      : "This is too soon for free cancellation. If you cancel, you get nothing back."
    : cancellationTermsText(cancelling);

  const book = async () => {
    if (!requireAuth({ title: "Log in to book", message: "Your booking and its payment stay in your ODOS account." }) || !accessToken) return;
    if (missing) {
      haptic.error();
      setRefusal(missing);
      if (!draft.startAt && !draft.preferredDate) setAt(steps.indexOf("when"));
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
        setAt(steps.indexOf("when"));
      }
      setRefusal(problemText(error, "We couldn’t reach ODOS, so we can’t tell if your booking went through. Try again. It won’t be booked twice."));
    } finally {
      setBooking(false);
    }
  };

  const pickDay = (next: string) => {
    setDay(next);
    setStartAt(null);
  };
  const tomorrow = day ? days[days.indexOf(day) + 1] : undefined;
  const answered =
    step === "what"
      ? !waitingFor && Boolean(price) && isCurrent
      : step === "when"
        ? Boolean(price) && Boolean(timed ? start : day)
        : step === "where"
          ? !service.locationModes.length || (Boolean(mode) && (mode !== "customer" || Boolean(address.trim())))
          : Boolean(price) && isCurrent;
  const window = TIME_WINDOWS.find((option) => option.value === part)?.label.toLowerCase();
  const when = timed ? (day && start ? `${dayLabel(day)}, ${timeLabel(start)}` : null) : day ? `${dayLabel(day)}, ${window}` : null;
  const place = [mode === "customer" ? address.trim() : placeLabel(mode), mode === "customer" ? town.trim() : null].filter(Boolean).join(", ");
  const confirmLabel = !accessToken ? "Log in to book" : !instant ? "Send request" : upfront ? "Book and pay" : "Book";

  return (
    <StepFrame
      header={service.title}
      title={QUESTION[step]}
      hint={step === "when" && !instant ? `${provider} confirms before anything is charged.` : undefined}
      at={at}
      count={steps.length}
      onBack={back}
      refusal={refusal}
      bar={
        <>
          <View style={styles.fill}>
            <Txt variant="heading" accessibilityRole="none" tabular numberOfLines={1} adjustsFontSizeToFit>
              {total !== null ? formatMoney(total) : chosen || !packages.length ? formatMoney(service.basePrice) : "Pick one"}
            </Txt>
            <Txt variant="small" color="muted" numberOfLines={1}>
              {when ?? (total !== null ? "in total" : "to start")}
            </Txt>
          </View>
          <Button
            variant={step === "check" ? "accent" : "primary"}
            label={onBreak.away ? "Unavailable" : step === "check" ? confirmLabel : "Next"}
            loading={booking || isPaying}
            disabled={onBreak.away || !answered}
            onPress={() => {
              if (step === "check") return void book();
              setRefusal(null);
              setAt(at + 1);
            }}
            style={styles.next}
          />
        </>
      }
    >
      {onBreak.away ? <ProviderAway name={provider} message={onBreak.message} /> : null}
      {priceError ? (
        <Notice
          tone="danger"
          message={problemText(priceError, "We couldn’t work out the price. Check your connection and try again.")}
          action={<Button size="sm" variant="outline" label="Try again" onPress={retry} />}
        />
      ) : null}

      {step === "what" ? (
        <>
          {packages.length ? <PackagePlans headed={false} packages={packages} chosen={packageId} onChoose={setPackageId} /> : null}
          {hourly && !packageId ? (
            <FormPart title="How long for?" hint={`${formatMoney(service.basePrice)} an hour`}>
              <RowGroup style={styles.hours}>
                <IconButton icon="minus" variant="outline" label="Half an hour less" disabled={hours <= HOURS.min} onPress={() => setHours(hours - HOURS.step)} />
                <Txt variant="subheading" accessibilityRole="none" tabular align="center" accessibilityLiveRegion="polite" style={styles.fill}>
                  {hours === 1 ? "1 hour" : `${hours} hours`}
                </Txt>
                <IconButton icon="plus" variant="outline" label="Half an hour more" disabled={hours >= HOURS.max} onPress={() => setHours(hours + HOURS.step)} />
              </RowGroup>
            </FormPart>
          ) : null}
          {extras.length ? (
            <FormPart title="Add extras" optional>
              <RowGroup>
                {extras.map((addon, index) => (
                  <View key={addon.id} style={[styles.extra, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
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
              </RowGroup>
            </FormPart>
          ) : null}
        </>
      ) : null}

      {step === "when" ? (
        price ? (
          <>
            <DayStrip days={days} value={day} inset={horizontalPadding} onChange={pickDay} />
            {timed && day ? (
              <TimeGrid day={day} times={times} isLoading={timesLoading} error={timesError} value={start} onChange={setStartAt} onRetry={reload} onNextDay={tomorrow ? () => pickDay(tomorrow) : undefined} />
            ) : null}
            {!timed && day ? (
              <FormPart title="What time of day?" hint={`${provider} confirms the exact time.`}>
                <View style={styles.chips}>
                  {TIME_WINDOWS.map((option) => (
                    <Chip key={option.value} label={option.label} selected={part === option.value} onPress={() => setPart(option.value)} />
                  ))}
                </View>
              </FormPart>
            ) : null}
          </>
        ) : priceError ? null : (
          <Skeleton height={70} />
        )
      ) : null}

      {step === "where" ? (
        <>
          {service.locationModes.length ? <WherePicker modes={service.locationModes} value={mode} onChange={setMode} /> : null}
          {mode === "customer" ? (
            <View style={styles.fields}>
              <TextField label="Address" value={address} onChangeText={setAddress} placeholder="Street or landmark" autoComplete="street-address" maxLength={300} containerStyle={styles.field} />
              <TextField label="Town or area" value={town} onChangeText={setTown} placeholder="Such as Madina" maxLength={120} containerStyle={styles.field} />
            </View>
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
        </>
      ) : null}

      {step === "check" ? (
        <>
          <StatePanel over={`${service.title} with ${provider}`} title={when ?? "Time to be agreed"} body={place || undefined} />
          {price ? (
            <RowGroup style={[styles.lines, { opacity: isCurrent ? 1 : 0.5 }]}>
              <Line label={chosen?.name ?? "Service"} value={formatMoney(price.baseAmount)} />
              {price.addons.map((line) => (
                <Line key={line.title} label={line.quantity > 1 ? `${line.title}, ${line.quantity}` : line.title} value={formatMoney(line.unitPrice * line.quantity)} />
              ))}
              <Line strong label="Total" value={formatMoney(price.totalAmount)} />
            </RowGroup>
          ) : null}
          {upfront && total ? (
            <View style={styles.promise}>
              <Icon name="shield-check" size={20} color={colors.accentInk} />
              <View style={styles.fill}>
                <Txt variant="label">{`${provider} is paid when the job is done`}</Txt>
                <Txt variant="small" color="muted">
                  {`${instant ? "You pay now" : `You pay once ${provider} accepts`} and ODOS holds the money. It is released when you confirm the work, or 48 hours after they mark it complete. If something is wrong, tell us and we step in.`}
                </Txt>
              </View>
            </View>
          ) : null}
          {terms ? (
            <Txt variant="small" color="muted">
              {terms}
            </Txt>
          ) : null}
        </>
      ) : null}
    </StepFrame>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1, minWidth: 0 },
  next: { minWidth: 140 },
  loading: { padding: 20, gap: 16 },
  hours: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  extra: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 8 },
  fields: { gap: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  field: { marginBottom: 0 },
  lines: { gap: 8, padding: 14 },
  promise: { flexDirection: "row", gap: 10 },
});
