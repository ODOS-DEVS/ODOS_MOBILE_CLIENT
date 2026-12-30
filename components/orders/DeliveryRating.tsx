import { Card, haptic, Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const STARS = [1, 2, 3, 4, 5];

/** How the delivery went, out of five. Once given it is shown, not asked again. */
export function DeliveryRating({ rating, busy, onRate }: { rating: number | null; busy: boolean; onRate: (rating: number) => void }) {
  const { colors } = useTheme();
  // Fills at once under the finger; the answer follows.
  const [picked, setPicked] = useState(0);
  const shown = rating ?? (busy ? picked : 0);
  const star = (value: number, size: number) => (
    <Icon name="star" size={size} filled={value <= shown} color={value <= shown ? colors.warning : colors.muted} />
  );

  if (rating) {
    return (
      <View style={styles.given} accessible accessibilityLabel={`You rated this delivery ${rating} out of 5`}>
        <Txt variant="label" weight="regular" color="muted">
          You rated this delivery
        </Txt>
        <View style={styles.few}>{STARS.map((value) => <View key={value}>{star(value, 16)}</View>)}</View>
      </View>
    );
  }
  return (
    <Card outline style={styles.ask}>
      <Txt variant="subheading" align="center">
        How was the delivery?
      </Txt>
      <View style={styles.stars}>
        {STARS.map((value) => (
          <Press
            key={value}
            sink={0.85}
            disabled={busy}
            accessibilityLabel={`Rate ${value} out of 5`}
            onPress={() => {
              haptic.tap();
              setPicked(value);
              onRate(value);
            }}
            style={styles.star}
          >
            {star(value, 30)}
          </Press>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  given: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  few: { flexDirection: "row", gap: 2 },
  ask: { gap: 4 },
  stars: { flexDirection: "row", justifyContent: "center" },
  star: { flex: 1, maxWidth: 54, height: 44, alignItems: "center", justifyContent: "center" },
});
