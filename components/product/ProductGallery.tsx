import { CarouselDots, Media, Press } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useRef } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from "react-native";

export type ProductGalleryProps = {
  images: unknown[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onPressImage: () => void;
  /** Keeps list keys apart when two galleries are alive. */
  idPrefix: string;
  /** The page's side margin, so the small pictures line up with the words. */
  horizontalPadding: number;
  /** Room left for the status bar. The photo never goes under it. */
  topInset: number;
  /** Gives the initials shown when there is no photo. */
  title?: string;
};

/** The photos at the top of a page, shown whole. Width comes from the window so paging survives a rotation. */
export default function ProductGallery({
  images,
  activeIndex,
  onActiveIndexChange,
  onPressImage,
  idPrefix,
  horizontalPadding,
  topInset,
  title = "Photo",
}: ProductGalleryProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const list = useRef<FlatList<ImageSourcePropType>>(null);
  const sources = images as ImageSourcePropType[];
  // Tall enough to be the point of the page, short enough that the price is on the first screen.
  const frame = Math.round(Math.min(width, height * 0.5));

  if (sources.length === 0) {
    return <Media name={title} style={{ width, height: topInset + frame * 0.6 }} />;
  }

  const goTo = (index: number) => {
    onActiveIndexChange(index);
    list.current?.scrollToIndex({ index, animated: true });
  };

  return (
    <View>
      <View style={{ backgroundColor: colors.surfaceMuted, paddingTop: topInset }}>
        <FlatList
          ref={list}
          data={sources}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, index) => `${idPrefix}-${index}`}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={(event) => {
            const next = Math.round(event.nativeEvent.contentOffset.x / width);
            if (next !== activeIndex) onActiveIndexChange(next);
          }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={onPressImage}
              accessibilityRole="imagebutton"
              accessibilityLabel={`${title}, photo ${index + 1} of ${sources.length}`}
              accessibilityHint="Opens it full screen"
            >
              <Media source={item} name={title} fit="contain" width={width} style={{ width, height: frame }} />
            </Pressable>
          )}
        />
      </View>
      {sources.length > 1 ? (
        sources.length > 3 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.thumbs, { paddingHorizontal: horizontalPadding }]}>
            {sources.map((source, index) => (
              <Press
                key={`${idPrefix}-small-${index}`}
                onPress={() => goTo(index)}
                accessibilityLabel={`Show photo ${index + 1}`}
                accessibilityState={{ selected: index === activeIndex }}
                style={[styles.thumb, { borderColor: index === activeIndex ? colors.foreground : colors.line }]}
              >
                <Media source={source} name={title} width={52} style={StyleSheet.absoluteFill} />
              </Press>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.dots}>
            <CarouselDots count={sources.length} activeIndex={activeIndex} onSelectIndex={goTo} />
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thumbs: { gap: 8, paddingTop: 12 },
  thumb: { width: 54, height: 54, borderWidth: 1.5, borderRadius: radius.md, overflow: "hidden" },
  dots: { paddingTop: 12, alignItems: "center" },
});
