import { IconButton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { recordingTime } from "@/utils/chatTime";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import React from "react";
import { StyleSheet, View } from "react-native";

/** A recording: play, how far it has got, how long it is. */
export function VoiceNote({ uri, seconds, onDark = false }: { uri: string; seconds: number; onDark?: boolean }) {
  const { colors } = useTheme();
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);
  const length = status.duration || seconds;
  const ended = status.didJustFinish || (length > 0 && status.currentTime >= length - 0.05);
  const done = ended || !length ? 0 : Math.min(1, status.currentTime / length);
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
        <View style={[StyleSheet.absoluteFill, { backgroundColor: ink, opacity: 0.25 }]} />
        <View style={[styles.done, { backgroundColor: ink, width: `${done * 100}%` }]} />
      </View>
      <Txt variant="caption" tabular style={{ color: ink }}>
        {recordingTime(status.playing || done ? status.currentTime : seconds)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 190, minHeight: 48 },
  track: { flex: 1, height: 3, borderRadius: 2, overflow: "hidden" },
  done: { height: 3 },
});
