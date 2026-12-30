import { Button, confirm, haptic, Sheet, TextField, ToggleRow } from "@/components/ui";
import { ListField } from "@/components/vendor/services/ListField";
import { SheetSave } from "@/components/vendor/services/MenuSheets";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { removeTeamMember, saveTeamMember } from "@/services/vendorServicesService";
import type { TeamMember } from "@/types/service";
import { newCreateKey } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { EMAIL_SHAPE } from "@/utils/storeProfileForm";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const orNull = (value: string) => value.trim() || null;

export function MemberSheet({ open, onClose, member, count, onSaved }: { open: boolean; onClose: () => void; member: TeamMember | null; count: number; onSaved: () => void }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast } = useToast();
  const [fullName, setFullName] = useState(member?.fullName ?? "");
  const [roleTitle, setRoleTitle] = useState(member?.roleTitle ?? "");
  const [phone, setPhone] = useState(member?.phoneNumber ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [specialties, setSpecialties] = useState(member?.specialties ?? []);
  const [isPublic, setIsPublic] = useState(member?.isPublic ?? false);
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [createKey] = useState(newCreateKey);

  const run = async (kind: "save" | "remove", work: () => Promise<unknown>, done: string) => {
    setBusy(kind);
    setRefusal(null);
    try {
      await work();
      haptic.success();
      showSuccessToast(done);
      onClose();
      onSaved();
    } catch (error) {
      haptic.error();
      setRefusal(problemText(error, "That didn’t go through. Check your connection and try again."));
    } finally {
      setBusy(null);
    }
  };
  const save = () => {
    if (fullName.trim().length < 2) return setRefusal("Give their full name.");
    if (email.trim() && !EMAIL_SHAPE.test(email.trim())) return setRefusal("Check their email, or leave it empty.");
    if (!accessToken) return;
    void run(
      "save",
      () =>
        saveTeamMember(accessToken, member?.id ?? null, {
          fullName,
          roleTitle: orNull(roleTitle),
          phoneNumber: orNull(phone),
          email: orNull(email),
          avatarUrl: member?.avatarUrl ?? null,
          specialties,
          isPublic,
          isActive,
          sortOrder: member?.sortOrder ?? count,
        }, createKey),
      member ? "Saved." : `${fullName.trim()} is on your team.`,
    );
  };
  const remove = async () => {
    if (!member || !accessToken) return;
    const agreed = await confirm({
      title: `Remove ${member.fullName}?`,
      message: "If they have bookings against their name, they’ll be marked as no longer working here so those bookings still say who did the work. Otherwise they’re removed completely.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (agreed) void run("remove", () => removeTeamMember(accessToken, member.id), `${member.fullName} was removed.`);
  };

  return (
    <Sheet open={open} onClose={onClose} title={member ? member.fullName : "Add someone"} footer={<SheetSave label={member ? "Save changes" : "Add to team"} saving={busy === "save"} disabled={busy === "remove"} problem={refusal} onPress={save} />}>
      <TextField label="Full name" value={fullName} onChangeText={setFullName} maxLength={160} placeholder="Ama Boateng" autoCapitalize="words" containerStyle={styles.field} />
      <TextField label="What they do" hint="Optional" value={roleTitle} onChangeText={setRoleTitle} maxLength={120} placeholder="Senior stylist" containerStyle={styles.field} />
      <TextField label="Phone" hint="Only you see this" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={30} containerStyle={styles.field} />
      <TextField label="Email" hint="Only you see this" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={255} containerStyle={styles.field} />
      <ListField label="What they’re good at" optional help="Helps you pick the right person for a job." placeholder="Knotless braids" values={specialties} most={10} maxLength={80} onChange={setSpecialties} />
      <View style={styles.toggles}>
        <ToggleRow title="Show them on your page" description="Customers see their name, what they do and what they’re good at." value={isPublic} onChange={setIsPublic} />
        {member ? <ToggleRow title="Still working here" description="Turn this off when someone leaves. Past bookings keep their name." value={isActive} onChange={setIsActive} /> : null}
      </View>
      {member ? <Button variant="ghost" icon="trash-2" label="Remove from the team" loading={busy === "remove"} onPress={() => void remove()} style={styles.start} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 0 },
  toggles: { marginHorizontal: -16 },
  start: { alignSelf: "flex-start" },
});
