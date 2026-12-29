import { Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { GuideVideo } from "@/hooks/useGuideVideos";
import React from "react";
import { StyleSheet, View } from "react-native";
import { FilePlayer } from "./resources/ResourcePlayer";

/** A video for a guide or for one of its steps. */
export default function GuideVideoCard({ video }: { video: GuideVideo }) {
  const { colors } = useTheme();
  const aspectRatio = video.width && video.height ? video.width / video.height : 16 / 9;
  return (
    <View style={styles.wrap}>
      <View style={[styles.stage, { aspectRatio, backgroundColor: colors.surfaceMuted }]}>
        <FilePlayer src={video.video_url} title={video.title} image={video.thumbnail_url} seconds={video.duration_seconds} />
      </View>
      <Txt variant="label">{video.title}</Txt>
      {video.description ? (
        <Txt variant="small" color="muted">
          {video.description}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  stage: { width: "100%", borderRadius: radius.lg, overflow: "hidden" },
});
