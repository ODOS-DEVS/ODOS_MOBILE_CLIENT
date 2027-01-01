import { VoiceNote } from "@/components/chat/VoiceNote";
import { IconButton, Media, Txt, haptic, useReducedMotion } from "@/components/ui";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVoiceNoteRecorder, type VoiceRecording } from "@/hooks/useVoiceNoteRecorder";
import type { ChatAttachmentUpload } from "@/services/chatService";
import { recordingTime } from "@/utils/chatTime";
import { pickChatImage } from "@/utils/imagePicker";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The API refuses anything longer. */
const LONGEST = 2000;

type ComposerProps = {
  placeholder: string;
  /** False when it didn't go. What was written then comes back. */
  onSend: (text: string, attachment?: ChatAttachmentUpload) => Promise<boolean>;
  sending?: boolean;
  /** Photos and voice messages. */
  attachments?: boolean;
  /** Speaking instead of typing: the words land in the box, after what is there. */
  dictation?: { listening: boolean; toggle: (onWords: (text: string) => void) => void } | null;
  onFocusChange?: (focused: boolean) => void;
};

/** Where a message is written, or spoken. */
export function Composer({ placeholder, onSend, sending = false, attachments = false, dictation, onFocusChange }: ComposerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { showErrorToast } = useToast();
  const { elapsedSeconds, startRecording, stopRecording, discardRecording } = useVoiceNoteRecorder();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<ChatAttachmentUpload | null>(null);
  const [recording, setRecording] = useState(false);
  const [voice, setVoice] = useState<VoiceRecording | null>(null);
  const [focused, setFocused] = useState(false);
  const ready = Boolean(text.trim() || photo) && !sending;

  const focus = (next: boolean) => {
    setFocused(next);
    onFocusChange?.(next);
  };

  const send = async () => {
    if (!ready) return;
    haptic.press();
    const written = text;
    const attached = photo;
    setText("");
    setPhoto(null);
    if (await onSend(written.trim(), attached ?? undefined)) return;
    // Anything typed while it was failing stays, after what didn't go.
    setText((current) => (current ? `${written}\n${current}` : written));
    setPhoto((current) => current ?? attached);
  };

  const addWords = (words: string) => setText((current) => [current.trimEnd(), words].filter(Boolean).join(" ").slice(0, LONGEST));

  const sendVoice = async () => {
    if (!voice || sending) return;
    haptic.press();
    const sent = await onSend("", { uri: voice.uri, name: "voice-note.m4a", type: "audio/m4a", durationSeconds: voice.durationSeconds });
    if (sent) setVoice(null);
  };

  const pick = async () => {
    const result = await pickChatImage();
    if (result.tooLarge) showErrorToast("That photo is too large. Choose a smaller one.");
    else if (result.asset) {
      setPhoto({ uri: result.asset.uri, name: result.asset.fileName ?? "photo.jpg", type: result.asset.mimeType });
    }
  };

  const record = async () => {
    const result = await startRecording();
    if (result === "started") setRecording(true);
    else showErrorToast(result === "refused" ? "Allow the microphone in your phone’s settings to record." : "Recording didn’t start. Try again.");
  };

  const finish = async () => {
    setRecording(false);
    const kept = await stopRecording();
    if (kept) setVoice(kept);
    else showErrorToast("That was too short to send.");
  };

  const box = [styles.box, { backgroundColor: colors.surfaceMuted, borderColor: focused ? colors.foreground : "transparent" }];
  // Not while one is on its way: a second tap on Send would land on the microphone.
  const speak = attachments && !sending && !text.trim() && !photo;

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 10) }]}>
      {photo ? (
        <View style={styles.photoRow}>
          <Media source={photo.uri} name="Photo" alt="Photo to send" width={64} style={styles.photo} />
          <IconButton icon="x" label="Remove photo" size={32} iconSize={16} variant="soft" onPress={() => setPhoto(null)} />
        </View>
      ) : null}
      <View style={styles.row}>
        {recording ? (
          <>
            <IconButton
              icon="trash-2"
              label="Throw away recording"
              onPress={() => {
                setRecording(false);
                void discardRecording();
              }}
            />
            <View style={[box, styles.bar]}>
              <RecordingDot />
              <Txt tabular accessibilityLiveRegion="polite">
                {recordingTime(elapsedSeconds)}
              </Txt>
              <Txt variant="small" color="muted">
                Recording
              </Txt>
            </View>
            <IconButton icon="check" label="Finish recording" variant="accent" size={44} onPress={() => void finish()} />
          </>
        ) : voice ? (
          <>
            <IconButton icon="trash-2" label="Throw away recording" disabled={sending} onPress={() => setVoice(null)} />
            <View style={[box, styles.bar]}>
              <View style={styles.fill}>
                <VoiceNote uri={voice.uri} seconds={voice.durationSeconds} />
              </View>
            </View>
            <IconButton icon="send" label="Send voice message" variant="accent" size={44} disabled={sending} onPress={() => void sendVoice()} />
          </>
        ) : (
          <>
            {attachments ? <IconButton icon="image" size={44} iconSize={22} label="Add a photo" onPress={() => void pick()} /> : null}
            {dictation ? (
              <IconButton
                icon={dictation.listening ? "stop" : "mic"}
                label={dictation.listening ? "Stop listening" : "Speak instead of typing"}
                selected={dictation.listening}
                onPress={() => dictation.toggle(addWords)}
              />
            ) : null}
            <View style={box}>
              <TextInput
                value={text}
                onChangeText={setText}
                onFocus={() => focus(true)}
                onBlur={() => focus(false)}
                placeholder={photo ? "Add a caption" : placeholder}
                placeholderTextColor={colors.muted}
                accessibilityLabel={placeholder}
                maxLength={LONGEST}
                multiline
                style={[styles.input, { color: colors.foreground }]}
              />
            </View>
            {speak ? (
              <IconButton icon="mic" label="Record a voice message" variant="soft" size={44} onPress={() => void record()} />
            ) : (
              <IconButton icon="send" label="Send" variant="accent" size={44} disabled={!ready} onPress={() => void send()} />
            )}
          </>
        )}
      </View>
    </View>
  );
}

/** Beats while the microphone is on. */
function RecordingDot() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const beat = useSharedValue(1);
  const started = useRef(false);
  useEffect(() => {
    if (reduced || started.current) return;
    started.current = true;
    beat.set(withRepeat(withTiming(0.25, { duration: 700 }), -1, true));
    return () => cancelAnimation(beat);
  }, [beat, reduced]);
  const look = useAnimatedStyle(() => ({ opacity: beat.get() }));
  return <Animated.View style={[styles.dot, { backgroundColor: colors.danger }, look]} />;
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 8, paddingHorizontal: 10, gap: 10 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8, width: "100%", maxWidth: 720, alignSelf: "center" },
  box: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 22, borderCurve: "continuous", minHeight: 44, justifyContent: "center" },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10, paddingHorizontal: 14 },
  fill: { flex: 1 },
  input: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    maxHeight: 132,
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 9,
    outlineWidth: 0,
  },
  photoRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, paddingLeft: 6 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
