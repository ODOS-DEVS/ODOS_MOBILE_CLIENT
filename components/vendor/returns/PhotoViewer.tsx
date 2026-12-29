import { IconButton, Media, Txt } from "@/components/ui";
import React from "react";
import { FlatList, Modal, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The shopper's photos, one to a screen. `start` null keeps it closed. */
export function PhotoViewer({ photos, start, onClose }: { photos: string[]; start: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (start === null) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.back}>
        <FlatList
          horizontal
          pagingEnabled
          data={photos}
          keyExtractor={(url) => url}
          initialScrollIndex={start}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <View style={{ width, height, justifyContent: "center" }}>
              <Media source={item} name="Photo" alt={`Shopper’s photo ${index + 1} of ${photos.length}`} fit="contain" style={{ width, height: height * 0.75, backgroundColor: "transparent" }} />
              {photos.length > 1 ? (
                <Txt variant="label" align="center" tabular style={styles.count}>
                  {index + 1} of {photos.length}
                </Txt>
              ) : null}
            </View>
          )}
        />
        <View style={[styles.close, { top: insets.top + 8 }]}>
          <IconButton icon="x" label="Close photos" variant="overlay" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: "#000000" },
  count: { color: "#ffffff", marginTop: 12 },
  close: { position: "absolute", right: 12 },
});
