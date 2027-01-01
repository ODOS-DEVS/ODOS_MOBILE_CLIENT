/**
 * App entry point: `expo-router/entry`, wrapped so that a failure during startup
 * is reported and leaves something on the screen.
 *
 * An error thrown while the bundle is being read, in any module, happens before
 * React renders, so the root error boundary can't catch it and the app would
 * just close. This is the earliest point at which anything can be caught.
 */

import { AppRegistry, Text, View } from "react-native";
import { SUPPORT_EMAIL } from "@/constants/contact";
import { captureError, initErrorReporting } from "@/utils/errorReporting";

// Armed here rather than in app/_layout.tsx because this is the earliest point
// that exists: ES imports all evaluate before any statement in the importing
// file, so initialising from the layout means every context and provider module
// has already run. An error thrown while evaluating one of those would happen
// with nothing listening.
initErrorReporting();

/** Plain words for whoever is holding the phone. What went wrong is in the report. */
function StartupFailure() {
  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 10, padding: 28, backgroundColor: "#0B0B0B" }}>
      <Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "600" }}>ODOS couldn’t open</Text>
      <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 15, lineHeight: 22 }}>
        Close the app and open it again. If it keeps happening, check for an update, or write to {SUPPORT_EMAIL}.
      </Text>
    </View>
  );
}

function renderStartupFailure() {
  // Registered under the name the native host is already looking for, so this
  // replaces the app rather than racing it.
  AppRegistry.registerComponent("main", () => StartupFailure);
}

try {
  require("expo-router/entry");
} catch (error) {
  // Deliberately not rethrown: rethrowing restores exactly the silent abort
  // this exists to replace.
  try {
    captureError(error, { phase: "startup", source: "index.js entry guard" });
  } catch {
    // Reporting must not be what stops the fallback screen rendering.
  }

  try {
    renderStartupFailure();
  } catch {
    // If even the fallback cannot render, there is nothing further to try.
  }
}
