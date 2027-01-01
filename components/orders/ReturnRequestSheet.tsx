import {
  Button,
  Chip,
  formatMoney,
  haptic,
  Icon,
  IconButton,
  Media,
  Press,
  QuantityStepper,
  Sheet,
  TextField,
  Txt,
} from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { MAX_RETURN_PHOTOS } from "@/services/ordersService";
import type { Order, OrderItem, ReturnRequestPayload } from "@/types/order";
import { pickCroppedImage } from "@/utils/imagePicker";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { problemText } from "@/utils/problemText";
import { RETURN_TYPES, returnableQuantity } from "@/utils/returns";
import React, { useState } from "react";
import { Image, StyleSheet, View } from "react-native";

export type ReturnTarget = { order: Order; item: OrderItem };

type Props = {
  onClose: () => void;
  /** Sends it. A rejected promise keeps the form open with what was typed. */
  onSubmit: (payload: ReturnRequestPayload) => Promise<unknown>;
};

/** The one form for sending something back, on the order itself and under Returns. */
export default function ReturnRequestSheet({ target, ...rest }: Props & { target: ReturnTarget | null }) {
  // Keeps the last item on screen while the sheet slides away.
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  return shown ? <ReturnForm key={shown.item.id} open={Boolean(target)} target={shown} {...rest} /> : null;
}

function ReturnForm({ target: { order, item }, open, onClose, onSubmit }: Props & { target: ReturnTarget; open: boolean }) {
  const { colors } = useTheme();
  const [type, setType] = useState<(typeof RETURN_TYPES)[number]["id"]>("refund");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);

  const max = Math.max(1, returnableQuantity(order, item));
  const reasonProblem = asked && reason.trim().length < 2 ? "Say what's wrong with the item" : undefined;

  const addPhoto = async () => {
    setPhotoNote(null);
    const picked = await pickCroppedImage(undefined, 0.8);
    if (!picked.granted) setPhotoNote("Allow photos for ODOS in your phone's settings to add one.");
    else if (picked.tooLarge) setPhotoNote("That photo is over 18 MB. Choose a smaller one.");
    else if (picked.uri) setPhotos((now) => [...now, picked.uri].slice(0, MAX_RETURN_PHOTOS));
  };

  const submit = async () => {
    setAsked(true);
    if (reason.trim().length < 2) return haptic.error();
    setBusy(true);
    setProblem(null);
    try {
      await onSubmit({
        order_item_id: item.id,
        request_type: type,
        quantity,
        reason: reason.trim(),
        details: details.trim() || null,
        evidence_images: photos,
      });
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn't send your request. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="New return request"
      footer={
        <View style={styles.footer}>
          {problem ? (
            <Txt variant="small" color="danger" accessibilityRole="alert">
              {problem}
            </Txt>
          ) : null}
          <Button full size="lg" variant="accent" label="Send request" loading={busy} onPress={submit} />
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.item}>
          <Media source={resolveOrderItemImageSource(item)} name={item.title} width={56} style={styles.photo} />
          <View style={styles.words}>
            <Txt weight="medium" numberOfLines={2}>
              {item.title}
            </Txt>
            <Txt variant="small" color="muted" tabular>
              Order {order.order_number}, {item.quantity} × {formatMoney(item.unit_price)}
            </Txt>
          </View>
        </View>

        <View style={styles.group}>
          <Txt variant="label">What would you like?</Txt>
          <View style={styles.chips}>
            {RETURN_TYPES.map((option) => (
              <Chip key={option.id} label={option.label} selected={type === option.id} onPress={() => setType(option.id)} />
            ))}
          </View>
          <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
            {RETURN_TYPES.find((option) => option.id === type)?.means}
          </Txt>
        </View>

        {max > 1 ? (
          <View style={styles.quantity}>
            <Txt variant="label" style={styles.words}>
              How many?
            </Txt>
            <QuantityStepper value={quantity} onChange={setQuantity} max={max} />
          </View>
        ) : null}

        <TextField
          label="Reason"
          value={reason}
          onChangeText={setReason}
          maxLength={160}
          placeholder="Such as torn, or too small"
          errorMessage={reasonProblem}
        />
        <TextField
          label="Extra details"
          hint="Optional"
          value={details}
          onChangeText={setDetails}
          multiline
          maxLength={1000}
          helperText="What the shop should know to settle it quickly."
        />

        <View style={styles.group}>
          <View>
            <Txt variant="label">Photos</Txt>
            <Txt variant="small" color="muted">
              Up to {MAX_RETURN_PHOTOS}, to support your request.
            </Txt>
          </View>
          <View style={styles.photos}>
            {photos.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.tile}>
                <Image source={{ uri }} style={styles.tileImage} accessibilityLabel={`Photo ${index + 1}`} />
                <View style={styles.remove}>
                  <IconButton
                    icon="x"
                    variant="overlay"
                    size={32}
                    label={`Remove photo ${index + 1}`}
                    onPress={() => setPhotos((now) => now.filter((_, at) => at !== index))}
                  />
                </View>
              </View>
            ))}
            {photos.length < MAX_RETURN_PHOTOS ? (
              <Press
                onPress={addPhoto}
                accessibilityLabel="Add photo"
                style={[styles.tile, styles.add, { borderColor: colors.line, backgroundColor: colors.surfaceMuted }]}
              >
                <Icon name="camera" size={22} color={colors.muted} />
                <Txt variant="caption" color="muted">
                  Add photo
                </Txt>
              </Press>
            ) : null}
          </View>
          {photoNote ? (
            <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
              {photoNote}
            </Txt>
          ) : null}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 20 },
  footer: { gap: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0 },
  group: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quantity: { flexDirection: "row", alignItems: "center", gap: 12 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: 88, height: 88, borderRadius: radius.lg, overflow: "hidden" },
  tileImage: { width: "100%", height: "100%" },
  remove: { position: "absolute", top: 4, right: 4 },
  add: { borderWidth: 1, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 4 },
});
