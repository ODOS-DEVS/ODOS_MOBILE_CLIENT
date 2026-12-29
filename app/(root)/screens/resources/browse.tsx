import { FAQ_ITEMS, matchFaq } from "@/constants/faqContent";
import { Disclosure } from "@/components/help/Disclosure";
import { GuideRow } from "@/components/help/guides/GuideRow";
import { ResourceRow, ResourceRowsLoading } from "@/components/help/resources/ResourceRow";
import SearchField from "@/components/search/SearchField";
import { Chip, ChipRow, EmptyState, ErrorState, ScreenHeader, SectionHeader, Txt } from "@/components/ui";
import { filterGuides, RESOURCE_GUIDES } from "@/constants/resourceGuides";
import { useTheme } from "@/context/ThemeContext";
import { useResourceLibrary, useResourceSearch } from "@/hooks/useResources";
import { useResponsive } from "@/styles/responsive";
import { RESOURCE_KINDS, type ResourceListParams, type ResourceSort } from "@/types/resources";
import { useGuideProgress } from "@/utils/guideProgress";
import { goBackOr } from "@/utils/navigation";
import { AUDIENCE_LABEL, defaultSort, KIND_COPY, readSearchParams, SORT_LABEL } from "@/utils/resources/format";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SORTS: ResourceSort[] = ["recommended", "newest", "popular"];

/** Search and filter everything there is to read: published guides, the ones on the phone and the common questions. */
export default function BrowseResourcesScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const link = useLocalSearchParams<Record<string, string>>();
  const [params, setParams] = useState<ResourceListParams>(() => readSearchParams(link));
  const [text, setText] = useState(params.q ?? "");
  const library = useResourceLibrary();
  const results = useResourceSearch(params);
  const { isRead } = useGuideProgress();
  const change = (next: Partial<ResourceListParams>) => setParams((now) => ({ ...now, ...next }));

  useEffect(() => {
    const timer = setTimeout(() => {
      const q = text.trim().slice(0, 120) || undefined;
      setParams((now) => (now.q === q ? now : { ...now, q, sort: undefined }));
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const query = params.q ?? "";
  const narrowed = Boolean(params.category || params.kind || params.tag || params.audience);
  const guides = useMemo(() => (query && !narrowed ? filterGuides(RESOURCE_GUIDES, "All", query).slice(0, 5) : []), [narrowed, query]);
  const answers = useMemo(() => (query && !narrowed ? FAQ_ITEMS.filter((item) => matchFaq(item, query)).slice(0, 4) : []), [narrowed, query]);

  const topic = library.data?.home.categories.find((category) => category.slug === params.category);
  const kinds = library.data?.home.kinds.map((entry) => entry.kind) ?? RESOURCE_KINDS;
  const items = results.data?.items ?? [];
  const found = items.length + guides.length + answers.length;
  const sort = params.sort ?? defaultSort(params);

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={topic?.title ?? "Search resources"}
        onBack={() => goBackOr(router, { fallback: "/(root)/screens/profileScreens/helpAndSupport/Resources" as Href })}
      />
      <View style={[styles.search, { paddingHorizontal: horizontalPadding }]}>
        <SearchField embedded placeholder="Search guides and answers" value={text} onChangeText={setText} autoFocus={Boolean(link.focus)} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <ChipRow inset={horizontalPadding} style={styles.filters}>
          {topic ? <Chip label={topic.title} selected onRemove={() => change({ category: undefined })} /> : null}
          {params.audience ? <Chip label={AUDIENCE_LABEL[params.audience]} selected onRemove={() => change({ audience: undefined })} /> : null}
          {params.tag ? <Chip label={params.tag} selected onRemove={() => change({ tag: undefined })} /> : null}
          <Chip label="All formats" selected={!params.kind} onPress={() => change({ kind: undefined })} />
          {kinds.map((kind) => (
            <Chip key={kind} label={KIND_COPY[kind].plural} selected={params.kind === kind} onPress={() => change({ kind })} />
          ))}
        </ChipRow>
        <View style={[styles.sections, { paddingHorizontal: horizontalPadding }]}>
          {query ? null : (
            <View style={styles.sorts}>
              {SORTS.map((option) => (
                <Chip key={option} label={SORT_LABEL[option]} selected={sort === option} onPress={() => change({ sort: option })} />
              ))}
            </View>
          )}
          {items.length ? (
            <View>
              <Txt variant="small" color="muted" tabular accessibilityLiveRegion="polite">
                {results.data?.total} {results.data?.total === 1 ? "resource" : "resources"}
              </Txt>
              {items.map((resource, index) => (
                <ResourceRow key={resource.id} resource={resource} showSummary divider={index < items.length - 1} />
              ))}
            </View>
          ) : results.isLoading ? (
            <ResourceRowsLoading />
          ) : results.error ? (
            <ErrorState compact error={results.error} onRetry={() => void results.reload()} />
          ) : null}

          {guides.length ? (
            <View>
              <SectionHeader title="Step by step in the app" style={styles.header} />
              {guides.map((guide, index) => (
                <GuideRow key={guide.slug} guide={guide} isRead={isRead(guide.slug)} divider={index < guides.length - 1} />
              ))}
            </View>
          ) : null}
          {answers.length ? (
            <View>
              <SectionHeader title="Common questions" style={styles.header} />
              {answers.map((item) => (
                <Disclosure key={item.id} title={item.question}>
                  {item.answer.map((line) => (
                    <Txt key={line} color="muted">
                      {line}
                    </Txt>
                  ))}
                </Disclosure>
              ))}
            </View>
          ) : null}

          {!found && !results.isLoading && !results.error ? (
            <EmptyState
              icon="search"
              title={query ? `Nothing found for "${query}"` : "Nothing here yet"}
              message={narrowed ? "Try taking a filter off." : "Try different words, or ask the ODOS team."}
              action={{
                label: "Clear search",
                variant: "outline",
                onPress: () => {
                  setText("");
                  setParams({});
                },
              }}
              secondary={{ label: "Help centre", onPress: () => router.push("/(root)/screens/profileScreens/helpAndSupport/GetHelp" as Href) }}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  search: { paddingTop: 4, paddingBottom: 12 },
  filters: { flexShrink: 0, marginBottom: 14 },
  sections: { gap: 28 },
  sorts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  header: { marginBottom: 2 },
});
