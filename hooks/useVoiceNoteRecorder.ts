import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { useCallback } from "react";

export type VoiceRecording = { uri: string; durationSeconds: number };

/** The phone's microphone, as start, stop and throw away. */
export function useVoiceNoteRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);

  const startRecording = useCallback(async (): Promise<"started" | "refused" | "failed"> => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) return "refused";
      // iOS refuses to record until the audio session allows it.
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      return "started";
    } catch {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      return "failed";
    }
  }, [recorder]);

  const discardRecording = useCallback(async () => {
    await recorder.stop().catch(() => undefined);
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  }, [recorder]);

  /** Null when there was nothing worth keeping. */
  const stopRecording = useCallback(async (): Promise<VoiceRecording | null> => {
    // Read before stopping: the clock goes back to 0 the moment it stops.
    const durationSeconds = Math.round(recorder.currentTime);
    await discardRecording();
    return recorder.uri && durationSeconds >= 1 ? { uri: recorder.uri, durationSeconds } : null;
  }, [discardRecording, recorder]);

  return { elapsedSeconds: Math.floor((state.durationMillis ?? 0) / 1000), startRecording, stopRecording, discardRecording };
}
