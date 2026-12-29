import CommerceImage from "@/components/media/CommerceImage";
import { useTheme } from "@/context/ThemeContext";
import { resolveApiMediaUrl } from "@/utils/media";
import { Icon } from "@/components/ui/Icon";
import React, { useMemo, useState } from "react";
import {
  ImageStyle,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";

type UserAvatarProps = {
  avatarUrl?: string | null;
  /** Kept for older callers. Everyone gets the same figure until they add a photo. */
  gender?: string | null;
  size: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  bordered?: boolean;
};

export default function UserAvatar({
  avatarUrl,
  gender: _gender,
  size,
  style,
  imageStyle,
  bordered = false,
}: UserAvatarProps) {
  const { colors } = useTheme();
  const resolvedAvatarUrl = useMemo(
    () => resolveApiMediaUrl(avatarUrl) ?? avatarUrl?.trim() ?? "",
    [avatarUrl],
  );
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const borderWidth = bordered ? Math.max(3, Math.round(size * 0.04)) : 0;
  const showRemoteAvatar = Boolean(resolvedAvatarUrl) && failedUrl !== resolvedAvatarUrl;

  if (!showRemoteAvatar) {
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surfaceMuted,
            borderWidth,
            borderColor: colors.surface,
          },
          style,
        ]}
      >
        <Icon name="user" size={Math.round(size * 0.5)} color={colors.muted} />
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: "hidden",
          borderWidth,
          borderColor: colors.surface,
          backgroundColor: colors.surfaceMuted,
        },
        style,
      ]}
    >
      <CommerceImage
        source={{ uri: resolvedAvatarUrl }}
        onError={() => setFailedUrl(resolvedAvatarUrl)}
        contentFit="cover"
        recyclingKey={resolvedAvatarUrl}
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
          imageStyle,
        ]}
      />
    </View>
  );
}
