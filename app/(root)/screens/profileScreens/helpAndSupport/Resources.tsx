import { GuideRow, openGuide } from "@/components/help/guides/GuideRow";
import { topicIcon } from "@/components/help/resources/look";
import { ResourceRow, ResourceRowsLoading } from "@/components/help/resources/ResourceRow";
import { SuggestionForm } from "@/components/help/resources/SuggestionForm";
import SearchField from "@/components/search/SearchField";
import { Button, Chip, ChipRow, EmptyState, ListRow, Notice, RowGroup, ScreenHeader, SectionHeader, ShowMoreButton, Txt } from "@/components/ui";
import { RESOURCE_GUIDES, STARTER_GUIDES } from "@/constants/resourceGuides";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useGuideVideos } from "@/hooks/useGuideVideos";
import { useResourceLibrary, type Library } from "@/hooks/useResources";
import { useResponsive } from "@/styles/responsive";
import type { ResourceKind } from "@/types/resources";
import { useGuideProgress } from "@/utils/guideProgress";
import { goBackOr } from "@/utils/navigation";
import { INTERESTS, KIND_COPY, matchesInterest, publishedLabel, type InterestKey } from "@/utils/resources/format";
import { buildTopicIndex, pickStartHere, pickWhatsNew } from "@/utils/resources/hub";
import { router, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Rows of the full list before "Show more". */
const FIRST = 8;

const browse = (query: string) => router.push(`/(root)/screens/resources/browse?${query}` as Href);

export default function ResourcesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { data, error, isLoading, reload } = useResourceLibrary();
  const [interest, setInterest] = useState<InterestKey>("all");
  const [pulled, setPulled] = useState(false);
  const published = Boolean(data?.items.length);

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Resources" onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={
          <RefreshControl
            refreshing={pulled}
            tintColor={colors.muted}
            onRefresh={() => {
              setPulled(true);
              void reload().finally(() => setPulled(false));
            }}
          />
        }
      >
        <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
          <Txt color="muted">Guides, tips and answers for shopping, selling and offering services on ODOS.</Txt>
          <SearchField embedded placeholder="Search guides and answers" onPress={() => browse("focus=1")} />
        </View>
        {published ? (
          <ChipRow inset={horizontalPadding} style={styles.interests}>
            {INTERESTS.map((entry) => (
              <Chip key={entry.key} label={entry.label} selected={interest === entry.key} onPress={() => setInterest(entry.key)} />
            ))}
          </ChipRow>
        ) : null}

        <View style={[styles.sections, { paddingHorizontal: horizontalPadding }]}>
          {user ? (
            <RowGroup>
              <ListRow icon="bookmark" title="Saved and history" onPress={() => router.push("/(root)/screens/resources/saved" as Href)} />
            </RowGroup>
          ) : null}
          {error && !isLoading ? (
            <Notice
              tone="warning"
              message={data ? "We couldn't refresh, so this may be out of date." : "We couldn't load the latest guides. The ones that come with the app are below."}
              action={<Button size="sm" variant="outline" label="Try again" onPress={() => void reload()} style={styles.start} />}
            />
          ) : null}
          {data && published ? (
            <Published key={interest} library={data} interest={interest} />
          ) : isLoading ? (
            <ResourceRowsLoading rows={4} />
          ) : null}
          <OnThisPhone lead={!published && !isLoading} />
          <SuggestionForm />
        </View>
      </ScrollView>
    </View>
  );
}

