import GuideVideoCard from "@/components/help/GuideVideoCard";
import { Button, Notice, ScreenHeader, SectionHeader, Txt, type IconName } from "@/components/ui";
import { GUIDES_BY_SLUG, type Guide, type GuideAction, type GuideNote } from "@/constants/resourceGuides";
import { useTheme } from "@/context/ThemeContext";
import { selectOverviewVideos, selectStepVideos, useGuideVideos } from "@/hooks/useGuideVideos";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { useGuideProgress } from "@/utils/guideProgress";
import { router, type Href } from "expo-router";
import React, { useRef } from "react";
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Steps } from "../resources/ResourceBody";
import { GuideRow } from "./GuideRow";

const TONE: Record<GuideNote["tone"], "info" | "warning"> = { tip: "info", info: "info", warning: "warning" };

/** This close to the end counts as having read it. */
const NEARLY_THERE = 48;

/** A walkthrough that ships with the app, so it opens without a connection. Each step can open the screen it is about. */
export function GuidePage({ guide, onBack }: { guide: Guide; onBack: () => void }) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { requireAuth } = useRequireAuth();
  const { isRead, setRead } = useGuideProgress();
  const { getGuideVideos } = useGuideVideos();
  const viewport = useRef(0);
  const marked = useRef(false);
  const videos = getGuideVideos(guide.slug);
  const read = isRead(guide.slug);
  const related = guide.related.map((slug) => GUIDES_BY_SLUG[slug]).filter(Boolean);

  const markRead = () => {
    if (marked.current) return;
    marked.current = true;
    setRead(guide.slug, true);
  };

  const open = (action: GuideAction) => {
    if (action.requiresAuth && !requireAuth({ title: "Log in to continue", message: "This part of ODOS needs your account." })) return;
    router.push(action.href as Href);
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Guide" onBack={onBack} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 32 }]}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_width, height) => {
          // One that fits on the screen never scrolls.
          if (viewport.current && height <= viewport.current + NEARLY_THERE) markRead();
        }}
        scrollEventThrottle={100}
        onScroll={({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
          if (nativeEvent.contentOffset.y + nativeEvent.layoutMeasurement.height >= nativeEvent.contentSize.height - NEARLY_THERE) markRead();
        }}
      >
        <View style={styles.head}>
          <Txt variant="title">{guide.title}</Txt>
          <Txt color="muted">{guide.intro}</Txt>
          <Txt variant="small" color="muted">
            {guide.minutes} min read
          </Txt>
        </View>

        {selectOverviewVideos(videos).map((video) => (
          <GuideVideoCard key={video.id} video={video} />
        ))}

        <Steps>
          {guide.steps.map((step, index) => (
            <View key={step.title} style={styles.step}>
              <Txt variant="subheading">{step.title}</Txt>
              {step.body.map((line) => (
                <Txt key={line}>{line}</Txt>
              ))}
              {step.note ? <Notice tone={TONE[step.note.tone]} title={step.note.title} message={step.note.body} /> : null}
              {selectStepVideos(videos, index).map((video) => (
                <GuideVideoCard key={video.id} video={video} />
              ))}
              {step.action ? (
                <Button variant="outline" size="sm" label={step.action.label} onPress={() => step.action && open(step.action)} style={styles.start} />
              ) : null}
            </View>
          ))}
        </Steps>

        {guide.notes?.map((note) => <Notice key={note.title} tone={TONE[note.tone]} title={note.title} message={note.body} />)}

        <Button
          variant="outline"
          icon={read ? ("circle-check" as IconName) : undefined}
          label={read ? "Mark as unread" : "Mark as read"}
          onPress={() => {
            marked.current = true;
            setRead(guide.slug, !read);
          }}
          style={styles.start}
        />

        {related.length ? (
          <View>
            <SectionHeader title="Related" style={styles.related} />
            {related.map((entry, index) => (
              <GuideRow key={entry.slug} guide={entry} isRead={isRead(entry.slug)} divider={index < related.length - 1} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { gap: 24, paddingTop: 12 },
  head: { gap: 10 },
  step: { gap: 10 },
  start: { alignSelf: "flex-start" },
  related: { marginBottom: 2 },
});
