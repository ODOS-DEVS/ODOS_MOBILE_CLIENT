import { Badge, Button, confirm, EmptyState, ErrorState, haptic, IconButton, RowGroup, RowSkeleton, Txt } from "@/components/ui";
import { VehicleIcon } from "@/components/tracking";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { messageOf } from "@/hooks/useVendorOrderActions";
import { useVendorSession } from "@/hooks/useVendorSession";
import { removeRider, revokeInvite, type RiderInvite, type ShopRider, type ShopRiders } from "@/services/vendorDeliveryService";
import { phoneHref } from "@/utils/contactLinks";
import { vehicleLabel } from "@/utils/deliveryStatus";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { InviteRiderSheet } from "./InviteRiderSheet";

type Props = {
  riders: ShopRiders | undefined;
  error: unknown;
  onReload: () => Promise<void>;
};

/** The people who deliver for this shop, and those still to sign up. */
export function ShopRidersPanel({ riders, error, onReload }: Props) {
  const { accessToken } = useVendorSession();
  const { showToast } = useToast();
  const [inviting, setInviting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (id: string, work: () => Promise<void>, done: string, failed: string) => {
    setBusy(id);
    try {
      await work();
      haptic.success();
      showToast(done, "success");
      await onReload();
    } catch (problem) {
      showToast(messageOf(problem, failed), "error");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (rider: ShopRider) => {
    const agreed = await confirm({
      title: `Remove ${rider.fullName}?`,
      message:
        "They stop receiving your orders straight away. Deliveries they are already carrying are not affected. To work with them again, send a new invite.",
      confirmLabel: "Remove rider",
      destructive: true,
    });
    if (agreed) await run(rider.courierId, () => removeRider(accessToken, rider.courierId), `${rider.fullName} removed`, "We couldn’t remove them. Try again.");
  };

  const revoke = async (invite: RiderInvite) => {
    const agreed = await confirm({
      title: "Cancel this invite?",
      message: `${invite.fullName} won’t join your riders if they sign up with ${invite.phoneNumber}.`,
      confirmLabel: "Cancel invite",
      cancelLabel: "Keep it",
      destructive: true,
    });
    if (agreed) await run(invite.id, () => revokeInvite(accessToken, invite.id), "Invite cancelled", "We couldn’t cancel that invite. Try again.");
  };

  const active = riders?.riders.filter((rider) => rider.active) ?? [];
  const online = active.filter((rider) => rider.online).length;
  const empty = riders && riders.riders.length === 0 && riders.invites.length === 0;

  return (
    <SellerSection title="Your riders" description={active.length > 0 ? `${online} of ${active.length} online now` : undefined}>
      {!riders ? (
        error ? (
          <ErrorState compact error={error} title="We couldn’t load your riders" onRetry={() => void onReload()} />
        ) : (
          <View>
            <RowSkeleton />
            <RowSkeleton />
          </View>
        )
      ) : empty ? (
        <EmptyState
          compact
          icon="bike"
          title="No riders yet"
          message="Invite the people who deliver for you. They sign up in the ODOS Rider app with the phone number you give us, then your orders show up in their app."
        />
      ) : null}

      {riders && riders.riders.length > 0 ? (
        <RowGroup>
          {riders.riders.map((rider, index) => (
            <RiderLine
              divider={index < riders.riders.length - 1}
              key={rider.courierId}
              rider={rider}
              busy={busy === rider.courierId}
              onCall={() =>
                Linking.openURL(phoneHref(rider.phoneNumber)).catch(() =>
                  showToast(`This phone can’t make calls. The number is ${rider.phoneNumber}.`, "error"),
                )
              }
              onRemove={() => void remove(rider)}
            />
          ))}
        </RowGroup>
      ) : null}

      {riders && riders.invites.length > 0 ? (
        <View style={styles.invites}>
          <View>
            <Txt variant="label" weight="semibold">
              Waiting to sign up
            </Txt>
            <Txt variant="small" color="muted">
              These riders become yours once they sign up in the ODOS Rider app with this number.
            </Txt>
          </View>
          <RowGroup>
            {riders.invites.map((invite, index) => (
              <InviteLine divider={index < riders.invites.length - 1} key={invite.id} invite={invite} busy={busy === invite.id} onRevoke={() => void revoke(invite)} />
            ))}
          </RowGroup>
        </View>
      ) : null}

      {riders ? <Button full variant="outline" icon="user-plus" label="Invite a rider" onPress={() => setInviting(true)} /> : null}
      <InviteRiderSheet open={inviting} onClose={() => setInviting(false)} onInvited={() => void onReload()} />
    </SellerSection>
  );
}

function RiderLine({
  rider,
  busy,
  divider,
  onCall,
  onRemove,
}: {
  rider: ShopRider;
  busy: boolean;
  divider: boolean;
  onCall: () => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const vehicle = [vehicleLabel(rider.vehicleType) ?? "Vehicle not set", rider.plateNumber].filter(Boolean).join(", ");
  const done = `${rider.totalDeliveries} ${rider.totalDeliveries === 1 ? "delivery" : "deliveries"}`;
  return (
    <View style={[styles.row, divider ? { borderBottomWidth: 1, borderColor: colors.line } : null, busy ? styles.busy : null]}>
      <View style={[styles.face, { backgroundColor: colors.surfaceMuted }]}>
        <VehicleIcon type={rider.vehicleType} size={22} color={colors.foreground} />
        {rider.online ? <View style={[styles.dot, { backgroundColor: colors.accent, borderColor: colors.background }]} /> : null}
      </View>
      <View style={styles.words}>
        <Txt variant="label">{rider.fullName}</Txt>
        <Txt variant="small" color="muted">
          {vehicle}
        </Txt>
        <Txt variant="small" color="muted" tabular>
          {done}
          {rider.rating !== null && rider.totalDeliveries > 0 ? `, rated ${rider.rating.toFixed(1)}` : ""}
        </Txt>
        {rider.active ? (
          <Txt variant="small" weight="medium" color={rider.online ? "success" : "muted"}>
            {rider.online ? "Online" : "Offline"}
          </Txt>
        ) : (
          <Badge label="Removed" />
        )}
      </View>
      <IconButton icon="phone" label={`Call ${rider.fullName}`} onPress={onCall} />
      {rider.active ? <IconButton icon="x" label={`Remove ${rider.fullName}`} disabled={busy} onPress={onRemove} /> : null}
    </View>
  );
}

function InviteLine({ invite, busy, divider, onRevoke }: { invite: RiderInvite; busy: boolean; divider: boolean; onRevoke: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, divider ? { borderBottomWidth: 1, borderColor: colors.line } : null]}>
      <View style={styles.words}>
        <Txt variant="label">{invite.fullName}</Txt>
        <Txt variant="small" color="muted" tabular>
          {invite.phoneNumber}
        </Txt>
      </View>
      <Button size="sm" variant="ghost" label="Cancel" accessibilityLabel={`Cancel the invite for ${invite.fullName}`} loading={busy} onPress={onRevoke} />
    </View>
  );
}

const styles = StyleSheet.create({
  invites: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, paddingLeft: 14, paddingRight: 4, paddingVertical: 10 },
  busy: { opacity: 0.5 },
  face: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", right: 0, bottom: 0, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  words: { flex: 1, minWidth: 0, gap: 1, alignItems: "flex-start" },
});
