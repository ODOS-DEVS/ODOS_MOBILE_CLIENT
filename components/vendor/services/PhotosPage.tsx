import { Badge, Button, confirm, EmptyState, ErrorState, IconButton, Media, Notice, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useListing, useListingPhotos } from "@/components/vendor/services/useListing";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { addServicePhotos, removeServicePhoto } from "@/services/vendorServicesService";
import { problemText } from "@/utils/problemText";
import type { PickedFile } from "@/utils/sellerFiles";
import { photoTriggersReview } from "@/utils/serviceReview";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const MOST = 10;

/** Finished work. The first photo is the one shoppers see in the list. */
export function PhotosPage({ serviceId }: { serviceId: string }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const listing = useListing(serviceId);
  const photos = useListingPhotos(serviceId);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const rows = photos.data ?? [];
  const room = MOST - rows.length;
  const review = photoTriggersReview(listing.data?.status);

  const add = async (files: PickedFile[]) => {
    if (!accessToken) return;
    setBusy(true);
    try {
      await addServicePhotos(accessToken, serviceId, files.slice(0, room));
      showSuccessToast(`${files.length === 1 ? "Photo added." : `${files.length} photos added.`}${review ? " ODOS will review the listing again." : ""}`);
      await Promise.all([photos.refresh(), listing.refresh()]);
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t upload that. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!accessToken || !(await confirm({ title: "Remove this photo?", message: "It’s taken off the listing for good.", confirmLabel: "Remove", destructive: true }))) return;
    try {
      await removeServicePhoto(accessToken, serviceId, id);
      photos.setData((now) => now?.filter((photo) => photo.id !== id));
      void listing.refresh();
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t remove that. Check your connection and try again."));
    }
  };

  return (
    <SellerScreen title="Photos" subtitle={listing.data?.title}>
      {!photos.data ? (
        photos.error ? <ErrorState error={photos.error} retrying={photos.isRefreshing} onRetry={() => void photos.refresh()} /> : <SellerSkeleton rows={3} />
      ) : (
        <SellerScroll onRefresh={() => void photos.refresh()} isRefreshing={photos.isRefreshing} gap={20}>
          <Txt variant="label" weight="regular" color="muted">Show work you’ve finished. Customers choose a tradesperson by looking, and the first photo is the one they see in the list.</Txt>
          {review ? <Notice message="Adding a photo sends this service back to ODOS for review, and shoppers can’t see it until it’s approved again. Removing one doesn’t." /> : null}
          {rows.length ? (
            <View style={styles.grid}>
              {rows.map((photo, index) => (
                <View key={photo.id} style={index === 0 ? styles.first : styles.half}>
                  <Media source={photo.imageUrl} name={listing.data?.title ?? "Photo"} alt={`Photo ${index + 1}`} style={[styles.photo, { aspectRatio: index === 0 ? 16 / 10 : 1 }]} />
                  {index === 0 ? (
                    <View style={styles.badge}>
                      <Badge label="Shown first" />
                    </View>
                  ) : null}
                  <IconButton icon="trash-2" iconSize={18} size={40} variant="overlay" label={`Remove photo ${index + 1}`} onPress={() => void remove(photo.id)} style={styles.remove} />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState compact icon="images" title="No photos yet" message="A listing without a photo is easy to pass over." />
          )}
          <Button variant={rows.length ? "outline" : "primary"} icon="camera" label="Add photos" loading={busy} disabled={room <= 0} onPress={() => setAdding(true)} style={styles.start} />
          <Txt variant="small" color="muted">
            {room > 0 ? `${rows.length} of ${MOST} used` : `All ${MOST} used. Remove one to add another.`}
          </Txt>
        </SellerScroll>
      )}
      <PhotoSourceSheet open={adding} onClose={() => setAdding(false)} title="Add photos" limit={Math.max(1, room)} onPicked={(files) => void add(files)} />
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  first: { width: "100%" },
  half: { width: "48.4%" },
  photo: { width: "100%", borderRadius: radius.lg, borderCurve: "continuous" },
  badge: { position: "absolute", left: 10, bottom: 10 },
  remove: { position: "absolute", top: 8, right: 8 },
  start: { alignSelf: "flex-start" },
});
