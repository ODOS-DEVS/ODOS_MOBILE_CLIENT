import SearchField from "@/components/search/SearchField";
import { haptic, Icon, IconButton, Press, Sheet, Txt } from "@/components/ui";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { useTheme } from "@/context/ThemeContext";
import { getCitiesForRegion } from "@/utils/ghanaLocations";
import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

/** Accra first and in full, where most providers are, then the other regional capitals. */
const TOWNS = [...getCitiesForRegion("Greater Accra"), "Kumasi", "Takoradi", "Cape Coast", "Koforidua", "Ho", "Sunyani", "Tamale"];

/** One search with two questions: what work, and where. */
export function ServiceSearchBox({
  query,
  onQuery,
  place,
  onPlace,
}: {
  query: string;
  onQuery: (text: string) => void;
  place: string;
  onPlace: (place: string) => void;
}) {
  const { colors } = useTheme();
  const [choosing, setChoosing] = useState(false);
  const [typed, setTyped] = useState("");
  const words = typed.trim().toLowerCase();
  const towns = useMemo(() => {
    const found = [...new Set(TOWNS)].filter((town) => town.toLowerCase().includes(words));
    // Providers write their own areas, so anywhere can be asked for.
    return words.length > 1 && !found.some((town) => town.toLowerCase() === words) ? [typed.trim(), ...found] : found;
  }, [typed, words]);

  const choose = (town: string) => {
    haptic.tap();
    onPlace(town);
    setChoosing(false);
    setTyped("");
  };

  return (
    <View style={styles.wrap}>
      <SearchField embedded value={query} onChangeText={onQuery} placeholder="Plumber, braider, painter" />
      <View style={styles.place}>
        <Press sink={0.99} onPress={() => setChoosing(true)} accessibilityLabel={place ? `Where, ${place}` : "Where, any town or area"} style={styles.where}>
          <Icon name="map-pin" size={18} strokeWidth={2.2} color={colors.foreground} />
          <Txt variant="label" weight="bold" numberOfLines={1} style={styles.shrink}>
            {place ? `Near ${place}` : "Anywhere in Ghana"}
          </Txt>
          <Icon name="chevron-down" size={16} color={colors.muted} />
        </Press>
        {place ? <IconButton icon="x" iconSize={18} size={40} label="Any place" onPress={() => onPlace("")} /> : null}
      </View>
      <Sheet open={choosing} onClose={() => setChoosing(false)} title="Where do you need them?" scroll={false}>
        <SearchBox value={typed} onChange={setTyped} label="Search towns" placeholder="Search, or type your own" style={styles.search} />
        <FlatList
          data={towns}
          keyExtractor={(town) => town}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.towns}
          renderItem={({ item }) => (
            <Press sink={0.99} onPress={() => choose(item)} accessibilityLabel={item} accessibilityState={{ selected: item === place }} style={styles.town}>
              <Txt weight={item === place ? "semibold" : "regular"} style={styles.words}>
                {item}
              </Txt>
              {item === place ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
            </Press>
          )}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  place: { flexDirection: "row", alignItems: "center" },
  where: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 7, minHeight: 48, paddingHorizontal: 6 },
  shrink: { flexShrink: 1 },
  words: { flex: 1 },
  search: { marginHorizontal: 24, marginTop: 16 },
  towns: { paddingVertical: 8, paddingBottom: 32 },
  town: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 24 },
});
