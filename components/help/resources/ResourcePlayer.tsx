import { Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ResourceSummary } from "@/types/resources";
import { videoAspect, videoPlayback } from "@/utils/resources/embed";
import { clockDuration } from "@/utils/resources/format";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import * as WebBrowser from "expo-web-browser";
import React, { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { resourceImage } from "./look";

type Watched = (event: "play" | "complete") => void;

/** `16 / 9` from the shared rules, as the number a native view takes. */
function ratioOf(resource: Pick<ResourceSummary, "video">) {
  const [width, height] = videoAspect(resource.video).split("/").map(Number);
  return width / height;
}

/** What stands in for a video before it plays. */
type Film = { title: string; image: string | null; seconds: number | null };

/** Nothing streams until it is pressed: on paid data that matters. */
function Poster({ image, title, seconds, label, onPress }: Film & { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const clock = clockDuration(seconds);
  return (
    <Press sink={0.99} onPress={onPress} accessibilityLabel={label} style={StyleSheet.absoluteFill}>
      {image ? <Media source={image} name={title} style={StyleSheet.absoluteFill} /> : null}
      <View style={styles.middle}>
        <View style={[styles.play, { backgroundColor: colors.scrim }]}>
          <Icon name="play" size={26} color={colors.onImage} filled />
        </View>
      </View>
      {clock ? (
        <View style={[styles.clock, { backgroundColor: colors.scrim }]}>
          <Txt variant="caption" weight="semibold" color="onImage" tabular>
            {clock}
          </Txt>
        </View>
      ) : null}
    </Press>
  );
}

/** Plays a video file in the page. Its parent gives it a size. */
export function FilePlayer({ src, onWatched, ...film }: Film & { src: string; onWatched?: Watched }) {
  const [started, setStarted] = useState(false);
  const player = useVideoPlayer(src);
  const finished = useRef(false);
  useEventListener(player, "playToEnd", () => {
    if (finished.current) return;
    finished.current = true;
    onWatched?.("complete");
  });
  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={started} fullscreenOptions={{ enable: true }} />
      {started ? null : (
        <Poster
          {...film}
          label={`Play video: ${film.title}`}
          onPress={() => {
            setStarted(true);
            player.play();
            onWatched?.("play");
          }}
        />
      )}
    </>
  );
}

export function ResourcePlayer({ resource, onWatched }: { resource: ResourceSummary; onWatched: Watched }) {
  const { colors } = useTheme();
  const playback = videoPlayback(resource.video, resource.coverImageUrl);
  const film: Film = { title: resource.title, image: resourceImage(resource), seconds: resource.durationSeconds };
  const provider = playback?.type === "iframe" ? (playback.provider === "youtube" ? "YouTube" : "Vimeo") : null;
  return (
    <View style={styles.wrap}>
      <View style={[styles.stage, { aspectRatio: ratioOf(resource), backgroundColor: colors.surfaceMuted }]}>
        {playback?.type === "video" ? (
          <FilePlayer src={playback.src} {...film} onWatched={onWatched} />
        ) : playback ? (
          <Poster
            {...film}
            label={`Watch on ${provider}: ${resource.title}`}
            onPress={() => {
              onWatched("play");
              void WebBrowser.openBrowserAsync(playback.src).catch(() => undefined);
            }}
          />
        ) : (
          <View style={styles.middle}>
            <Txt variant="label" color="muted" align="center" style={styles.missing}>
              This video isn&apos;t available to play right now.
            </Txt>
          </View>
        )}
      </View>
      {provider ? (
        <Txt variant="small" color="muted">
          Plays from {provider}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  stage: { width: "100%", borderRadius: radius.lg, overflow: "hidden" },
  middle: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  play: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  clock: { position: "absolute", right: 10, bottom: 10, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  missing: { paddingHorizontal: 24 },
});
