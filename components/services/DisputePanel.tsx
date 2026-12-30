import { FormPart } from "@/components/services/FormPart";
import { SharedFiles } from "@/components/services/SharedFiles";
import { Button, Card, confirm, ErrorState, haptic, Notice, TextField, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { ApiError } from "@/services/apiClient";
import { addDisputeEvidence, answerDispute, fetchDispute, withdrawDispute } from "@/services/serviceMarketplaceService";
import type { BookingDispute, Party } from "@/types/service";
import { disputeOutcome, disputeReason, MAX_ACCOUNT, MAX_EVIDENCE, MIN_ACCOUNT } from "@/utils/bookingDisputes";
import { onDayAt } from "@/utils/orderDates";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The dispute on a booking, or null for one that never had any. */
export function useDispute(bookingId: string, enabled: boolean) {
  return useSellerQuery<BookingDispute | null>(enabled ? `dispute:${bookingId}` : null, (token) =>
    fetchDispute(token, bookingId).catch((error) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  );
}

/**
 * A dispute as either side reads it: the complaint, the reply, every file, and
 * how it was settled.
 */
export function DisputePanel({
  accessToken,
  bookingId,
  viewer,
  query,
  onChanged,
}: {
  accessToken: string;
  bookingId: string;
  viewer: Party;
  query: ReturnType<typeof useDispute>;
  onChanged: () => void;
}) {
  const { showSuccessToast, showErrorToast } = useToast();
  const { colors } = useTheme();
  // An outline button is the colour of the panel it stands on.
  const lifted = { backgroundColor: colors.background };
  const { data: dispute, error, refresh, isRefreshing } = query;
  const [replying, setReplying] = useState(false);
  const [statement, setStatement] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<"reply" | "files" | "withdraw" | null>(null);

  if (error && !dispute) return <ErrorState compact error={error} title="We couldn’t load the dispute" retrying={isRefreshing} onRetry={() => void refresh()} />;
  if (!dispute) return null;

  const mine = dispute.raisedByRole === viewer;
  const isOpen = dispute.status === "open";
  const wanted = disputeOutcome(dispute.desiredOutcome);
  const canAnswer = isOpen && !mine && !dispute.respondentStatement;
  const room = MAX_EVIDENCE - dispute.evidence.filter((file) => file.actorRole === viewer).length;

  const run = async (kind: "reply" | "files" | "withdraw", action: () => Promise<unknown>, done: string, failed: string) => {
    setBusy(kind);
    try {
      await action();
      haptic.success();
      showSuccessToast(done);
      await refresh();
      if (kind === "withdraw") onChanged();
      return true;
    } catch (why) {
      haptic.error();
      showErrorToast(problemText(why, failed));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const reply = async () => {
    if (await run("reply", () => answerDispute(accessToken, bookingId, statement), "Your response is on the case.", "We couldn’t send that response. Check your connection and try again.")) {
      setReplying(false);
      setStatement("");
    }
  };
  const withdraw = async () => {
    const agreed = await confirm({
      title: "Withdraw this dispute?",
      message: "The booking goes back to where it was, and the payment can be released again.",
      confirmLabel: "Withdraw",
    });
    if (agreed) await run("withdraw", () => withdrawDispute(accessToken, bookingId), "Dispute withdrawn.", "We couldn’t withdraw that. Check your connection and try again.");
  };

  return (
    <FormPart title={isOpen ? "The problem" : dispute.status === "withdrawn" ? "Problem withdrawn" : "Problem settled"}>
      <Card style={styles.card}>
      <View style={styles.side}>
        <Txt variant="small" color="muted">
          {mine ? "You said" : viewer === "provider" ? "The customer said" : "The provider said"}
        </Txt>
        <Txt weight="semibold">{disputeReason(dispute.reasonCode)}</Txt>
        <Txt variant="label" weight="regular" selectable>
          {dispute.description}
        </Txt>
        {wanted ? (
          <Txt variant="small" color="muted">
            {`Asking for: ${wanted.toLowerCase()}`}
          </Txt>
        ) : null}
      </View>
      {dispute.respondentStatement ? (
        <View style={styles.side}>
          <Txt variant="small" color="muted">
            {`${mine ? "They replied" : "You replied"}${dispute.respondentRespondedAt ? `, ${onDayAt(dispute.respondentRespondedAt)}` : ""}`}
          </Txt>
          <Txt variant="label" weight="regular" selectable>
            {dispute.respondentStatement}
          </Txt>
        </View>
      ) : canAnswer ? (
        replying ? (
          <View style={styles.form}>
            <TextField
              label="What actually happened?"
              value={statement}
              onChangeText={setStatement}
              multiline
              numberOfLines={4}
              maxLength={MAX_ACCOUNT}
              placeholder="What was agreed, what you did, and when. Add photos of the finished work if you have them."
              helperText={statement.trim().length < MIN_ACCOUNT ? `At least ${MIN_ACCOUNT} characters` : undefined}
              containerStyle={styles.field}
            />
            <View style={styles.row}>
              <Button label="Send response" loading={busy === "reply"} disabled={statement.trim().length < MIN_ACCOUNT} onPress={() => void reply()} />
              <Button label="Cancel" variant="ghost" onPress={() => setReplying(false)} />
            </View>
          </View>
        ) : (
          <View style={styles.form}>
            <Txt variant="label" weight="regular" color="muted">
              ODOS has one side of this so far. Your account of the work matters.
            </Txt>
            <Button label="Respond" onPress={() => setReplying(true)} style={styles.start} />
          </View>
        )
      ) : isOpen && mine ? (
        <Txt variant="small" color="muted">
          Waiting for their response. ODOS will review it either way.
        </Txt>
      ) : null}
      <SharedFiles files={dispute.evidence} viewer={viewer} />
      {dispute.status === "resolved" ? (
        <Notice
          tone="success"
          title={dispute.resolution === "completed" ? "Settled in the provider’s favour" : "Settled in the customer’s favour"}
          message={[
            dispute.resolution === "completed" ? "The payment has been released to the provider." : "The payment is being returned to the customer.",
            dispute.resolutionNote,
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ) : null}
      {isOpen ? (
        <View style={styles.row}>
          {room > 0 ? <Button size="sm" variant="outline" icon="paperclip" label="Add evidence" loading={busy === "files"} onPress={() => setAdding(true)} style={lifted} /> : null}
          {mine ? <Button size="sm" variant="ghost" label="Withdraw" loading={busy === "withdraw"} onPress={() => void withdraw()} /> : null}
        </View>
      ) : null}
      <Txt variant="small" color="muted" selectable>
        {`Reference ${dispute.reference}`}
      </Txt>
      <PhotoSourceSheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Add evidence"
        certificate
        limit={Math.max(1, room)}
        onPicked={(files: PickedFile[]) => void run("files", () => addDisputeEvidence(accessToken, bookingId, files), "Added to the case.", "We couldn’t add that. Check your connection and try again.")}
      />
      </Card>
    </FormPart>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  side: { gap: 3 },
  form: { gap: 10 },
  field: { marginBottom: 0 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  start: { alignSelf: "flex-start" },
});
