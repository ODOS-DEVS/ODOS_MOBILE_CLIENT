import { Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import { PhotoViewer } from "@/components/vendor/returns/PhotoViewer";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { Party, SharedFile } from "@/types/service";
import * as WebBrowser from "expo-web-browser";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const owner = (file: SharedFile, viewer: Party) =>
  file.actorRole === viewer ? "You" : file.actorRole === "admin" ? "ODOS" : file.actorRole === "customer" ? "Customer" : "Provider";

/** Photos and documents either side added. Photos open full screen, documents in the browser. */
export function SharedFiles({ files, viewer, onRemove }: { files: SharedFile[]; viewer: Party; onRemove?: (file: SharedFile) => void }) {
  const { colors } = useTheme();
  const { showErrorToast } = useToast();
  const [start, setStart] = useState<number | null>(null);
  const photos = files.filter((file) => file.fileKind === "image");
  if (!files.length) return null;
  return (
    <View style={styles.grid}>
      {files.map((file) => (
        <View key={file.id} style={styles.item}>
          <Press
            onPress={() =>
              file.fileKind === "image"
                ? setStart(photos.indexOf(file))
                : void WebBrowser.openBrowserAsync(file.fileUrl).catch(() => showErrorToast("We couldn’t open that document."))
            }
            accessibilityLabel={`${file.caption ?? file.fileName ?? (file.fileKind === "image" ? "Photo" : "Document")}, from ${owner(file, viewer).toLowerCase()}`}
          >
            {file.fileKind === "image" ? (
              <Media source={file.fileUrl} name={file.fileName ?? "Photo"} width={76} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.document, { backgroundColor: colors.surfaceMuted }]}>
                <Icon name="file-text" size={22} color={colors.muted} />
                <Txt variant="caption" numberOfLines={2} align="center">
                  {file.fileName ?? "Document"}
                </Txt>
              </View>
            )}
          </Press>
          <Txt variant="caption" color="muted">
            {owner(file, viewer)}
          </Txt>
          {onRemove && file.actorRole === viewer ? (
            <IconButton icon="x" iconSize={14} size={28} variant="overlay" label={`Remove ${file.fileName ?? "this file"}`} onPress={() => onRemove(file)} style={styles.remove} />
          ) : null}
        </View>
      ))}
      <PhotoViewer photos={photos.map((file) => file.fileUrl)} start={start} onClose={() => setStart(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  item: { width: 76, gap: 3 },
  photo: { width: 76, height: 76, borderRadius: radius.md },
  document: { alignItems: "center", justifyContent: "center", gap: 4, padding: 6 },
  remove: { position: "absolute", top: 4, right: 4 },
});
