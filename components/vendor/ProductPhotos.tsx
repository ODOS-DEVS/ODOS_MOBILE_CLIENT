import { haptic, Icon, ListRow, Media, Press, Sheet, Txt, type IconName } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { PRODUCT_PHOTOS_MAX, type ProductPhoto } from "@/utils/productForm";
import { choosePhotos, FilePickError, takePhoto, type PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const SIZE = 168;

/** The gallery in the order shoppers see it. The first photo is the cover. */
export function ProductPhotos({
  photos,
  onChange,
  errorMessage,
  inset,
}: {
  photos: ProductPhoto[];
  onChange: (next: ProductPhoto[]) => void;
  errorMessage?: string;
  /** The page margin, which the row scrolls through. */
  inset: number;
}) {
  const { colors } = useTheme();
  const { showErrorToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const room = PRODUCT_PHOTOS_MAX - photos.length;

  const move = (from: number, to: number) => {
    const next = [...photos];
    const [photo] = next.splice(from, 1);
    next.splice(to, 0, photo);
    onChange(next);
    setEditing(null);
  };

  const append = (files: PickedFile[]) => onChange([...photos, ...files.map((file) => ({ uri: file.uri }))]);
  /** Straight to the camera or the gallery: the first photo is where every product starts. */
  const pick = async (from: () => Promise<PickedFile[]>) => {
    try {
      append(await from());
    } catch (error) {
      showErrorToast(error instanceof FilePickError ? error.message : "We couldn’t open that. Try again.");
    }
  };

  return (
    <View style={styles.wrap}>
      {photos.length === 0 ? (
        <View style={styles.start}>
          <Source icon="camera" label="Take a photo" loud onPress={() => void pick(() => takePhoto())} />
          <Source icon="images" label="Choose photos" onPress={() => void pick(() => choosePhotos(room))} />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginHorizontal: -inset }}
          contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
        >
          {photos.map((photo, index) => (
            <Press
              key={photo.uri}
              onPress={() => setEditing(index)}
              accessibilityLabel={index === 0 ? "Cover photo" : `Photo ${index + 1}`}
              accessibilityHint="Move or remove it"
            >
              <Media source={photo.uri} name={`${index + 1}`} style={[styles.tile, index === 0 ? styles.first : null]} />
              {index === 0 ? (
                <View style={[styles.cover, { backgroundColor: colors.background }]}>
                  <Txt variant="caption" weight="bold">
                    Cover
                  </Txt>
                </View>
              ) : null}
            </Press>
          ))}
          {room > 0 ? (
            <Press onPress={() => setAdding(true)} accessibilityLabel="Add more photos" style={[styles.tile, styles.add, { backgroundColor: colors.surfaceMuted }]}>
              <Icon name="plus" size={26} color={colors.foreground} />
              <Txt variant="label">Add more</Txt>
            </Press>
          ) : null}
        </ScrollView>
      )}
      <Txt variant="small" color={errorMessage ? "danger" : "muted"} accessibilityLiveRegion="polite">
        {errorMessage ?? (photos.length ? "Tap a photo to move or remove it." : `Up to ${PRODUCT_PHOTOS_MAX}. The first one is the cover shoppers see.`)}
      </Txt>

      <PhotoSourceSheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Add photos"
        limit={room}
        onPicked={append}
      />
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 0 ? "Cover photo" : `Photo ${(editing ?? 0) + 1}`}>
        {editing !== null && photos[editing] ? (
          <View style={styles.menu}>
            {editing > 0 ? <ListRow icon="star" title="Make it the cover" onPress={() => move(editing, 0)} /> : null}
            {editing > 1 ? <ListRow icon="arrow-left" title="Move earlier" onPress={() => move(editing, editing - 1)} /> : null}
            {editing < photos.length - 1 ? (
              <ListRow icon="arrow-right" title="Move later" onPress={() => move(editing, editing + 1)} />
            ) : null}
            <ListRow
              icon="trash"
              title="Remove photo"
              destructive
              onPress={() => {
                onChange(photos.filter((_, index) => index !== editing));
                setEditing(null);
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

function Source({ icon, label, loud = false, onPress }: { icon: IconName; label: string; loud?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const ink = loud ? cloth.maize.ink : colors.foreground;
  return (
    <Press
      onPress={() => {
        haptic.press();
        onPress();
      }}
      accessibilityLabel={label}
      style={[styles.source, { backgroundColor: loud ? cloth.maize.fill : colors.surfaceMuted }]}
    >
      <Icon name={icon} size={34} color={ink} />
      <Txt variant="subheading" style={{ color: ink }}>
        {label}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { gap: 10 },
  tile: { width: SIZE, height: SIZE, borderRadius: radius.lg, overflow: "hidden" },
  first: { width: SIZE * 1.2 },
  start: { flexDirection: "row", gap: 10 },
  source: { flex: 1, minHeight: 176, borderRadius: radius.xl, borderCurve: "continuous", padding: 18, justifyContent: "space-between" },
  add: { alignItems: "center", justifyContent: "center", gap: 6 },
  cover: { position: "absolute", left: 10, bottom: 10, borderRadius: radius.full, paddingHorizontal: 11, paddingVertical: 5 },
  menu: { marginHorizontal: -16, marginTop: -8 },
});
