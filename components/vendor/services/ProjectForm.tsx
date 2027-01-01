import { BottomBar, Button, confirm, Notice, TextField, ToggleRow } from "@/components/ui";
import { DateField } from "@/components/vendor/DateField";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { SelectField } from "@/components/vendor/SelectField";
import { ListField } from "@/components/vendor/services/ListField";
import { ProjectPhotos } from "@/components/vendor/services/ProjectPhotos";
import { useProjects } from "@/components/vendor/services/useProjects";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { listMyServices, removeProject, saveProject } from "@/services/vendorServicesService";
import type { ProviderProject } from "@/types/service";
import { fromDay, isoDay } from "@/utils/bookingDays";
import { newCreateKey } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

const ALL = "all";
const draftOf = (project?: ProviderProject) => ({
  title: project?.title ?? "",
  summary: project?.summary ?? "",
  description: project?.description ?? "",
  location: project?.location ?? "",
  completedOn: project?.completedOn ?? null,
  durationLabel: project?.durationLabel ?? "",
  tags: project?.tags ?? [],
  serviceId: project?.serviceId ?? null,
  isPublished: project?.isPublished ?? true,
});
const orNull = (value: string) => value.trim() || null;

/** One finished job. It is saved first, because photos need something to belong to. */
export function ProjectForm({ project: opened }: { project?: ProviderProject }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const { data: projects, setData: setProjects } = useProjects();
  // As it is now: a photo added here comes back in this list, not in the one the page opened with.
  const project = projects?.find((row) => row.id === opened?.id) ?? opened;
  const { data: services } = useSellerQuery("my-services", listMyServices);
  const [start, setStart] = useState(() => draftOf(project));
  const [draft, setDraft] = useState(start);
  const [saving, setSaving] = useState(false);
  const [createKey] = useState(newCreateKey);
  const [removing, setRemoving] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [leaveFor, setLeaveFor] = useState<string | null>(null);
  const change = (patch: Partial<typeof draft>) => setDraft((now) => ({ ...now, ...patch }));
  const dirty = draft !== start;
  useUnsavedGuard(dirty && !leaveFor, project ? "Your changes to this project will be lost." : "This project hasn’t been saved yet.");
  useEffect(() => {
    if (!leaveFor) return;
    if (leaveFor === "list" && router.canGoBack()) router.back();
    else router.replace((leaveFor === "list" ? "/vendor/projects" : `/vendor/projects/${leaveFor}`) as never);
  }, [leaveFor]);

  const put = (next: ProviderProject) => setProjects((rows) => (rows?.some((row) => row.id === next.id) ? rows.map((row) => (row.id === next.id ? next : row)) : [next, ...(rows ?? [])]));

  const save = async () => {
    if (draft.title.trim().length < 2) return setRefusal("Give the project a title.");
    if (!accessToken) return;
    setRefusal(null);
    setSaving(true);
    try {
      const saved = await saveProject(accessToken, project?.id ?? null, {
        title: draft.title,
        summary: orNull(draft.summary),
        description: orNull(draft.description),
        location: orNull(draft.location),
        completedOn: draft.completedOn,
        durationLabel: orNull(draft.durationLabel),
        tags: draft.tags,
        serviceId: draft.serviceId,
        isPublished: draft.isPublished,
        sortOrder: project?.sortOrder ?? projects?.length ?? 0,
      }, createKey);
      put(saved);
      if (project) {
        setStart(draft);
        showSuccessToast("Project updated.");
      } else {
        showSuccessToast("Saved. Now add the photos.");
        setLeaveFor(saved.id);
      }
    } catch (error) {
      setRefusal(problemText(error, "We couldn’t save that project. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!project || !accessToken) return;
    if (!(await confirm({ title: "Delete this project?", message: "The project and all its photos are removed from your listings. This can’t be undone.", confirmLabel: "Delete", destructive: true }))) return;
    setRemoving(true);
    try {
      await removeProject(accessToken, project.id);
      setLeaveFor("list");
      setProjects((rows) => rows?.filter((row) => row.id !== project.id));
      showSuccessToast("Project deleted.");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t delete that project. Check your connection and try again."));
      setRemoving(false);
    }
  };

  return (
    <SellerScreen
      title={project ? "Edit project" : "New project"}
      requires="services"
      footer={
        !project || dirty ? (
          <BottomBar note={refusal ? <Notice tone="danger" message={refusal} /> : undefined}>
            <SaveButton label={project ? "Save changes" : "Save and add photos"} saving={saving} onPress={() => void save()} />
          </BottomBar>
        ) : null
      }
    >
      <SellerScroll gap={36}>
        {project ? <ProjectPhotos project={project} onChange={put} /> : null}
        <SellerSection title="The job" gap={18}>
          <TextField label="Title" value={draft.title} onChangeText={(title) => change({ title })} maxLength={160} placeholder="Full rewiring of a 3-bedroom house in East Legon" containerStyle={styles.field} />
          <TextField label="Short summary" hint="Optional" value={draft.summary} onChangeText={(summary) => change({ summary: summary.replace(/\n/g, " ") })} multiline numberOfLines={2} maxLength={300} helperText="A sentence customers see on the card." containerStyle={styles.field} />
          <TextField
            label="The story"
            hint="Optional"
            value={draft.description}
            onChangeText={(description) => change({ description })}
            multiline
            numberOfLines={5}
            maxLength={5000}
            placeholder="What the customer needed, what you did, and how it turned out."
            containerStyle={styles.field}
          />
          <TextField label="Where" hint="Optional" value={draft.location} onChangeText={(location) => change({ location })} maxLength={160} placeholder="Tema, Community 25" containerStyle={styles.field} />
          <DateField label="Finished on" hint="Optional" value={draft.completedOn ? fromDay(draft.completedOn).toISOString() : null} onChange={(iso) => change({ completedOn: iso ? isoDay(new Date(iso)) : null })} />
          <TextField label="How long it took" hint="Optional" value={draft.durationLabel} onChangeText={(durationLabel) => change({ durationLabel })} maxLength={80} placeholder="3 days" containerStyle={styles.field} />
          <ListField label="Tags" optional help="Short words customers might look for, like the materials or the kind of job." placeholder="Rewiring" values={draft.tags} most={8} maxLength={40} onChange={(tags) => change({ tags })} />
        </SellerSection>
        <SellerSection title="Where it shows" gap={14}>
          <SelectField
            label="Which service?"
            value={draft.serviceId ?? ALL}
            placeholder="All my services"
            options={[{ value: ALL, label: "All my services" }, ...(services ?? []).map((service) => ({ value: service.id, label: service.title }))]}
            onChange={(value) => change({ serviceId: value === ALL ? null : value })}
            helperText="Pick one listing if this job only shows off that service."
          />
          <View style={styles.toggle}>
            <ToggleRow title="Show this project" description="Turn this off to keep working on it privately. Hidden projects never appear on your listings." value={draft.isPublished} onChange={(isPublished) => change({ isPublished })} />
          </View>
        </SellerSection>
        {project ? <Button variant="ghost" icon="trash-2" label="Delete this project" loading={removing} onPress={() => void remove()} style={styles.start} /> : null}
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 0 },
  toggle: { marginHorizontal: -16 },
  start: { alignSelf: "flex-start" },
});
