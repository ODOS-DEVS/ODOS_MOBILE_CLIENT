import { Button, Card, EmptyState, ErrorState, Icon, Media, Press, ScreenHeader, SectionHeader, Skeleton, Txt, useReducedMotion, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useResource, useResourceViewer } from "@/hooks/useResources";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import type { ResourceDetail } from "@/types/resources";
import { WEBSITE_URL } from "@/constants/contact";
import { openSignInFromApp } from "@/utils/authNavigation";
import { tableOfContents } from "@/utils/resources/body";
import { resolveCta } from "@/utils/resources/cta";
import { audienceChips, KIND_COPY, publishedLabel, resourceHref, timeLabel, viewsLabel } from "@/utils/resources/format";
import { router, type Href } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { RefreshControl, ScrollView, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { resourceImage } from "./look";
import { CtaPanel, FeedbackPanel } from "./ResourceActions";
import { ResourceBody } from "./ResourceBody";
import { ResourcePlayer } from "./ResourcePlayer";
import { ResourceRow } from "./ResourceRow";
import { SuggestionForm } from "./SuggestionForm";

const HUB = "/(root)/screens/profileScreens/helpAndSupport/Resources" as Href;

/** A guide, video or answer the ODOS team published. */
export function ResourcePage({ slug, onBack }: { slug: string; onBack: () => void }) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const resource = useResource(slug);
  const all = { label: "All resources", onPress: () => router.replace(HUB) };

  let body: React.ReactNode;
  if (resource.data) {
    body = <Article key={resource.data.id} resource={resource.data} controls={resource} />;
  } else if (resource.isForMembers) {
    body = (
      <EmptyState
        icon="lock"
        title="This one is for ODOS members"
        message={
          resource.signedIn
            ? "It's written for a different kind of account."
            : "Log in to read it."
        }
        action={resource.signedIn ? { ...all, variant: "outline" } : { label: "Log in", onPress: () => openSignInFromApp(router) }}
        secondary={resource.signedIn ? undefined : all}
      />
    );
  } else if (resource.isMissing) {
    body = <EmptyState icon="book-open" title="This resource isn't available" message="It may have been moved or taken down." action={all} />;
  } else if (resource.error && !resource.isLoading) {
    body = <ErrorState error={resource.error} onRetry={() => void resource.reload()} />;
  } else {
    body = (
      <View style={[styles.loading, { paddingHorizontal: horizontalPadding }]} accessible accessibilityLabel="Loading">
        <Skeleton width="30%" height={16} />
        <Skeleton width="90%" height={34} />
        <Skeleton height={60} />
        <Skeleton height={220} />
      </View>
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title={resource.data ? KIND_COPY[resource.data.kind].label : "Resources"} onBack={onBack} />
      {body}
    </View>
  );
}

function Fact({ icon, label }: { icon: IconName; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={15} color={colors.muted} />
      <Txt variant="small" color="muted">
        {label}
      </Txt>
    </View>
  );
}

function Article({ resource, controls }: { resource: ResourceDetail; controls: ReturnType<typeof useResource> }) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { requireAuth } = useRequireAuth();
  const { showErrorToast } = useToast();
  const viewer = useResourceViewer();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const bodyTop = useRef(0);
  const [places] = useState(() => new Map<number, number>());
  const [pulled, setPulled] = useState(false);

  const isVideo = resource.kind === "video";
  const isSpotlight = resource.kind === "spotlight";
  const isNews = resource.kind === "update" || resource.kind === "story";
  const cta = resolveCta(resource.cta, viewer, resourceHref(resource.slug));
  const toc = useMemo(() => tableOfContents(resource.body), [resource.body]);
  const cover = isVideo ? null : resourceImage({ coverImageUrl: resource.coverImageUrl, video: null });
  const time = timeLabel(resource);
  const date = publishedLabel(isNews ? resource.publishedAt : (resource.updatedAt ?? resource.publishedAt));
  const views = viewsLabel(resource.stats.views);
  const audiences = audienceChips(resource.audiences);

  const save = () => {
    if (requireAuth({ title: "Sign in to save resources", message: "Saved videos and guides follow you to any device." })) void controls.toggleSaved();
  };
  const share = () => {
    const url = `${WEBSITE_URL}${resourceHref(resource.slug)}`;
    Share.share({ title: resource.title, message: `${resource.title}\n${url}` }).catch(() => showErrorToast("Couldn't share it. Try again."));
  };

  return (
    <ScrollView
      ref={scroller}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 32 }]}
      refreshControl={
        <RefreshControl
          refreshing={pulled}
          tintColor={colors.muted}
          onRefresh={() => {
            setPulled(true);
            void controls.reload().finally(() => setPulled(false));
          }}
        />
      }
    >
      {isVideo ? <ResourcePlayer resource={resource} onWatched={controls.recordPlay} /> : null}

      <View style={styles.head}>
        <Txt variant="title">{resource.title}</Txt>
        {resource.summary ? <Txt color="muted">{resource.summary}</Txt> : null}
        <View style={styles.facts}>
          {resource.category ? <Fact icon="folder" label={resource.category.title} /> : null}
          {time ? <Fact icon="clock" label={time} /> : null}
          {date ? <Fact icon="calendar" label={`${isNews ? "Published" : "Updated"} ${date}`} /> : null}
          {views ? <Fact icon="eye" label={views} /> : null}
          {audiences.map((audience) => (
            <Fact key={audience} icon="users" label={`For ${audience.toLowerCase()}`} />
          ))}
        </View>
        <View style={styles.buttons}>
          <Button
            variant="outline"
            size="sm"
            icon={controls.isSaved ? "check" : "bookmark"}
            label={controls.isSaved ? "Saved" : "Save"}
            disabled={controls.isSending}
            onPress={save}
          />
          <Button variant="outline" size="sm" icon="share-2" label="Share" onPress={share} />
        </View>
      </View>

      {cover ? <Media source={cover} name={resource.title} style={styles.cover} /> : null}

      {toc.length >= 2 ? (
        <Card style={styles.toc}>
          <Txt variant="subheading">On this page</Txt>
          {toc.map((entry) => (
            <Press
              key={entry.id}
              sink={0.99}
              accessibilityRole="link"
              onPress={() => scroller.current?.scrollTo({ y: bodyTop.current + (places.get(entry.block) ?? 0) - 12, animated: !reduced })}
              style={styles.tocRow}
            >
              <Txt variant="label" weight="regular" color="muted">
                {entry.text}
              </Txt>
            </Press>
          ))}
        </Card>
      ) : null}

      {/* A spotlight is about one place in ODOS, so the way there comes first. */}
      {isSpotlight && cta ? <CtaPanel cta={cta} heading="Where to find it" /> : null}

      <View
        onLayout={(event) => {
          bodyTop.current = event.nativeEvent.layout.y;
        }}
      >
        <ResourceBody blocks={resource.body} onPlace={(block, y) => places.set(block, y)} />
      </View>

      {!isSpotlight && cta ? <CtaPanel cta={cta} /> : null}
      <FeedbackPanel answer={controls.feedback} busy={controls.isSending} onAnswer={(helpful) => void controls.answer(helpful)} />

      {resource.related.length ? (
        <View>
          <SectionHeader title="Related" style={styles.related} />
          {resource.related.map((entry, index) => (
            <ResourceRow key={entry.id} resource={entry} divider={index < resource.related.length - 1} />
          ))}
        </View>
      ) : null}

      <SuggestionForm
        heading="Still have a question?"
        description="If this didn't cover it, tell us what you'd like explained and we'll consider it for a future guide."
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  loading: { gap: 14, paddingTop: 16 },
  content: { gap: 24, paddingTop: 12 },
  head: { gap: 12 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
  buttons: { flexDirection: "row", gap: 10, paddingTop: 2 },
  cover: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg },
  toc: { gap: 2 },
  tocRow: { minHeight: 40, justifyContent: "center" },
  related: { marginBottom: 2 },
});
