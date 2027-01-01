import { SectionHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import type { HomeSectionConfig } from "@/utils/homeLayout";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

export type HomeSectionProps = {
  /** What the administrator set for this section: its wording, its cap, what comes first. */
  config: HomeSectionConfig;
  /** The page's side margin. */
  inset: number;
};

/** A titled part of Home. The words set by an administrator win over the built-in ones. */
export function HomeSection({
  config,
  inset,
  title,
  subtitle,
  actionLabel,
  onAction,
  children,
}: HomeSectionProps & {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={config.title ?? title} description={config.subtitle ?? subtitle} actionLabel={actionLabel} onAction={onAction} />
      </View>
      {children}
    </View>
  );
}

/** Things side by side, out to the edges of the screen. */
export function Shelf({ inset, gap = 12, children }: { inset: number; gap?: number; children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: inset, gap }}>
      {children}
    </ScrollView>
  );
}

/** Holds a section's place while it loads, so what is under it does not jump. */
export function SectionWaiting({ inset, height, label }: { inset: number; height: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`Loading ${label}`} style={[styles.section, { paddingHorizontal: inset }]}>
      <Skeleton width="56%" height={20} />
      <Skeleton height={height} round={radius.lg} style={styles.block} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 26 },
  block: { marginTop: 12 },
});