/** What the ODOS team has published, for one kind of reader. */
function Published({ library, interest }: { library: Library; interest: InterestKey }) {
  const { home, items } = library;
  const [kind, setKind] = useState<ResourceKind | null>(null);
  const [showAll, setShowAll] = useState(false);

  const start = useMemo(() => pickStartHere(home.sections, interest), [home, interest]);
  const topics = useMemo(() => buildTopicIndex(home.categories, items, interest), [home, items, interest]);
  const news = useMemo(
    () =>
      pickWhatsNew(
        items,
        home.sections,
        interest,
        start.map((resource) => resource.id),
        3,
      ),
    [home, interest, items, start],
  );
  const all = useMemo(() => items.filter((resource) => matchesInterest(resource, interest)), [items, interest]);
  const kinds = useMemo(() => home.kinds.filter((entry) => all.some((resource) => resource.kind === entry.kind)), [all, home.kinds]);
  const chosen = kind ? all.filter((resource) => resource.kind === kind) : all;
  const shown = showAll ? chosen : chosen.slice(0, FIRST);
  const audience = interest === "all" ? "" : `&audience=${interest}`;

  if (!all.length) {
    return <EmptyState compact icon="book-open" title="Nothing here yet" message="There are no guides for this group yet. Try Everything." />;
  }

  return (
    <>
      {start.length ? (
        <View>
          <SectionHeader title="Start here" description="The guides most people read first." style={styles.header} />
          {start.map((resource, index) => (
            <ResourceRow key={resource.id} resource={resource} showSummary divider={index < start.length - 1} />
          ))}
        </View>
      ) : null}

      {topics.length ? (
        <View>
          <SectionHeader title="Browse by topic" />
          <RowGroup>
            {topics.map(({ category, total }, index) => (
              <ListRow
                key={category.id}
                icon={topicIcon(category.icon)}
                title={category.title}
                description={category.description ?? undefined}
                value={String(total)}
                divider={index < topics.length - 1}
                accessibilityLabel={`${category.title}, ${total} ${total === 1 ? "resource" : "resources"}`}
                onPress={() => browse(`category=${encodeURIComponent(category.slug)}${audience}`)}
              />
            ))}
          </RowGroup>
        </View>
      ) : null}

      {news.length ? (
        <View>
          <SectionHeader title="What's new" onAction={() => browse(`sort=newest${audience}`)} style={styles.header} />
          {news.map((resource, index) => (
            <ResourceRow
              key={resource.id}
              resource={resource}
              date={publishedLabel(resource.publishedAt ?? resource.updatedAt)}
              divider={index < news.length - 1}
            />
          ))}
        </View>
      ) : null}

      <View>
        <SectionHeader title="All resources" style={styles.header} />
        {kinds.length > 1 ? (
          <View style={styles.kinds}>
            <Chip label="All formats" selected={!kind} onPress={() => setKind(null)} />
            {kinds.map((entry) => (
              <Chip key={entry.kind} label={KIND_COPY[entry.kind].plural} selected={kind === entry.kind} onPress={() => setKind(entry.kind)} />
            ))}
          </View>
        ) : null}
        {shown.map((resource, index) => (
          <ResourceRow key={resource.id} resource={resource} divider={index < shown.length - 1} />
        ))}
        {shown.length < chosen.length ? <ShowMoreButton remainingCount={chosen.length - shown.length} onPress={() => setShowAll(true)} /> : null}
      </View>
    </>
  );
}

/** The walkthroughs that come with the app. They open without a connection. */
function OnThisPhone({ lead }: { lead: boolean }) {
  const { isRead } = useGuideProgress();
  const { slugsWithVideo } = useGuideVideos();
  const [open, setOpen] = useState(false);
  const read = RESOURCE_GUIDES.filter((guide) => isRead(guide.slug)).length;
  const next = STARTER_GUIDES.find((guide) => !isRead(guide.slug)) ?? RESOURCE_GUIDES.find((guide) => !isRead(guide.slug));
  const ordered = [...STARTER_GUIDES, ...RESOURCE_GUIDES.filter((guide) => !STARTER_GUIDES.includes(guide))];
  const shown = open || lead ? ordered : STARTER_GUIDES;
  return (
    <View>
      <SectionHeader
        title="Step by step in the app"
        description={`Each step has a button that opens the right screen. ${read ? `You've read ${read} of ${RESOURCE_GUIDES.length}.` : "They work offline too."}`}
        style={styles.header}
      />
      {read > 0 && next ? (
        <Button variant="outline" size="sm" label={`Continue with ${next.title}`} onPress={() => openGuide(next.slug)} style={styles.next} />
      ) : null}
      {shown.map((guide, index) => (
        <GuideRow key={guide.slug} guide={guide} isRead={isRead(guide.slug)} hasVideo={slugsWithVideo.has(guide.slug)} divider={index < shown.length - 1} />
      ))}
      {shown.length < ordered.length ? <ShowMoreButton remainingCount={ordered.length - shown.length} onPress={() => setOpen(true)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { gap: 16, paddingTop: 4 },
  interests: { marginTop: 14 },
  sections: { gap: 36, paddingTop: 22 },
  header: { marginBottom: 4 },
  kinds: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 10 },
  start: { alignSelf: "flex-start" },
  next: { alignSelf: "flex-start", marginTop: 10 },
});
