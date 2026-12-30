import { Button, Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Photos chosen but not sent yet, each with a cross to leave it out. */
export function FilePicks({
  files,
  onChange,
  limit,
  title = "Add photos",
  documents = false,
}: {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  limit: number;
  title?: string;
  /** Also takes a PDF. */
  documents?: boolean;
}) {
  const { colors } = useTheme();
  const [choosing, setChoosing] = useState(false);
  const room = limit - files.length;
  return (
    <View style={styles.wrap}>
      {files.length ? (
        <View style={styles.grid}>
          {files.map((file, index) => (
            <View key={`${file.uri}-${index}`} style={styles.item}>
              {file.type.startsWith("image/") ? (
                <Media source={file.uri} name={file.name} width={88} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.document, { backgroundColor: colors.surfaceMuted }]}>
                  <Icon name="file-text" size={22} color={colors.muted} />
                  <Txt variant="caption" numberOfLines={2} align="center">
                    {file.name}
                  </Txt>
                </View>
              )}
              <IconButton
                icon="x"
                iconSize={14}
                size={28}
                variant="overlay"
                label={`Remove ${file.name}`}
                onPress={() => onChange(files.filter((_, at) => at !== index))}
                style={styles.remove}
              />
            </View>
          ))}
        </View>
      ) : null}
      {files.length ? (
        <Button variant="outline" icon="plus" label="Add more" disabled={room <= 0} onPress={() => setChoosing(true)} style={styles.add} />
      ) : (
        <Press sink={0.98} onPress={() => setChoosing(true)} accessibilityLabel={title} style={[styles.drop, { backgroundColor: colors.surfaceMuted }]}>
          <View style={[styles.lens, { backgroundColor: colors.foreground }]}>
            <Icon name="camera" size={24} strokeWidth={2.2} color={colors.background} />
          </View>
          <Txt weight="bold">{title}</Txt>
        </Press>
      )}
      <PhotoSourceSheet
        open={choosing}
        onClose={() => setChoosing(false)}
        title={title}
        limit={Math.max(1, room)}
        certificate={documents}
        onPicked={(picked) => onChange([...files, ...picked].slice(0, limit))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  item: { width: 88, height: 88 },
  photo: { width: 88, height: 88, borderRadius: radius.md },
  document: { alignItems: "center", justifyContent: "center", gap: 4, padding: 6 },
  remove: { position: "absolute", top: 4, right: 4 },
  drop: { minHeight: 132, alignItems: "center", justifyContent: "center", gap: 12, borderRadius: radius.xl, borderCurve: "continuous" },
  lens: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  add: { alignSelf: "flex-start" },
});
