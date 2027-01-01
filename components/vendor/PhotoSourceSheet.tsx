import { ListRow, Sheet } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import {
  checkCertificate,
  chooseCertificate,
  choosePhotos,
  FilePickError,
  takePhoto,
  type PickedFile,
} from "@/utils/sellerFiles";
import React, { useState } from "react";
import { View } from "react-native";

/**
 * Camera first, because the thing being sold is usually within reach. A
 * certificate can also be a PDF from the phone's files.
 */
export function PhotoSourceSheet({
  open,
  onClose,
  title,
  onPicked,
  limit = 1,
  aspect,
  certificate = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onPicked: (files: PickedFile[]) => void;
  limit?: number;
  aspect?: [number, number];
  certificate?: boolean;
}) {
  const { showErrorToast } = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (pick: () => Promise<PickedFile[]>) => {
    if (busy) return;
    setBusy(true);
    try {
      const files = await pick();
      if (files.length > 0) {
        onPicked(certificate ? files.map(checkCertificate) : files);
        onClose();
      }
    } catch (error) {
      showErrorToast(error instanceof FilePickError ? error.message : "We couldn’t open that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View style={{ marginHorizontal: -16, marginTop: -8 }}>
        <ListRow icon="camera" title="Take a photo" divider disabled={busy} onPress={() => void run(() => takePhoto({ aspect }))} />
        <ListRow
          icon="images"
          title={limit > 1 ? "Choose photos" : "Choose a photo"}
          description={limit > 1 ? `Up to ${limit}` : undefined}
          divider={certificate}
          disabled={busy}
          onPress={() => void run(() => choosePhotos(limit, { aspect }))}
        />
        {certificate ? (
          <ListRow
            icon="file-text"
            title="Choose a file"
            description="PDF, JPG, PNG or WEBP, up to 10 MB"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                const file = await chooseCertificate();
                return file ? [file] : [];
              })
            }
          />
        ) : null}
      </View>
    </Sheet>
  );
}
