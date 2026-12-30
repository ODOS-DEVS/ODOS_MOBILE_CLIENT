import { BottomBar, Button, ErrorState, haptic, Icon, IconButton, Notice, Press, Sheet, TextField, Txt } from "@/components/ui";
import { DateField } from "@/components/vendor/DateField";
import { SaveButton, SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useDaysOff, useListing, useListingWeek } from "@/components/vendor/services/useListing";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { addDayOff, removeDayOff, saveWeek, type SavedDayOff } from "@/services/vendorServicesService";
import type { AvailabilityRule } from "@/types/service";
import { isoDay } from "@/utils/bookingDays";
import { onDay } from "@/utils/orderDates";
import { problemText } from "@/utils/problemText";
import { formatTimeLabel } from "@/utils/storeHours";
import React, { useState } from "react";
import { FlatList, StyleSheet, Switch, View } from "react-native";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const USUAL = { startTime: "09:00", endTime: "17:00" };
const TIMES = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`);
const ROW = 50;

/** The week a service can be booked in, then single days off. */
export function HoursPage({ serviceId }: { serviceId: string }) {
  const { colors } = useTheme();
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const listing = useListing(serviceId);
  const week = useListingWeek(serviceId);
  // Null until something is changed, so a slow answer can't write over an edit.
  const [edited, setEdited] = useState<AvailabilityRule[] | null>(null);
  const [picking, setPicking] = useState<{ at: number; edge: "startTime" | "endTime" } | null>(null);
  const [saving, setSaving] = useState(false);
  useUnsavedGuard(edited !== null, "Your changes to the week haven’t been saved.");

  const rules = edited ?? week.data ?? [];
  const change = (next: AvailabilityRule[]) => setEdited(next);
  const patch = (at: number, part: Partial<AvailabilityRule>) => change(rules.map((rule, index) => (index === at ? { ...rule, ...part } : rule)));
  const bad = rules.some((rule) => rule.startTime >= rule.endTime);
  const current = picking ? rules[picking.at]?.[picking.edge] : undefined;
  const times = current && !TIMES.includes(current) ? [...TIMES, current].sort() : TIMES;

  const save = async () => {
    if (!accessToken) return;
    setSaving(true);
    try {
      await saveWeek(accessToken, serviceId, rules);
      week.setData(() => rules);
      setEdited(null);
      haptic.success();
      showSuccessToast("Your week is saved.");
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t save your hours. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  if (!week.data) {
    return (
      <SellerScreen title="Hours and days off" subtitle={listing.data?.title}>
        {/* Saving replaces the whole week, so nothing can be changed before it is seen. */}
        {week.error ? <ErrorState error={week.error} title="We couldn’t load this service’s hours" retrying={week.isRefreshing} onRetry={() => void week.refresh()} /> : <SellerSkeleton rows={7} />}
      </SellerScreen>
    );
  }

  return (
    <SellerScreen
      title="Hours and days off"
      subtitle={listing.data?.title}
      footer={
        edited ? (
          <BottomBar note={bad ? <Txt variant="small" color="danger">Each closing time must be after its opening time.</Txt> : undefined}>
            <SaveButton label="Save the week" saving={saving} disabled={bad} onPress={() => void save()} />
          </BottomBar>
        ) : null
      }
    >
      <SellerScroll gap={36}>
        <SellerSection title="Your week" description="Customers are only offered times inside these hours." gap={4}>
          {listing.data && !listing.data.durationMinutes ? (
            <Notice message="This service has no usual length, so customers pick a day and you agree the time. Set a length under Details to offer exact times." />
          ) : null}
          {DAYS.map((name, weekday) => {
            const windows = rules.map((rule, at) => ({ rule, at })).filter(({ rule }) => rule.weekday === weekday);
            const open = windows.length > 0;
            return (
              <View key={name} style={[styles.day, { backgroundColor: open ? colors.surfaceMuted : colors.background }]}>
                <View style={styles.row}>
                  <Txt weight="bold" color={open ? "foreground" : "muted"} style={styles.fill}>
                    {name}
                  </Txt>
                  <Txt variant="small" color="muted">
                    {open ? "Open" : "Closed"}
                  </Txt>
                  <Switch
                    value={open}
                    accessibilityLabel={`Open on ${name}`}
                    onValueChange={(on) => {
                      haptic.tap();
                      change(on ? [...rules, { weekday, ...USUAL }] : rules.filter((rule) => rule.weekday !== weekday));
                    }}
                    trackColor={{ false: colors.line, true: colors.accent }}
                    thumbColor={colors.onImage}
                    ios_backgroundColor={colors.line}
                  />
                </View>
                {windows.map(({ rule, at }) => (
                  <View key={at} style={styles.window}>
                    {(["startTime", "endTime"] as const).map((edge) => (
                      <Press
                        key={edge}
                        onPress={() => setPicking({ at, edge })}
                        accessibilityLabel={`${name}, ${edge === "startTime" ? "opens" : "closes"} ${formatTimeLabel(rule[edge])}`}
                        style={[styles.time, { backgroundColor: rule.startTime >= rule.endTime ? colors.dangerSoft : colors.background }]}
                      >
                        <Txt weight="bold" tabular style={styles.fill}>
                          {formatTimeLabel(rule[edge])}
                        </Txt>
                        <Icon name="chevron-down" size={16} color={colors.muted} />
                      </Press>
                    ))}
                    {windows.length > 1 ? <IconButton icon="x" iconSize={18} label={`Remove these hours on ${name}`} onPress={() => change(rules.filter((_, index) => index !== at))} /> : null}
                  </View>
                ))}
                {open ? (
                  <Button size="sm" variant="ghost" icon="plus" label="Add more hours" accessibilityLabel={`Add more hours on ${name}`} onPress={() => change([...rules, { weekday, startTime: "18:00", endTime: "20:00" }])} style={styles.start} />
                ) : null}
              </View>
            );
          })}
          <Button
            variant="outline"
            icon="copy"
            label="Use Monday’s hours every day"
            disabled={!rules.some((rule) => rule.weekday === 0)}
            onPress={() => change(DAYS.flatMap((_, weekday) => rules.filter((rule) => rule.weekday === 0).map((rule) => ({ ...rule, weekday }))))}
            style={styles.copy}
          />
        </SellerSection>
        <DayOff serviceId={serviceId} />
      </SellerScroll>

      <Sheet open={picking !== null} onClose={() => setPicking(null)} title={picking?.edge === "endTime" ? "Closing time" : "Opening time"} scroll={false}>
        <FlatList
          data={times}
          keyExtractor={(time) => time}
          getItemLayout={(_, index) => ({ length: ROW, offset: ROW * index, index })}
          initialScrollIndex={Math.max(0, times.indexOf(current ?? "09:00") - 2)}
          renderItem={({ item }) => (
            <Press
              sink={0.99}
              accessibilityState={{ selected: item === current }}
              onPress={() => {
                if (!picking) return;
                haptic.tap();
                patch(picking.at, { [picking.edge]: item });
                setPicking(null);
              }}
              style={styles.option}
            >
              <Txt tabular weight={item === current ? "semibold" : "regular"} style={styles.fill}>
                {formatTimeLabel(item)}
              </Txt>
              {item === current ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
            </Press>
          )}
        />
      </Sheet>
    </SellerScreen>
  );
}

function DayOff({ serviceId }: { serviceId: string }) {
  const { colors } = useTheme();
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const [day, setDay] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const closed = useDaysOff(serviceId);

  const reopen = async ({ id, day: when }: SavedDayOff) => {
    if (!accessToken) return;
    setOpening(id);
    try {
      await removeDayOff(accessToken, id);
      closed.setData((days) => days?.filter((one) => one.id !== id));
      haptic.success();
      showSuccessToast(`Open again on ${onDay(when)}.`);
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t open that day. Check your connection and try again."));
    } finally {
      setOpening(null);
    }
  };

  const close = async () => {
    if (!day || !accessToken) return;
    setBusy(true);
    try {
      await addDayOff(accessToken, serviceId, { exceptionDate: isoDay(new Date(day)), isAvailable: false, startTime: null, endTime: null, note: note.trim() || null });
      haptic.success();
      showSuccessToast(`Closed on ${onDay(day)}.`);
      setDay(null);
      setNote("");
      void closed.refresh();
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t close that day. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SellerSection title="Close for a day" description="A holiday or a day off, without changing your normal week.">
      <DateField label="Day" value={day} onChange={setDay} minimumDate={new Date()} />
      <TextField label="Reason" hint="Optional" value={note} onChangeText={setNote} maxLength={255} placeholder="Public holiday" containerStyle={styles.flush} />
      <Button variant="outline" icon="calendar-off" label="Close that day" loading={busy} disabled={!day} onPress={() => void close()} style={styles.start} />
      {closed.error ? <Notice message="We couldn’t load the days you’ve closed." /> : null}
      {closed.data?.length ? (
        <View accessibilityLabel="Closed days">
          {closed.data.map((one) => (
            <View key={one.id} style={styles.closed}>
              <View style={styles.fill}>
                <Txt weight="medium">{onDay(one.day)}</Txt>
                {one.note || one.everyService ? (
                  <Txt variant="small" color="muted">
                    {[one.note, one.everyService && "All your services"].filter(Boolean).join(". ")}
                  </Txt>
                ) : null}
              </View>
              <Button
                size="sm"
                variant="ghost"
                label="Open again"
                accessibilityLabel={`Open again on ${onDay(one.day)}`}
                loading={opening === one.id}
                onPress={() => void reopen(one)}
              />
            </View>
          ))}
        </View>
      ) : null}
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flush: { marginBottom: 0 },
  day: { borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 16, paddingVertical: 4, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50 },
  window: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 8 },
  time: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 54, borderRadius: radius.md, borderCurve: "continuous", paddingHorizontal: 14 },
  start: { alignSelf: "flex-start" },
  closed: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingVertical: 6 },
  copy: { alignSelf: "flex-start", marginTop: 14 },
  option: { flexDirection: "row", alignItems: "center", height: ROW, paddingHorizontal: 24 },
});
