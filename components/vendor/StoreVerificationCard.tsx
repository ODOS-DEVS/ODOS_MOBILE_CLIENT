import { Button, Card, Icon, Txt, type IconName } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { uploadBusinessCertificate } from "@/services/storeService";
import { useStoreStore } from "@/stores/storeStore";
import type { ManagedStoreProfile } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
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

  const look: Record<typeof status, { icon: IconName; ink: string; title: string; text: string; button: string }> = {
    verified: {
      icon: "badge-check",
      ink: colors.success,
      title: "Verified business",
      text: `Shoppers see the verified badge on your shop.${
        store.verifiedAt
          ? ` Confirmed ${new Date(store.verifiedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
          : ""
      } You keep the badge while we read a newer certificate.`,
      button: "Replace the certificate",
    },
    pending: {
      icon: "clock",
      ink: colors.warning,
      title: "Certificate under review",
      text: "We have your certificate and someone is reading it. There is nothing else to do. We’ll email you either way.",
      button: "Replace the certificate",
    },
    unverified: {
      icon: "shield-check",
      ink: colors.muted,
      title: "Get your shop verified",
      text: "Upload your business certificate and we’ll check it. Verified shops carry a badge shoppers can see.",
      button: "Upload certificate",
    },
  };
  const { icon, ink, title, text, button } = look[status];

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Icon name={icon} size={24} color={ink} />
        <View style={styles.words}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="label" weight="regular" color="muted">
            {text}
          </Txt>
        </View>
      </View>
      {status === "unverified" ? (
        <View style={styles.limits}>
          <Txt variant="label">Until you’re verified</Txt>
          {LIMITS.map((limit) => (
            <View key={limit} style={styles.limit}>
              <Icon name="minus" size={16} color={colors.muted} style={styles.mark} />
              <Txt variant="small" color="muted" style={styles.words}>
                {limit}
              </Txt>
            </View>
          ))}
          <Txt variant="small" color="muted">
            Listing products and taking orders work as normal.
          </Txt>
        </View>
      ) : null}
      <Button
        label={button}
        icon="upload"
        variant={status === "unverified" ? "primary" : "outline"}
        loading={uploading}
        onPress={() => setPicking(true)}
        style={styles.button}
      />
      <PhotoSourceSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Business certificate"
        certificate
        onPicked={([file]) => void upload(file)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  head: { flexDirection: "row", gap: 12 },
  words: { flex: 1, gap: 4 },
  limits: { gap: 8, paddingLeft: 36 },
  limit: { flexDirection: "row", gap: 8 },
  mark: { marginTop: 2 },
  button: { alignSelf: "flex-start" },
});
