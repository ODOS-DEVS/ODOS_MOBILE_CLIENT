import { Button, haptic } from "@/components/ui";
import { confirm } from "@/components/ui/confirm";
import UserAvatar from "@/components/UserAvatar";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { AuthUser } from "@/types/auth";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Saved as soon as it is picked, apart from the form below it. */
export function ProfilePhoto({ user }: { user: AuthUser }) {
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
      <UserAvatar avatarUrl={user.avatar_url} size={72} />
      <View style={styles.actions}>
        <Button
          size="sm"
          variant="outline"
          icon="camera"
          label={user.avatar_url ? "Change photo" : "Add a photo"}
          loading={saving}
          onPress={() => setPicking(true)}
        />
        {user.avatar_url ? <Button size="sm" variant="ghost" label="Remove" disabled={saving} onPress={() => void remove()} /> : null}
      </View>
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
  row: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 },
  actions: { flex: 1, minWidth: 0, flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
