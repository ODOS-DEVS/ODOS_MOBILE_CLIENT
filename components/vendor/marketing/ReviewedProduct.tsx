import { Badge, Media, Txt, type BadgeTone } from "@/components/ui";
import { radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: "Waiting for review", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Turned down", tone: "danger" },
};

export const reviewStatus = (status: string) =>
  STATUS[status] ?? { label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " "), tone: "neutral" as const };

/** A product sent to ODOS, and what ODOS said. */
export function ReviewedProduct({
  title,
  imageUrl,
  lines,
  status,
  notes,
  over,
}: {
  title: string;
  imageUrl?: string | null;
  lines: (string | null | undefined)[];
  status: string;
  notes?: string | null;
  /** The sale it was sent for has ended. */
  over?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Media source={imageUrl} name={title} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {title}
        </Txt>
        {lines.filter(Boolean).map((line) => (
          <Txt key={line} variant="small" color="muted" tabular>
            {line}
          </Txt>
        ))}
        <View style={styles.badge}>
          <Badge {...(over && status === "pending" ? { label: "Not reviewed before it ended", tone: "neutral" as const } : reviewStatus(status))} />
        </View>
        {notes ? <Txt variant="small">{`ODOS said: ${notes}`}</Txt> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 8 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 3 },
  badge: { flexDirection: "row", marginTop: 4 },
});
