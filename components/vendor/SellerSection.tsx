import { Icon, Press, Txt } from "@/components/ui";
import { radius, type ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";

/** A named part of a seller page. */
export function SellerSection({
  title,
  description,
  actionLabel,
  onAction,
  children,
  gap = 12,
  style,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ gap }, style]}>
      <View style={styles.head}>
        <View style={styles.words}>
          <Txt variant="heading">
            {title}
          </Txt>
          {description ? (
            <Txt variant="small" color="muted">
              {description}
            </Txt>
          ) : null}
        </View>
        {actionLabel && onAction ? (
          <Press onPress={onAction} accessibilityRole="link" accessibilityLabel={`${actionLabel}, ${title}`} hitSlop={8} style={styles.action}>
            <Txt variant="label" color="muted">
              {actionLabel}
            </Txt>
            <Icon name="chevron-right" size={15} color={colors.muted} />
          </Press>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Where something stands: the state, then one line on what is next. At most once on a page. */
export function StateCard({
  note,
  noteTone = "muted",
  title,
  body,
  children,
}: {
  /** The small line over the title, such as when it was placed. */
  note?: string | null;
  noteTone?: keyof ThemeTokens;
  title: string;
  body?: string | null;
  /** Progress, or the one button that moves it on. */
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.outline, styles.state, { borderColor: colors.line }]}>
      <View style={styles.said}>
        {note ? (
          <Txt variant="small" color={noteTone}>
            {note}
          </Txt>
        ) : null}
        <Txt variant="heading">{title}</Txt>
        {body ? (
          <Txt variant="label" weight="regular" color="muted">
            {body}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Slim parts that fill in accent, up to and including the one reached. */
export function StepBar({ done, of, label }: { done: number; of: number; label: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.steps}>
      {Array.from({ length: of }, (_, index) => (
        <View key={index} style={[styles.step, { backgroundColor: index < done ? colors.accent : colors.line }]} />
      ))}
    </View>
  );
}

export type SmallFigure = { label: string; value: string; onPress?: () => void };

/** A few small numbers side by side in one outline. `children` sit under them, such as a chart. */
export function FigureGroup({ figures, children }: { figures: SmallFigure[]; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // Side by side, long amounts would be squeezed on a small phone or with large text.
  const stacked = figures.length > 2 && width / fontScale < 340;
  return (
    <View style={[styles.outline, { borderColor: colors.line }]}>
      <View style={stacked ? null : styles.figures}>
        {figures.map(({ label, value, onPress }, index) => {
          const edge = stacked ? { borderTopWidth: 1 } : { borderLeftWidth: 1 };
          const look = [stacked ? styles.stacked : styles.cell, index ? { ...edge, borderColor: colors.line } : null];
          const words = (
            <>
              <Txt variant="caption" color="muted" numberOfLines={2}>
                {label}
              </Txt>
              <Txt variant="subheading" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {value}
              </Txt>
            </>
          );
          return onPress ? (
            <Press key={label} onPress={onPress} sink={0.98} hitSlop={{ top: 3, bottom: 3 }} accessibilityLabel={`${label}, ${value}`} style={look}>
              {words}
            </Press>
          ) : (
            <View key={label} accessible accessibilityLabel={`${label}, ${value}`} style={look}>
              {words}
            </View>
          );
        })}
      </View>
      {children}
    </View>
  );
}

/** A figure with its name, one to a line. */
export function FigureLine({
  label,
  value,
  tone,
  last = false,
}: {
  label: string;
  value: string;
  tone?: "warning" | "danger" | "success";
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.figure, last ? null : { borderBottomWidth: 1, borderBottomColor: colors.line }]}
    >
      <Txt variant="label" weight="regular" color="muted" style={styles.words}>
        {label}
      </Txt>
      <Txt variant="label" weight="semibold" color={tone ?? "foreground"} tabular align="right" style={styles.figureValue}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, gap: 2 },
  action: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 36 },
  outline: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous" },
  state: { padding: 14, gap: 12 },
  said: { gap: 2 },
  steps: { flexDirection: "row", gap: 4 },
  step: { flex: 1, height: 4, borderRadius: 2 },
  figures: { flexDirection: "row", paddingVertical: 12 },
  cell: { flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, gap: 3, justifyContent: "space-between", paddingHorizontal: 12 },
  stacked: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44, marginHorizontal: 12 },
  figure: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 42, paddingVertical: 8 },
  figureValue: { flexShrink: 1, maxWidth: "60%" },
});
