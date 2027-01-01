import { Button } from "@/components/ui/Button";
import React from "react";
import type { StyleProp, ViewStyle } from "react-native";

type ShowMoreButtonProps = {
  onPress: () => void;
  /** How many are still hidden, for screen readers. */
  remainingCount?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/** Shows the next batch of a list on the same page. `SectionHeader`'s action goes to another one. */
export function ShowMoreButton({ onPress, remainingCount, label = "Show more" }: ShowMoreButtonProps) {
  return (
    <Button label={label} accessibilityLabel={remainingCount ? `${label}, ${remainingCount} left` : label} variant="outline" full onPress={onPress} />
  );
}
