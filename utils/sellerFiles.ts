import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

/** What the API accepts for one photo, and for a business certificate. */
const PHOTO_MAX_BYTES = 18 * 1024 * 1024;
const CERTIFICATE_MAX_BYTES = 10 * 1024 * 1024;

export type PickedFile = { uri: string; name: string; type: string; size?: number };

/** A problem the seller can act on, in their words. */
export class FilePickError extends Error {}

function fromAsset(asset: ImagePicker.ImagePickerAsset, fallback: string): PickedFile {
  const type = asset.mimeType ?? "image/jpeg";
  const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return { uri: asset.uri, name: asset.fileName ?? `${fallback}.${extension}`, type, size: asset.fileSize };
}

/** The camera, straight away. Empty when they back out. */
export async function takePhoto(options: { aspect?: [number, number] } = {}): Promise<PickedFile[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new FilePickError("Allow ODOS to use the camera in your phone’s settings, or choose a photo instead.");
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 1,
    exif: false,
    allowsEditing: Boolean(options.aspect),
    aspect: options.aspect,
  });
  return result.canceled ? [] : checkPhotos(result.assets);
}

/** Up to `limit` photos from the library, in the order they were tapped. */
export async function choosePhotos(limit = 1, options: { aspect?: [number, number] } = {}): Promise<PickedFile[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    exif: false,
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    orderedSelection: limit > 1,
    allowsEditing: limit === 1 && Boolean(options.aspect),
    aspect: options.aspect,
  });
  // Android's older picker ignores the limit.
  return result.canceled ? [] : checkPhotos(result.assets.slice(0, limit));
}

function checkPhotos(assets: ImagePicker.ImagePickerAsset[]) {
  if (assets.some((asset) => (asset.fileSize ?? 0) > PHOTO_MAX_BYTES)) {
    throw new FilePickError("One of those photos is over 18 MB. Choose a smaller one.");
  }
  return assets.map((asset, index) => fromAsset(asset, `photo-${index + 1}`));
}

/** A PDF or picture of a business certificate from the phone's files. */
export async function chooseCertificate(): Promise<PickedFile | null> {
  // The browser build has no file picker of its own; it can still take a picture file.
  if (Platform.OS === "web") return (await choosePhotos(1))[0] ?? null;
  const picked = await File.pickFileAsync({ mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"] });
  if (picked.canceled) return null;
  const file = picked.result;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" }[extension];
  if (!type) throw new FilePickError("Choose a PDF, JPG, PNG or WEBP.");
  return checkCertificate({ uri: file.uri, name: file.name, type, size: file.size ?? undefined });
}

export function checkCertificate(file: PickedFile): PickedFile {
  if (file.size && file.size > CERTIFICATE_MAX_BYTES) {
    throw new FilePickError(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB.`);
  }
  return file;
}

/** Adds a picked file to an upload with its real name and type, so a PDF is not sent as a photo. */
export async function appendPickedFile(form: FormData, field: string, picked: PickedFile) {
  if (Platform.OS === "web") {
    form.append(field, await (await fetch(picked.uri)).blob(), picked.name);
    return;
  }
  const file = new File(picked.uri);
  Object.defineProperties(file, {
    name: { value: picked.name, configurable: true },
    type: { value: picked.type, configurable: true },
  });
  form.append(field, file as unknown as Blob);
}
