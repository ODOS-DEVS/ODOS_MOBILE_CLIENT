import { File } from "expo-file-system";
import { Platform } from "react-native";

/**
 * Adds a file from the phone to a form. Expo's fetch builds the request itself:
 * it takes a part it can read bytes from, and turns away React Native's
 * `{ uri, name, type }`.
 */
export async function appendFile(form: FormData, field: string, { uri, name, type }: { uri: string; name: string; type: string }) {
  if (Platform.OS === "web") {
    form.append(field, await (await fetch(uri)).blob(), name);
    return;
  }
  const file = new File(uri);
  Object.defineProperties(file, { name: { value: name, configurable: true }, type: { value: type, configurable: true } });
  form.append(field, file as unknown as Blob);
}
