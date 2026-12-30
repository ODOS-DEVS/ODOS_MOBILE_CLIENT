import { useOptionalTabBarContentInset } from "@/components/navigation/TabBarMetricsContext";
import SearchField from "@/components/search/SearchField";
import { SearchResults } from "@/components/search/SearchResults";
import { SearchStart, SearchSuggestions } from "@/components/search/SearchSuggestions";
import { IconButton } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { searchHistory } from "@/hooks/deviceLists";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { filtersFromRoute, type ProductFilters } from "@/utils/productFilters";
import { normaliseQuery } from "@/utils/savedSearch";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Type or say it for suggestions; send the words for results. The box keeps them both ways. */
export default function SearchScreen({ asTab = false }: { asTab?: boolean }) {
  const params = useLocalSearchParams<Record<string, string>>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const bottom = useOptionalTabBarContentInset();
  const speech = useSpeechInput();
  // Links from the website say `q`; older ones in this app say `query`.
  const asked = asTab ? "" : normaliseQuery(params.q ?? params.query);
  const [typed, setTyped] = useState(asked);
  const [query, setQuery] = useState(asked);
  const [filters, setFilters] = useState<ProductFilters>(() => (asTab ? {} : filtersFromRoute(params)));

  const search = (words: string) => {
    const next = normaliseQuery(words);
    if (!next) return;
    Keyboard.dismiss();
    searchHistory.add(next);
    setTyped(next);
    if (next !== query) {
      setQuery(next);
      setFilters({});
    }
  };

  const listen = () => {
    if (speech.isListening) speech.stopListening();
    else void speech.startListening(search);
  };

  const showingResults = Boolean(query) && normaliseQuery(typed) === query;

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.bar, { paddingRight: pad, paddingLeft: asTab ? pad : 8 }]}>
        {asTab ? null : <IconButton icon="arrow-left" label="Back" onPress={() => goBackOr(router, { fallback: "/(root)/(tabs)" })} />}
        <View style={styles.box}>
          <SearchField
            embedded
            value={typed}
            onChangeText={setTyped}
            onSubmit={() => search(typed)}
            autoFocus={!asTab && !asked}
            placeholder={speech.isListening ? "Listening…" : "What are you looking for?"}
          />
        </View>
        {speech.isSupported && !typed ? (
          <IconButton
            icon={speech.isListening ? "stop" : "mic"}
            variant={speech.isListening ? "accent" : "soft"}
            size={46}
            style={styles.mic}
            label={speech.isListening ? "Stop listening" : "Search by voice"}
            onPress={listen}
          />
        ) : null}
      </View>
      {showingResults ? (
        <SearchResults key={query} query={query} filters={filters} onFilters={setFilters} onSearch={search} />
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottom + 48 }}
        >
          {typed.trim() ? <SearchSuggestions typed={typed} inset={pad} onSearch={search} /> : <SearchStart inset={pad} onSearch={search} />}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 4, paddingBottom: 8 },
  mic: { borderRadius: 12 },
  box: { flex: 1 },
});
