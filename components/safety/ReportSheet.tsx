import { reasonLabel, reportWords } from "@/components/safety/words";
import { Button, Chip, haptic, Notice, Press, Sheet, TextField, Txt } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { sendReport, type ReportReason, type ReportTarget } from "@/services/safetyService";
import React, { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

type Subject = { target: ReportTarget; targetId: string };

/** The questions themselves, for a sheet that is already open. */
export function ReportForm({ target, targetId, onDone }: Subject & { onDone: () => void }) {
  const { accessToken } = useAuth();
  const { showSuccessToast } = useToast();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");

  const send = async () => {
    if (!reason || sending) return;
    setSending(true);
    setFailed("");
    try {
      const thanks = await sendReport({ target, targetId, reason, note }, accessToken);
      haptic.success();
      onDone();
      showSuccessToast(thanks);
    } catch (error) {
      haptic.error();
      setFailed(error instanceof Error && error.message ? error.message : "That didn’t send. Please try again.");
      setSending(false);
    }
  };

  return (
    <>
      <Txt color="muted">{reportWords(target).seen}</Txt>
      <View style={styles.group}>
        <Txt variant="label">What’s wrong with it?</Txt>
        <View style={styles.reasons}>
          {reportWords(target).reasons.map((value) => (
            <Chip key={value} label={reasonLabel(value)} selected={reason === value} onPress={() => setReason(value)} />
          ))}
        </View>
      </View>
      <TextField
        label="Anything to add?"
        hint={
          <Txt variant="small" color="muted">
            Optional
          </Txt>
        }
        value={note}
        onChangeText={setNote}
        maxLength={500}
        multiline
        numberOfLines={3}
      />
      {failed ? <Notice tone="danger" message={failed} /> : null}
      <Button label="Send report" size="lg" full onPress={send} loading={sending} disabled={!reason} />
    </>
  );
}

export function ReportSheet({ open, onClose, target, targetId }: Subject & { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={reportWords(target).title}>
      <ReportForm target={target} targetId={targetId} onDone={onClose} />
    </Sheet>
  );
}

/** The quiet line at the end of a shop or product page. */
export function ReportLink({ target, targetId, style }: Subject & { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const { requireAuth } = useRequireAuth();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Press
        onPress={() => {
          if (requireAuth({ title: "Log in to report this", message: "A report comes from your ODOS account." })) setOpen(true);
        }}
        style={[styles.link, style]}
      >
        <Icon name="flag" size={18} color={colors.muted} />
        <Txt variant="label" color="muted">
          {reportWords(target).title}
        </Txt>
      </Press>
      <ReportSheet open={open} onClose={() => setOpen(false)} target={target} targetId={targetId} />
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  link: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, minHeight: 48 },
});
