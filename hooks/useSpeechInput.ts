import { useToast } from "@/context/ToastContext";
import { requireOptionalNativeModule } from "expo";
import type { ExpoSpeechRecognitionModule } from "expo-speech-recognition";
import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";

type SpeechModule = typeof ExpoSpeechRecognitionModule;

/**
 * Null where the app was built without it, as in Expo Go. Taken from the phone
 * and not from the package, which throws on being loaded when it isn't there.
 */
const speech = Platform.OS === "web" ? null : requireOptionalNativeModule<SpeechModule>("ExpoSpeechRecognition");

/** Ghana's English first. Phones that don't have it refuse to listen at all, so the nearest one is used. */
const LANGUAGES = ["en-GH", "en-GB", "en-US"];

/** Ends by themselves, or because the person stopped. */
const QUIET_ERRORS = new Set(["aborted", "no-speech"]);

/** Whether this phone and this build can turn speech into words. */
function canListen() {
  try {
    return speech?.isRecognitionAvailable() ?? false;
  } catch {
    return false;
  }
}

async function bestLanguage(module: SpeechModule) {
  // Older Androids can't say what they know. British English is on nearly all of them.
  const known = await module.getSupportedLocales({}).then(
    ({ locales }) => locales.map((locale) => locale.replace("_", "-")),
    (): string[] => [],
  );
  return LANGUAGES.find((language) => known.includes(language)) ?? "en-GB";
}

/** Speaking instead of typing. `onWords` is given each finished sentence. */
export function useSpeechInput() {
  const { showErrorToast } = useToast();
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState(canListen);
  const starting = useRef(false);

  const startListening = useCallback(
    async (onWords: (words: string) => void) => {
      if (!speech || isListening || starting.current) return;
      starting.current = true;
      const listeners: { remove: () => void }[] = [];
      const finish = () => {
        listeners.forEach((listener) => listener.remove());
        setIsListening(false);
      };

      try {
        const permission = await speech.requestPermissionsAsync();
        if (!permission.granted) {
          finish();
          showErrorToast("Allow the microphone and speech recognition in your phone’s settings to speak instead of typing.");
          return;
        }
        const lang = await bestLanguage(speech);
        listeners.push(
          speech.addListener("result", (event) => {
            const words = event.results[0]?.transcript.trim();
            if (words) onWords(words);
          }),
          speech.addListener("end", finish),
          speech.addListener("error", ({ error }) => {
            finish();
            if (!QUIET_ERRORS.has(error)) showErrorToast("We couldn’t hear you. Try again, or type it.");
          }),
        );
        setIsListening(true);
        speech.start({ lang, interimResults: false });
      } catch {
        finish();
        showErrorToast("We couldn’t start listening. Try again, or type it.");
      } finally {
        starting.current = false;
      }
    },
    [isListening, showErrorToast],
  );

  const stopListening = useCallback(() => {
    try {
      speech?.stop();
    } catch {
      // It had already stopped.
    }
    setIsListening(false);
  }, []);

  return { isListening, isSupported, startListening, stopListening };
}
