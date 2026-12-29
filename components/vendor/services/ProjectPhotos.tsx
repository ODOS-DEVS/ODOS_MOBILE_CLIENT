import { Button, confirm, IconButton, Media, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { SellerSection } from "@/components/vendor/SellerSection";
import { MOST_PROJECT_PHOTOS } from "@/components/vendor/services/useProjects";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { addProjectPhotos, removeProjectPhoto } from "@/services/vendorServicesService";
import type { ProjectPhotoKind, ProviderProject } from "@/types/service";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const SHELVES: { kind: ProjectPhotoKind; title: string; hint: string; add: string }[] = [
  { kind: "before", title: "Before", hint: "How it looked when you arrived.", add: "Add before photos" },
  { kind: "after", title: "After", hint: "The first after goes with the first before, and so on. Customers slide between the two.", add: "Add after photos" },
  { kind: "gallery", title: "More photos", hint: "Details, work in progress, the finished room.", add: "Add more photos" },
];

/** A project's photos, kept as before, after and the rest. Each is saved as it is added. */
export function ProjectPhotos({ project, onChange }: { project: ProviderProject; onChange: (next: ProviderProject) => void }) {
  const { colors } = useTheme();
  const { accessToken } = useVendorSession();
  const { showErrorToast, showSuccessToast } = useToast();
  const [adding, setAdding] = useState<ProjectPhotoKind | null>(null);
  const [kind, setKind] = useState<ProjectPhotoKind>("before");
  const [busy, setBusy] = useState<ProjectPhotoKind | null>(null);
  const room = MOST_PROJECT_PHOTOS - project.images.length;

  const add = async (files: PickedFile[]) => {
    if (!accessToken) return;
    setBusy(kind);
    try {
      onChange(await addProjectPhotos(accessToken, project.id, files.slice(0, room), kind));
      showSuccessToast(files.length === 1 ? "Photo added." : `${files.length} photos added.`);
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t upload that. Check your connection and try again."));
    } finally {
      setBusy(null);
    }
  };
  const remove = async (id: string) => {
    if (!accessToken || !(await confirm({ title: "Remove this photo?", message: "It’s taken off the project for good.", confirmLabel: "Remove", destructive: true }))) return;
    try {
      onChange(await removeProjectPhoto(accessToken, project.id, id));
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t remove that. Check your connection and try again."));
    }
  };

  return (
    <SellerSection title="Photos" description={room > 0 ? `${project.images.length} of ${MOST_PROJECT_PHOTOS} used.` : `All ${MOST_PROJECT_PHOTOS} used. Remove one to add another.`} gap={24}>
      {SHELVES.map((shelf) => {
        const photos = project.images.filter((image) => image.kind === shelf.kind).sort((a, b) => a.sortOrder - b.sortOrder);
        return (
          <View key={shelf.kind} style={styles.shelf}>
            <View>
              <Txt weight="semibold">{shelf.title}</Txt>
              <Txt variant="small" color="muted">
                {shelf.hint}
              </Txt>
            </View>
            {photos.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
                {photos.map((photo, index) => (
                  <View key={photo.id}>
                    <Media source={photo.url} name={project.title} alt={`${shelf.title}, photo ${index + 1}`} width={132} style={[styles.photo, { backgroundColor: colors.surfaceMuted }]} />
                    <IconButton icon="trash-2" iconSize={16} size={40} variant="overlay" label={`Remove ${shelf.title.toLowerCase()} photo ${index + 1}`} onPress={() => void remove(photo.id)} style={styles.remove} />
                  </View>
                ))}
              </ScrollView>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              icon="camera"
              label={shelf.add}
              loading={busy === shelf.kind}
              disabled={room <= 0 || busy !== null}
              onPress={() => {
                setKind(shelf.kind);
                setAdding(shelf.kind);
              }}
              style={styles.start}
            />
          </View>
        );
      })}
      <PhotoSourceSheet open={adding !== null} onClose={() => setAdding(null)} title={SHELVES.find((shelf) => shelf.kind === kind)?.add ?? "Add photos"} limit={Math.max(1, room)} onPicked={(files) => void add(files)} />
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: 10 },
  photos: { gap: 10 },
  photo: { width: 132, height: 132, borderRadius: radius.lg },
  remove: { position: "absolute", top: 6, right: 6 },
  start: { alignSelf: "flex-start" },
});
