import { Button, type ButtonVariant } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import { classifyFetchError, isGone, type FetchErrorKind } from "@/utils/fetchCache";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

type Action = { label: string; onPress: () => void; variant?: ButtonVariant; icon?: IconName; loading?: boolean };

export type EmptyStateProps = {
  icon?: IconName;
  title: string;
  /** What to do about it, in a sentence. */
  message?: string;
  action?: Action;
  secondary?: Action;
  /** For a section that is empty between others that are not. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Nothing here yet. It says why and offers the way on. */
export function EmptyState({ icon, title, message, action, secondary, compact = false, style }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, compact ? styles.compact : null, style]}>
      {icon ? <Icon name={icon} filled={false} size={compact ? 26 : 38} color={colors.muted} strokeWidth={compact ? 1.75 : 1.5} /> : null}
      <View style={styles.words}>
        <Txt variant="subheading" align="center" accessibilityRole="header">
          {title}
        </Txt>
        {message ? (
          <Txt variant={compact ? "small" : "label"} weight="regular" color="muted" align="center" style={styles.message}>
            {message}
          </Txt>
        ) : null}
      </View>
      {action ? <Button variant="primary" {...action} /> : null}
      {secondary ? <Button variant="ghost" {...secondary} /> : null}
    </View>
  );
}

const COPY: Record<FetchErrorKind, { title: string; message: string }> = {
  network: { title: "Can’t reach ODOS", message: "Check your internet connection and try again." },
  server: { title: "We couldn’t load this", message: "ODOS had a problem. Try again in a moment." },
  unknown: { title: "We couldn’t load this", message: "Something went wrong while loading this. Try again." },
};

/** A page whose shop, campaign or booking is no longer there: an old link, or something taken down. */
export function GoneState({ title = "This isn’t on ODOS any more" }: { title?: string }) {
  return (
    <EmptyState
      icon="search"
      title={title}
      message="It may have been taken down, or the link is an old one."
      action={{ label: "Go to Home", onPress: () => router.replace("/(root)/(tabs)") }}
    />
  );
}

/** A request that failed, and a way to run it again. A whole page that is gone says so instead. */
export function ErrorState({
  error,
  title,
  message,
  onRetry,
  retrying = false,
  compact = false,
  style,
}: {
  /** What was thrown. It chooses the words; its own message is never shown. */
  error?: unknown;
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  if (!compact && isGone(error)) return <GoneState />;
  const copy = COPY[classifyFetchError(error)];
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={style}>
      <EmptyState
        icon="cloud-off"
        title={title ?? copy.title}
        message={message ?? copy.message}
        compact={compact}
        action={onRetry ? { label: "Try again", onPress: onRetry, variant: "outline", icon: "refresh-cw", loading: retrying } : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 24, paddingVertical: 56 },
  compact: { gap: 12, paddingVertical: 28 },
  words: { alignItems: "center", gap: 6 },
  message: { maxWidth: 320 },
});
