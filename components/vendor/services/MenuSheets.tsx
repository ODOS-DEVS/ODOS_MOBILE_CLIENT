import { DurationField } from "@/components/services/DurationField";
import { Button, haptic, Notice, Sheet, TextField, ToggleRow } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { ListField } from "@/components/vendor/services/ListField";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { saveAddon, savePackage } from "@/services/vendorServicesService";
import type { ServiceAddon, ServicePackage } from "@/types/service";
import { newCreateKey } from "@/utils/ownServices";
import { parseCedis } from "@/utils/priceInput";
import { problemText } from "@/utils/problemText";
import { menuEditTriggersReview } from "@/utils/serviceReview";
import { durationDraft, durationMinutes } from "@/utils/serviceDuration";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const REVIEW = "This changes what shoppers read, so the listing goes back to ODOS for review. Shoppers can’t see it until it’s approved again.";

type SheetProps<Row> = {
  open: boolean;
  onClose: () => void;
  serviceId: string;
  /** Where the listing stands: on a live one, new words go back to review. */
  status?: string;
  row: Row | null;
  count: number;
  onSaved: () => void;
};

/** Runs a save, keeping why it failed in the sheet. */
function useSheetSave(onClose: () => void, onSaved: () => void) {
  const { showSuccessToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [createKey] = useState(newCreateKey);
  const run = async (save: () => Promise<unknown>, done: string) => {
    setProblem(null);
    setSaving(true);
    try {
      await save();
      haptic.success();
      showSuccessToast(done);
      onClose();
      onSaved();
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn’t save that. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };
  return { saving, problem, setProblem, run, createKey };
}

/** The button, with why it didn't work beside it: the fields above may be scrolled out of sight. */
export function SheetSave({ label, saving, disabled, problem, onPress }: { label: string; saving: boolean; disabled?: boolean; problem: string | null; onPress: () => void }) {
  return (
    <View style={styles.save}>
      {problem ? <Notice tone="danger" message={problem} /> : null}
      <Button full size="lg" variant="accent" label={label} loading={saving} disabled={disabled} onPress={onPress} />
    </View>
  );
}

export function PackageSheet({ open, onClose, serviceId, status, row, count, onSaved }: SheetProps<ServicePackage>) {
  const { accessToken } = useVendorSession();
  const { saving, problem, setProblem, run, createKey } = useSheetSave(onClose, onSaved);
  const [name, setName] = useState(row?.name ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [price, setPrice] = useState(row ? String(row.price) : "");
  const [length, setLength] = useState(() => durationDraft(row ? row.durationMinutes : 60));
  const [inclusions, setInclusions] = useState(row?.inclusions ?? []);
  const [least, setLeast] = useState(String(row?.minQuantity ?? 1));
  const [offered, setOffered] = useState(row?.isActive ?? true);
  const [asked, setAsked] = useState(false);
  const money = parseCedis(price);
  const minutes = durationMinutes(length);
  const review = menuEditTriggersReview(status, row, { name, description, inclusions });
  const ready = name.trim().length >= 2 && money.amount !== null && money.amount > 0 && minutes !== undefined;

  const save = () => {
    setAsked(true);
    if (!ready || !accessToken) {
      haptic.error();
      setProblem(name.trim().length < 2 ? "Give the package a name." : !money.amount ? (money.problem ?? "Set a price.") : "Check how long it takes.");
      return;
    }
    void run(
      () =>
        savePackage(accessToken, serviceId, row?.id ?? null, {
          name: name.trim(),
          description: description.trim() || null,
          price: money.amount!,
          durationMinutes: minutes ?? null,
          inclusions,
          minQuantity: Math.max(1, Number(least) || 1),
          isActive: offered,
          sortOrder: row?.sortOrder ?? count,
        }, createKey),
      row ? "Package updated." : "Package added.",
    );
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={row ? "Edit package" : "New package"}
      footer={<SheetSave label={review ? "Save and send for review" : "Save package"} saving={saving} problem={problem} onPress={save} />}
    >
      <TextField label="What is it called?" value={name} onChangeText={setName} maxLength={140} errorMessage={asked && name.trim().length < 2 ? "Give it a name." : undefined} placeholder="Knotless, medium" containerStyle={styles.field} />
      <CedisField label="Price" value={price} onChangeText={setPrice} errorMessage={asked && !money.amount ? (money.problem ?? "Set a price.") : undefined} placeholder="250" containerStyle={styles.field} />
      <DurationField label="How long does it take?" value={length} onChange={setLength} />
      <ListField label="What does it include?" help="Add one thing at a time." placeholder="Hair included" values={inclusions} most={20} maxLength={160} onChange={setInclusions} />
      <TextField label="A line about it" hint="Optional" value={description} onChangeText={setDescription} maxLength={500} containerStyle={styles.field} />
      <TextField
        label="Smallest order"
        value={least}
        onChangeText={(text) => setLeast(text.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        helperText="Leave as 1 for most work. A caterer charging per plate might set 50."
        containerStyle={styles.field}
      />
      {row ? (
        <View style={styles.toggle}>
          <ToggleRow title="Customers can choose this" value={offered} onChange={setOffered} />
        </View>
      ) : null}
      {review ? <Notice tone="warning" message={REVIEW} /> : null}
    </Sheet>
  );
}

export function ExtraSheet({ open, onClose, serviceId, status, row, count, onSaved }: SheetProps<ServiceAddon>) {
  const { accessToken } = useVendorSession();
  const { saving, problem, setProblem, run, createKey } = useSheetSave(onClose, onSaved);
  const [name, setName] = useState(row?.name ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [price, setPrice] = useState(row ? String(row.price) : "");
  const [most, setMost] = useState(String(row?.maxQuantity ?? 1));
  const [length, setLength] = useState(() => durationDraft(row?.durationMinutes));
  const [offered, setOffered] = useState(row?.isActive ?? true);
  const [asked, setAsked] = useState(false);
  const money = parseCedis(price);
  const minutes = durationMinutes(length);
  const tooLong = (minutes ?? 0) > 1440;
  const review = menuEditTriggersReview(status, row, { name, description });
  const ready = name.trim().length >= 2 && money.amount !== null && minutes !== undefined && !tooLong;

  const save = () => {
    setAsked(true);
    if (!ready || !accessToken) {
      haptic.error();
      setProblem(name.trim().length < 2 ? "Give the extra a name." : money.amount === null ? (money.problem ?? "Set a price.") : "Check how long it takes.");
      return;
    }
    void run(
      () =>
        saveAddon(accessToken, serviceId, row?.id ?? null, {
          name: name.trim(),
          description: description.trim() || null,
          price: money.amount!,
          durationMinutes: minutes ?? 0,
          maxQuantity: Math.min(100, Math.max(1, Number(most) || 1)),
          isActive: offered,
          sortOrder: row?.sortOrder ?? count,
        }, createKey),
      "Extra saved.",
    );
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={row ? "Edit extra" : "New extra"}
      footer={<SheetSave label={review ? "Save and send for review" : "Save extra"} saving={saving} problem={problem} onPress={save} />}
    >
      <TextField label="Name" value={name} onChangeText={setName} maxLength={140} errorMessage={asked && name.trim().length < 2 ? "Give it a name." : undefined} placeholder="Hair treatment" containerStyle={styles.field} />
      <CedisField label="Price" value={price} onChangeText={setPrice} errorMessage={asked && money.amount === null ? (money.problem ?? "Set a price.") : undefined} placeholder="60" containerStyle={styles.field} />
      <TextField
        label="Most a customer can add"
        value={most}
        onChangeText={(text) => setMost(text.replace(/\D/g, "").slice(0, 3))}
        keyboardType="number-pad"
        containerStyle={styles.field}
      />
      <DurationField label="Extra time it takes" value={length} onChange={setLength} helperText={tooLong ? "At most 24 hours." : undefined} />
      <TextField label="A line about it" hint="Optional" value={description} onChangeText={setDescription} maxLength={500} containerStyle={styles.field} />
      {row ? (
        <View style={styles.toggle}>
          <ToggleRow title="Customers can choose this" value={offered} onChange={setOffered} />
        </View>
      ) : null}
      {review ? <Notice tone="warning" message={REVIEW} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 0 },
  save: { gap: 10 },
  toggle: { marginHorizontal: -16 },
});
