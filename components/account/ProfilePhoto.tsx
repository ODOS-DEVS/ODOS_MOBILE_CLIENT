import { Button, haptic, Icon, Press } from "@/components/ui";
import { confirm } from "@/components/ui/confirm";
import UserAvatar from "@/components/UserAvatar";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { AuthUser } from "@/types/auth";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

/** Saved as soon as it is picked, apart from the form below it. */
export function ProfilePhoto({ user }: { user: AuthUser }) {
  const { colors } = useTheme();
  const { setPhoto } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async (photo: PickedFile | null) => {
    setSaving(true);
    const result = await setPhoto(photo);
    setSaving(false);
    if (result.success) {
      haptic.success();
      showSuccessToast(photo ? "Photo updated" : "Photo removed");
    } else {
      haptic.error();
      showErrorToast(result.fieldErrors?.general ?? "We couldn’t save your photo. Try again.");
    }
  };

  const remove = async () => {
    if (await confirm({ title: "Remove your photo?", confirmLabel: "Remove", destructive: true })) await save(null);
  };

  return (
    <View style={styles.row}>
      <Press onPress={() => setPicking(true)} disabled={saving} sink={0.95} accessibilityLabel={user.avatar_url ? "Change your photo" : "Add a photo"}>
        <UserAvatar avatarUrl={user.avatar_url} name={user.full_name} size={132} />
        <View style={[styles.camera, { backgroundColor: colors.accent, borderColor: colors.background }]}>
          {saving ? <ActivityIndicator color={colors.accentForeground} /> : <Icon name="camera" size={22} strokeWidth={2.2} color={colors.accentForeground} />}
        </View>
      </Press>
      {user.avatar_url ? <Button size="sm" variant="ghost" label="Remove photo" disabled={saving} onPress={() => void remove()} /> : null}
      <PhotoSourceSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Your photo"
        aspect={[1, 1]}
        onPicked={([photo]) => void save(photo)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", gap: 6, marginBottom: 20 },
  camera: { position: "absolute", right: -4, bottom: -4, width: 52, height: 52, borderRadius: 26, borderWidth: 4, alignItems: "center", justifyContent: "center" },
});
