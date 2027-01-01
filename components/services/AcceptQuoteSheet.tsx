import { DayStrip, TimeGrid } from "@/components/services/WhenPicker";
import { Button, formatMoney, haptic, Notice, Sheet, TextField, Txt } from "@/components/ui";
import { useFreeTimes } from "@/hooks/useBookingChoices";
import { useService } from "@/hooks/useServices";
import { ApiError } from "@/services/apiClient";
import type { BookingSlot, Party, Quotation } from "@/types/service";
import { bookableDays, dayLabel, timeLabel } from "@/utils/bookingDays";
import { problemText } from "@/utils/problemText";
import { HOUR } from "@/utils/serviceDuration";
import React, { useMemo, useState } from "react";

/** Half-hours of a working day, for work with no set length and so no free times to ask for. */
function plainTimes(day: string, leadTimeHours: number): BookingSlot[] {
  const earliest = Date.now() + Math.max(0, leadTimeHours) * HOUR * 60_000;
  return Array.from({ length: 29 }, (_, index) => new Date(`${day}T06:00:00`).getTime() + index * 30 * 60_000)
    .filter((time) => time > earliest)
    .map((time) => ({ startAt: new Date(time).toISOString(), endAt: new Date(time).toISOString() }));
}

/** Accepting a price books the work, so it asks when first. */
export function AcceptQuoteSheet({
  open,
  onClose,
  quotation,
  viewer,
  onAccept,
}: {
  open: boolean;
  onClose: () => void;
  quotation: Quotation;
  viewer: Party;
  onAccept: (input: { startAt: string; locationAddress: string }) => Promise<void>;
}) {
  const { service } = useService(open ? quotation.serviceId : "");
  const [day, setDay] = useState<string | null>(null);
  const [startAt, setStartAt] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const lead = service?.leadTimeHours ?? 2;
  const minutes = quotation.estimatedDurationMinutes ?? service?.durationMinutes ?? 0;
  // Free times are worked out from the listing's own length, not the one in the quote. Without one it answers with none.
  const listed = service?.packages.find((pack) => pack.id === quotation.packageId)?.durationMinutes ?? service?.durationMinutes ?? 0;
  const hasLength = listed > 0;
  const hours = service?.pricingModel === "hourly" && !quotation.packageId ? Math.max(0.5, Math.round(minutes / 30) / 2) : null;
  const free = useFreeTimes(quotation.serviceId, hasLength && service ? day : null, { packageId: quotation.packageId, hours });
  // The listing can't always be asked for this job's free times. Any time can still be put forward, and ODOS checks it.
  const unanswerable = free.error instanceof ApiError && free.error.status === 400;
  const plain = Boolean(service) && (!hasLength || unanswerable);
  const days = useMemo(() => bookableDays(lead, service?.maxAdvanceDays ?? 60), [lead, service?.maxAdvanceDays]);
  const modes = service?.locationModes ?? [];
  const place = quotation.locationMode ?? (modes.length === 1 ? modes[0] : null);
  const needsAddress = viewer === "customer" && place === "customer";
  const lacksAddress = needsAddress && !address.trim();
  const asksAddress = needsAddress || (viewer === "customer" && !place && modes.includes("customer"));

  const accept = async () => {
    if (!startAt) return;
    setProblem(null);
    setBusy(true);
    try {
      await onAccept({ startAt, locationAddress: address });
      haptic.success();
    } catch (error) {
      haptic.error();
      // Only a refusal can mean the time has gone. A dropped connection keeps it, ready to try again.
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        setStartAt(null);
        free.reload();
      }
      setProblem(problemText(error, "We couldn’t accept that. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Accept ${formatMoney(quotation.quotedAmount ?? 0)}?`}
      footer={
        <Button
          full
          variant="accent"
          label={!startAt || !day ? "Pick a time to accept" : lacksAddress ? "Add your address to accept" : `Accept for ${dayLabel(day)}, ${timeLabel(startAt)}`}
          loading={busy}
          disabled={!startAt || lacksAddress}
          onPress={() => void accept()}
        />
      }
    >
      <Txt color="muted">
        {viewer === "customer"
          ? "Pick when the work should happen. This makes a booking at that price. You pay next, and ODOS holds the money until you confirm the work is done."
          : "Pick when you’ll do the work. This makes a booking at that price, and the customer is asked to pay."}
      </Txt>
      <DayStrip
        days={days}
        value={day}
        inset={24}
        onChange={(next) => {
          setDay(next);
          setStartAt(null);
          setProblem(null);
        }}
      />
      {day ? (
        <TimeGrid
          day={day}
          times={plain ? plainTimes(day, lead) : free.times}
          isLoading={!plain && (!service || free.isLoading)}
          error={plain ? null : free.error}
          value={startAt}
          onChange={setStartAt}
          onRetry={free.reload}
        />
      ) : null}
      {asksAddress ? (
        <TextField label="Address" hint={needsAddress ? undefined : "Only if they come to you"} value={address} onChangeText={setAddress} placeholder="Street or landmark" maxLength={300} containerStyle={{ marginBottom: 0 }} />
      ) : null}
      {problem ? <Notice tone="danger" message={problem} /> : null}
    </Sheet>
  );
}
