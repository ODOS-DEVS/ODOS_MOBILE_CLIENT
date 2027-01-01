import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

/**
 * Small pieces of state that outlive the app being closed, such as the cart.
 * Files rather than the secure store, which is meant for a couple of kilobytes.
 * Nothing private goes here.
 */
const fileFor = (key: string) => new File(Paths.document, `${key}.json`);

export function readDevice(key: string): string | null {
  try {
    if (Platform.OS === "web") return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
    const file = fileFor(key);
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

export function writeDevice(key: string, value: string | null) {
  try {
    if (Platform.OS === "web") {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return;
    }
    const file = fileFor(key);
    if (value === null) {
      if (file.exists) file.delete();
      return;
    }
    if (!file.exists) file.create();
    file.write(value);
  } catch {
    // A full phone costs the shopper their saved cart, not the app.
  }
}
