import { BeforeAfter } from "@/components/services/BeforeAfter";
import { Badge, Button, Chip, ChipRow, Icon, IconButton, Media, Press, SectionHeader, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ProviderProject } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import type { GalleryItem } from "@/utils/workGallery";
import React, { useMemo, useState } from "react";
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FIRST = 6;
const month = (day: string) => fromDay(day).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

/** Past work. The job with a before and after leads, and every other opens on its whole story. */
export function WorkGallery({ items, providerName, inset, seen }: { items: GalleryItem[]; providerName: string; inset: number; seen: boolean }) {
  const [tag, setTag] = useState<string | null>(null);
  const [count, setCount] = useState(FIRST);
  const [open, setOpen] = useState<GalleryItem | null>(null);
  const tags = useMemo(() => [...new Set(items.flatMap((item) => item.project?.tags ?? []))].slice(0, 8), [items]);
  const lead = useMemo(() => items.find((item) => item.project && item.frames[0]?.type === "compare") ?? null, [items]);
  if (!items.length) return null;

  const jobs = items.filter((item) => item.project).length;
  const rest = tag ? items.filter((item) => item.project?.tags.includes(tag)) : items.filter((item) => item.id !== lead?.id);
  const shown = rest.slice(0, count);
  const first = !tag && lead?.frames[0]?.type === "compare" ? lead.frames[0] : null;
  const at = open ? rest.findIndex((item) => item.id === open.id) : -1;
  const next = at >= 0 ? (rest[at + 1] ?? null) : null;

  return (
    <View style={styles.wrap}>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader
          title="Their work"
          description={jobs ? `${jobs} finished ${jobs === 1 ? "job" : "jobs"} by ${providerName}. Open one to see the whole story.` : `Photos from ${providerName}.`}
          style={styles.head}
        />
      </View>
      {tags.length > 1 ? (
        <ChipRow inset={inset}>
          {[null, ...tags].map((value) => (
            <Chip
              key={value ?? "all"}
              label={value ?? "All work"}
              selected={tag === value}
              onPress={() => {
                setTag(value);
                setCount(FIRST);
              }}
            />
          ))}
        </ChipRow>
      ) : null}
      {first && lead?.project ? (
        <View style={[styles.lead, { paddingHorizontal: inset }]}>
          <BeforeAfter before={first.before} after={first.after} name={lead.title} intro={seen} />
          <Txt weight="semibold">{lead.title}</Txt>
          {lead.project.summary ? (
            <Txt variant="label" weight="regular" color="muted">
              {lead.project.summary}
            </Txt>
          ) : null}
          <Facts project={lead.project} />
          <Button label="See the whole job" variant="outline" onPress={() => setOpen(lead)} style={styles.see} />
        </View>
      ) : null}
      {shown.length ? (
        <View style={[styles.grid, { paddingHorizontal: inset }]}>
          {shown.map((item, index) => {
            // A lone last picture takes the whole row.
            const wide = shown.length % 2 === 1 && index === 0;
            const meta = [item.project?.location, item.project?.completedOn ? month(item.project.completedOn) : null].filter(Boolean).join(", ");
            return (
              <Press key={item.id} sink={0.985} onPress={() => setOpen(item)} accessibilityLabel={`Open ${item.title}`} style={wide ? styles.wide : styles.half}>
                <Media source={item.coverUrl} name={item.title} style={[styles.photo, { aspectRatio: wide ? 16 / 10 : 1 }]}>
                  {item.frames.some((frame) => frame.type === "compare") ? (
                    <View style={styles.badge}>
                      <Badge label="Before and after" />
                    </View>
                  ) : null}
                </Media>
                {item.project ? (
                  <View style={styles.words}>
                    <Txt variant="label" numberOfLines={2}>
                      {item.title}
                    </Txt>
                    {meta ? (
                      <Txt variant="small" color="muted" numberOfLines={1}>
                        {meta}
                      </Txt>
                    ) : null}
                  </View>
                ) : null}
              </Press>
            );
          })}
        </View>
      ) : null}
      {rest.length > shown.length ? (
        <View style={{ paddingHorizontal: inset }}>
          <Button label={`Show ${Math.min(FIRST, rest.length - shown.length)} more`} variant="outline" onPress={() => setCount(count + FIRST)} />
        </View>
      ) : null}
      {open ? <JobViewer key={open.id} item={open} onClose={() => setOpen(null)} onNext={next ? () => setOpen(next) : null} /> : null}
    </View>
  );
}

function Facts({ project }: { project: ProviderProject }) {
  const { colors } = useTheme();
  const facts: [IconName, string][] = [];
  if (project.location) facts.push(["map-pin", project.location]);
  if (project.durationLabel) facts.push(["clock", project.durationLabel]);
  if (project.completedOn) facts.push(["calendar", `Finished ${month(project.completedOn)}`]);
  if (!facts.length) return null;
  return (
    <View style={styles.facts}>
      {facts.map(([icon, text]) => (
        <View key={icon} style={styles.fact}>
          <Icon name={icon} size={15} color={colors.muted} />
          <Txt variant="small" color="muted">
            {text}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** The whole job: its story, then every photo one under the other. */
function JobViewer({ item, onClose, onNext }: { item: GalleryItem; onClose: () => void; onNext: (() => void) | null }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { project, frames } = item;
  const wide = Math.min(width, 720) - 32;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.viewer, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={styles.bar}>
          <Txt variant="subheading" accessibilityRole="header" numberOfLines={1} style={styles.barTitle}>
            {item.title}
          </Txt>
          <IconButton icon="x" label="Close" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={[styles.story, { paddingBottom: insets.bottom + 32 }]}>
          {project ? (
            <View style={styles.told}>
              {project.summary ? <Txt>{project.summary}</Txt> : null}
              <Facts project={project} />
              {project.description ? <Txt color="muted">{project.description}</Txt> : null}
            </View>
          ) : null}
          {frames.map((frame, index) => (
            <View key={index} style={styles.frame}>
              {frame.type === "compare" ? (
                <BeforeAfter before={frame.before} after={frame.after} name={item.title} />
              ) : (
                <Media source={frame.url} name={item.title} width={wide} alt={frame.caption ?? `${item.title}, photo ${index + 1}`} style={styles.shot} />
              )}
              {frame.caption ? (
                <Txt variant="small" color="muted">
                  {frame.caption}
                </Txt>
              ) : null}
            </View>
          ))}
          {onNext ? <Button label="Next job" variant="outline" onPress={onNext} /> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  head: { marginBottom: 0 },
  lead: { gap: 8 },
  see: { alignSelf: "flex-start", marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 },
  half: { width: "48.5%" },
  wide: { width: "100%" },
  photo: { borderRadius: radius.xl, borderCurve: "continuous" },
  badge: { position: "absolute", left: 8, bottom: 8 },
  words: { marginTop: 8 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 4 },
  fact: { flexDirection: "row", alignItems: "center", gap: 5 },
  viewer: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16, paddingRight: 8, minHeight: 56 },
  barTitle: { flex: 1 },
  story: { paddingHorizontal: 16, paddingTop: 8, gap: 20, width: "100%", maxWidth: 720, alignSelf: "center" },
  told: { gap: 12 },
  frame: { gap: 8 },
  shot: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg },
});
