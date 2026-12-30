import { Media, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Animated, FlatList, Pressable, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from "react-native";

const MAX_BARS = 8;

/** Tall enough to be the page, short enough that the price is on the first screen. */
export const galleryHeight = (width: number, height: number) => Math.round(Math.min(width * 1.25, height * 0.6));

/** The photos, to every edge and under the status bar. They drift as the page rises over them, and grow when it is pulled down. */
export default function ProductGallery({
  images,
  activeIndex,
  onActiveIndexChange,
  onPressImage,
  idPrefix,
  scrollY,
  title = "Photo",
}: {
  images: unknown[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onPressImage: () => void;
  /** Keeps list keys apart when two galleries are alive. */
  idPrefix: string;
  scrollY: Animated.Value;
  /** Gives the initials shown when there is no photo. */
  title?: string;
}) {
  const { colors } = useTheme();
  const { width, height: screen } = useWindowDimensions();
  const height = galleryHeight(width, screen);
  const sources = images as ImageSourcePropType[];
  const drift = {
    transform: [
      { translateY: scrollY.interpolate({ inputRange: [-height, 0, height], outputRange: [-height / 2, 0, height * 0.3] }) },
      { scale: scrollY.interpolate({ inputRange: [-height, 0], outputRange: [2, 1], extrapolateRight: "clamp" }) },
    ],
  };

  return (
    <View style={{ height, backgroundColor: colors.surfaceMuted }}>
      <Animated.View style={[{ height }, drift]}>
        {sources.length === 0 ? (
          <Media name={title} style={{ width, height }} />
        ) : (
          <FlatList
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
                <Media source={item} name={title} width={width} style={{ width, height }} />
              </Pressable>
            )}
          />
        )}
      </Animated.View>
      {sources.length > 1 ? (
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[styles.pager, { backgroundColor: colors.scrim }]}>
          {sources.length <= MAX_BARS ? (
            sources.map((_, index) => (
              <View
                key={`${idPrefix}-mark-${index}`}
                style={[styles.mark, { backgroundColor: index === activeIndex ? colors.onImage : colors.onImageMuted }, index === activeIndex ? styles.on : styles.off]}
              />
            ))
          ) : (
            <Txt variant="caption" weight="bold" color="onImage" tabular>
              {activeIndex + 1} of {sources.length}
            </Txt>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Clear of the panel that rises over the photo's lower edge.
  pager: { position: "absolute", bottom: 46, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 8 },
  mark: { height: 6, borderRadius: 3 },
  on: { width: 22 },
  off: { width: 6, opacity: 0.6 },
});
