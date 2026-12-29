import { Button, EmptyState, ErrorState, haptic, Notice, RowSkeleton, Sheet, TextField, Txt } from "@/components/ui";
import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { assignBooking, listTeam } from "@/services/vendorServicesService";
import type { Booking, BookingStatus } from "@/types/service";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet } from "react-native";

/** Turning a customer away, with room to say why. */
export function RefuseSheet({
  open,
  onClose,
  booking,
  to,
  busy,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  booking: Booking;
  to: BookingStatus;
  busy: boolean;
  onSend: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const declining = to === "declined";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={declining ? "Decline this booking?" : "Cancel this booking?"}
      footer={<Button full size="lg" variant="danger" label={declining ? "Decline" : "Cancel booking"} loading={busy} onPress={() => onSend(note)} />}
    >
      <Txt color="muted">
        {booking.amountPaid > 0
          ? "Everything the customer paid goes back to them. This can’t be undone."
          : "The customer hasn’t been charged. This can’t be undone."}
      </Txt>
      <TextField
        label="Tell them why"
        hint="Optional"
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={3}
        maxLength={500}
        placeholder="Fully booked that day. Friday is open."
        containerStyle={styles.field}
      />
    </Sheet>
  );
}

/** Who from the team is going. */
export function AssignSheet({ open, onClose, booking, onAssigned }: { open: boolean; onClose: () => void; booking: Booking; onAssigned: (booking: Booking) => void }) {
  const { accessToken } = useVendorSession();
  const { showErrorToast } = useToast();
  const team = useSellerQuery(open ? "team" : null, listTeam);
  const [saving, setSaving] = useState(false);
  const people = (team.data ?? []).filter((member) => member.isActive);
  const current = booking.assignedMember?.id ?? null;

  const choose = async (memberId: string | null) => {
    if (!accessToken || saving) return;
    if (memberId === current) return onClose();
    setSaving(true);
    try {
      onAssigned(await assignBooking(accessToken, booking.id, memberId));
      haptic.success();
      onClose();
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t save who is going. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Who is going?">
      {!team.data ? (
        team.error ? <ErrorState compact error={team.error} onRetry={() => void team.refresh()} retrying={team.isRefreshing} /> : <RowSkeleton />
      ) : people.length ? (
        <ChoiceGroup title="Your team" titleHidden>
          <Choice first label="Not decided yet" picked={current === null} onPick={() => void choose(null)} />
          {people.map((member) => (
            <Choice key={member.id} label={member.fullName} detail={member.roleTitle ?? undefined} picked={member.id === current} onPick={() => void choose(member.id)} />
          ))}
        </ChoiceGroup>
      ) : (
        <EmptyState
          compact
          icon="users"
          title="It’s just you so far"
          message="Add the people who work with you, then choose who goes to each booking."
          action={{
            label: "Add someone",
            onPress: () => {
              onClose();
              router.push("/vendor/team" as never);
            },
          }}
        />
      )}
      {booking.assignedMember && !people.some((member) => member.id === current) && team.data ? (
        <Notice message={`${booking.assignedMember.fullName} is down for this one but no longer works here.`} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ field: { marginBottom: 0 } });
