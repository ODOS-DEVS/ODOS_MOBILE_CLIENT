import { Shelf } from "@/components/home/HomeSection";
import { haptic, Media, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

const ROUND = 58;

export type StoreShelf = { key: string; label: string; photo?: React.ComponentProps<typeof Media>["source"]; /** Closed now, so it steps back. */ closed?: boolean };

/** A shop’s own sections, or a market’s shops, as round photos. The chosen one fills the grid below. */
export function StoreShelves({ shelves, at, onPick, inset }: { shelves: StoreShelf[]; at: string; onPick: (key: string) => void; inset: number }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      <Shelf inset={inset} gap={2}>
        {shelves.map(({ key, label, photo, closed }) => {
          const on = key === at;
          return (
            <Press
              key={key}
              accessibilityRole="tab"
              accessibilityLabel={closed ? `${label}, closed now` : label}
              accessibilityState={{ selected: on }}
              sink={0.95}
              onPress={() => {
                haptic.tap();
                onPick(key);
              }}
              style={styles.shelf}
            >
              <View style={[styles.ring, { borderColor: on ? colors.accent : "transparent" }]}>
                <Media source={photo} name={label} width={ROUND} style={[styles.photo, { borderColor: colors.line }, closed && !on ? styles.closed : null]} />
              </View>
              <Txt variant="caption" weight={on ? "bold" : "medium"} align="center" numberOfLines={2} maxFontSizeMultiplier={1.3}>
                {label}
              </Txt>
            </Press>
          );
        })}
      </Shelf>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: 20 },
  shelf: { width: ROUND + 24, alignItems: "center", gap: 5 },
  ring: { borderWidth: 2, borderRadius: ROUND, padding: 2 },
  closed: { opacity: 0.55 },
  photo: { width: ROUND, height: ROUND, borderRadius: ROUND / 2, borderWidth: 1 },
});
