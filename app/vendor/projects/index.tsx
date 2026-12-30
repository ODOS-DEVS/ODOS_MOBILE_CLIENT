import { Badge, EmptyState, ErrorState, IconButton, Media, Press, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { MOST_PROJECTS, useProjects } from "@/components/vendor/services/useProjects";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ProviderProject } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const add = () => router.push("/vendor/projects/new" as never);

/** Finished jobs, shown on a provider's listings before anyone books. */
export default function VendorProjectsScreen() {
  const { data, error, refresh, isRefreshing } = useProjects();
  return (
    <SellerScreen title="Past work" requires="services" actions={data?.length && data.length < MOST_PROJECTS ? <IconButton icon="plus" variant="accent" label="Add a project" onPress={add} /> : null}>
      {!data ? (
        error ? <ErrorState error={error} title="We couldn’t load your past work" retrying={isRefreshing} onRetry={() => void refresh()} /> : <SellerSkeleton rows={3} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={isRefreshing} gap={22}>
          {data.length ? (
            <>
              <Txt variant="label" weight="regular" color="muted">Finished jobs with their photos. They appear in the gallery on your service pages, so customers can see what you do before they book.</Txt>
              {data.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
              {data.length >= MOST_PROJECTS ? (
                <Txt variant="small" color="muted">
                  {`That’s all ${MOST_PROJECTS}. Remove one to add another.`}
                </Txt>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon="images"
              title="Show the work you’re proud of"
              message="Customers trust what they can see. Add a few finished jobs, with before and after photos if you have them."
              action={{ label: "Add a project", onPress: add }}
            />
          )}
        </SellerScroll>
      )}
    </SellerScreen>
  );
}

function ProjectCard({ project }: { project: ProviderProject }) {
  const { colors } = useTheme();
  const photos = project.images.length;
  const before = project.images.find((image) => image.kind === "before");
  const after = project.images.find((image) => image.kind === "after");
  const where = [project.location, project.completedOn ? fromDay(project.completedOn).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : null].filter(Boolean).join(", ");
  return (
    <Press
      sink={0.99}
      onPress={() => router.push(`/vendor/projects/${project.id}` as never)}
      accessibilityLabel={[project.title, where, `${photos} ${photos === 1 ? "photo" : "photos"}`, project.isPublished ? null : "Hidden"].filter(Boolean).join(", ")}
      accessibilityHint="Opens it to change"
      style={styles.card}
    >
      {before && after ? (
        <View style={styles.pair}>
          <Media source={before.url} name={project.title} alt="Before" style={[styles.half, { borderRadius: radius.lg }]} />
          <Media source={after.url} name={project.title} alt="After" style={[styles.half, { borderRadius: radius.lg }]} />
        </View>
      ) : (
        <Media source={project.coverUrl ?? project.images[0]?.url} name={project.title} style={[styles.cover, { borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }]} />
      )}
      <Txt variant="subheading">{project.title}</Txt>
      {where ? (
        <Txt variant="small" color="muted">
          {where}
        </Txt>
      ) : null}
      <View style={styles.badges}>
        {project.isPublished ? null : <Badge icon="eye-off" label="Hidden" />}
        {photos ? (
          <Txt variant="small" color="muted">{`${photos} ${photos === 1 ? "photo" : "photos"}`}</Txt>
        ) : (
          <Badge icon="camera" label="Add photos" tone="accent" />
        )}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { gap: 3 },
  pair: { flexDirection: "row", gap: 6, marginBottom: 8 },
  half: { flex: 1, aspectRatio: 1 },
  cover: { width: "100%", aspectRatio: 16 / 9, marginBottom: 8 },
  badges: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
});
