import { SectionHeader } from "@/components/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One part of a page that has several, with its name above it. */
export function PageSection({
  title,
  description,
  inset,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  description?: string | null;
  inset: number;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={title} description={description ?? undefined} actionLabel={actionLabel} onAction={onAction} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ section: { marginBottom: 26 } });
