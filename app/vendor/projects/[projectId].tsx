import { EmptyState, ErrorState } from "@/components/ui";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { ProjectForm } from "@/components/vendor/services/ProjectForm";
import { useProjects } from "@/components/vendor/services/useProjects";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";

export default function EditProjectScreen() {
  const { projectId = "" } = useLocalSearchParams<{ projectId: string }>();
  const { data, error, refresh, isRefreshing } = useProjects();
  const project = data?.find((row) => row.id === projectId);
  if (project) return <ProjectForm key={project.id} project={project} />;
  return (
    <SellerScreen title="Past work" requires="services">
      {data ? (
        <EmptyState icon="images" title="This project isn’t here" message="It may have been deleted." action={{ label: "See your past work", onPress: () => router.replace("/vendor/projects" as never) }} />
      ) : error ? (
        <ErrorState error={error} retrying={isRefreshing} onRetry={() => void refresh()} />
      ) : (
        <SellerSkeleton rows={5} />
      )}
    </SellerScreen>
  );
}
