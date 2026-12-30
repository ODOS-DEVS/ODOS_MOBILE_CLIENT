import { Button, Icon, Txt } from "@/components/ui";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import type { ClothName } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { uploadBusinessCertificate } from "@/services/storeService";
import { useStoreStore } from "@/stores/storeStore";
import type { ManagedStoreProfile } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { longDay } from "@/utils/sellerFigures";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const LIMITS = [
  "Your shop has no verified badge.",
  "You can’t join campaigns or flash sales.",
  "You can’t withdraw yet. Your earnings keep adding up, and you can take out the full amount once you’re verified.",
];

/**
 * Where a shop earns its badge. The limits are named before they are met: finding
 * out at the moment of taking money out is the worst time to learn one.
 */
export function StoreVerificationCard({ store, session }: { store: ManagedStoreProfile; session: VendorSessionContext }) {
  const { colors } = useTheme();
  const { showSuccessToast, showErrorToast } = useToast();
  const setStoreProfile = useStoreStore((state) => state.setStoreProfile);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const status = store.verificationStatus;

  const upload = async (file: PickedFile) => {
    setUploading(true);
    try {
      setStoreProfile(await uploadBusinessCertificate(session, file));
      showSuccessToast("Certificate received. We’ll review it.");
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t upload that file. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const look: Record<typeof status, { tone: ClothName; title: string; text: string; button: string }> = {
    verified: {
      tone: "leaf",
      title: "You’re verified",
      text: `Shoppers see the badge on your shop.${store.verifiedAt ? ` Confirmed ${longDay(store.verifiedAt)}.` : ""} You keep it while we read a newer certificate.`,
      button: "Replace the certificate",
    },
    pending: {
      tone: "maize",
      title: "We’re reading your certificate",
      text: "There is nothing else to do. We’ll email you either way.",
      button: "Replace the certificate",
    },
    unverified: {
      tone: "sky",
      title: "Get the badge shoppers trust",
      text: "Send a photo or PDF of your business certificate and we’ll check it.",
      button: "Upload certificate",
    },
  };
  const { tone, title, text, button } = look[status];

  return (
    <View style={styles.wrap}>
      <ClothPanel tone={tone} title={title} body={text} />
      <Button
        label={button}
        icon="upload"
        size="lg"
        variant={status === "unverified" ? "accent" : "outline"}
        loading={uploading}
        onPress={() => setPicking(true)}
      />
      {status === "unverified" ? (
        <View style={styles.limits}>
          <Txt variant="subheading">Until you’re verified</Txt>
          {LIMITS.map((limit) => (
            <View key={limit} style={styles.limit}>
              <Icon name="minus" size={18} color={colors.muted} style={styles.mark} />
              <Txt variant="label" weight="regular" style={styles.words}>
                {limit}
              </Txt>
            </View>
          ))}
          <Txt variant="small" color="muted">
            Listing products and taking orders work as normal.
          </Txt>
        </View>
      ) : null}
      <PhotoSourceSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Business certificate"
        certificate
        onPicked={([file]) => void upload(file)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  words: { flex: 1 },
  limits: { gap: 10, paddingTop: 8 },
  limit: { flexDirection: "row", gap: 10 },
  mark: { marginTop: 1 },
});
