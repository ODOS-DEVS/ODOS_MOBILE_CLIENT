import { IconButton } from "@/components/ui";
import CommerceImage from "@/components/media/CommerceImage";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Modal, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A photo from a conversation, on its own. Pinch or tap twice to look closer. */
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  return (
    <Modal visible={Boolean(uri)} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {uri ? <Photo key={uri} uri={uri} onClose={onClose} /> : null}
    </Modal>
  );
}

function Photo({ uri, onClose }: { uri: string; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);
  const from = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const zoom = (to: number) => {
    "worklet";
    scale.set(withTiming(to));
    from.set(to);
    if (to === 1) {
      x.set(withTiming(0));
      y.set(withTiming(0));
      startX.set(0);
      startY.set(0);
    }
  };
  const pinch = Gesture.Pinch()
    .onUpdate((event) => scale.set(Math.min(5, Math.max(0.8, from.get() * event.scale))))
    .onEnd(() => zoom(Math.max(1, scale.get())));
  const pan = Gesture.Pan()
    .onUpdate((event) => {
      if (from.get() === 1) return;
      x.set(startX.get() + event.translationX);
      y.set(startY.get() + event.translationY);
    })
    .onEnd(() => {
      startX.set(x.get());
      startY.set(y.get());
    });
  const twice = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => zoom(from.get() > 1 ? 1 : 2.5));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }));

  return (
    <GestureHandlerRootView style={[styles.fill, { backgroundColor: colors.panel }]}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, twice)}>
        <Animated.View style={[styles.fill, look]}>
          <CommerceImage source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      </GestureDetector>
      <View style={[styles.close, { top: insets.top + 8 }]}>
        <IconButton icon="x" label="Close photo" variant="overlay" onPress={onClose} />
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, close: { position: "absolute", right: 16 } });
