import { IconButton, Media, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useRef } from "react";
import { FlatList, Modal, ScrollView, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The photos on their own, whole, on a dark screen. Pinch to look closer on iPhone. */
export default function ProductImageGalleryModal({
  visible,
  images,
  activeIndex,
  title,
  onClose,
  onIndexChange,
}: {
  visible: boolean;
  images: ImageSourcePropType[];
  activeIndex: number;
  title: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const list = useRef<FlatList<ImageSourcePropType>>(null);
  const body = height - insets.top - insets.bottom - 56 - 44;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.page, { backgroundColor: colors.alwaysDark, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bar}>
          <Txt variant="label" style={[styles.count, { color: colors.onImage }]} tabular>
            {images.length > 1 ? `${activeIndex + 1} of ${images.length}` : ""}
          </Txt>
          <IconButton icon="x" variant="overlay" label="Close photos" onPress={onClose} />
        </View>
        <FlatList
          ref={list}
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(activeIndex, Math.max(0, images.length - 1))}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          keyExtractor={(_, index) => String(index)}
          onMomentumScrollEnd={(event) => onIndexChange(Math.round(event.nativeEvent.contentOffset.x / width))}
          renderItem={({ item, index }) => (
            <ScrollView maximumZoomScale={4} centerContent showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} style={{ width }}>
              <Media source={item} name={title} alt={`${title}, photo ${index + 1}`} fit="contain" style={{ width, height: body, backgroundColor: "transparent" }} />
            </ScrollView>
          )}
        />
        <Txt variant="label" weight="regular" numberOfLines={1} align="center" style={[styles.title, { color: colors.onImage }]}>
          {title}
        </Txt>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { height: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  count: { flex: 1, paddingLeft: 8 },
  title: { height: 44, paddingHorizontal: 24 },
});
