import { IconButton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { recordingTime } from "@/utils/chatTime";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

const BARS = 26;

/** The bars of one recording: made up from its address, so they are always the same for it. */
function barsFor(uri: string) {
  let seed = 7;
  for (const letter of uri) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
  return Array.from({ length: BARS }, (_, index) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    // Quieter at both ends, as speech is.
    const swell = Math.sin(((index + 1) / (BARS + 1)) * Math.PI);
    return Math.round(5 + swell * 8 + ((seed >>> 16) % 10) * swell);
  });
}

/** A recording: play, how far it has got, how long it is. */
export function VoiceNote({ uri, seconds, onDark = false }: { uri: string; seconds: number; onDark?: boolean }) {
  const { colors } = useTheme();
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const length = status.duration || seconds;
  const ended = status.didJustFinish || (length > 0 && status.currentTime >= length - 0.05);
  const done = ended || !length ? 0 : Math.min(1, status.currentTime / length);
  const bars = useMemo(() => barsFor(uri), [uri]);
  const ink = onDark ? colors.background : colors.foreground;

  const toggle = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (ended) void player.seekTo(0);
    player.play();
  };

  return (
    <View style={styles.row}>
      <IconButton
        icon={status.playing ? "pause" : "play"}
        label={status.playing ? "Pause voice message" : `Play voice message, ${recordingTime(seconds)}`}
        variant="overlay"
        size={36}
        iconSize={16}
        onPress={toggle}
      />
      <View style={styles.track}>
        {bars.map((height, index) => (
          <View key={index} style={[styles.bar, { height, backgroundColor: ink, opacity: index < done * BARS ? 1 : 0.35 }]} />
        ))}
      </View>
      <Txt variant="caption" tabular style={{ color: ink }}>
        {recordingTime(status.playing || done ? status.currentTime : seconds)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 200, minHeight: 48 },
  track: { flex: 1, height: 26, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bar: { width: 2.5, borderRadius: 2 },
});
